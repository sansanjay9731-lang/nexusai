import { pgTable, varchar, text, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { apps } from './apps.js';

export const agentTasks = pgTable('agent_tasks', {
  id: varchar('id', { length: 30 }).primaryKey(),
  tenantId: varchar('tenant_id', { length: 30 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  appId: varchar('app_id', { length: 30 })
    .notNull()
    .references(() => apps.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('queued'),
  input: jsonb('input').$type<Record<string, unknown>>().default({}),
  output: jsonb('output').$type<Record<string, unknown>>(),
  error: text('error'),
  tokensUsed: integer('tokens_used').default(0),
  costCents: integer('cost_cents').default(0),
  attempts: integer('attempts').notNull().default(0),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
