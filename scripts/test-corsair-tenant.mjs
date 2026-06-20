/**
 * Smoke-test Corsair multi-tenant setup against DATABASE_URL (.env).
 * Run: npx tsx scripts/test-corsair-tenant.mjs
 */
import 'dotenv/config';
import { setupCorsair } from 'corsair/setup';
import { corsair } from '../src/server/corsair.ts';
import {
    ensureCorsairReady,
    ensureTenantAccounts,
    getConnectionStatus,
    waitForPluginTokens,
} from '../lib/corsair-init.ts';
import { runWithTenant } from '../lib/tenant-context.ts';
import { tenantCorsair } from '../src/server/corsair.ts';

const tenantId = `test_${Date.now()}`;

console.log('tenant:', tenantId);

await ensureCorsairReady();
console.log('integration setup: OK');

await ensureTenantAccounts(tenantId);
console.log('tenant accounts: OK');

const status1 = await runWithTenant(tenantId, () => getConnectionStatus(tenantId));
console.log('status before OAuth:', status1);

if (status1.gmail !== 'not_connected' || status1.googlecalendar !== 'not_connected') {
    throw new Error(`expected not_connected before OAuth, got ${JSON.stringify(status1)}`);
}

// Verify account rows exist (keys reachable without "Account not found")
await runWithTenant(tenantId, async () => {
    const keys = tenantCorsair().gmail.keys;
    const refresh = typeof keys.get_refresh_token === 'function' ? await keys.get_refresh_token() : null;
    console.log('gmail refresh_token before OAuth:', refresh ?? '(null)');
});

const waited = await waitForPluginTokens(tenantId, 'gmail', 1);
console.log('waitForPluginTokens (no OAuth yet):', waited, '(expected false)');

console.log('\nAll setup checks passed. Complete OAuth in browser to verify tokens persist.');
