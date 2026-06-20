import { db } from '@/src/server/corsair';
import { requireTenant } from '@/lib/tenant-context';
import { decryptSecret, encryptSecret, maskApiKey } from './crypto';

export type UserAiSettings = {
    hasKey: boolean;
    keyHint: string | null;
    allowEnvFallback: boolean;
};

// Created once per isolate rather than on every key lookup (see db.ts for rationale).
let userAiTableReady: Promise<void> | null = null;

export function ensureUserAiTable(): Promise<void> {
    if (!userAiTableReady) {
        userAiTableReady = db
            .query(`
        CREATE TABLE IF NOT EXISTS user_ai_settings (
            id TEXT PRIMARY KEY DEFAULT 'default',
            openai_key_enc TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `)
            .then(() => undefined)
            .catch((err) => {
                userAiTableReady = null;
                throw err;
            });
    }
    return userAiTableReady;
}

// Per-isolate cache of the decrypted key so a batch of emails doesn't repeat the
// DB lookup + AES decrypt for every message. Keyed by tenant so one session's key is
// never served to another. Invalidated on save/clear; a short TTL bounds staleness.
const KEY_CACHE_TTL_MS = 60_000;
const keyCache = new Map<string, { value: string | null; expiresAt: number }>();

function invalidateKeyCache(tenantId: string): void {
    keyCache.delete(tenantId);
}

async function loadEncryptedKey(): Promise<string | null> {
    const tenantId = requireTenant();
    const cached = keyCache.get(tenantId);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
    }
    await ensureUserAiTable();
    const result = await db.query(`SELECT openai_key_enc FROM user_ai_settings WHERE id = $1`, [tenantId]);
    const enc = result.rows[0]?.openai_key_enc;
    let value: string | null = null;
    if (enc) {
        try {
            value = decryptSecret(String(enc));
        } catch {
            value = null;
        }
    }
    keyCache.set(tenantId, { value, expiresAt: Date.now() + KEY_CACHE_TTL_MS });
    return value;
}

export async function getUserOpenAiKey(): Promise<string | null> {
    return loadEncryptedKey();
}

export async function getUserAiSettings(): Promise<UserAiSettings> {
    const key = await loadEncryptedKey();
    return {
        hasKey: Boolean(key),
        keyHint: key ? maskApiKey(key) : null,
        allowEnvFallback: Boolean(process.env.OPENAI_API_KEY),
    };
}

export async function saveUserOpenAiKey(apiKey: string): Promise<UserAiSettings> {
    const trimmed = apiKey.trim();
    if (!trimmed.startsWith('sk-')) {
        throw new Error('OpenAI API keys usually start with sk-');
    }
    const tenantId = requireTenant();
    await ensureUserAiTable();
    const enc = encryptSecret(trimmed);
    await db.query(
        `INSERT INTO user_ai_settings (id, openai_key_enc, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (id) DO UPDATE SET openai_key_enc = EXCLUDED.openai_key_enc, updated_at = NOW()`,
        [tenantId, enc],
    );
    invalidateKeyCache(tenantId);
    return getUserAiSettings();
}

export async function clearUserOpenAiKey(): Promise<UserAiSettings> {
    const tenantId = requireTenant();
    await ensureUserAiTable();
    await db.query(`UPDATE user_ai_settings SET openai_key_enc = NULL, updated_at = NOW() WHERE id = $1`, [tenantId]);
    invalidateKeyCache(tenantId);
    return getUserAiSettings();
}

export type ResolvedApiKey = {
    key: string | null;
    source: 'user' | 'env' | 'none';
};

/** User key first; server env key is dev/demo fallback only. */
export async function resolveOpenAiApiKey(): Promise<ResolvedApiKey> {
    const userKey = await getUserOpenAiKey();
    if (userKey) return { key: userKey, source: 'user' };
    if (process.env.OPENAI_API_KEY) return { key: process.env.OPENAI_API_KEY, source: 'env' };
    return { key: null, source: 'none' };
}
