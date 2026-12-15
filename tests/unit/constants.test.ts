import { describe, expect, it } from 'vitest';
import {
  APP_NAME,
  APP_TAGLINE,
  COMPARISON_PRIORITIES,
  PIN_CATEGORIES,
  ROUTES,
} from '@/lib/constants';
import { AppError, normalizeError } from '@/lib/errors';

describe('BILODA core constants & error utilities', () => {
  it('defines brand identity and 10 discovery categories', () => {
    expect(APP_NAME).toBe('BILODA');
    expect(APP_TAGLINE).toBe('Discover. Save. Create.');
    expect(PIN_CATEGORIES).toHaveLength(10);
    expect(COMPARISON_PRIORITIES).toHaveLength(4);
    expect(ROUTES.AI_PLANNER).toBe('/ai-planner');
  });

  it('normalizes unknown and AppError instances cleanly', () => {
    const custom = new AppError('Forbidden', 'FORBIDDEN', 403);
    expect(normalizeError(custom)).toBe(custom);

    const networkErr = normalizeError(new Error('Failed to fetch'));
    expect(networkErr.code).toBe('NETWORK_ERROR');

    const fallback = normalizeError(null, 'Fallback');
    expect(fallback.message).toBe('Fallback');
  });
});
