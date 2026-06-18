// Drives the real Google login flow on the deployed app and reports whether the
// inbox + calendar load afterwards. Run: node scripts/login-check.mjs
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'pw-out');
mkdirSync(OUT, { recursive: true });

const BASE = 'https://magicsecretary.online';
const EMAIL = process.env.PW_EMAIL ?? 'renuka.khirwadkarr@gmail.com';
const PASSWORD = process.env.PW_PASSWORD ?? 'Aug@19942025@02';

const shot = async (page, name) => {
    try {
        await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true });
        console.log(`  📸 ${name}.png`);
    } catch (e) {
        console.log(`  (screenshot ${name} failed: ${e.message})`);
    }
};

const log = (...a) => console.log(...a);

async function maybeClick(page, selectors, { timeout = 4000 } = {}) {
    for (const sel of selectors) {
        try {
            const el = page.locator(sel).first();
            await el.waitFor({ state: 'visible', timeout });
            await el.click();
            return sel;
        } catch {
            /* try next */
        }
    }
    return null;
}

async function fillFirst(page, selectors, value, timeout = 20000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        for (const sel of selectors) {
            const el = page.locator(sel).first();
            if (await el.isVisible().catch(() => false)) {
                await el.fill(value);
                return sel;
            }
        }
        await page.waitForTimeout(400);
    }
    throw new Error(`none of these inputs appeared: ${selectors.join(', ')}`);
}

async function googleLogin(page) {
    log('\n[Google] entering email…');
    await fillFirst(page, ['#identifierId', 'input[type="email"]', 'input[name="identifier"]'], EMAIL);
    await shot(page, '02-email');
    await maybeClick(page, ['#identifierNext button', '#identifierNext', 'button:has-text("Next")']);

    log('[Google] entering password…');
    await page.waitForTimeout(2000);
    await fillFirst(
        page,
        ['input[type="password"]', 'input[name="Passwd"]', '#password input'],
        PASSWORD,
        25000,
    );
    await shot(page, '03-password');
    await maybeClick(page, ['#passwordNext button', '#passwordNext', 'button:has-text("Next")']);
    await page.waitForTimeout(5000);
    await shot(page, '04-after-password');
}

async function handleConsent(page, tag) {
    // Google may show: account chooser, "Continue", scope checkboxes + "Continue"/"Allow".
    await page.waitForTimeout(2500);
    // Account chooser (if it shows the account tile instead of going straight through)
    await maybeClick(page, [`div[data-identifier="${EMAIL}"]`, `div:has-text("${EMAIL}")`], { timeout: 3000 });
    // "Select all" scopes, then continue/allow
    await maybeClick(page, ['input[type="checkbox"][aria-label*="Select all"]'], { timeout: 3000 });
    await shot(page, `${tag}-consent`);
    const clicked = await maybeClick(page, [
        'button:has-text("Continue")',
        'button:has-text("Allow")',
        'button:has-text("Allow access")',
        '#submit_approve_access button',
        'button[type="submit"]',
    ], { timeout: 8000 });
    log(`[Google] consent (${tag}) clicked: ${clicked ?? 'none'}`);
    await page.waitForTimeout(3000);
}

(async () => {
    const browser = await chromium.launch({
        headless: false,
        slowMo: 120,
        args: ['--disable-blink-features=AutomationControlled', '--start-maximized'],
    });
    const context = await browser.newContext({
        viewport: null,
        userAgent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();

    const consoleErrors = [];
    const failedResponses = [];
    const apiResponses = [];

    page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
        const url = res.url();
        const status = res.status();
        if (url.includes('magicsecretary.online/api/')) {
            apiResponses.push({ url: url.replace(BASE, ''), status });
        }
        if (status >= 400 && url.includes('magicsecretary.online')) {
            failedResponses.push({ url: url.replace(BASE, ''), status });
        }
    });

    try {
        log(`\n=== Login check for ${EMAIL} ===`);
        log('[1] opening /api/connect/gmail …');
        await page.goto(`${BASE}/api/connect/gmail`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(2500);
        await shot(page, '01-landing');
        log(`    current URL: ${page.url()}`);

        if (page.url().includes('accounts.google.com')) {
            await googleLogin(page);
            await handleConsent(page, '05-gmail');

            // After Gmail consent the app bounces to /api/connect/googlecalendar → 2nd consent.
            for (let i = 0; i < 3; i++) {
                if (page.url().includes('accounts.google.com')) {
                    await handleConsent(page, `06-cal-${i}`);
                } else {
                    break;
                }
            }
        } else {
            log('    (not redirected to Google — maybe already authorised)');
        }

        // Wait for the app to settle.
        log('\n[2] waiting for /app …');
        try {
            await page.waitForURL('**/app**', { timeout: 30000 });
        } catch {
            log(`    did not reach /app, current URL: ${page.url()}`);
        }
        log(`    current URL: ${page.url()}`);
        await page.waitForTimeout(3000);
        await shot(page, '07-app-initial');

        // Give the inbox + calendar API calls time to resolve (they can take ~10s).
        log('\n[3] waiting up to 30s for inbox + calendar API calls …');
        await page.waitForTimeout(30000);
        await shot(page, '08-app-after-wait');

        // Heuristic: does the page show email rows / calendar events / error text?
        const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 4000));

        log('\n========== RESULT ==========');
        log(`Final URL: ${page.url()}`);
        log(`\nAPI responses observed (${apiResponses.length}):`);
        for (const r of apiResponses) log(`  ${r.status}  ${r.url}`);
        log(`\nFailed responses (status>=400): ${failedResponses.length}`);
        for (const r of failedResponses) log(`  ${r.status}  ${r.url}`);
        log(`\nConsole errors: ${consoleErrors.length}`);
        for (const e of consoleErrors.slice(0, 20)) log(`  - ${e}`);
        log('\n--- visible text (first 1500 chars) ---');
        log(bodyText.slice(0, 1500));
        log('============================\n');
    } catch (err) {
        log('\n❌ Script error:', err.message);
        await shot(page, 'ERROR');
    } finally {
        log('Leaving browser open 15s for inspection…');
        await page.waitForTimeout(15000);
        await browser.close();
    }
})();
