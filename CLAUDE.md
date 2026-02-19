# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

**Nexus** is an autonomous AI multi-tenant SaaS platform where AI agents (Claude API) generate, deploy, and manage SaaS applications for different tenants.

**Tech Stack**: Next.js 15 (App Router) + Fastify 5 + PostgreSQL 16 + Redis 7 + BullMQ + Docker Compose + Anthropic Claude API

## Build & Development Commands

```bash
pnpm install          # Install all dependencies
pnpm build            # Build all packages (uses Turborepo)
pnpm dev              # Dev mode for all services concurrently
pnpm lint             # Lint all packages
pnpm typecheck        # Type-check all packages
pnpm format           # Format with Prettier
pnpm format:check     # Check formatting without writing

# Database (Drizzle ORM)
pnpm db:generate      # Generate migration files from schema changes
pnpm db:migrate       # Run Drizzle migrations
pnpm db:seed          # Seed initial data
pnpm db:studio        # Open Drizzle Studio GUI

# Run a single service/package
pnpm --filter @nexus/auth-service dev
pnpm --filter @nexus/db db:migrate

# Docker
cd infra && docker compose up -d postgres redis   # Start just DB + Redis for local dev
cd infra && docker compose up -d                   # Start all services
cd infra && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d  # Production mode

# Smoke test (requires services running)
bash tools/scripts/smoke-test.sh                   # Defaults to localhost:3000
bash tools/scripts/smoke-test.sh http://host:port  # Custom base URL
```

## Architecture

**Monorepo**: pnpm workspaces + Turborepo. All packages scoped under `@nexus/`. Workspace roots: `apps/*`, `packages/*`, `tools/*`.

### Services (apps/)

| Service | Port | Purpose |
|---------|------|---------|
| api-gateway | 3000 | HTTP proxy to all services, CORS, rate limiting (100 req/min) |
| auth-service | 3001 | Registration, login, JWT tokens, refresh flow |
| tenant-service | 3002 | Tenant CRUD and management |
| ai-agent-service | 3003 | AI code generation pipeline + BullMQ workers |
| deployment-service | 3004 | Docker build, container lifecycle, health checks |
| template-service | 3005 | Prompt template CRUD + Handlebars rendering |
| web (Next.js) | 3010 | Dashboard frontend (App Router, React 19, Tailwind) |
| nginx | 80 | Reverse proxy: `/api/` → gateway, `/` → web |

### Shared Packages (packages/)

- **db** — Drizzle ORM, schema definitions, PostgreSQL RLS via `withTenantContext()`, migrations
- **auth** — JWT sign/verify, password hashing (bcrypt), Fastify auth plugins, RBAC helpers
- **queue** — BullMQ queue/worker factories, typed job definitions, Redis connection, FlowProducer
- **ai-client** — Anthropic Claude SDK wrapper, `generateCode()` / `requestFix()`, token bucket rate limiter
- **common** — Config (Zod-validated env), error classes, ID generation, logger (pino), Fastify utilities, constants, types
- **tsconfig** — Shared TypeScript configs (base, node, nextjs)

### Request Flow

1. Client → NGINX (port 80) → API Gateway (port 3000)
2. Gateway proxies `/api/v1/{service}` to downstream services with prefix rewriting (e.g., `/api/v1/auth/*` → auth-service `/auth/*`)
3. Sync responses return directly; async work (code generation, builds, deploys) goes through BullMQ queues and returns 202

### AI Generation Pipeline (ai-agent-service)

1. `POST /agents/generate` creates app record (DRAFT) + agent task (QUEUED), enqueues `app-generation` job
2. Worker runs `runGenerationPipeline()`: fetches template → renders prompt via Handlebars `{{key}}` substitution → calls Claude (`claude-sonnet-4-20250514`) → writes files to `generated_apps/<tenantId>/<appId>/`
3. Validation: checks for `package.json`, runs `npm install --ignore-scripts` + `npx tsc --noEmit`
4. Fix loop: up to 3 iterations — sends errors back to Claude via `requestFix()` (temperature 0.2)
5. App status transitions: `draft → generating → validating → building` (success) or `failed`

### Deployment Flow (deployment-service)

1. `POST /deployments` uses BullMQ `FlowProducer` to chain: `docker-build` → `deployment` jobs
2. Build worker: tar + `docker.buildImage()` via dockerode
3. Deploy worker: allocates port (range 10000–20000), creates container with 256MB mem limit on `nexus-network`
4. Health check worker: repeatable job every 30s, inspects container state

### Multi-Tenancy

- Shared PostgreSQL database with Row-Level Security (RLS)
- `withTenantContext(db, tenantId, fn)` runs `SET LOCAL app.current_tenant_id` inside a transaction
- Fastify `tenantContextPlugin` extracts tenant from JWT; platform admins can override via `x-tenant-id` header
- Every job data type includes `tenantId` as the first field
- DB init script (`infra/scripts/init-db.sh`) creates `nexus_app` role with `uuid-ossp` and `pgcrypto` extensions

### Auth & RBAC

- JWT access + refresh tokens; first registered user auto-gets `platform_admin` role
- Three roles: `platform_admin`, `tenant_admin`, `tenant_user`
- 22 granular permissions in `resource:action` format (defined in `packages/common/src/constants.ts`)
- `authPlugin` skips `/health` and `/public/*` routes
- Web client stores JWT in `localStorage` under key `nexus_token`

## Conventions

- **ESM everywhere**: All packages use `"type": "module"`; imports require `.js` extension
- **TypeScript strict mode** in all packages
- **Prefixed IDs**: `tnt_` (tenant), `usr_` (user), `app_` (app), `dpl_` (deployment), `tpl_` (template), `tsk_` (task), `key_` (apiKey), `rol_` (role) — nanoid, max 30 chars. See `packages/common/src/id.ts`
- **API response envelope**: `{ success: boolean, data?, error?: { code, message, details? }, meta?: { page, limit, total } }`
- **Error hierarchy**: All operational errors extend `AppError` (in `packages/common/src/errors.ts`) with HTTP status codes: `NotFoundError` (404), `UnauthorizedError` (401), `ForbiddenError` (403), `ConflictError` (409), `ValidationError` (400), `RateLimitError` (429), `ServiceUnavailableError` (503)
- **Route validation**: Zod schemas at every route handler
- **Service bootstrap pattern**: Every Fastify service calls `getConfig()` → `createLogger()` → `registerErrorHandler()` → `registerHealthCheck()` → register routes → `listen({ port, host: '0.0.0.0' })`
- **Queue defaults**: 3 retry attempts, exponential backoff (2s base), worker concurrency 5, rate limit 10 jobs/sec
- **Logging**: Pino via `createLogger(serviceName)` from `@nexus/common`
- **DB column naming**: TypeScript camelCase ↔ DB snake_case (e.g., `isActive` ↔ `is_active`)
- **Config**: All env vars validated via Zod schema in `packages/common/src/config.ts`; singleton pattern with `getConfig()` / `resetConfig()`
- **Docker builds**: Multi-stage Alpine images; `Dockerfile.node` parameterized via `SERVICE_PATH` build arg; `Dockerfile.next` uses Next.js standalone output

## Current Gaps

- No unit/integration tests — only `tools/scripts/smoke-test.sh` (shell-based)
- No CI/CD pipeline (no `.github/workflows/`)
- No ESLint configuration at project level
- No README.md
