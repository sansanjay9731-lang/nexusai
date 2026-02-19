import { pgTable, varchar, text, timestamp, integer, jsonb } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { apps } from './apps.js';

export const deployments = pgTable('deployments', {
  id: varchar('id', { length: 30 }).primaryKey(),
  tenantId: varchar('tenant_id', { length: 30 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  appId: varchar('app_id', { length: 30 })
    .notNull()
    .references(() => apps.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  imageId: text('image_id'),
  containerId: text('container_id'),
  containerName: varchar('container_name', { length: 255 }),
  port: integer('port'),
  url: text('url'),
  buildLogs: text('build_logs'),
  deployLogs: text('deploy_logs'),
  healthStatus: varchar('health_status', { length: 20 }).default('unknown'),
  lastHealthCheck: timestamp('last_health_check', { withTimezone: true }),
  config: jsonb('config').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
