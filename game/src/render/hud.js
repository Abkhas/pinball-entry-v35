// One job: the desk around the table. Left panel is the decision, right panel is the
// book, the top strip is the contract spec. Everything reads the live game; the same
// panel that sells the shot also prints the loss.

import { BOOK, MARKETS, PALETTE, RIVAL, SEATS, FONT } from '../config.js';
import { exposure as exposureLabel, price, signed, credits } from '../format.js';
import { rule, roundRect, sparkline, type } from './draw.js';

const MUTED = 'rgba(147, 168, 159, 0.9)';
const GOLD = 'rgba(210, 171, 94, 0.9)';
const DIM_GOLD = 'rgba(210, 171, 94, 0.45)';
const MONO = FONT.mono;

function plate(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 2);
  ctx.fillStyle = 'rgba(4, 11, 10, 0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 171, 94, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function caption(ctx, text, x, y, options = {}) {
  type(ctx, text, x, y, {
    size: 7, family: MONO, color: DIM_GOLD, spacing: 1.6, weight: '600', ...options,
  });
}

function divider(ctx, x, y, w) {
  rule(ctx, x, y, x + w, y, 'rgba(210, 171, 94, 0.18)', 1);
}

function drawTop(ctx, game) {
  type(ctx, 'OPEN BOOK', 18, 26, {
    size: 16, family: FONT.serif, weight: '700', color: PALETTE.brassLight, spacing: 3.4,
  });
  type(ctx, 'THE ODD LOT EXCHANGE  ·  TABLE 07', 18, 39, {
    size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.6,
  });

  type(ctx, '960 Hz FIXED STEP  ·  4 PRICED MARKETS  ·  2 RAMPS  ·  3 DROP TARGETS  ·  3 BUMPERS', 512, 24, {
    size: 9, family: MONO, color: GOLD, align: 'center', spacing: 1.5, weight: '600',
  });
  type(ctx, `BALL ${game.state.ballNumber} OF 3  ·  SCORE = REALIZED + OPEN P&L  ·  HOLD THE BOOK`, 512, 39, {
    size: 7, family: MONO, color: MUTED, align: 'center', spacing: 1.4,
  });

  type(ctx, 'TO BEAT', 1006, 17, {
    size: 6.5, family: MONO, color: MUTED, align: 'right', spacing: 1.8,
  });
  type(ctx, `${RIVAL.name} ${credits(RIVAL.score)}`, 1006, 31, {
    size: 11, family: MONO, weight: '700', color: PALETTE.red, align: 'right',
  });
  type(ctx, `RANK ${RIVAL.rank} OF ${RIVAL.field}`, 1006, 42, {
    size: 6.5, family: MONO, color: 'rgba(228, 97, 76, 0.75)', align: 'right', spacing: 1.4,
  });
}

function drawDecision(ctx, game) {
  const groups = game.aggregate();
  const open = groups.length > 0;
  const group = open ? groups.slice().sort((a, b) => b.count - a.count)[0] : null;
  const featuredIndex = group ? group.market : game.featured;
  const featured = MARKETS[featuredIndex];
  const quote = game.table.quotes[featuredIndex];
  const entry = group ? group.avgEntry : quote.mid;
  const mark = group ? group.mark : quote.mid;
  const up = group ? group.pnl >= 0 : true;

  caption(ctx, open ? 'OPEN DECISION' : 'THE DESK IS FLAT', 18, 86);
  type(ctx, `${open ? (group.side > 0 ? 'LONG' : 'SHORT') : 'NO'} ${featured.id}`, 18, 106, {
    size: 15, family: FONT.serif, weight: '700',
    color: open ? (group.side > 0 ? PALETTE.green : PALETTE.red) : PALETTE.text,
  });
  type(ctx, price(mark), 246, 106, {
    size: 18, family: MONO, weight: '700', color: open ? (up ? PALETTE.green : PALETTE.red) : PALETTE.text, align: 'right',
  });
  const lots = group ? group.count : 0;
  type(ctx, open ? `IF IT FLIPS  ${signed(-BOOK.flip * BOOK.notional * lots)}` : 'NO POSITION · NO LOSS', 18, 123, {
    size: 10.5, family: MONO, weight: '700', color: open ? PALETTE.red : 'rgba(147,168,159,0.7)',
  });
  if (open) {
    type(ctx, `IF IT DRAINS ${signed(-(BOOK.drainSlip * BOOK.notional + BOOK.drainFee * BOOK.notional) * lots)}`, 246, 123, {
      size: 7, family: MONO, color: 'rgba(228, 97, 76, 0.7)', align: 'right',
    });
  }
  divider(ctx, 18, 133, 228);

  type(ctx, open
    ? `FILL ${price(entry)}  ·  ${lots} LOT${lots === 1 ? '' : 'S'}  ·  OPEN ${signed(group.pnl)}`
    : 'THE NEXT TARGET FILLS YOU AT THE LIVE PRINT', 18, 146, {
    size: 6.5, family: MONO, color: open ? (up ? PALETTE.green : 'rgba(228, 97, 76, 0.9)') : MUTED, spacing: 0.8,
  });

  const optionTop = 156;
  const rows = [
    { key: '1', name: 'LONG', sub: `TAKE +30,000  ·  FLIP −60,000`, value: price(quote.mid + BOOK.spread + BOOK.slipBase), side: 1 },
    { key: '2', name: 'SHORT', sub: `TAKE +30,000  ·  FLIP −60,000`, value: price(quote.mid - BOOK.spread - BOOK.slipBase), side: -1 },
    { key: '3', name: 'FLAT', sub: 'NO POSITION  ·  NO LOSS', value: '+2,500', safe: true },
  ];

  rows.forEach((row, index) => {
    const y = optionTop + index * 50;
    const active = game.state.side === (row.side || 0);
    ctx.save();
    roundRect(ctx, 16, y, 232, 44, 2);
    ctx.fillStyle = active ? 'rgba(210, 171, 94, 0.13)' : 'rgba(6, 16, 14, 0.6)';
    ctx.fill();
    ctx.strokeStyle = active ? 'rgba(210, 171, 94, 0.65)' : 'rgba(210, 171, 94, 0.2)';
    ctx.lineWidth = active ? 1.4 : 1;
    ctx.stroke();
    if (active) {
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(16, y, 2.5, 44);
    }
    ctx.restore();

    ctx.save();
    roundRect(ctx, 24, y + 10, 22, 22, 3);
    ctx.fillStyle = active ? '#f0d79a' : '#2a352f';
    ctx.fill();
    ctx.strokeStyle = active ? '#7d5f2c' : 'rgba(210,171,94,0.4)';
    ctx.stroke();
    ctx.restore();
    type(ctx, row.key, 35, y + 22, {
      size: 11, family: MONO, weight: '700', color: active ? '#241d10' : PALETTE.brassLight, align: 'center', baseline: 'middle',
    });

    type(ctx, row.name, 54, y + 19, {
      size: 11.5, family: MONO, weight: '700', color: active ? PALETTE.brassLight : PALETTE.text, spacing: 1.2,
    });
    type(ctx, row.sub, 54, y + 33, {
      size: 7, family: MONO, color: row.safe ? 'rgba(67,215,140,0.8)' : 'rgba(228,97,76,0.8)',
    });
    type(ctx, row.value, 240, y + 21, {
      size: row.safe ? 10 : 11, family: MONO, weight: '700',
      color: row.safe ? PALETTE.green : PALETTE.text, align: 'right',
    });
    if (row.safe) {
      type(ctx, 'SAFE', 240, y + 34, {
        size: 6.5, family: MONO, weight: '700', color: PALETTE.green, align: 'right', spacing: 1.4,
      });
    }
  });

  const rivalY = 318;
  caption(ctx, 'TO BEAT', 18, rivalY);
  type(ctx, `${RIVAL.name}`, 18, rivalY + 17, {
    size: 11, family: FONT.serif, weight: '700', color: PALETTE.text, spacing: 1.4,
  });
  type(ctx, credits(RIVAL.score), 246, rivalY + 17, {
    size: 12, family: MONO, weight: '700', color: PALETTE.red, align: 'right',
  });
  type(ctx, `RANK ${RIVAL.rank} OF ${RIVAL.field}  ·  ${SEATS.filter((seat) => game.score > seat).length} SEATS CLEARED`, 18, rivalY + 29, {
    size: 6.5, family: MONO, color: 'rgba(228, 97, 76, 0.7)', spacing: 0.6,
  });
  divider(ctx, 18, rivalY + 38, 228);

  const printsY = rivalY + 48;
  caption(ctx, 'THE FOUR PRINTS', 18, printsY);
  MARKETS.forEach((market, index) => {
    const y = printsY + 14 + index * 17;
    ctx.beginPath();
    ctx.arc(21, y - 2.5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = market.tint;
    ctx.fill();
    type(ctx, market.shot, 29, y, { size: 7.5, family: MONO, color: 'rgba(147,168,159,0.85)', spacing: 0.6 });
    type(ctx, `${market.id} ${price(game.table.quotes[index].mid)}`, 246, y, {
      size: 8.5, family: MONO, weight: '600',
      color: game.table.quotes[index].velocity >= 0 ? PALETTE.green : PALETTE.red, align: 'right',
    });
  });
  divider(ctx, 18, printsY + 86, 228);

  caption(ctx, 'KEYS', 18, printsY + 98);
  const keys = [
    ['← →', 'FLIPPERS'],
    ['SPACE', 'PULL · SERVE'],
    ['1 2 3', 'LONG · SHORT · FLAT'],
    ['C', 'CLOSE · 6,000'],
    ['V', 'REVERSE · 12,000'],
    ['H · TAB', 'RULES · LEDGER'],
  ];
  keys.forEach((pair, index) => {
    const y = printsY + 112 + index * 13;
    type(ctx, pair[0], 18, y, { size: 7.5, family: MONO, weight: '700', color: 'rgba(210,171,94,0.8)' });
    type(ctx, pair[1], 70, y, { size: 7, family: MONO, color: 'rgba(147,168,159,0.75)', spacing: 0.6 });
  });
}

function drawBook(ctx, game) {
  const score = game.score;
  const exposure = game.exposure;
  const groups = game.aggregate().slice().sort((a, b) => a.pnl - b.pnl);
  const quote = game.table.quotes;

  type(ctx, 'THE BOOK', 780, 86, {
    size: 7, family: MONO, weight: '700', color: GOLD, spacing: 2,
  });
  type(ctx, `BALL ${game.state.ballNumber} / 3`, 1006, 86, {
    size: 7, family: MONO, color: MUTED, align: 'right', spacing: 1,
  });
  type(ctx, 'OPEN BOOK P&L', 780, 98, { size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.4 });
  type(ctx, signed(score), 1006, 124, {
    size: 27, family: MONO, weight: '700',
    color: score > 0 ? PALETTE.green : score < 0 ? PALETTE.red : PALETTE.text, align: 'right',
  });

  const cleared = SEATS.filter((seat) => score > seat).length;
  const rank = Math.max(1, SEATS.length - cleared);
  type(ctx, `RANK ${rank} OF ${RIVAL.field}`, 780, 140, { size: 7.5, family: MONO, color: PALETTE.text, spacing: 1 });
  const next = SEATS.slice().reverse().find((seat) => seat > score);
  type(ctx, next ? `NEXT ${credits(next)}` : 'TOP OF THE BOOK', 1006, 140, {
    size: 7, family: MONO, color: MUTED, align: 'right',
  });
  const barX = 780;
  const barW = 226;
  const barY = 147;
  ctx.fillStyle = 'rgba(210,171,94,0.12)';
  ctx.fillRect(barX, barY, barW, 3);
  ctx.fillStyle = score >= 0 ? 'rgba(67,215,140,0.7)' : 'rgba(228,97,76,0.7)';
  ctx.fillRect(barX, barY, Math.max(0, Math.min(1, score / SEATS[0])) * barW, 3);
  SEATS.forEach((seat) => {
    const x = barX + Math.max(0, Math.min(1, seat / SEATS[0])) * barW;
    ctx.fillStyle = 'rgba(5, 13, 12, 0.8)';
    ctx.fillRect(x, barY - 1, 1, 5);
  });

  divider(ctx, 780, 160, 226);

  type(ctx, 'EXPOSURE', 780, 174, { size: 7, family: MONO, color: DIM_GOLD, spacing: 1.6 });
  type(ctx, exposureLabel(exposure), 1006, 176, {
    size: 19, family: MONO, weight: '700',
    color: exposure > 0 ? PALETTE.green : exposure < 0 ? PALETTE.red : MUTED, align: 'right',
  });
  type(ctx, '0.2 PER LOT · MAX 6', 780, 185, { size: 6, family: MONO, color: 'rgba(147,168,159,0.6)' });
  for (let i = 0; i < BOOK.maxLots; i += 1) {
    const x = 780 + i * 19;
    ctx.save();
    roundRect(ctx, x, 192, 16, 5, 1);
    ctx.fillStyle = i < game.book.lots.length ? (exposure >= 0 ? 'rgba(67,215,140,0.8)' : 'rgba(228,97,76,0.8)') : 'rgba(210,171,94,0.14)';
    ctx.fill();
    ctx.restore();
  }

  divider(ctx, 780, 206, 226);
  type(ctx, 'OPEN LOTS', 780, 218, { size: 7, family: MONO, color: DIM_GOLD, spacing: 1.6 });
  type(ctx, `${game.book.lots.length} OF ${BOOK.maxLots}`, 1006, 218, {
    size: 7, family: MONO, color: MUTED, align: 'right',
  });

  if (groups.length === 0) {
    type(ctx, 'FLAT · NO POSITION', 780, 238, { size: 8, family: MONO, color: 'rgba(147,168,159,0.6)', spacing: 0.6 });
    type(ctx, 'PRESS 1 2 3 TO PICK A SIDE', 780, 250, { size: 6.5, family: MONO, color: 'rgba(147,168,159,0.45)' });
  } else {
    groups.slice(0, 3).forEach((group, index) => {
      const y = 232 + index * 29;
      const market = MARKETS[group.market];
      type(ctx, `${group.side > 0 ? 'L' : 'S'}  ${market.id} ×${group.count}`, 780, y, {
        size: 8.5, family: MONO, weight: '700', color: group.side > 0 ? PALETTE.green : PALETTE.red, spacing: 0.8,
      });
      type(ctx, signed(group.pnl), 1006, y, {
        size: 10, family: MONO, weight: '700', color: group.pnl >= 0 ? PALETTE.green : PALETTE.red, align: 'right',
      });
      type(ctx, `TAKE ${price(group.take)} / FLIP ${price(group.flip)}`, 780, y + 10, {
        size: 6.5, family: MONO, color: 'rgba(147,168,159,0.7)',
      });
    });
    if (groups.length > 3) {
      type(ctx, `+${groups.length - 3} MORE GROUPS`, 1006, 232 + 3 * 29, {
        size: 6.5, family: MONO, color: MUTED, align: 'right',
      });
    }
  }

  divider(ctx, 780, 324, 226);
  type(ctx, 'THE TAPE', 780, 336, { size: 7, family: MONO, color: GOLD, spacing: 2 });
  type(ctx, 'BID / ASK', 1006, 336, { size: 6.5, family: MONO, color: MUTED, align: 'right', spacing: 1 });

  MARKETS.forEach((market, index) => {
    const y = 352 + index * 25;
    const mark = quote[index];
    const slip = BOOK.slipBase;
    const bid = mark.mid - BOOK.spread - slip;
    const ask = mark.mid + BOOK.spread + slip;
    ctx.beginPath();
    ctx.arc(782, y - 2.5, 2, 0, Math.PI * 2);
    ctx.fillStyle = market.tint;
    ctx.fill();
    type(ctx, market.id, 789, y, { size: 7, family: MONO, color: PALETTE.text, spacing: 0.8 });
    sparkline(ctx, 842, y - 9, 36, 10, mark.spark.slice(-14), market.tint, false);
    type(ctx, price(bid), 936, y, { size: 8.5, family: MONO, color: 'rgba(67,215,140,0.9)', align: 'right' });
    type(ctx, price(ask), 1006, y, { size: 8.5, family: MONO, color: 'rgba(228,97,76,0.9)', align: 'right' });
    const delta = mark.velocity >= 0 ? '▲' : '▼';
    type(ctx, delta, 812, y, {
      size: 6, family: MONO, color: mark.velocity >= 0 ? 'rgba(67,215,140,0.8)' : 'rgba(228,97,76,0.8)',
    });
  });

  divider(ctx, 780, 458, 226);
  type(ctx, 'THE CONTRACT', 780, 470, { size: 6.5, family: MONO, color: DIM_GOLD, spacing: 1.6 });
  const lines = [
    '1 LOT = 600,000 NOTIONAL · 0.2 EXPOSURE',
    'TAKE +0.05 → +30,000  ·  FLIP −0.10 → −60,000',
    'CLOSE 6,000  ·  REVERSE 12,000  ·  DRAIN 6,000',
    'WORST PRINT ∓0.03  ·  FLAT +2,500',
  ];
  lines.forEach((line, index) => {
    type(ctx, line, 780, 484 + index * 11, { size: 6.5, family: MONO, color: 'rgba(147,168,159,0.8)' });
  });

  divider(ctx, 780, 526, 226);
  type(ctx, 'C  CLOSE AT THE MARK', 780, 540, { size: 7.5, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'V  REVERSE · OTHER SIDE OPENS', 780, 553, { size: 7.5, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'H  RULES   ·   TAB  LEDGER', 780, 566, { size: 7.5, family: MONO, color: PALETTE.brassLight });
  type(ctx, 'THE DRAIN IS THE LIQUIDATION', 1006, 582, {
    size: 6, family: MONO, color: 'rgba(228,97,76,0.6)', align: 'right', spacing: 1,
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
  const y = 606;
  roundRect(ctx, 264, y, 496, 18, 2);
  ctx.fillStyle = 'rgba(3, 9, 8, 0.86)';
  ctx.fill();
  ctx.strokeStyle = toast.tone === 'red' ? 'rgba(228,97,76,0.6)' : toast.tone === 'green' ? 'rgba(67,215,140,0.6)' : 'rgba(210,171,94,0.6)';
  ctx.stroke();
  ctx.restore();
  type(ctx, toast.text, 512, y + 12, {
    size: 7.5, family: MONO, weight: '600',
    color: toast.tone === 'red' ? 'rgba(255,170,155,0.95)' : toast.tone === 'green' ? 'rgba(140,240,190,0.95)' : 'rgba(240, 215, 154, 0.95)',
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
  plate(ctx, 12, 70, 240, 512);
  plate(ctx, 772, 70, 240, 524);
  drawTop(ctx, game);
  drawDecision(ctx, game);
  drawBook(ctx, game);
  drawToast(ctx, game);
  drawTilt(ctx, game);
}
