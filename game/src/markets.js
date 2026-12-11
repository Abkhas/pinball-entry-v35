// The book: the tape that prices the table, every open lot, automatic take and flip
// lines, manual close and reverse, and the forced liquidation at the drain.
// Nothing here draws. Every credit that moves is exact and auditable.

import { BOOK, MARKETS, SEATS } from './config.js';

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function createBook() {
  return {
    t: 8,
    flow: 0,
    flowRate: 0,
    flowKick: 0,
    rebates: 0,
    lots: [],
    history: [],
    realized: 0,
    fills: 0,
    reverses: 0,
    settles: 0,
    nextId: 1,
    ball: 1,
    lastEvent: null,
    eventAt: 0,
    best: 0,
    /** Latest marks per market, refreshed every step so the HUD never disagrees. */
    marks: [1, 1, 1, 1],
  };
}

export function updateTape(table, book, dt) {
  book.t += dt;
  const t = book.t;
  const waveA = Math.sin(t * 0.085 + 1.4);
  const waveB = Math.sin(t * 0.031 + 4.2);
  const flow = 0.86 * waveA + 0.3 * waveB + book.flowKick;
  book.flowKick *= Math.exp(-dt * 0.9);
  const flowRate = 0.86 * 0.085 * Math.cos(t * 0.085 + 1.4) + 0.3 * 0.031 * Math.cos(t * 0.031 + 4.2);
  book.flow = flow;
  book.flowRate = flowRate;

  MARKETS.forEach((market, index) => {
    const quote = table.quotes[index];
    const wobble = market.wobble * Math.sin(t * 0.36 + market.phase);
    const fine = 0.016 * Math.sin(t * 0.21 + market.phase * 1.7);
    const target = 1 + market.beta * flow + wobble + fine + quote.impact;
    const previous = quote.mid;
    quote.mid = clamp(target, 0.56, 1.44);
    quote.impact *= Math.exp(-dt * 0.55);
    quote.velocity = quote.velocity * 0.9 + ((quote.mid - previous) / Math.max(dt, 0.0001)) * 0.1;
    book.marks[index] = quote.mid;
    quote.sparkTick += dt;
    if (quote.sparkTick > 0.08) {
      quote.sparkTick = 0;
      quote.spark.push(quote.mid);
      quote.spark.shift();
    }
  });
}

export function liveQuote(table, index) {
  const mid = table.quotes[index].mid;
  const velocity = table.quotes[index].velocity;
  const slip = clamp(BOOK.slipBase + Math.abs(velocity) * 0.3, BOOK.slipBase, BOOK.slipBase + BOOK.slipMax);
  return {
    mid,
    slip,
    ask: mid + BOOK.spread + slip,
    bid: mid - BOOK.spread - slip,
  };
}

function pushHistory(book, lot, exit, pnl, reason) {
  book.history.push({
    no: book.history.length + 1,
    market: lot.market,
    shot: MARKETS[lot.market].shot,
    side: lot.side,
    entry: lot.entry,
    exit,
    pnl,
    reason,
    ball: book.ball,
    at: book.t,
    generation: lot.generation,
  });
  if (book.history.length > 40) book.history.shift();
}

function openLot(book, marketIndex, side, entry, generation = 0) {
  const lot = {
    id: book.nextId,
    market: marketIndex,
    side,
    entry,
    generation,
    openedAt: book.t,
    takeLine: entry + side * BOOK.take,
    flipLine: entry - side * BOOK.flip,
  };
  book.nextId += 1;
  book.lots.push(lot);
  return lot;
}

export function bookValue(book, table) {
  let open = 0;
  for (const lot of book.lots) {
    open += (table.quotes[lot.market].mid - lot.entry) * lot.side * BOOK.notional;
  }
  return book.realized + open;
}

export function openValue(book, table) {
  let open = 0;
  for (const lot of book.lots) {
    open += (table.quotes[lot.market].mid - lot.entry) * lot.side * BOOK.notional;
  }
  return open;
}

export function exposureOf(book) {
  let value = 0;
  for (const lot of book.lots) value += lot.side * BOOK.lotExposure;
  return value;
}

export function aggregate(book, table) {
  const groups = new Map();
  for (const lot of book.lots) {
    const key = `${lot.market}:${lot.side}`;
    const mark = table.quotes[lot.market].mid;
    if (!groups.has(key)) {
      groups.set(key, {
        market: lot.market,
        side: lot.side,
        count: 0,
        entrySum: 0,
        mark,
        pnl: 0,
        flip: lot.flipLine,
        take: lot.takeLine,
        nearest: Infinity,
      });
    }
    const group = groups.get(key);
    group.count += 1;
    group.entrySum += lot.entry;
    group.pnl += (mark - lot.entry) * lot.side * BOOK.notional;
    group.flip = lot.flipLine;
    group.take = lot.takeLine;
    group.nearest = Math.min(group.nearest, Math.abs(mark - lot.flipLine));
  }
  return Array.from(groups.values()).map((group) => ({
    ...group,
    avgEntry: group.entrySum / group.count,
    mark: table.quotes[group.market].mid,
  }));
}

/** A target hit while on a side opens a lot; while flat it simply books commission. */
export function fill(table, book, marketIndex, side) {
  if (side === 0) {
    book.realized += BOOK.commission;
    book.lastEvent = { kind: 'commission', market: marketIndex, amount: BOOK.commission };
    book.eventAt = book.t;
    return book.lastEvent;
  }
  if (book.lots.length >= BOOK.maxLots) {
    book.lastEvent = { kind: 'full', market: marketIndex };
    book.eventAt = book.t;
    return book.lastEvent;
  }

  const quote = liveQuote(table, marketIndex);
  const entry = side > 0 ? quote.ask : quote.bid;
  const lot = openLot(book, marketIndex, side, entry, 0);
  const price = table.quotes[marketIndex];
  price.impact = clamp(price.impact + side * BOOK.impact, -0.1, 0.1);
  price.mid = clamp(price.mid + side * BOOK.impact, 0.56, 1.44);
  book.fills += 1;
  book.lastEvent = { kind: 'fill', lot, market: marketIndex, side, entry };
  book.eventAt = book.t;
  return book.lastEvent;
}

function settleLot(table, book, lot, exit, reason, fee = 0) {
  const pnl = (exit - lot.entry) * lot.side * BOOK.notional - fee;
  book.realized += pnl;
  pushHistory(book, lot, exit, pnl, reason);
  book.settles += 1;
  book.lots = book.lots.filter((item) => item.id !== lot.id);
  return pnl;
}

export function stepBook(table, book, dt) {
  for (const lot of [...book.lots]) {
    if (book.t - lot.openedAt < 0.25) continue;
    const mark = table.quotes[lot.market].mid;
    const move = (mark - lot.entry) * lot.side;

    if (move >= BOOK.take) {
      const exit = lot.entry + lot.side * BOOK.take;
      const pnl = settleLot(table, book, lot, exit, 'take');
      book.lastEvent = { kind: 'take', lot, pnl };
      book.eventAt = book.t;
      continue;
    }

    if (move <= -BOOK.flip && lot.generation < 3) {
      const exit = lot.entry - lot.side * BOOK.flip;
      const pnl = settleLot(table, book, lot, exit, 'reverse');
      book.reverses += 1;
      const flipped = openLot(book, lot.market, -lot.side, exit, lot.generation + 1);
      book.lastEvent = { kind: 'reverse', lot: flipped, pnl };
      book.eventAt = book.t;
    }
  }
}

export function closeLot(table, book) {
  if (book.lots.length === 0) return null;
  const lot = book.lots[0];
  const exit = table.quotes[lot.market].mid;
  const pnl = settleLot(table, book, lot, exit, 'close', BOOK.closeFee * BOOK.notional);
  book.lastEvent = { kind: 'close', lot, pnl };
  book.eventAt = book.t;
  return pnl;
}

export function reverseLot(table, book) {
  if (book.lots.length === 0) return null;
  const lot = book.lots[0];
  const exit = table.quotes[lot.market].mid;
  const pnl = settleLot(table, book, lot, exit, 'reverse-manual', BOOK.reverseFee * BOOK.notional);
  book.reverses += 1;
  openLot(book, lot.market, -lot.side, exit, lot.generation + 1);
  book.lastEvent = { kind: 'reverse-manual', lot, pnl };
  book.eventAt = book.t;
  return pnl;
}

/** Forced liquidation: every lot exits at the worst print, plus the drain fee. */
export function liquidateAll(table, book) {
  const lines = [];
  for (const lot of [...book.lots]) {
    const worst = table.quotes[lot.market].mid - lot.side * BOOK.drainSlip;
    const pnl = settleLot(table, book, lot, worst, 'drain', BOOK.drainFee * BOOK.notional);
    lines.push({ ...book.history[book.history.length - 1], pnl, exit: worst });
  }
  book.lastEvent = { kind: 'drain', count: lines.length };
  book.eventAt = book.t;
  return lines;
}

export function addRebate(book, amount) {
  book.realized += amount;
  book.rebates += amount;
}

export function rankFor(score) {
  const value = Math.max(0, score);
  let rank = SEATS.length;
  for (let i = 0; i < SEATS.length; i += 1) {
    if (value >= SEATS[i]) {
      rank = i + 1;
      break;
    }
  }
  return rank;
}

export function summary(book) {
  return {
    fills: book.fills,
    reversed: book.reverses,
    settled: book.settles,
    net: book.realized,
    open: book.lots.length,
    value: book.realized,
  };
}
