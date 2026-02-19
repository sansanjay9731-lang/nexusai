import { pgTable, varchar, text, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { users } from './users.js';
import { templates } from './templates.js';

export const apps = pgTable('apps', {
  id: varchar('id', { length: 30 }).primaryKey(),
  tenantId: varchar('tenant_id', { length: 30 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  templateId: varchar('template_id', { length: 30 }).references(() => templates.id),
  parameters: jsonb('parameters').$type<Record<string, unknown>>().default({}),
  generatedPath: text('generated_path'),
  createdBy: varchar('created_by', { length: 30 })
    .notNull()
    .references(() => users.id),
  fixIterations: integer('fix_iterations').notNull().default(0),
  lastError: text('last_error'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
