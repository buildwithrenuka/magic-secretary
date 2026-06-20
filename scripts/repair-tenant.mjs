import 'dotenv/config';
import { ensureTenantAccounts } from '../lib/corsair-init.ts';
import pg from 'pg';

const tenantId = process.argv[2];
if (!tenantId) throw new Error('usage: npx tsx scripts/repair-tenant.mjs <tenantId>');

console.log('repairing', tenantId);
await ensureTenantAccounts(tenantId);
console.log('ensureTenantAccounts: OK');

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const r = await pool.query(
    `SELECT i.name, a.dek IS NOT NULL AS has_dek
     FROM corsair_accounts a
     JOIN corsair_integrations i ON i.id = a.integration_id
     WHERE a.tenant_id = $1 AND i.name IN ('gmail', 'googlecalendar')
     ORDER BY i.name`,
    [tenantId],
);
console.log('accounts:', r.rows);
await pool.end();
