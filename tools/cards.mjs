import { mkdirSync } from 'node:fs';
const { chromium } = await import('file:///C:/Users/handg/pinball-entry-v32/tools/node_modules/playwright/index.mjs');
mkdirSync('tmp', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`ERR ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto('http://127.0.0.1:8123/', { waitUntil: 'load' });
await page.waitForTimeout(400);
await page.keyboard.press('Digit1');
await page.waitForTimeout(300);

await page.keyboard.press('KeyH');
await page.waitForTimeout(300);
await page.screenshot({ path: 'tmp/rules.png' });
await page.keyboard.press('Escape');

await page.keyboard.press('Tab');
await page.waitForTimeout(300);
await page.screenshot({ path: 'tmp/ledger.png' });
await page.keyboard.press('Escape');

console.log('errors', errors);
await browser.close();
