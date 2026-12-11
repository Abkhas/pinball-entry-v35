// One job: run the night. Hands the ball to physics, turns hits into fills, keeps the
// clock, drains the book, rotates balls, and exposes a read-only snapshot so the
// screenshot harness can wait for honest moments instead of staging them.

import { BALLS, BOOK, BEST_KEY, MARKETS, STEP } from './config.js';
import { createTable, resetTable } from './table.js';
import { createBall, placeOnPlunger, launchBall, armFlipper, stepWorld, startRide } from './physics.js';
import {
  createBook, updateTape, liveQuote, fill, stepBook, closeLot, reverseLot,
  liquidateAll, bookValue, openValue, exposureOf, addRebate, rankFor, aggregate,
} from './markets.js';
import { signed, price } from './format.js';

const SIDE_NAME = { 1: 'LONG', '-1': 'SHORT', 0: 'FLAT' };

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch (error) {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.round(value)));
  } catch (error) {
    // A locked-down browser still plays; it just forgets the season.
  }
}

export function createGame(input) {
  const table = createTable();
  const ball = createBall();
  const book = createBook();

  const state = {
    phase: 'attract',
    overlay: null,
    ballNumber: 1,
    side: 1,
    charge: 0,
    launched: false,
    settleTimer: 0,
    settleLines: [],
    score: 0,
    best: readBest(),
    shake: 0,
    flashDrain: 0,
    tilted: 0,
    nudgeTimes: [],
    stuck: 0,
    track: [],
    trackT: 0,
    toast: null,
    toastUntil: 0,
    floats: [],
    bumperCool: [0, 0, 0],
    bumperFlash: [0, 0, 0],
    slingCool: [0, 0],
    slingFlash: [0, 0],
    fillFlash: 0,
    dropReset: 0,
    lastFill: { market: 0, at: -10, side: 1 },
    tiltFlash: 0,
    clock: 0,
    prevLaunch: false,
  };

  function setToast(text, tone = 'gold', seconds = 2.6) {
    state.toast = { text, tone };
    state.toastUntil = state.clock + seconds;
  }

  function startRun() {
    resetTable(table);
    book.lots = [];
    book.history = [];
    book.realized = 0;
    book.fills = 0;
    book.reverses = 0;
    book.settles = 0;
    book.rebates = 0;
    book.flowKick = 0;
    book.nextId = 1;
    book.ball = 1;
    state.ballNumber = 1;
    state.phase = 'play';
    state.overlay = null;
    state.side = 1;
    state.settleLines = [];
    state.launched = false;
    state.track = [];
    state.trackT = 0;
    state.stuck = 0;
    state.score = 0;
    state.charge = 0;
    state.floats = [];
    placeOnPlunger(ball);
    setToast('DESK OPEN · HOLD SPACE TO PULL THE PLUNGER · W/S SETS THE SIDE', 'gold', 3.4);
  }

  function featuredMarket() {
    if (book.lots.length === 0) return 0;
    const counts = [0, 0, 0, 0];
    for (const lot of book.lots) counts[lot.market] += 1;
    let best = 0;
    for (let i = 1; i < counts.length; i += 1) {
      if (counts[i] > counts[best]) best = i;
    }
    return best;
  }

  function hitMarket(index) {
    const side = state.side;
    const result = fill(table, book, index, side);
    state.lastFill = { market: index, at: state.clock, side };
    if (result.kind === 'fill') {
      const lot = result.lot;
      const entry = price(lot.entry);
      setToast(
        `${MARKETS[index].name} FILLED ${SIDE_NAME[side]} ${entry} · TAKE ${price(lot.takeLine)} / FLIP ${price(lot.flipLine)}`,
        'gold',
        2.4,
      );
    } else if (result.kind === 'commission') {
      state.floats.push({ x: table.insertSpots[MARKETS[index].id].x, y: table.insertSpots[MARKETS[index].id].y, text: '+2,500', tone: 'green', life: 1.2, max: 1.2 });
    } else if (result.kind === 'full') {
      setToast('BOOK FULL · SIX LOTS MAX · CLOSE OR REVERSE WITH C / V', 'red', 2.2);
    }
  }

  function serviceBall() {
    placeOnPlunger(ball);
    state.charge = 0;
    state.launched = false;
    state.track = [];
    state.trackT = 0;
    state.stuck = 0;
    state.phase = 'play';
    state.side = 1;
  }

  function finishBall() {
    const lines = liquidateAll(table, book);
    state.settleLines = lines;
    state.phase = 'settle';
    state.settleTimer = 3.1;
    state.flashDrain = 1;
    state.shake = 14;
    ball.mode = 'gone';
    ball.trail.length = 0;
    state.toast = null;
    if (state.score > state.best) {
      state.best = state.score;
      writeBest(state.best);
    }
  }

  function afterSettle() {
    if (state.ballNumber >= BALLS) {
      state.phase = 'over';
      state.overlay = null;
      if (state.score > state.best) {
        state.best = state.score;
        writeBest(state.best);
      }
      return;
    }
    state.ballNumber += 1;
    book.ball = state.ballNumber;
    serviceBall();
    setToast(`BALL ${state.ballNumber} OF ${BALLS} · HOLD SPACE TO SERVE`, 'gold', 3);
  }

  function processEvents(events) {
    for (const event of events) {
      if (event.type === 'bumper') {
        if (state.bumperCool[event.index] > 0) continue;
        state.bumperCool[event.index] = 0.1;
        state.bumperFlash[event.index] = 1;
        book.flowKick = clamp(book.flowKick + 0.055, -0.4, 0.4);
        addRebate(book, 1000);
        const bumper = table.bumpers[event.index];
        state.floats.push({ x: bumper.x, y: bumper.y, text: '+1,000', tone: 'green', life: 0.9, max: 0.9 });
        state.shake = Math.max(state.shake, 2.5);
      } else if (event.type === 'sling') {
        if (state.slingCool[event.index] > 0) continue;
        state.slingCool[event.index] = 0.14;
        state.slingFlash[event.index] = 1;
        book.flowKick = clamp(book.flowKick - 0.05, -0.4, 0.4);
        state.shake = Math.max(state.shake, 3);
      } else if (event.type === 'drop') {
        table.dropBank.resetIn = 2.8;
        book.flowKick = clamp(book.flowKick + 0.04, -0.4, 0.4);
        state.fillFlash = 1;
        hitMarket(3);
      } else if (event.type === 'drain') {
        if (state.phase === 'play') finishBall();
      }
    }
  }

  function checkCaptures() {
    if (ball.mode !== 'free') return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 240) return;

    for (let i = 0; i < table.ramps.length; i += 1) {
      const ramp = table.ramps[i];
      if (ramp.cooldown > 0) continue;
      const distance = Math.hypot(ball.x - ramp.gate.x, ball.y - ramp.gate.y);
      if (distance < ramp.gate.r && ball.vy < -40) {
        ramp.cooldown = 1.4;
        startRide(ball, ramp.path, ramp.speed, ramp.release, ramp.id);
        hitMarket(i);
        return;
      }
    }

    const orbit = table.orbit;
    if (orbit.cooldown > 0) return;
    if (ball.y < 200 && Math.hypot(ball.x - orbit.zone.x, ball.y - orbit.zone.y) < orbit.zone.r) {
      orbit.cooldown = 3.2;
      const start = [ball.x, ball.y];
      startRide(ball, [start, ...orbit.path.slice(1)], 700, orbit.release, orbit.id);
      hitMarket(2);
    }
  }

  function nudge() {
    if (state.phase !== 'play' || ball.mode !== 'free') return;
    state.nudgeTimes.push(state.clock);
    state.nudgeTimes = state.nudgeTimes.filter((time) => state.clock - time < 4);
    ball.vx += (Math.random() - 0.5) * 180;
    ball.vy -= 90;
    state.shake = 9;
    if (state.nudgeTimes.length >= 3) {
      state.tilted = 2.6;
      state.tiltFlash = 1;
      state.nudgeTimes = [];
      setToast('TILT · THE DESK LOCKS THE FLIPPERS', 'red', 2.6);
    }
  }

  function handleTaps(taps) {
    for (const tap of taps) {
      if (tap === 'long') state.side = 1;
      if (tap === 'short') state.side = -1;
      if (tap === 'flat') state.side = 0;
      if (tap === 'close' && state.phase === 'play') {
        const pnl = closeLot(table, book);
        if (pnl !== null) setToast(`CLOSED AT THE MARK · ${signed(pnl)} AFTER 6,000`, pnl >= 0 ? 'green' : 'red', 2.4);
      }
      if (tap === 'reverse' && state.phase === 'play') {
        const pnl = reverseLot(table, book);
        if (pnl !== null) setToast(`REVERSED AT THE MARK · ${signed(pnl)} AFTER 12,000 · OTHER SIDE OPEN`, pnl >= 0 ? 'green' : 'red', 2.6);
      }
      if (tap === 'nudge') nudge();
      if (tap === 'rules') {
        state.overlay = state.overlay === 'rules' ? null : 'rules';
      } else if (tap === 'ledger') {
        state.overlay = state.overlay === 'ledger' ? null : 'ledger';
      } else if (tap === 'dismiss') {
        state.overlay = null;
      } else if (tap === 'restart') {
        if (state.phase === 'over') startRun();
      }
    }
  }

  function update(dt) {
    state.clock += dt;

    const taps = input.take();
    if (state.phase === 'attract' && (taps.includes('long') || taps.includes('short') || taps.includes('flat'))) {
      startRun();
    }
    handleTaps(taps);

    if (state.overlay === 'rules' || state.overlay === 'ledger') {
      table.flippers.forEach((flipper) => armFlipper(flipper, false));
      return;
    }

    updateTape(table, book, dt);

    if (state.phase === 'attract') {
      state.score = 0;
      return;
    }

    if (state.phase === 'over') return;

    if (state.phase === 'settle') {
      state.settleTimer -= dt;
      state.shake = Math.max(0, state.shake - dt * 10);
      if (state.settleTimer <= 0) afterSettle();
      return;
    }

    // play
    if (state.tilted > 0) state.tilted = Math.max(0, state.tilted - dt);
    state.bumperCool = state.bumperCool.map((value) => Math.max(0, value - dt));
    state.bumperFlash = state.bumperFlash.map((value) => Math.max(0, value - dt * 3.4));
    state.slingCool = state.slingCool.map((value) => Math.max(0, value - dt));
    state.slingFlash = state.slingFlash.map((value) => Math.max(0, value - dt * 4));
    state.fillFlash = Math.max(0, state.fillFlash - dt * 2);
    table.ramps.forEach((ramp) => { ramp.cooldown = Math.max(0, ramp.cooldown - dt); });
    table.orbit.cooldown = Math.max(0, table.orbit.cooldown - dt);

    const launchHeld = input.launch();
    if (ball.mode === 'lane' && state.launched === false) {
      if (launchHeld) {
        state.charge = clamp(state.charge + dt / 0.9, 0, 1);
      } else if (state.prevLaunch && state.charge > 0.04) {
        launchBall(ball, state.charge);
        state.launched = true;
        state.charge = 0;
        state.shake = 4;
        setToast('SERVED', 'gold', 0.8);
      }
    }
    state.prevLaunch = launchHeld;

    const flippersOn = state.tilted <= 0;
    armFlipper(table.flippers[0], flippersOn && input.left());
    armFlipper(table.flippers[1], flippersOn && input.right());

    if (ball.mode === 'free' && ball.x > 524 && ball.y > 826 && ball.vy > -60) {
      ball.mode = 'lane';
      ball.vx = 0;
      ball.vy = 0;
      state.launched = false;
      state.charge = 0;
      state.track = [];
      state.trackT = 0;
    }

    const events = stepWorld(table, ball, STEP, { paused: false });
    processEvents(events);
    checkCaptures();

    if (ball.mode === 'free') {
      // orbit watchdog: sample the ball every 0.45s and keep the last seven. A ball
      // whose whole history sits inside one 70px pocket is trapped in a corner (the
      // corner between the lane wall and the apron will hold a frictionless ball
      // forever), so kick it back out toward the middle of the field.
      state.trackT = (state.trackT || 0) + dt;
      if (state.trackT > 0.45) {
        state.trackT = 0;
        state.track.push({ x: ball.x, y: ball.y });
        if (state.track.length > 7) state.track.shift();
        if (state.track.length === 7) {
          let spread = 0;
          for (const a of state.track) {
            for (const b of state.track) spread = Math.max(spread, Math.hypot(a.x - b.x, a.y - b.y));
          }
          if (spread < 70) {
            ball.vx = (ball.x < 300 ? 1 : -1) * 330;
            ball.vy = -370;
            state.track.length = 0;
            state.shake = 7;
          }
        }
      }
    }

    if (table.dropBank.resetIn > 0) {
      table.dropBank.resetIn -= dt;
      if (table.dropBank.resetIn <= 0) {
        table.dropBank.items.forEach((item) => { item.up = true; });
        book.flowKick = clamp(book.flowKick + 0.12, -0.4, 0.4);
      }
    }

    stepBook(table, book, dt);

    state.score = bookValue(book, table);
    if (state.score > state.best) state.best = state.score;

    state.shake = Math.max(0, state.shake - dt * 14);
    state.flashDrain = Math.max(0, state.flashDrain - dt * 0.7);
    state.tiltFlash = Math.max(0, state.tiltFlash - dt * 0.8);
    state.floats = state.floats.filter((float) => {
      float.life -= dt;
      float.y -= dt * 26;
      return float.life > 0;
    });
  }

  function snapshot() {
    return {
      phase: state.phase,
      overlay: state.overlay,
      ballNumber: state.ballNumber,
      side: state.side,
      exposure: exposureOf(book),
      score: state.score,
      realized: book.realized,
      openPnl: openValue(book, table),
      best: state.best,
      charge: state.charge,
      ballMode: ball.mode,
      ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy },
      lots: book.lots.map((lot) => ({
        market: MARKETS[lot.market].id,
        side: lot.side,
        entry: lot.entry,
        take: lot.takeLine,
        flip: lot.flipLine,
      })),
      quotes: table.quotes.map((quote, index) => ({
        id: MARKETS[index].id,
        mid: quote.mid,
        longEntry: liveQuote(table, index).ask,
        shortEntry: liveQuote(table, index).bid,
      })),
      history: book.history.slice(-10).map((row) => ({
        market: row.market, side: row.side, entry: row.entry, exit: row.exit, pnl: row.pnl, reason: row.reason,
      })),
      lastFill: state.lastFill,
      tally: { fills: book.fills, reversed: book.reverses, settled: book.settles },
      featured: featuredMarket(),
      rank: rankFor(state.score),
      marks: book.marks.slice(),
    };
  }

  return {
    table,
    ball,
    book,
    state,
    update,
    startRun,
    snapshot,
    aggregate: () => aggregate(book, table),
    get score() { return bookValue(book, table); },
    get exposure() { return exposureOf(book); },
    get featured() { return featuredMarket(); },
  };
}
