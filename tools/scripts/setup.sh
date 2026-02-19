#!/bin/bash
# Nexus Platform Setup Script
set -e

echo "=== Nexus Platform Setup ==="
echo ""

# Check prerequisites
echo "Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "Node.js is required but not installed."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required. Install with: npm install -g pnpm"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed."; exit 1; }

NODE_VERSION=$(node -v)
echo "  Node.js: $NODE_VERSION"
echo "  pnpm: $(pnpm -v)"
echo "  Docker: $(docker --version | cut -d' ' -f3 | tr -d ',')"
echo ""

# Copy .env if not present
if [ ! -f .env ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  echo "  Please update .env with your configuration."
else
  echo ".env already exists, skipping."
fi
echo ""

# Install dependencies
echo "Installing dependencies..."
pnpm install
echo ""

# Build all packages
echo "Building packages..."
pnpm build
echo ""

# Start infrastructure
echo "Starting database and Redis..."
cd infra
docker compose up -d postgres redis
cd ..
echo ""

# Wait for services
echo "Waiting for PostgreSQL..."
sleep 5

# Run migrations and seeds
echo "Running database migrations..."
pnpm db:migrate
echo ""

echo "Seeding database..."
pnpm db:seed
echo ""

echo "=== Setup Complete ==="
echo ""
echo "To start all services in Docker:"
echo "  cd infra && docker compose up -d"
echo ""
echo "To start services in development mode:"
echo "  pnpm dev"
echo ""
echo "Dashboard will be at: http://localhost:3010"
echo "API Gateway at: http://localhost:3000"
echo ""
