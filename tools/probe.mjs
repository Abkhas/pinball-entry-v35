import { mkdirSync } from 'node:fs';
const { chromium } = await import('file:///C:/Users/handg/pinball-entry-v32/tools/node_modules/playwright/index.mjs');

mkdirSync('tmp', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`ERR ${error.message}\n${error.stack || ''}`));
page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') errors.push(`${message.type()} ${message.text()}`);
});

await page.goto('http://127.0.0.1:8123/', { waitUntil: 'load' });
await page.waitForTimeout(600);
console.log('probe?', await page.evaluate(() => Boolean(window.__openBook)));
await page.screenshot({ path: 'tmp/attract.png' });

await page.keyboard.press('Digit1');
await page.waitForTimeout(300);
console.log('attract exit', JSON.stringify(await page.evaluate(() => window.__openBook?.snapshot().phase)));

await page.keyboard.down('Space');
await page.waitForTimeout(1100);
await page.keyboard.up('Space');
for (let i = 0; i < 14; i += 1) {
  await page.waitForTimeout(300);
  console.log('t' + i, JSON.stringify(await page.evaluate(() => {
    const s = window.__openBook?.snapshot();
    return s && { phase: s.phase, mode: s.ballMode, x: s.ball.x | 0, y: s.ball.y | 0, score: s.score, lots: s.lots.length };
  })));
}
await page.screenshot({ path: 'tmp/play.png' });

for (let i = 0; i < 10; i += 1) {
  const key = i % 2 ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(key);
  await page.waitForTimeout(110);
  await page.keyboard.up(key);
  await page.waitForTimeout(120);
}
await page.waitForTimeout(600);
await page.screenshot({ path: 'tmp/play2.png' });
console.log('later', JSON.stringify(await page.evaluate(() => {
  const s = window.__openBook?.snapshot();
  return s && { phase: s.phase, score: s.score, exposure: s.exposure, lots: s.lots.length, hist: s.history.length, quotes: s.quotes.map((q) => q.mid) };
})));
console.log('errors', JSON.stringify(errors, null, 2));
await browser.close();
