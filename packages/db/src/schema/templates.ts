import { pgTable, varchar, text, timestamp, jsonb, boolean } from 'drizzle-orm/pg-core';

export const templates = pgTable('templates', {
  id: varchar('id', { length: 30 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  description: text('description'),
  category: varchar('category', { length: 100 }).notNull(),
  promptTemplate: text('prompt_template').notNull(),
  parameterSchema: jsonb('parameter_schema').$type<Record<string, unknown>>().default({}),
  defaultFiles: jsonb('default_files').$type<Record<string, string>>().default({}),
  isBuiltIn: boolean('is_built_in').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
