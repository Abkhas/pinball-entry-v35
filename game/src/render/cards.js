// One job: the paper. Rules, ledger, forced-liquidation settlement and the closing
// card. Every number here is copied from the book, so the paper audit and the score
// can never disagree.

import { BOOK, FONT, MARKETS, PALETTE, RIVAL, SEATS } from '../config.js';
import { credits, price, signed } from '../format.js';
import { rule, type } from './draw.js';
import { summary } from '../markets.js';
import { makeRng } from '../random.js';

const PAPER = '#e5d8b5';
const PAPER_DEEP = '#dccda7';
const INK = '#202b26';
const INK_SOFT = 'rgba(32, 43, 38, 0.62)';
const RED = '#a53227';
const GREEN = '#0f6c45';
const BRASS = '#8a6a2e';

function sheet(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(112, 82, 34, 0.21)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.strokeStyle = 'rgba(90, 66, 26, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.32)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(90, 70, 35, 0.24)';
  ctx.lineWidth = 1.25;
  for (let ly = y + 26; ly < y + h; ly += 20) {
    ctx.beginPath();
    ctx.moveTo(x + 12, ly);
    ctx.lineTo(x + w - 12, ly);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90, 70, 35, 0.17)';
  ctx.lineWidth = 1;
  for (let lx = x + 84; lx < x + w - 20; lx += 56) {
    ctx.beginPath();
    ctx.moveTo(lx, y + 14);
    ctx.lineTo(lx, y + h - 12);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(165, 50, 39, 0.36)';
  ctx.beginPath();
  ctx.moveTo(x + 40.5, y);
  ctx.lineTo(x + 40.5, y + h);
  ctx.stroke();

  // paper mottle, so the sheet is not a flat cream wash
  const fibre = makeRng(0x5e17);
  for (let i = 0; i < 2600; i += 1) {
    const fx = x + 4 + fibre() * (w - 8);
    const fy = y + 4 + fibre() * (h - 8);
    ctx.fillStyle = fibre() > 0.5 ? 'rgba(255, 252, 236, 0.16)' : 'rgba(122, 96, 48, 0.09)';
    ctx.fillRect(fx, fy, 1 + fibre() * 2.4, 1);
  }
  ctx.restore();
}

function cardTitle(ctx, kicker, title, x, y, color = INK) {
  type(ctx, kicker, x, y, {
    size: 7, family: FONT.mono, color: BRASS, spacing: 2.2, weight: '600',
  });
  type(ctx, title, x, y + 22, {
    size: 19, family: FONT.serif, weight: '700', color, spacing: 0.6,
  });
}

function scrim(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 7, 6, 0.46)';
  ctx.fillRect(252, 66, 520, 530);
  ctx.restore();
}

function stamp(ctx, text, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-32, -9, 64, 18);
  ctx.restore();
  type(ctx, text, x, y + 1, {
    size: 8.5, family: FONT.mono, weight: '700', color, align: 'center', baseline: 'middle', spacing: 1.6,
  });
}

function drawRules(ctx, game) {
  scrim(ctx);
  const x = 276;
  const y = 96;
  const w = 472;
  const h = 462;
  sheet(ctx, x, y, w, h);
  cardTitle(ctx, 'TABLE 07 · DESK NOTICE', 'RULES OF THE DESK', x + 56, y + 34);

  type(ctx, 'Every target carries a price. Hit one with a side open and the desk fills you at that live print.', x + 56, y + 76, {
    size: 8.5, family: FONT.sans, color: INK,
  });
  type(ctx, '1 LOT = 600,000 NOTIONAL  ·  0.2 EXPOSURE  ·  6 LOTS MAX  ·  3 BALLS', x + 56, y + 90, {
    size: 7.5, family: FONT.mono, color: INK_SOFT, spacing: 0.6,
  });
  rule(ctx, x + 56, y + 100, x + w - 20, y + 100, 'rgba(32,43,38,0.3)', 1);

  const blocks = [
    {
      name: 'HOLD',
      lines: [
        ['TAKE  +0.05', '+30,000 · settles itself'],
        ['FLIP  −0.10', '−60,000 · reverses you, other side opens'],
      ],
    },
    {
      name: 'CLOSE',
      lines: [['C', 'exit at the live mark · fee 6,000']],
    },
    {
      name: 'REVERSE',
      lines: [['V', 'exit at the live mark · fee 12,000 · opposite lot opens']],
    },
    {
      name: 'FLAT',
      lines: [['3', 'no position · every target pays 2,500 commission']],
    },
    {
      name: 'DRAIN',
      lines: [['FORCED', 'worst print ∓0.03 + 6,000 fee · no exceptions']],
    },
  ];

  let cursor = y + 122;
  blocks.forEach((block) => {
    type(ctx, block.name, x + 56, cursor, {
      size: 7.5, family: FONT.mono, weight: '700', color: block.name === 'DRAIN' ? RED : BRASS, spacing: 1.8,
    });
    block.lines.forEach((line) => {
      type(ctx, line[0], x + 120, cursor, {
        size: 8.5, family: FONT.mono, weight: '700', color: INK,
      });
      type(ctx, line[1], x + 202, cursor, {
        size: 8, family: FONT.mono, color: block.name === 'DRAIN' ? RED : INK_SOFT,
      });
      cursor += 15;
    });
    cursor += 8;
  });

  rule(ctx, x + 56, cursor + 2, x + w - 20, cursor + 2, 'rgba(32,43,38,0.3)', 1);
  type(ctx, 'SCORE IS A POSITION: REALIZED + OPEN P&L.  THE DRAIN IS THE LIQUIDATION.', x + 56, cursor + 20, {
    size: 7.5, family: FONT.mono, weight: '700', color: INK, spacing: 0.8,
  });

  // one worked lot, so the card shows the two prices side by side
  const boxX = x + 56;
  const boxY = y + 300;
  const boxW = w - 76;
  ctx.save();
  ctx.fillStyle = 'rgba(32,43,38,0.05)';
  ctx.fillRect(boxX, boxY, boxW, 88);
  ctx.strokeStyle = 'rgba(32,43,38,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 87);
  ctx.restore();
  type(ctx, 'WORKED LOT · LONG TIN AT 1.023 · 1 LOT = 600,000', boxX + 12, boxY + 17, {
    size: 6.8, family: FONT.mono, weight: '700', color: BRASS, spacing: 1.2,
  });
  const rows = [
    ['TAKE', '1.073', '+30,000', INK],
    ['FLIP', '0.923', '−60,000', RED],
    ['CLOSE', '1.023', '−6,000', INK_SOFT],
    ['REVERSE', '1.023', '−18,000', INK_SOFT],
  ];
  rows.forEach((row, index) => {
    const rowY = boxY + 34 + index * 13;
    type(ctx, row[0], boxX + 12, rowY, { size: 7, family: FONT.mono, weight: '700', color: INK_SOFT, spacing: 1.2 });
    type(ctx, row[1], boxX + 92, rowY, { size: 8, family: FONT.mono, color: INK });
    type(ctx, row[2], boxX + boxW - 12, rowY, { size: 8, family: FONT.mono, weight: '700', color: row[3], align: 'right' });
  });

  type(ctx, '960 Hz FIXED STEP  ·  4 MARKETS  ·  2 RAMPS  ·  3 DROP TARGETS  ·  3 BUMPERS  ·  3 BALLS', x + 56, y + h - 42, {
    size: 7, family: FONT.mono, color: INK_SOFT, spacing: 0.5,
  });
  type(ctx, 'H OR ESC CLOSES THE NOTICE', x + 56, y + h - 22, {
    size: 6.5, family: FONT.mono, color: BRASS, spacing: 1.4,
  });
  stamp(ctx, 'POSTED', x + w - 76, y + 46, RED);
  void game;
}

function ledgerSummary(game) {
  const s = summary(game.book);
  return `${s.fills} FILLS  ·  ${s.reversed} REVERSED  ·  ${s.settled} SETTLED  ·  NET ${signed(s.net)}`;
}

function drawLedger(ctx, game) {
  scrim(ctx);
  const x = 264;
  const y = 92;
  const w = 496;
  const h = 476;
  sheet(ctx, x, y, w, h);
  cardTitle(ctx, 'AUDIT · EVERY FILL ON THE RECORD', 'SETTLEMENT LEDGER', x + 56, y + 30);

  type(ctx, ledgerSummary(game), x + 56, y + 72, {
    size: 10, family: FONT.mono, weight: '700', color: game.book.realized >= 0 ? GREEN : RED,
  });
  type(ctx, `OPEN ${game.book.lots.length} · EXPOSURE ${game.exposure >= 0 ? '+' : ''}${game.exposure.toFixed(1)}`, x + w - 20, y + 72, {
    size: 7.5, family: FONT.mono, color: INK_SOFT, align: 'right',
  });
  rule(ctx, x + 56, y + 82, x + w - 20, y + 82, 'rgba(32,43,38,0.35)', 1);

  type(ctx, '#    SHOT            SIDE      ENTRY → EXIT        WHY        P&L', x + 56, y + 96, {
    size: 6.5, family: FONT.mono, color: INK_SOFT, spacing: 0.4,
  });

  const rows = game.book.history.slice(-11);
  if (rows.length === 0) {
    type(ctx, 'NO FILLS YET · THE BOOK IS CLEAN', x + 56, y + 132, {
      size: 9, family: FONT.mono, color: INK_SOFT, spacing: 1,
    });
  } else {
    rows.forEach((row, index) => {
      const ry = y + 116 + index * 25;
      const color = row.pnl >= 0 ? GREEN : RED;
      type(ctx, `${row.no}`.padStart(2, '0'), x + 56, ry, { size: 8, family: FONT.mono, color: INK_SOFT });
      type(ctx, row.shot, x + 84, ry, { size: 8, family: FONT.mono, weight: '700', color: INK });
      type(ctx, row.side > 0 ? 'LONG' : 'SHORT', x + 170, ry, {
        size: 8, family: FONT.mono, color: row.side > 0 ? GREEN : RED,
      });
      type(ctx, `${price(row.entry)} → ${price(row.exit)}`, x + 212, ry, {
        size: 8.5, family: FONT.mono, color: INK,
      });
      type(ctx, row.reason.toUpperCase(), x + 320, ry, {
        size: 7, family: FONT.mono, color: INK_SOFT, spacing: 0.4,
      });
      type(ctx, signed(row.pnl), x + w - 20, ry, {
        size: 9, family: FONT.mono, weight: '700', color, align: 'right',
      });
      if (index < rows.length - 1) {
        rule(ctx, x + 56, ry + 8, x + w - 20, ry + 8, 'rgba(32,43,38,0.12)', 0.7);
      }
    });
  }

  const lineSum = game.book.history.reduce((sum, row) => sum + row.pnl, 0);
  const rebates = game.book.rebates || 0;
  if (rebates !== 0) {
    type(ctx, `LINES ${signed(lineSum)}  ·  REBATES ${signed(rebates)}  ·  NET ${signed(lineSum + rebates)}`, x + w - 20, y + h - 68, {
      size: 6.6, family: FONT.mono, color: INK_SOFT, align: 'right', spacing: 0.4,
    });
  }

  rule(ctx, x + 56, y + h - 58, x + w - 20, y + h - 58, 'rgba(32,43,38,0.35)', 1);
  type(ctx, 'TAKE +0.05 = +30,000  ·  FLIP −0.10 = −60,000  ·  CLOSE 6,000  ·  REVERSE 12,000  ·  DRAIN 6,000', x + 56, y + h - 38, {
    size: 6.8, family: FONT.mono, color: INK_SOFT, spacing: 0.2,
  });
  type(ctx, 'TAB CLOSES THE LEDGER  ·  H RULES  ·  HOLD THE BOOK', x + 56, y + h - 20, {
    size: 6.5, family: FONT.mono, color: BRASS, spacing: 1.2,
  });
}

function drawSettlement(ctx, game) {
  const lines = game.state.settleLines;
  const s = summary(game.book);
  scrim(ctx);
  const x = 276;
  const y = 128;
  const w = 472;
  const h = 372;
  sheet(ctx, x, y, w, h);
  cardTitle(ctx, `BALL ${game.state.ballNumber} OF 3 · THE DRAIN`, 'FORCED LIQUIDATION', x + 56, y + 30, RED);

  type(ctx, `${s.fills} FILLS  ·  ${s.reversed} REVERSED  ·  ${s.settled} SETTLED`, x + 56, y + 72, {
    size: 9, family: FONT.mono, weight: '700', color: INK,
  });
  type(ctx, `NET ${signed(s.net)}`, x + w - 20, y + 72, {
    size: 12, family: FONT.mono, weight: '700', color: s.net >= 0 ? GREEN : RED, align: 'right',
  });
  rule(ctx, x + 56, y + 82, x + w - 20, y + 82, 'rgba(32,43,38,0.35)', 1);

  if (lines.length === 0) {
    type(ctx, 'NO OPEN LOTS. THE BOOK WENT HOME CLEAN.', x + 56, y + 116, {
      size: 9, family: FONT.mono, color: INK_SOFT, spacing: 0.8,
    });
  } else {
    lines.slice(0, 6).forEach((line, index) => {
      const ry = y + 106 + index * 30;
      type(ctx, line.shot, x + 56, ry, {
        size: 7, family: FONT.mono, color: INK_SOFT, spacing: 0.6,
      });
      type(ctx, `${line.side > 0 ? 'LONG' : 'SHORT'}  ${price(line.entry)} → ${price(line.exit)}`, x + 56, ry + 12, {
        size: 9.5, family: FONT.mono, weight: '700', color: INK,
      });
      type(ctx, 'WORST PRINT', x + 300, ry, {
        size: 6.5, family: FONT.mono, color: RED, spacing: 0.8,
      });
      type(ctx, signed(line.pnl), x + w - 20, ry + 11, {
        size: 11, family: FONT.mono, weight: '700', color: line.pnl >= 0 ? GREEN : RED, align: 'right',
      });
      rule(ctx, x + 56, ry + 20, x + w - 20, ry + 20, 'rgba(32,43,38,0.14)', 0.7);
    });
  }

  rule(ctx, x + 56, y + h - 58, x + w - 20, y + h - 58, 'rgba(32,43,38,0.35)', 1);
  type(ctx, s.net < 0 ? 'THE PRINT WENT AGAINST THE BOOK.' : 'THE BOOK PAID THE PRINT.', x + 56, y + h - 36, {
    size: 9.5, family: FONT.serif, weight: '700', color: s.net < 0 ? RED : GREEN,
  });
  type(ctx, game.state.ballNumber < 3 ? `BALL ${game.state.ballNumber + 1} OF 3 OPENS IN A MOMENT` : 'THE DESK IS CLOSING', x + w - 20, y + h - 20, {
    size: 6.5, family: FONT.mono, color: BRASS, align: 'right', spacing: 0.8,
  });
  stamp(ctx, 'LIQUIDATED', x + w - 78, y + 46, RED);
}

function drawOver(ctx, game) {
  scrim(ctx);
  const x = 300;
  const y = 172;
  const w = 424;
  const h = 274;
  sheet(ctx, x, y, w, h);
  cardTitle(ctx, 'THE SEASON · TABLE 07', 'THE DESK CLOSES', x + 52, y + 32);

  type(ctx, signed(game.score), x + 52, y + 96, {
    size: 30, family: FONT.mono, weight: '700', color: game.score >= 0 ? GREEN : RED,
  });
  type(ctx, 'FINAL BOOK VALUE', x + 52, y + 110, { size: 6.5, family: FONT.mono, color: INK_SOFT, spacing: 1.4 });

  const rank = Math.max(1, SEATS.length - SEATS.filter((seat) => game.score > seat).length);
  const gap = RIVAL.score - game.score;
  type(ctx, `RANK ${rank} OF ${RIVAL.field}`, x + w - 20, y + 84, {
    size: 10, family: FONT.mono, weight: '700', color: INK, align: 'right',
  });
  type(ctx, gap > 0 ? `${credits(gap)} SHORT OF ${RIVAL.name}` : `${credits(-gap)} AHEAD OF ${RIVAL.name}`, x + w - 20, y + 98, {
    size: 7, family: FONT.mono, color: gap > 0 ? RED : GREEN, align: 'right',
  });
  type(ctx, `BEST ${signed(game.state.best)}`, x + w - 20, y + 112, {
    size: 7, family: FONT.mono, color: INK_SOFT, align: 'right',
  });

  rule(ctx, x + 52, y + 128, x + w - 20, y + 128, 'rgba(32,43,38,0.3)', 1);
  type(ctx, `${game.book.fills} FILLS · ${game.book.reverses} REVERSED · ${game.book.settles} SETTLED · ${game.book.lots.length} STILL OPEN`, x + 52, y + 148, {
    size: 7.5, family: FONT.mono, color: INK_SOFT,
  });
  type(ctx, 'R  REOPEN THE DESK', x + 52, y + h - 28, {
    size: 9, family: FONT.mono, weight: '700', color: BRASS, spacing: 1.4,
  });
  stamp(ctx, 'CLOSED', x + w - 80, y + 40, RED);
}

function drawAttract(ctx, game) {
  scrim(ctx);
  const x = 300;
  const y = 150;
  const w = 424;
  const h = 300;
  sheet(ctx, x, y, w, h);
  type(ctx, 'THE ODD LOT EXCHANGE · TABLE 07', x + 40, y + 40, {
    size: 7, family: FONT.mono, color: BRASS, spacing: 2,
  });
  type(ctx, 'OPEN BOOK', x + 40, y + 86, {
    size: 42, family: FONT.serif, weight: '700', color: INK, spacing: 2,
  });
  type(ctx, 'THE SCORE IS A POSITION, NOT A TOTAL.', x + 40, y + 108, {
    size: 8.5, family: FONT.mono, color: INK_SOFT, spacing: 1.2,
  });
  rule(ctx, x + 40, y + 122, x + w - 24, y + 122, 'rgba(32,43,38,0.3)', 1);

  const options = [
    ['1', 'LONG', 'take +30,000 / flip −60,000'],
    ['2', 'SHORT', 'take +30,000 / flip −60,000'],
    ['3', 'FLAT', 'safe · +2,500 commission'],
  ];
  options.forEach((option, index) => {
    const oy = y + 146 + index * 28;
    type(ctx, option[0], x + 44, oy, { size: 9, family: FONT.mono, weight: '700', color: BRASS });
    type(ctx, option[1], x + 66, oy, { size: 10, family: FONT.mono, weight: '700', color: INK, spacing: 1 });
    type(ctx, option[2], x + 140, oy, { size: 7.5, family: FONT.mono, color: option[1] === 'FLAT' ? GREEN : INK_SOFT });
  });

  type(ctx, 'PRESS 1 · 2 · 3 TO OPEN THE DESK', x + 40, y + h - 54, {
    size: 9, family: FONT.mono, weight: '700', color: RED, spacing: 1.2,
  });
  type(ctx, 'ARROWS FLIP · SPACE PULLS THE PLUNGER · H RULES', x + 40, y + h - 34, {
    size: 6.5, family: FONT.mono, color: INK_SOFT, spacing: 0.8,
  });
  void game;
}

export function drawCards(ctx, game) {
  if (game.state.overlay === 'rules') drawRules(ctx, game);
  else if (game.state.overlay === 'ledger') drawLedger(ctx, game);
  else if (game.state.phase === 'settle') drawSettlement(ctx, game);
  else if (game.state.phase === 'over') drawOver(ctx, game);
  else if (game.state.phase === 'attract') drawAttract(ctx, game);
}
