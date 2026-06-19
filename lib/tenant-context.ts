import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Per-request tenant (one isolated user) propagated via AsyncLocalStorage so the deep
 * Corsair/DB call sites don't each need a tenantId parameter. A route resolves the tenant
 * from the session cookie and wraps its handler in `runWithTenant`; everything underneath
 * reads it with `currentTenant()` / `requireTenant()`.
 *
 * Background work (queue/cron/webhook) runs outside any request, so there is no tenant in
 * context there — those paths must pass a tenant explicitly via `runWithTenant`.
 */
const tenantStore = new AsyncLocalStorage<string>();

export function runWithTenant<T>(tenantId: string, fn: () => T): T {
    return tenantStore.run(tenantId, fn);
}

export function currentTenant(): string | null {
    return tenantStore.getStore() ?? null;
}

/** Use where a tenant is mandatory (Gmail/Calendar access). Throws if none is in scope. */
export function requireTenant(): string {
    const tenant = tenantStore.getStore();
    if (!tenant) {
        throw new Error('No active session — connect your Google account to continue.');
    }
    return tenant;
}
