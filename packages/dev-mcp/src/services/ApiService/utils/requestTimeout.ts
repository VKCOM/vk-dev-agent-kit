import { MAX_TIMER_DELAY_MS } from '../constants.js';

export function validateRequestTimeout(timeoutMs: number): void {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMER_DELAY_MS) {
    throw new Error('Invalid API request timeout.');
  }
}
