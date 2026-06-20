import 'dotenv/config';
import pg from 'pg';
import { ensureTenantAccounts } from '../lib/corsair-init.ts';

const tenantId = `test_broken_${Date.now()}`;
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const ig = await pool.query(`SELECT id FROM corsair_integrations WHERE name = 'gmail'`);
await pool.query(
    `INSERT INTO corsair_accounts (id, tenant_id, integration_id, config, created_at, updated_at)
     VALUES (gen_random_uuid(), $1, $2, '{}', now(), now())`,
    [tenantId, ig.rows[0].id],
);
console.log('inserted broken gmail shell for', tenantId);

await ensureTenantAccounts(tenantId);
console.log('ensureTenantAccounts: OK');

const r = await pool.query(
    `SELECT i.name, a.dek IS NOT NULL AS has_dek
     FROM corsair_accounts a
     JOIN corsair_integrations i ON i.id = a.integration_id
     WHERE a.tenant_id = $1 AND i.name IN ('gmail', 'googlecalendar')
     ORDER BY i.name`,
    [tenantId],
);
console.log('accounts after repair:', r.rows);

const ok = r.rows.length === 2 && r.rows.every((row) => row.has_dek);
if (!ok) {
    console.error('FAIL: expected gmail + googlecalendar with DEKs');
    process.exit(1);
}
console.log('PASS');
await pool.end();
