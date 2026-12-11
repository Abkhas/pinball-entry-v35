// One job: everything that moves on the felt. Bumpers, slings, drop targets, flippers,
// the ball, the plunger, the live price tags and the loss callout. Pure drawing; all
// values come from the game state so the paint can never disagree with the book.

import { MARKETS, PALETTE } from '../config.js';
import { chrome, ellipse, glow, roundRect, type } from './draw.js';
import { flipperGeometry } from '../physics.js';
import { price, signed } from '../format.js';

const ARROW_UP = '▲';
const ARROW_DOWN = '▼';

function drawInsert(ctx, view, game, market, index) {
  const spot = game.table.insertSpots[market.id];
  const point = view.point(spot.x, spot.y);
  const quote = game.table.quotes[index];
  const side = game.state.side;

  const pulse = 0.5 + 0.5 * Math.sin(game.state.clock * 2.4 + index);
  const open = game.book.lots.some((lot) => lot.market === index);
  const tint = market.tint;

  glow(ctx, point.x, point.y, 44, tint, open ? 0.24 : 0.12 + pulse * 0.04);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(point.x, point.y, 22 * view.k(spot.y), 15 * view.yScale, 0, 0, Math.PI * 2);
  ctx.strokeStyle = open ? 'rgba(244, 236, 215, 0.85)' : 'rgba(210, 171, 94, 0.55)';
  ctx.lineWidth = open ? 2 : 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(point.x, point.y, 15 * view.k(spot.y), 10 * view.yScale, 0, 0, Math.PI * 2);
  ctx.fillStyle = side === 1 ? 'rgba(67,215,140,0.16)' : side === -1 ? 'rgba(228,97,76,0.16)' : 'rgba(210,171,94,0.1)';
  ctx.fill();
  ctx.restore();

  type(ctx, side === 1 ? 'LONG' : side === -1 ? 'SHORT' : 'FLAT', point.x, point.y + 2.5, {
    size: 6, family: 'Consolas, monospace', weight: '700',
    color: side === 1 ? 'rgba(120,240,180,0.9)' : side === -1 ? 'rgba(255,160,140,0.9)' : 'rgba(240,220,170,0.8)',
    align: 'center', baseline: 'middle', spacing: 1,
  });

  const chipY = point.y - 30;
  const chipW = 84;
  const delta = quote.velocity >= 0 ? ARROW_UP : ARROW_DOWN;
  ctx.save();
  roundRect(ctx, point.x - chipW / 2, chipY - 14, chipW, 21, 3);
  ctx.fillStyle = 'rgba(4, 13, 11, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(210,171,94,0.4)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
  type(ctx, market.id, point.x - chipW / 2 + 6, chipY - 3, {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(210,171,94,0.7)', spacing: 1.2,
  });
  type(ctx, `${quote.mid.toFixed(3)} ${delta}`, point.x + chipW / 2 - 6, chipY + 2, {
    size: 10, family: 'Consolas, monospace', weight: '700',
    color: quote.velocity >= 0 ? PALETTE.green : PALETTE.red, align: 'right',
  });
}

function drawDropBank(ctx, view, game) {
  const bank = game.table.dropBank;
  bank.items.forEach((item, index) => {
    const x = view.x(bank.x, item.y);
    const y = view.y(item.y);
    const k = view.k(item.y);
    const w = 27 * k;
    const h = 28 * view.yScale;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2);
    ctx.lineTo(x + w / 2 - 3, y - h / 2 - 2);
    ctx.lineTo(x + w / 2, y - h / 2 + 3);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.lineTo(x - w / 2, y + h / 2);
    ctx.closePath();
    if (item.up) {
      const face = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
      face.addColorStop(0, '#6d5a34');
      face.addColorStop(0.4, '#d7b56b');
      face.addColorStop(0.6, '#f0d79a');
      face.addColorStop(1, '#5e4a25');
      ctx.fillStyle = face;
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 18, 10, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90, 70, 30, 0.7)';
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 3, y - h / 2 + 4);
      ctx.lineTo(x + w / 2 - 4, y - h / 2 + 4);
      ctx.stroke();
      type(ctx, 'TIN', x, y + 1, {
        size: 5.5, family: 'Consolas, monospace', weight: '700', color: '#2a2210', align: 'center', baseline: 'middle',
      });
    } else {
      ctx.fillStyle = 'rgba(2, 8, 6, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(210,171,94,0.22)';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(228,97,76,0.65)';
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawSlings(ctx, view, game) {
  game.table.slings.forEach((sling, index) => {
    const tri = sling.tri.map(([x, y]) => view.point(x, y));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tri[0].x, tri[0].y);
    ctx.lineTo(tri[1].x, tri[1].y);
    ctx.lineTo(tri[2].x, tri[2].y);
    ctx.closePath();
    const body = ctx.createLinearGradient(tri[0].x, tri[0].y, tri[2].x, tri[2].y);
    body.addColorStop(0, '#1c2a27');
    body.addColorStop(1, '#0a1311');
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 208, 202, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    const flash = game.state.slingFlash[index] || 0;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tri[1].x, tri[1].y);
    ctx.lineTo(tri[2].x, tri[2].y);
    ctx.strokeStyle = flash > 0 ? `rgba(255, 230, 190, ${0.5 + flash * 0.5})` : 'rgba(228, 97, 76, 0.75)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 10, 8, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    if (flash > 0) glow(ctx, (tri[1].x + tri[2].x) / 2, (tri[1].y + tri[2].y) / 2, 40, '#ff9a70', flash * 0.5);
  });
}

function drawBumpers(ctx, view, game) {
  game.table.bumpers.forEach((bumper, index) => {
    const point = view.point(bumper.x, bumper.y);
    const k = view.k(bumper.y);
    const rx = bumper.r * k;
    const ry = bumper.r * view.yScale;
    const flash = game.state.bumperFlash[index] || 0;
    const tint = index === 2 ? '#eec257' : '#38d6bf';

    ctx.save();
    ellipse(ctx, point.x + 4, point.y + 7, rx * 1.02, ry * 1.02, 'rgba(0,0,0,0.45)');
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, rx * 1.14, ry * 1.14, 0, 0, Math.PI * 2);
    ctx.fillStyle = chrome(ctx, point.x - rx, point.y - ry, point.x + rx, point.y + ry);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const body = ctx.createRadialGradient(point.x - rx * 0.3, point.y - ry * 0.4, 2, point.x, point.y, rx);
    body.addColorStop(0, tint);
    body.addColorStop(0.55, index === 2 ? '#a67a21' : '#177a6b');
    body.addColorStop(1, '#08211d');
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();

    const dome = ctx.createRadialGradient(point.x - rx * 0.36, point.y - ry * 0.46, 0.5, point.x, point.y, rx * 0.8);
    dome.addColorStop(0, 'rgba(255,255,255,0.95)');
    dome.addColorStop(0.16, 'rgba(255,255,255,0.4)');
    dome.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    dome.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.beginPath();
    ctx.ellipse(point.x, point.y - ry * 0.08, rx * 0.72, ry * 0.66, 0, 0, Math.PI * 2);
    ctx.fillStyle = dome;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(point.x, point.y, rx * 0.7, ry * 0.24, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    type(ctx, bumper.label, point.x, point.y + ry * 0.52, {
      size: 5.5, family: 'Consolas, monospace', weight: '700',
      color: 'rgba(4, 16, 13, 0.75)', align: 'center', spacing: 0.8,
    });
    ctx.restore();

    if (flash > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(point.x, point.y, rx * (1.2 + (1 - flash) * 0.9), ry * (1.2 + (1 - flash) * 0.9), 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240, 255, 250, ${flash * 0.8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      glow(ctx, point.x, point.y, 64, tint, flash * 0.35);
    }
  });
}

function drawFlippers(ctx, view, game) {
  game.table.flippers.forEach((flipper) => {
    const geometry = flipperGeometry(flipper);
    const pivot = view.point(geometry.pivot.x, geometry.pivot.y);
    const tip = view.point(geometry.tip.x, geometry.tip.y);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivot.x + 3, pivot.y + 6);
    ctx.lineTo(tip.x + 3, tip.y + 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(tip.x, tip.y);
    const bodyGrad = ctx.createLinearGradient(pivot.x, pivot.y - 8, tip.x, tip.y + 8);
    bodyGrad.addColorStop(0, '#e8efec');
    bodyGrad.addColorStop(0.28, '#9aa7a3');
    bodyGrad.addColorStop(0.55, '#4d5a57');
    bodyGrad.addColorStop(0.8, '#b8c4c0');
    bodyGrad.addColorStop(1, '#eef4f1');
    ctx.strokeStyle = bodyGrad;
    ctx.lineWidth = 13;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.strokeStyle = 'rgba(228, 97, 76, 0.85)';
    ctx.lineWidth = 15;
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y - 2);
    ctx.lineTo(tip.x, tip.y - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d9e2df';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,48,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 8, 0, Math.PI * 2);
    const hub = ctx.createRadialGradient(pivot.x - 2, pivot.y - 2, 1, pivot.x, pivot.y, 8);
    hub.addColorStop(0, '#f2f6f3');
    hub.addColorStop(0.5, '#8b9894');
    hub.addColorStop(1, '#33403d');
    ctx.fillStyle = hub;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 18, 16, 0.8)';
    ctx.stroke();
    ctx.restore();
  });
}

function drawPlunger(ctx, view, game) {
  const x = view.x(547, 858);
  const top = view.y(846);
  const bottom = view.y(894);
  const charge = game.state.charge;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 5, bottom);
  ctx.lineTo(x - 5, top + 6);
  ctx.strokeStyle = 'rgba(190, 204, 198, 0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const y = bottom - i * 5 - charge * 10;
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y - 2.5);
  }
  ctx.strokeStyle = 'rgba(210, 171, 94, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(x, top + 8 - charge * 8, 11, 5, 0, 0, Math.PI * 2);
  const knob = ctx.createRadialGradient(x - 3, top + 5 - charge * 8, 1, x, top + 8 - charge * 8, 11);
  knob.addColorStop(0, '#f4e0ac');
  knob.addColorStop(0.6, '#b18a45');
  knob.addColorStop(1, '#4f3b1a');
  ctx.fillStyle = knob;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 22, 8, 0.8)';
  ctx.stroke();
  ctx.restore();

  if (charge > 0.03) {
    const barX = view.x(568, 820);
    const barTop = view.y(800);
    const barBottom = view.y(868);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, barX - 2, barTop, 4, barBottom - barTop, 2);
    ctx.fill();
    ctx.fillStyle = charge > 0.85 ? PALETTE.red : PALETTE.brassLight;
    roundRect(ctx, barX - 2, barBottom - (barBottom - barTop) * charge, 4, (barBottom - barTop) * charge, 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBall(ctx, view, game) {
  const ball = game.ball;
  if (ball.mode === 'gone') return;
  const point = view.point(ball.x, ball.y);
  const k = view.k(ball.y);
  const rx = ball.r * k;
  const ry = ball.r * view.yScale;

  ball.trail.forEach((trail, index) => {
    const t = view.point(trail.x, trail.y);
    const alpha = (index / ball.trail.length) * 0.18;
    ellipse(ctx, t.x, t.y, rx * (0.5 + index * 0.06), ry * (0.5 + index * 0.06), `rgba(220, 240, 235, ${alpha})`);
  });

  ellipse(ctx, point.x + 4, point.y + 7, rx * 1.05, ry * 0.95, 'rgba(0,0,0,0.42)');
  glow(ctx, point.x, point.y, 30, 'rgba(220,240,230,0.35)', 0.25);

  const ballGrad = ctx.createRadialGradient(point.x - rx * 0.4, point.y - ry * 0.45, 0.5, point.x, point.y, rx * 1.05);
  ballGrad.addColorStop(0, '#ffffff');
  ballGrad.addColorStop(0.18, '#eff3f0');
  ballGrad.addColorStop(0.42, '#b7c2be');
  ballGrad.addColorStop(0.72, '#66716d');
  ballGrad.addColorStop(0.9, '#2f3936');
  ballGrad.addColorStop(1, '#141b19');
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(point.x, point.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = ballGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 12, 10, 0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(point.x + rx * 0.16, point.y + ry * 0.35, rx * 0.55, ry * 0.28, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(80, 215, 190, 0.18)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(point.x - rx * 0.28, point.y - ry * 0.38, rx * 0.25, ry * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
  ctx.restore();
}

function drawFloats(ctx, view, game) {
  game.state.floats.forEach((float) => {
    const point = view.point(float.x, float.y);
    const alpha = Math.max(0, float.life / float.max);
    type(ctx, float.text, point.x, point.y - 30, {
      size: 11, family: 'Consolas, monospace', weight: '700',
      color: float.tone === 'green' ? PALETTE.green : float.tone === 'red' ? PALETTE.red : PALETTE.brassLight,
      align: 'center', alpha,
    });
  });
}

function drawReprice(ctx, view, game) {
  const groups = game.aggregate ? game.aggregate() : [];
  let worst = null;
  for (const group of groups) {
    if (!worst || group.pnl < worst.pnl) worst = group;
  }
  if (!worst || worst.pnl > -12000) return;
  if (worst.nearest > 0.035) return;

  const spot = game.table.insertSpots[MARKETS[worst.market].id];
  const anchor = view.point(spot.x, spot.y);
  const width = 158;
  const height = 58;
  let x = anchor.x + 40;
  let y = anchor.y - 86;
  if (x + width > 758) x = anchor.x - width - 40;
  if (y < 120) y = anchor.y + 30;
  if (x < 264) x = 264;
  if (y + height > 548) y = 548 - height;

  ctx.save();
  ctx.strokeStyle = 'rgba(228,97,76,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(anchor.x, anchor.y - 8);
  ctx.lineTo(x + (anchor.x < x ? 8 : width - 8), y + height);
  ctx.stroke();
  roundRect(ctx, x, y, width, height, 3);
  ctx.fillStyle = 'rgba(14, 7, 6, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(228,97,76,0.75)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(228,97,76,0.9)';
  ctx.fillRect(x, y, 3, height);
  ctx.restore();

  const quote = game.table.quotes[worst.market];
  type(ctx, `${MARKETS[worst.market].id} ${price(quote.mid)} ${quote.velocity >= 0 ? ARROW_UP : ARROW_DOWN}`, x + 10, y + 16, {
    size: 8.5, family: 'Consolas, monospace', color: PALETTE.red, spacing: 0.5,
  });
  type(ctx, `${worst.count} LOT${worst.count > 1 ? 'S' : ''} ${signed(worst.pnl)}`, x + 10, y + 35, {
    size: 13, family: 'Consolas, monospace', weight: '700', color: PALETTE.red,
  });
  type(ctx, `FLIP AT ${price(worst.flip)}`, x + 10, y + 48, {
    size: 8, family: 'Consolas, monospace', color: 'rgba(238, 200, 190, 0.75)',
  });
  type(ctx, `TAKE ${price(worst.take)}`, x + width - 10, y + 48, {
    size: 8, family: 'Consolas, monospace', color: 'rgba(150, 230, 190, 0.7)', align: 'right',
  });
}

export function drawScene(ctx, view, game) {
  if (game.state.flashDrain > 0) {
    const grad = ctx.createLinearGradient(0, 460, 0, 640);
    grad.addColorStop(0, 'rgba(228, 30, 20, 0)');
    grad.addColorStop(1, `rgba(228, 30, 20, ${0.25 * game.state.flashDrain})`);
    ctx.fillStyle = grad;
    ctx.fillRect(250, 440, 524, 200);
  }

  MARKETS.forEach((market, index) => drawInsert(ctx, view, game, market, index));
  drawDropBank(ctx, view, game);
  drawSlings(ctx, view, game);
  drawBumpers(ctx, view, game);
  drawPlunger(ctx, view, game);
  drawFlippers(ctx, view, game);
  drawBall(ctx, view, game);
  drawFloats(ctx, view, game);
  drawReprice(ctx, view, game);
}
