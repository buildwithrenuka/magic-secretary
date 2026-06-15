import { ensureGmailWatch } from '@/lib/gmail-watch';

/** Called by Cloudflare cron (daily) to renew Gmail push watch before the ~7-day expiry. */
export async function runScheduledGmailWatchRenewal(_env?: unknown) {
    const result = await ensureGmailWatch();
    if (!result.ok) {
        console.error('[cron] Gmail watch renewal failed:', result.error);
        return result;
    }
    console.log('[cron] Gmail watch renewed');
    return result;
}
