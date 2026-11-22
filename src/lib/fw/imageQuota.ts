export const DAILY_IMAGE_LIMIT = 5;
export function imageUsageDay(now = new Date()) { return now.toISOString().slice(0, 10); }
export function imageResetAt(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}
export function remainingImages(used: number) { return Math.max(0, DAILY_IMAGE_LIMIT - used); }