import { pgTable, varchar, text, timestamp, boolean } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { users } from './users.js';

export const apiKeys = pgTable('api_keys', {
  id: varchar('id', { length: 30 }).primaryKey(),
  tenantId: varchar('tenant_id', { length: 30 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  userId: varchar('user_id', { length: 30 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  keyHash: text('key_hash').notNull(),
  keyPrefix: varchar('key_prefix', { length: 10 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
