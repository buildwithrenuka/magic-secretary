import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const SALT = 'magic-secretary-user-secrets';

// scryptSync is intentionally CPU-expensive. The KEK and SALT are constant, so the
// derived key never changes — memoize it per isolate to avoid recomputing on every
// encrypt/decrypt (doing so per call exhausts the Workers CPU budget → error 1102).
let cachedKey: Buffer | null = null;
let cachedKek: string | null = null;

function deriveKey(): Buffer {
    const kek = process.env.CORSAIR_KEK;
    if (!kek) {
        throw new Error('CORSAIR_KEK is required to store your API key securely.');
    }
    if (cachedKey && cachedKek === kek) {
        return cachedKey;
    }
    cachedKey = scryptSync(kek, SALT, 32);
    cachedKek = kek;
    return cachedKey;
}

export function encryptSecret(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', deriveKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(stored: string): string {
    const parts = stored.split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') {
        throw new Error('Invalid encrypted secret format');
    }
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const data = Buffer.from(parts[3], 'base64');
    const decipher = createDecipheriv('aes-256-gcm', deriveKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function maskApiKey(key: string): string {
    if (key.length <= 11) return '••••••••';
    return `${key.slice(0, 7)}…${key.slice(-4)}`;
}
