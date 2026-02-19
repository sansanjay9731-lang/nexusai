import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { generateId, generateRawId, ROLES, PERMISSIONS } from '@nexus/common';
import * as schema from './schema/index.js';

async function seed() {
  const databaseUrl = process.env.DATABASE_URL || 'postgresql://nexus:nexus_dev@localhost:5432/nexus';
  console.log('Seeding database...');

  const client = postgres(databaseUrl, { max: 1 });
  const db = drizzle(client, { schema });

  // Create roles
  const roleRecords = [
    { id: generateId('role'), name: ROLES.PLATFORM_ADMIN, description: 'Full platform access' },
    {
      id: generateId('role'),
      name: ROLES.TENANT_ADMIN,
      description: 'Full access within a tenant',
    },
    {
      id: generateId('role'),
      name: ROLES.TENANT_USER,
      description: 'Standard user within a tenant',
    },
  ];

  await db.insert(schema.roles).values(roleRecords).onConflictDoNothing();
  console.log(`Seeded ${roleRecords.length} roles`);

  // Create permissions
  const permissionValues = Object.values(PERMISSIONS);
  const permissionRecords = permissionValues.map((name) => ({
    id: generateId('role'), // using role prefix for brevity; these are perm IDs
    name,
    description: `Permission: ${name}`,
  }));

  await db.insert(schema.permissions).values(permissionRecords).onConflictDoNothing();
  console.log(`Seeded ${permissionRecords.length} permissions`);

  // Assign all permissions to platform_admin
  const platformAdminRole = roleRecords.find((r) => r.name === ROLES.PLATFORM_ADMIN)!;
  const allPermRolePerms = permissionRecords.map((p) => ({
    roleId: platformAdminRole.id,
    permissionId: p.id,
  }));
  await db.insert(schema.rolePermissions).values(allPermRolePerms).onConflictDoNothing();

  // Assign tenant-scoped permissions to tenant_admin
  const tenantAdminRole = roleRecords.find((r) => r.name === ROLES.TENANT_ADMIN)!;
  const tenantAdminPerms = permissionRecords
    .filter(
      (p) =>
        !p.name.startsWith('tenants:create') &&
        !p.name.startsWith('tenants:delete') &&
        p.name !== PERMISSIONS.AUDIT_LOGS_READ,
    )
    .map((p) => ({
      roleId: tenantAdminRole.id,
      permissionId: p.id,
    }));
  await db.insert(schema.rolePermissions).values(tenantAdminPerms).onConflictDoNothing();

  // Assign basic permissions to tenant_user
  const tenantUserRole = roleRecords.find((r) => r.name === ROLES.TENANT_USER)!;
  const tenantUserPermNames: string[] = [
    PERMISSIONS.APPS_CREATE,
    PERMISSIONS.APPS_READ,
    PERMISSIONS.APPS_UPDATE,
    PERMISSIONS.DEPLOYMENTS_READ,
    PERMISSIONS.TEMPLATES_READ,
    PERMISSIONS.AGENT_TASKS_CREATE,
    PERMISSIONS.AGENT_TASKS_READ,
    PERMISSIONS.API_KEYS_CREATE,
    PERMISSIONS.API_KEYS_READ,
    PERMISSIONS.USERS_READ,
  ];
  const tenantUserPerms = permissionRecords
    .filter((p) => tenantUserPermNames.includes(p.name))
    .map((p) => ({
      roleId: tenantUserRole.id,
      permissionId: p.id,
    }));
  await db.insert(schema.rolePermissions).values(tenantUserPerms).onConflictDoNothing();
  console.log('Seeded role-permission mappings');

  // Seed built-in templates
  const templateRecords = [
    {
      id: generateId('template'),
      name: 'REST API',
      slug: 'rest-api',
      description: 'A RESTful API with Express.js, authentication, and database integration',
      category: 'backend',
      promptTemplate:
        'Generate a complete REST API application using Express.js and TypeScript. The API should include: {{features}}. Database: {{database}}. Include authentication using JWT. Project name: {{projectName}}.',
      parameterSchema: {
        type: 'object',
        properties: {
          projectName: { type: 'string', description: 'Name of the project' },
          features: { type: 'string', description: 'Comma-separated list of API features/resources' },
          database: {
            type: 'string',
            enum: ['postgresql', 'sqlite'],
            description: 'Database to use',
          },
        },
        required: ['projectName', 'features'],
      },
      isBuiltIn: true,
    },
    {
      id: generateId('template'),
      name: 'Next.js Dashboard',
      slug: 'nextjs-dashboard',
      description: 'A full-stack dashboard application with Next.js, charts, and data tables',
      category: 'fullstack',
      promptTemplate:
        'Generate a Next.js dashboard application with App Router and TypeScript. Include: {{sections}}. Styling: Tailwind CSS. Project name: {{projectName}}. Include mock data for development.',
      parameterSchema: {
        type: 'object',
        properties: {
          projectName: { type: 'string', description: 'Name of the project' },
          sections: {
            type: 'string',
            description: 'Dashboard sections (e.g., analytics, users, settings)',
          },
        },
        required: ['projectName', 'sections'],
      },
      isBuiltIn: true,
    },
    {
      id: generateId('template'),
      name: 'CLI Tool',
      slug: 'cli-tool',
      description: 'A command-line tool with argument parsing and interactive prompts',
      category: 'utility',
      promptTemplate:
        'Generate a CLI tool using Node.js and TypeScript. Tool name: {{projectName}}. Commands: {{commands}}. Include help text, argument parsing with commander, and colored output.',
      parameterSchema: {
        type: 'object',
        properties: {
          projectName: { type: 'string', description: 'Name of the CLI tool' },
          commands: {
            type: 'string',
            description: 'Comma-separated list of CLI commands',
          },
        },
        required: ['projectName', 'commands'],
      },
      isBuiltIn: true,
    },
  ];

  await db.insert(schema.templates).values(templateRecords).onConflictDoNothing();
  console.log(`Seeded ${templateRecords.length} templates`);

  console.log('Seeding complete.');
  await client.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
