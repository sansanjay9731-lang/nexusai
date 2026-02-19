import { createLogger } from '@nexus/common';

const logger = createLogger('ai-cost-tracker');

// Approximate pricing per million tokens (in cents)
const PRICING = {
  'claude-sonnet-4-20250514': { input: 300, output: 1500 },
} as const;

export interface UsageRecord {
  tenantId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costCents: number;
  timestamp: Date;
}

const usageHistory: UsageRecord[] = [];

export function calculateCostCents(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const pricing = PRICING[model as keyof typeof PRICING];
  if (!pricing) {
    logger.warn({ model }, 'Unknown model for cost calculation, using default');
    return 0;
  }

  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;

  return Math.ceil(inputCost + outputCost);
}

export function trackUsage(
  tenantId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
): UsageRecord {
  const costCents = calculateCostCents(model, inputTokens, outputTokens);

  const record: UsageRecord = {
    tenantId,
    model,
    inputTokens,
    outputTokens,
    costCents,
    timestamp: new Date(),
  };

  usageHistory.push(record);
  logger.info({ tenantId, costCents, inputTokens, outputTokens }, 'Usage tracked');

  return record;
}

export function getTenantUsage(tenantId: string): UsageRecord[] {
  return usageHistory.filter((r) => r.tenantId === tenantId);
}

export function getTotalCostCents(tenantId: string): number {
  return getTenantUsage(tenantId).reduce((sum, r) => sum + r.costCents, 0);
}
