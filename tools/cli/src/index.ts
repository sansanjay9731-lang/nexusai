#!/usr/bin/env node
import { Command } from 'commander';

const program = new Command();

program
  .name('nexus')
  .description('Nexus Platform CLI')
  .version('0.1.0');

program
  .command('migrate')
  .description('Run database migrations')
  .action(async () => {
    console.log('Running migrations...');
    const { default: migrate } = await import('./commands/migrate.js');
    await migrate();
  });

program
  .command('seed')
  .description('Seed the database with initial data')
  .action(async () => {
    console.log('Seeding database...');
    const { default: seed } = await import('./commands/seed.js');
    await seed();
  });

program
  .command('create-tenant')
  .description('Create a new tenant')
  .requiredOption('-n, --name <name>', 'Tenant name')
  .requiredOption('-s, --slug <slug>', 'Tenant slug')
  .option('-d, --description <description>', 'Tenant description')
  .action(async (opts) => {
    const { default: createTenant } = await import('./commands/create-tenant.js');
    await createTenant(opts);
  });

program
  .command('health')
  .description('Check health of all services')
  .action(async () => {
    const { default: health } = await import('./commands/health.js');
    await health();
  });

program.parse();
