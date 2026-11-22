import { describe, expect, it } from 'vitest';
import { DAILY_IMAGE_LIMIT, imageUsageDay, imageResetAt, remainingImages } from '@/lib/fw/imageQuota';

describe('daily image allowance', () => {
  it('allows five images, not the six-image history retention', () => {
    expect(DAILY_IMAGE_LIMIT).toBe(5);
    expect(remainingImages(4)).toBe(1);
    expect(remainingImages(5)).toBe(0);
    expect(remainingImages(6)).toBe(0);
  });
  it('resets at the next midnight UTC including month boundaries', () => {
    const now = new Date('2026-11-30T23:59:59Z');
    expect(imageUsageDay(now)).toBe('2026-11-30');
    expect(imageResetAt(now)).toBe('2026-12-01T00:00:00.000Z');
    expect(imageUsageDay(new Date('2026-12-01T00:00:00Z'))).toBe('2026-12-01');
  });
});