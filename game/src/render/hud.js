// One job: the desk around the table. Two slim side columns (the decision on the left,
// the book on the right) and a single top line that puts the rule, the number and the
// loss in one read. The table keeps the middle of the frame; the panels never take it.

import { BOOK, MARKETS, PALETTE, RIVAL, SEATS, FONT } from '../config.js';
import { exposure as exposureLabel, price, signed, credits } from '../format.js';
import { rule, roundRect, sparkline, type } from './draw.js';

const MUTED = 'rgba(147, 168, 159, 0.9)';
const GOLD = 'rgba(210, 171, 94, 0.9)';
const DIM_GOLD = 'rgba(210, 171, 94, 0.45)';
const MONO = FONT.mono;

// the frame's margins: two 140 px columns, the table's 732 px between them
const LEFT = { plate: 2, width: 132, x: 10, right: 130 };
const RIGHT = { plate: 890, width: 132, x: 896, right: 1016 };

function plate(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 2);
  const glass = ctx.createLinearGradient(0, y, 0, y + h);
  glass.addColorStop(0, 'rgba(10, 20, 17, 0.72)');
  glass.addColorStop(1, 'rgba(4, 11, 9, 0.66)');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 171, 94, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function caption(ctx, text, x, y, options = {}) {
  type(ctx, text, x, y, {
    size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.4, weight: '600', ...options,
  });
}

function divider(ctx, x, y, w) {
  rule(ctx, x, y, x + w, y, 'rgba(210, 171, 94, 0.2)', 1);
}

/** A centred line built from coloured parts, so the loss can sit red on the same row. */
function richLine(ctx, parts, cx, y, options = {}) {
  const { size = 12, family = MONO, weight = '700', spacing = 0.6 } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const widths = parts.map((part) => ctx.measureText(part[0]).width);
  const total = widths.reduce((sum, width) => sum + width, 0);
  let x = cx - total / 2;
  parts.forEach((part, index) => {
    ctx.fillStyle = part[1];
    ctx.fillText(part[0], x, y);
    x += widths[index];
  });
  ctx.restore();
  return total;
}

function drawTop(ctx, game) {
  type(ctx, 'OPEN BOOK', 12, 26, {
    size: 15, family: FONT.serif, weight: '700', color: PALETTE.brassLight, spacing: 3.2,
  });
  type(ctx, 'THE ODD LOT EXCHANGE  ·  TABLE 07', 12, 37, {
    size: 6, family: MONO, color: DIM_GOLD, spacing: 1.5,
  });

  type(ctx, '960 Hz FIXED STEP  ·  4 PRICED MARKETS  ·  2 RAMPS  ·  3 DROP TARGETS  ·  3 BUMPERS', 512, 20, {
    size: 8, family: MONO, color: 'rgba(236, 200, 122, 0.95)', align: 'center', spacing: 1.3, weight: '600',
  });
  type(ctx, `BALL ${game.state.ballNumber} OF 3  ·  SCORE = REALIZED + OPEN P&L  ·  HOLD THE BOOK`, 512, 31, {
    size: 6.4, family: MONO, color: MUTED, align: 'center', spacing: 1.3,
  });

  type(ctx, 'TO BEAT', 1016, 16, {
    size: 6.5, family: MONO, color: MUTED, align: 'right', spacing: 1.8,
  });
  type(ctx, `${RIVAL.name} ${credits(RIVAL.score)}`, 1016, 30, {
    size: 10.5, family: MONO, weight: '700', color: PALETTE.red, align: 'right',
  });
  type(ctx, `RANK ${RIVAL.rank} OF ${RIVAL.field}`, 1016, 41, {
    size: 6.2, family: MONO, color: 'rgba(228, 97, 76, 0.8)', align: 'right', spacing: 1.3,
  });

  drawBanner(ctx, game);
}

/** The cover's single line: the decision, its number and its loss, side by side. */
function drawBanner(ctx, game) {
  const groups = game.aggregate();
  const group = groups.length > 0 ? groups.slice().sort((a, b) => b.count - a.count)[0] : null;
  const featured = MARKETS[group ? group.market : game.featured];
  const quote = game.table.quotes[group ? group.market : game.featured];
  const mark = group ? group.mark : quote.mid;
  const lots = group ? group.count : 0;
  const side = group ? group.side : 0;

  ctx.save();
  roundRect(ctx, 150, 42, 724, 28, 3);
  const strip = ctx.createLinearGradient(150, 42, 874, 42);
  strip.addColorStop(0, 'rgba(214, 172, 92, 0.14)');
  strip.addColorStop(0.5, 'rgba(12, 22, 18, 0.82)');
  strip.addColorStop(1, 'rgba(214, 172, 92, 0.14)');
  ctx.fillStyle = strip;
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 171, 94, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = side > 0 ? PALETTE.green : side < 0 ? PALETTE.red : PALETTE.brassLight;
  ctx.fillRect(150, 42, 3, 28);
  ctx.restore();

  const flip = -BOOK.flip * BOOK.notional * Math.max(1, lots);
  const drain = -(BOOK.drainSlip + BOOK.drainFee) * BOOK.notional * Math.max(1, lots);
  const parts = group
    ? [
        [group.side > 0 ? 'HOLD LONG ' : 'HOLD SHORT ', group.side > 0 ? PALETTE.green : PALETTE.red],
        [`${featured.id} ${price(mark)}`, PALETTE.text],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`TAKE ${signed(BOOK.take * BOOK.notional * lots)}`, PALETTE.green],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`FLIP ${signed(flip)}`, PALETTE.red],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`DRAIN ${signed(drain)}`, 'rgba(240, 108, 86, 0.95)'],
      ]
    : [
        ['FLAT AT THE OPEN ', PALETTE.brassLight],
        [`${featured.id} ${price(mark)}`, PALETTE.text],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`TAKE ${signed(BOOK.take * BOOK.notional)}`, PALETTE.green],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`FLIP ${signed(-BOOK.flip * BOOK.notional)}`, PALETTE.red],
        ['  ·  ', 'rgba(147,168,159,0.6)'],
        [`DRAIN ${signed(-(BOOK.drainSlip + BOOK.drainFee) * BOOK.notional)}`, 'rgba(240, 108, 86, 0.95)'],
      ];
  richLine(ctx, parts, 512, 62, { size: 12.5, spacing: 0.4 });
}

function drawDecision(ctx, game) {
  const groups = game.aggregate();
  const open = groups.length > 0;
  const group = open ? groups.slice().sort((a, b) => b.count - a.count)[0] : null;
  const featuredIndex = group ? group.market : game.featured;
  const featured = MARKETS[featuredIndex];
  const quote = game.table.quotes[featuredIndex];
  const mark = group ? group.mark : quote.mid;
  const up = group ? group.pnl >= 0 : true;

  caption(ctx, open ? 'OPEN DECISION' : 'THE DESK IS FLAT', LEFT.x, 92);
  type(ctx, `${open ? (group.side > 0 ? 'LONG' : 'SHORT') : 'NO'} ${featured.id}`, LEFT.x, 110, {
    size: 12.5, family: FONT.serif, weight: '700',
    color: open ? (group.side > 0 ? PALETTE.green : PALETTE.red) : PALETTE.text,
  });
  type(ctx, price(mark), LEFT.right, 110, {
    size: 13.5, family: MONO, weight: '700', color: open ? (up ? PALETTE.green : PALETTE.red) : PALETTE.text, align: 'right',
  });

  const lots = group ? group.count : 0;
  type(ctx, open ? `IF IT FLIPS ${signed(-BOOK.flip * BOOK.notional * lots)}` : 'NO POSITION · NO LOSS', LEFT.x, 126, {
    size: 9, family: MONO, weight: '700', color: open ? PALETTE.red : 'rgba(147,168,159,0.7)',
  });
  if (open) {
    type(ctx, `IF IT DRAINS ${signed(-(BOOK.drainSlip + BOOK.drainFee) * BOOK.notional * lots)}`, LEFT.x, 137, {
      size: 7.2, family: MONO, color: 'rgba(240, 108, 86, 0.95)',
    });
  }
  divider(ctx, LEFT.x, 144, 126);

  type(ctx, open
    ? `FILL ${price(group.avgEntry)} · OPEN ${signed(group.pnl)}`
    : 'NEXT TARGET FILLS AT THE PRINT', LEFT.x, 155, {
    size: 6.2, family: MONO, color: open ? (up ? PALETTE.green : 'rgba(228, 97, 76, 0.9)') : MUTED, spacing: 0.3,
  });

  const optionTop = 165;
  const rows = [
    { key: '1', name: 'LONG', sub: `TAKE +30,000`, sub2: 'FLIP −60,000', value: price(quote.mid + BOOK.spread + BOOK.slipBase), side: 1 },
    { key: '2', name: 'SHORT', sub: 'TAKE +30,000', sub2: 'FLIP −60,000', value: price(quote.mid - BOOK.spread - BOOK.slipBase), side: -1 },
    { key: '3', name: 'FLAT', sub: 'NO POSITION', sub2: 'NO LOSS', value: '+2,500', safe: true },
  ];

  rows.forEach((row, index) => {
    const y = optionTop + index * 50;
    const active = game.state.side === (row.side || 0);
    ctx.save();
    roundRect(ctx, LEFT.x - 4, y, 134, 44, 2);
    ctx.fillStyle = active ? 'rgba(210, 171, 94, 0.16)' : 'rgba(6, 16, 14, 0.55)';
    ctx.fill();
    ctx.strokeStyle = active ? 'rgba(210, 171, 94, 0.7)' : 'rgba(210, 171, 94, 0.22)';
    ctx.lineWidth = active ? 1.4 : 1;
    ctx.stroke();
    if (active) {
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(LEFT.x - 4, y, 2.5, 44);
    }
    ctx.restore();

    ctx.save();
    roundRect(ctx, LEFT.x + 2, y + 12, 19, 19, 3);
    ctx.fillStyle = active ? '#f0d79a' : '#2f3a33';
    ctx.fill();
    ctx.strokeStyle = active ? '#7d5f2c' : 'rgba(210,171,94,0.45)';
    ctx.stroke();
    ctx.restore();
    type(ctx, row.key, LEFT.x + 11.5, y + 21.5, {
      size: 10, family: MONO, weight: '700', color: active ? '#241d10' : PALETTE.brassLight, align: 'center', baseline: 'middle',
    });

    type(ctx, row.name, LEFT.x + 27, y + 20, {
      size: 10, family: MONO, weight: '700', color: active ? PALETTE.brassLight : PALETTE.text, spacing: 1,
    });
    type(ctx, row.value, LEFT.right, y + 21, {
      size: row.safe ? 9 : 10, family: MONO, weight: '700',
      color: row.safe ? PALETTE.green : PALETTE.text, align: 'right',
    });
    type(ctx, row.sub, LEFT.x + 27, y + 33, {
      size: 6.3, family: MONO, color: 'rgba(67,215,140,0.85)',
    });
    type(ctx, row.sub2, LEFT.right, y + 33, {
      size: 6.3, family: MONO, color: row.safe ? 'rgba(67,215,140,0.85)' : 'rgba(228,97,76,0.85)', align: 'right',
    });
    if (row.safe) {
      type(ctx, 'SAFE', LEFT.x + 27, y + 41, {
        size: 5.6, family: MONO, weight: '700', color: PALETTE.green, spacing: 1.2,
      });
    }
  });

  const printsY = 320;
  caption(ctx, 'THE FOUR PRINTS', LEFT.x, printsY);
  MARKETS.forEach((market, index) => {
    const y = printsY + 14 + index * 16;
    ctx.beginPath();
    ctx.arc(LEFT.x + 2, y - 2.5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = market.tint;
    ctx.fill();
    type(ctx, market.shot, LEFT.x + 9, y, { size: 6.3, family: MONO, color: 'rgba(170,190,180,0.9)' });
    type(ctx, `${market.id} ${price(game.table.quotes[index].mid)}`, LEFT.right, y, {
      size: 7, family: MONO, weight: '600',
      color: game.table.quotes[index].velocity >= 0 ? PALETTE.green : PALETTE.red, align: 'right',
    });
  });

  const keysY = printsY + 86;
  divider(ctx, LEFT.x, keysY, 126);
  caption(ctx, 'KEYS', LEFT.x, keysY + 12);
  const keys = [
    ['← →', 'FLIPPERS'],
    ['SPACE', 'PULL · SERVE'],
    ['1 2 3', 'LONG · SHORT · FLAT'],
    ['C · V', 'CLOSE · REVERSE'],
    ['H · TAB', 'RULES · LEDGER'],
  ];
  keys.forEach((pair, index) => {
    const y = keysY + 25 + index * 12;
    type(ctx, pair[0], LEFT.x, y, { size: 7, family: MONO, weight: '700', color: 'rgba(210,171,94,0.85)' });
    type(ctx, pair[1], LEFT.x + 40, y, { size: 6.5, family: MONO, color: 'rgba(160,180,172,0.8)' });
  });

  const seatsY = keysY + 96;
  divider(ctx, LEFT.x, seatsY, 126);
  caption(ctx, 'THE SEATS', LEFT.x, seatsY + 12);
  const rank = game.rank;
  for (let i = 0; i < 12; i += 1) {
    const x = LEFT.x + (i % 6) * 21;
    const y = seatsY + 24 + ((i / 6) | 0) * 12;
    if (rank <= 12 && i + 1 === rank) {
      ctx.fillStyle = 'rgba(255, 196, 92, 0.95)';
      ctx.fillRect(x, y, 15, 7);
      ctx.strokeStyle = 'rgba(255, 226, 150, 0.7)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x - 1.5, y - 1.5, 18, 10);
    } else {
      ctx.fillStyle = 'rgba(126, 156, 146, 0.3)';
      ctx.fillRect(x, y, 15, 5);
    }
  }
  type(ctx, rank > 12 ? 'YOU SIT BELOW ALL 12' : rank <= 3 ? `YOU SIT ${rank} OF 12 — IN THE MONEY` : `YOU SIT ${rank} OF 12`, LEFT.x, seatsY + 58, {
    size: 6.4, family: MONO, weight: '600',
    color: rank <= 3 ? PALETTE.brassLight : 'rgba(176, 196, 188, 0.8)',
  });
}

function drawBook(ctx, game) {
  const score = game.score;
  const exposure = game.exposure;
  const groups = game.aggregate().slice().sort((a, b) => a.pnl - b.pnl);
  const quote = game.table.quotes;

  type(ctx, 'THE BOOK', RIGHT.x, 90, {
    size: 7, family: MONO, weight: '700', color: GOLD, spacing: 2,
  });
  type(ctx, `BALL ${game.state.ballNumber} / 3`, RIGHT.right, 90, {
    size: 6.5, family: MONO, color: MUTED, align: 'right', spacing: 0.8,
  });
  type(ctx, 'OPEN BOOK P&L', RIGHT.x, 102, { size: 6.3, family: MONO, color: DIM_GOLD, spacing: 1.3 });
  type(ctx, signed(score), RIGHT.right, 126, {
    size: 20, family: MONO, weight: '700',
    color: score > 0 ? PALETTE.green : score < 0 ? PALETTE.red : PALETTE.text, align: 'right',
  });

  const cleared = SEATS.filter((seat) => score > seat).length;
  const rank = Math.max(1, SEATS.length - cleared);
  const next = SEATS.slice().reverse().find((seat) => seat > score);
  type(ctx, `RANK ${rank} OF ${RIVAL.field} · ${next ? `NEXT ${credits(next)}` : 'TOP'}`, RIGHT.x, 142, {
    size: 6.6, family: MONO, color: PALETTE.text, spacing: 0.3,
  });
  const barX = RIGHT.x + 2;
  const barW = RIGHT.right - barX;
  const barY = 148;
  ctx.fillStyle = 'rgba(210,171,94,0.14)';
  ctx.fillRect(barX, barY, barW, 3);
  ctx.fillStyle = score >= 0 ? 'rgba(67,215,140,0.8)' : 'rgba(228,97,76,0.8)';
  ctx.fillRect(barX, barY, Math.max(0, Math.min(1, score / SEATS[0])) * barW, 3);
  SEATS.forEach((seat) => {
    const x = barX + Math.max(0, Math.min(1, seat / SEATS[0])) * barW;
    ctx.fillStyle = 'rgba(5, 13, 12, 0.85)';
    ctx.fillRect(x, barY - 1, 1, 5);
  });

  divider(ctx, RIGHT.x, 160, 126);

  type(ctx, 'EXPOSURE', RIGHT.x, 174, { size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.5 });
  type(ctx, exposureLabel(exposure), RIGHT.right, 176, {
    size: 14, family: MONO, weight: '700',
    color: exposure > 0 ? PALETTE.green : exposure < 0 ? PALETTE.red : MUTED, align: 'right',
  });
  type(ctx, '0.2 PER LOT · MAX 6', RIGHT.x, 186, { size: 5.8, family: MONO, color: 'rgba(147,168,159,0.65)' });
  for (let i = 0; i < BOOK.maxLots; i += 1) {
    const x = RIGHT.x + i * 19;
    ctx.save();
    roundRect(ctx, x, 192, 16, 5, 1);
    ctx.fillStyle = i < game.book.lots.length ? (exposure >= 0 ? 'rgba(67,215,140,0.85)' : 'rgba(228,97,76,0.85)') : 'rgba(210,171,94,0.16)';
    ctx.fill();
    ctx.restore();
  }

  divider(ctx, RIGHT.x, 206, 126);
  type(ctx, 'OPEN LOTS', RIGHT.x, 218, { size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.5 });
  type(ctx, `${game.book.lots.length} OF ${BOOK.maxLots}`, RIGHT.right, 218, {
    size: 6.5, family: MONO, color: MUTED, align: 'right',
  });

  if (groups.length === 0) {
    type(ctx, 'FLAT · NO POSITION', RIGHT.x, 238, { size: 7.5, family: MONO, color: 'rgba(160,180,172,0.7)', spacing: 0.4 });
    type(ctx, 'PRESS 1 2 3 TO PICK A SIDE', RIGHT.x, 249, { size: 6, family: MONO, color: 'rgba(147,168,159,0.5)' });
  } else {
    groups.slice(0, 3).forEach((group, index) => {
      const y = 236 + index * 27;
      const market = MARKETS[group.market];
      type(ctx, `${group.side > 0 ? 'L' : 'S'} ${market.id} ×${group.count}`, RIGHT.x, y, {
        size: 8, family: MONO, weight: '700', color: group.side > 0 ? PALETTE.green : PALETTE.red, spacing: 0.4,
      });
      type(ctx, signed(group.pnl), RIGHT.right, y, {
        size: 9, family: MONO, weight: '700', color: group.pnl >= 0 ? PALETTE.green : PALETTE.red, align: 'right',
      });
      type(ctx, `TAKE ${price(group.take)} / FLIP ${price(group.flip)}`, RIGHT.x, y + 10, {
        size: 6, family: MONO, color: 'rgba(147,168,159,0.75)',
      });
    });
    if (groups.length > 3) {
      type(ctx, `+${groups.length - 3} MORE`, RIGHT.right, 236 + 3 * 27, {
        size: 6, family: MONO, color: MUTED, align: 'right',
      });
    }
  }

  divider(ctx, RIGHT.x, 322, 126);
  type(ctx, 'THE TAPE', RIGHT.x, 334, { size: 6.5, family: MONO, color: GOLD, spacing: 1.8 });
  type(ctx, 'BID / ASK', RIGHT.right, 334, { size: 6, family: MONO, color: MUTED, align: 'right', spacing: 0.6 });

  MARKETS.forEach((market, index) => {
    const y = 350 + index * 23;
    const mark = quote[index];
    const slip = BOOK.slipBase;
    const bid = mark.mid - BOOK.spread - slip;
    const ask = mark.mid + BOOK.spread + slip;
    ctx.beginPath();
    ctx.arc(RIGHT.x + 2, y - 2.5, 2, 0, Math.PI * 2);
    ctx.fillStyle = market.tint;
    ctx.fill();
    type(ctx, market.id, RIGHT.x + 9, y, { size: 6.4, family: MONO, color: PALETTE.text, spacing: 0.4 });
    sparkline(ctx, RIGHT.x + 36, y - 9, 28, 10, mark.spark.slice(-14), market.tint, false);
    type(ctx, price(bid), RIGHT.right - 38, y, { size: 7.5, family: MONO, color: 'rgba(67,215,140,0.95)', align: 'right' });
    type(ctx, price(ask), RIGHT.right, y, { size: 7.5, family: MONO, color: 'rgba(228,97,76,0.95)', align: 'right' });
  });

  divider(ctx, RIGHT.x, 444, 126);
  type(ctx, 'THE CONTRACT', RIGHT.x, 456, { size: 6.3, family: MONO, color: DIM_GOLD, spacing: 1.5 });
  const lines = [
    '1 LOT = 600,000 · 0.2 EXPO',
    'TAKE +30,000 · FLIP −60,000',
    'CLOSE 6,000 · REVERSE 12,000',
    'DRAIN 24,000 · FLAT +2,500',
    'WORST PRINT ∓0.03 PER LOT',
  ];
  lines.forEach((line, index) => {
    type(ctx, line, RIGHT.x, 470 + index * 11, { size: 6.2, family: MONO, color: 'rgba(160,180,172,0.85)' });
  });

  divider(ctx, RIGHT.x, 528, 126);
  type(ctx, 'C  CLOSE AT THE MARK', RIGHT.x, 542, { size: 6.8, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'V  REVERSE', RIGHT.x, 555, { size: 6.8, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'H  RULES  ·  TAB  LEDGER', RIGHT.x, 568, { size: 6.8, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'THE DRAIN IS THE LIQUIDATION', RIGHT.right, 584, {
    size: 5.8, family: MONO, color: 'rgba(228,97,76,0.7)', align: 'right', spacing: 0.6,
  });
}

function drawToast(ctx, game) {
  const toast = game.state.toast;
  if (!toast) return;
  if (game.state.clock > game.state.toastUntil) {
    game.state.toast = null;
    return;
  }
  const alpha = Math.min(1, (game.state.toastUntil - game.state.clock) / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = 602;
  roundRect(ctx, 264, y, 496, 20, 2);
  ctx.fillStyle = 'rgba(6, 12, 10, 0.9)';
  ctx.fill();
  ctx.strokeStyle = toast.tone === 'red' ? 'rgba(228,97,76,0.7)' : toast.tone === 'green' ? 'rgba(67,215,140,0.7)' : 'rgba(210,171,94,0.7)';
  ctx.stroke();
  ctx.restore();
  type(ctx, toast.text, 512, y + 13, {
    size: 7.5, family: MONO, weight: '600',
    color: toast.tone === 'red' ? 'rgba(255,180,165,0.98)' : toast.tone === 'green' ? 'rgba(150,245,195,0.98)' : 'rgba(242, 219, 160, 0.98)',
    align: 'center', alpha,
  });
}

function drawTilt(ctx, game) {
  if (game.state.tilted <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(228, 40, 30, ${0.08 + 0.06 * Math.sin(game.state.clock * 12)})`;
  ctx.fillRect(0, 0, 1024, 640);
  ctx.restore();
  type(ctx, 'TILT', 512, 340, {
    size: 40, family: FONT.serif, weight: '700', color: 'rgba(255, 190, 175, 0.9)', align: 'center', spacing: 8,
  });
}

export function drawHud(ctx, view, game) {
  void view;
  plate(ctx, LEFT.plate, 80, LEFT.width, 520);
  plate(ctx, RIGHT.plate, 80, RIGHT.width, 520);
  drawTop(ctx, game);
  drawDecision(ctx, game);
  drawBook(ctx, game);
  drawToast(ctx, game);
  drawTilt(ctx, game);
}
