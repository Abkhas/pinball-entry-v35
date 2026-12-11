// Real play, real screenshots. Starts a run, serves, plays a simple flipper bot and
// captures the four shots when the book actually reaches the required states.
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = await import('file:///C:/Users/handg/pinball-entry-v32/tools/node_modules/playwright/index.mjs');

mkdirSync('tmp', { recursive: true });
const URL = 'http://127.0.0.1:8123/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`ERR ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

const log = [];
let shotNo = 0;
async function shot(name) {
  await page.screenshot({ path: `tmp/${name}.png` });
  await page.screenshot({ path: `tmp/${name}.jpg`, type: 'jpeg', quality: 92 });
  shotNo += 1;
  log.push(`${name} @ ${new Date().toISOString()}`);
}

function pnlOf(lot, quotes) {
  const quote = quotes.find((q) => q.id === lot.market);
  return (quote.mid - lot.entry) * lot.side * 600000;
}

async function snap() {
  return page.evaluate(() => window.__openBook.snapshot());
}

await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(500);

const deadline = Date.now() + 480000;
const got = { cover: false, live: false, ledger: false, rules: false };
let lastServe = 0;
let lastPos = { x: 0, y: 0 };
let stuckFor = 0;
let started = false;
let reloads = 0;

// freeze the ledger the moment the book reads 4 fills, 1 reversed, 3 settled
async function bookLedger() {
  await page.keyboard.press('Tab');
  await page.waitForTimeout(240);
  const paused = await snap();
  if (paused.overlay !== 'ledger') return false;
  await shot('ledger');
  log.push(`ledger tally ${JSON.stringify(paused.tally)} net ${paused.realized.toFixed(0)} rows ${paused.history.length}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  return true;
}

// a lot this close to its take line may settle itself mid-stride, so wait it out
function safeToClose(state) {
  return !state.lots.some((lot) => {
    const quote = state.quotes.find((item) => item.id === lot.market);
    return (quote.mid - lot.entry) * lot.side >= 0.028;
  });
}

while (Date.now() < deadline && !(got.cover && got.live && got.ledger && got.rules)) {
  const s = await snap();

  if (s.phase === 'attract') {
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(120);
    continue;
  }

  if (s.phase === 'over') {
    reloads += 1;
    log.push(`game over reload ${reloads} tally ${JSON.stringify(s.tally)}`);
    if (reloads > 6) break;
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(400);
    await page.keyboard.press('Digit1');
    lastServe = 0;
    started = false;
    await page.waitForTimeout(200);
    continue;
  }

  if (!started) {
    started = true;
    log.push(`run start tally ${JSON.stringify(s.tally)}`);
  }

  // serve the ball with a full pull; retry if a launch is swallowed
  if (s.ballMode === 'lane' && Date.now() - lastServe > 1400) {
    lastServe = Date.now();
    await page.keyboard.down('Space');
    await page.waitForTimeout(840);
    await page.keyboard.up('Space');
    await page.waitForTimeout(60);
    continue;
  }
  if (s.ballMode !== 'lane') lastServe = 0;

  const losses = s.lots.map((lot) => pnlOf(lot, s.quotes));
  const worst = losses.length ? Math.min(...losses) : 0;

  // the ledger, only once the book really reads 4 fills, 1 reversed, 3 settled
  if (!got.ledger && s.tally.fills >= 4 && s.tally.reversed === 0 && s.lots.length >= 1) {
    await page.keyboard.press('KeyV');
    await page.waitForTimeout(60);
    continue;
  }
  if (!got.ledger && s.tally.fills >= 4 && s.tally.reversed >= 1) {
    if (s.tally.settled >= 3) {
      if (await bookLedger()) { got.ledger = true; continue; }
    } else if (s.tally.settled === 2 && s.lots.length >= 1 && safeToClose(s)) {
      await page.keyboard.press('KeyC');
      await page.waitForTimeout(60);
      continue;
    }
  }

  // rules card, with a live book behind it
  if (!got.rules && s.lots.length >= 1 && Math.abs(worst) >= 6000) {
    await page.keyboard.press('KeyH');
    await page.waitForTimeout(240);
    await shot('rules');
    got.rules = true;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(120);
    continue;
  }

  // the loss, legible before the drain: deep red, callout on, ball coming down
  if (!got.live && worst <= -40000 && s.ball.y > 480 && s.ballMode === 'free') {
    await shot('live');
    got.live = true;
    log.push(`live worst ${worst.toFixed(0)} lots ${s.lots.length} ball ${s.ballNumber}`);
    continue;
  }

  // the cover: a live book with a priced decision on the desk and the ball up the field
  // prefer a cover whose total still reads positive; near the deadline take the loss shot
  const coverScore = Date.now() > deadline - 120000 ? -Infinity : 0;
  if (!got.cover && s.lots.length >= 1 && s.tally.fills >= 2 && worst <= -14000 && s.score >= coverScore
      && s.ballMode === 'free' && s.ball.y > 150 && s.ball.y < 740) {
    await shot('cover');
    got.cover = true;
    log.push(`cover score ${s.score.toFixed(0)} lots ${s.lots.length} worst ${worst.toFixed(0)}`);
    continue;
  }

  // keep the left side open so targets fill instead of paying commission
  if (s.side === 0 && s.lots.length === 0) {
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(80);
    continue;
  }

  // flipper bot: both flippers when the ball is over the throat, one when it is wide
  const b = s.ball;
  if (s.ballMode === 'free' && b.vy > -80 && b.y > 742 && b.y < 878) {
    const keys = Math.abs(b.x - 300) < 96 ? ['ArrowLeft', 'ArrowRight'] : [b.x < 300 ? 'ArrowLeft' : 'ArrowRight'];
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(125);
    for (const key of keys) await page.keyboard.up(key);
  } else {
    if (Math.abs(b.x - lastPos.x) + Math.abs(b.y - lastPos.y) < 2) stuckFor += 130;
    else stuckFor = 0;
    if (stuckFor > 2600) {
      await page.keyboard.press('KeyN');
      stuckFor = 0;
    }
    await page.waitForTimeout(70);
  }
  lastPos = { x: b.x, y: b.y };
}

const final = await snap();
log.push(`final ${JSON.stringify(final.tally)} phase ${final.phase} shots ${shotNo}`);
writeFileSync('tmp/shots-log.json', JSON.stringify({ got, log, errors }, null, 2));
console.log(JSON.stringify({ got, errors, log }, null, 2));
await browser.close();
