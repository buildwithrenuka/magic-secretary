/**
 * Compare .env deploy secrets vs Cloudflare (names only, no values printed).
 * Run: node scripts/check-deploy-config.mjs
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const secretKeys = [
    'CORSAIR_KEK',
    'OPENAI_API_KEY',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'NEXT_PUBLIC_APP_URL',
    'GMAIL_PUBSUB_TOPIC',
    'CRON_SECRET',
    'ADMIN_SECRET',
    'TWILIO_ACCOUNT_SID',
    'TWILIO_AUTH_TOKEN',
    'TWILIO_FROM_NUMBER',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
];

const lines = readFileSync('.env', 'utf8').split(/\r?\n/);
const envPresent = new Set();
const formatIssues = [];

for (const line of lines) {
    if (/^\s*#/.test(line) || /^\s*$/.test(line)) continue;
    if (!/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.test(line)) {
        formatIssues.push(line.split('=')[0]?.trim() || line.slice(0, 40));
        continue;
    }
    const [, key, val] = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (secretKeys.includes(key) && val.trim()) envPresent.add(key);
}

const cfRaw = execSync('npx wrangler secret list', { encoding: 'utf8' });
const cfNames = new Set(JSON.parse(cfRaw).map((s) => s.name));

const wouldUpload = secretKeys.filter((k) => envPresent.has(k));
const missingInEnv = secretKeys.filter((k) => !envPresent.has(k));
const missingOnCf = wouldUpload.filter((k) => !cfNames.has(k));
const unexpectedOnCf = [...cfNames].filter((k) => !secretKeys.includes(k));

console.log('=== Deploy config check ===\n');
console.log('Wrangler: logged in (secret list succeeded)');
console.log(`Worker: magic-secretary (from wrangler.jsonc)`);
console.log(`\n.env would upload ${wouldUpload.length} secrets:`);
console.log(' ', wouldUpload.join(', ') || '(none)');

if (missingInEnv.length) {
    console.log(`\nMissing or empty in .env (optional unless you use that feature):`);
    console.log(' ', missingInEnv.join(', '));
}

if (missingOnCf.length) {
    console.log(`\nIn .env but NOT on Cloudflare yet:`);
    console.log(' ', missingOnCf.join(', '));
}

if (unexpectedOnCf.length) {
    console.log(`\nUnexpected secrets on Cloudflare (delete these):`);
    console.log(' ', unexpectedOnCf.join(', '));
}

if (formatIssues.length) {
    console.log(`\n.env lines with bad format (spaces around =?):`);
    console.log(' ', formatIssues.join(', '));
}

const oauthRedirect = process.env.NEXT_PUBLIC_APP_URL || '(set in .env)';
// read from file without logging full env
const urlLine = lines.find((l) => l.startsWith('NEXT_PUBLIC_APP_URL='));
const appUrl = urlLine?.slice('NEXT_PUBLIC_APP_URL='.length).trim() ?? '';
console.log(`\nOAuth redirect URI (from .env): ${appUrl}/api/connect/callback`);
console.log(`Google Console should list exactly that URI.`);

process.exit(unexpectedOnCf.length || formatIssues.length ? 1 : 0);
