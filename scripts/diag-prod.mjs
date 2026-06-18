import { chromium } from 'playwright';

const url = process.argv[2] ?? 'https://magicsecretary.online/app';
const browser = await chromium.launch();
const page = await browser.newPage();

const consoleMsgs = [];
const pageErrors = [];
const failedReqs = [];

page.on('console', (m) => consoleMsgs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => pageErrors.push(e.stack || e.message));
page.on('requestfailed', (r) => failedReqs.push(`${r.method()} ${r.url()} -> ${r.failure()?.errorText}`));
page.on('response', (r) => {
    if (r.status() >= 400) failedReqs.push(`HTTP ${r.status()} ${r.url()}`);
});

// Pre-seed localStorage to force LIVE (non-demo) mode before the app loads
await page.addInitScript(() => {
    try {
        localStorage.setItem('magic-secretary-demo-mode', '0');
        localStorage.setItem('magic-secretary-persona', 'all');
    } catch {}
});

await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => pageErrors.push('goto: ' + e.message));
await page.waitForTimeout(6000);

const emailNodes = await page.locator('[data-email-id], [data-testid="email-row"], li, article').count().catch(() => -1);
const bodyText = (await page.locator('body').innerText().catch(() => '')).slice(0, 600);

await page.screenshot({ path: 'scripts/prod-app-live.png', fullPage: true }).catch(() => {});

console.log('=== PAGE ERRORS ===');
console.log(pageErrors.join('\n') || '(none)');
console.log('\n=== FAILED REQUESTS / HTTP>=400 ===');
console.log(failedReqs.join('\n') || '(none)');
console.log('\n=== CONSOLE (last 40) ===');
console.log(consoleMsgs.slice(-40).join('\n') || '(none)');
console.log('\n=== BODY TEXT (first 600) ===');
console.log(bodyText);

await browser.close();
