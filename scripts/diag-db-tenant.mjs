import 'dotenv/config';
import pg from 'pg';

const tenantId = process.argv[2] ?? null;
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const integrations = await pool.query(
    'SELECT id, name FROM corsair_integrations ORDER BY name',
);
console.log('integrations:', integrations.rows);

if (tenantId) {
    const accounts = await pool.query(
        `SELECT a.tenant_id, i.name, a.dek IS NOT NULL AS has_dek, a.config
         FROM corsair_accounts a
         JOIN corsair_integrations i ON i.id = a.integration_id
         WHERE a.tenant_id = $1
         ORDER BY i.name`,
        [tenantId],
    );
    console.log(`accounts for ${tenantId}:`, accounts.rows);
}

const recent = await pool.query(
    `SELECT a.tenant_id, i.name, a.dek IS NOT NULL AS has_dek, a.created_at
     FROM corsair_accounts a
     JOIN corsair_integrations i ON i.id = a.integration_id
     WHERE a.tenant_id LIKE 'u_%'
     ORDER BY a.created_at DESC
     LIMIT 10`,
);
console.log('recent u_* accounts:', recent.rows);

await pool.end();
