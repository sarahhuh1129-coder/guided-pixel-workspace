import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { DAILY_IMAGE_LIMIT, imageUsageDay, imageResetAt } from './imageQuota';

export const getImageUsage = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const now = new Date();
  const { data, error } = await context.supabase.from('image_generation_requests').select('status').eq('user_id', context.userId).eq('usage_day', imageUsageDay(now));
  if (error) throw new Error('Your daily image allowance could not be loaded.');
  return { used: data?.filter((r) => r.status === 'completed').length ?? 0, pending: data?.filter((r) => r.status === 'pending').length ?? 0, limit: DAILY_IMAGE_LIMIT, resetsAt: imageResetAt(now) };
});