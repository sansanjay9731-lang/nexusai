import { createLogger, RateLimitError } from '@nexus/common';

const logger = createLogger('ai-rate-limiter');

interface RateLimitState {
  tokens: number;
  lastRefill: number;
}

export class TokenBucketRateLimiter {
  private state: RateLimitState;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per second

  constructor(maxTokens: number = 60, refillRate: number = 1) {
    this.maxTokens = maxTokens;
    this.refillRate = refillRate;
    this.state = {
      tokens: maxTokens,
      lastRefill: Date.now(),
    };
  }

  async acquire(cost: number = 1): Promise<void> {
    this.refill();

    if (this.state.tokens < cost) {
      const waitTime = Math.ceil((cost - this.state.tokens) / this.refillRate);
      logger.warn({ waitTime, availableTokens: this.state.tokens }, 'Rate limit reached');
      throw new RateLimitError(waitTime);
    }

    this.state.tokens -= cost;
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.state.lastRefill) / 1000;
    const tokensToAdd = elapsed * this.refillRate;

    this.state.tokens = Math.min(this.maxTokens, this.state.tokens + tokensToAdd);
    this.state.lastRefill = now;
  }

  get availableTokens(): number {
    this.refill();
    return Math.floor(this.state.tokens);
  }
}
