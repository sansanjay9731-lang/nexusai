import { nanoid } from 'nanoid';

const PREFIXES = {
  tenant: 'tnt',
  user: 'usr',
  app: 'app',
  deployment: 'dpl',
  template: 'tpl',
  task: 'tsk',
  apiKey: 'key',
  role: 'rol',
} as const;

type EntityType = keyof typeof PREFIXES;

export function generateId(entity: EntityType, size: number = 21): string {
  return `${PREFIXES[entity]}_${nanoid(size)}`;
}

export function generateRawId(size: number = 21): string {
  return nanoid(size);
}
