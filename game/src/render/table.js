// One job: paint the cabinet once. The room, back wall, felt, printed guilloche,
// candlestick chart, ramp decks, chrome rails, plunger lane and the drain are baked
// into an offscreen 1024 x 640 canvas. Only moving parts are drawn after this.

import { PALETTE, TABLE, VIEW } from '../config.js';
import { makeRng } from '../random.js';
import { brass, chrome, ellipse, glow, poly, roundRect, rule, type } from './draw.js';

function outlinePoints(table) {
  return [
    { x: 26, y: 722 },
    ...table.topArc,
    { x: 574, y: 862 },
    { x: 450, y: 862 },
    { x: 392, y: 904 },
    { x: 208, y: 904 },
    { x: 150, y: 862 },
  ];
}

function screenPath(view, points) {
  return points.map((point) => ({ x: view.x(point.x, point.y), y: view.y(point.y) }));
}

function paintRoom(ctx) {
  // a lit market hall: mahogany panelling, lamp light, ticker boards — never a black void
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#4a2d16');
  grad.addColorStop(0.34, '#33200f');
  grad.addColorStop(0.7, '#241608');
  grad.addColorStop(1, '#170e07');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // vertical mahogany planks with a warm face and a dark seam
  for (let x = 0; x < VIEW.width; x += 58) {
    const plank = ctx.createLinearGradient(x, 0, x + 58, 0);
    const dark = 0.55 + ((x / 58) % 3) * 0.12;
    plank.addColorStop(0, `rgba(12, 6, 3, ${dark})`);
    plank.addColorStop(0.16, 'rgba(120, 74, 34, 0.52)');
    plank.addColorStop(0.55, 'rgba(86, 50, 22, 0.42)');
    plank.addColorStop(1, `rgba(10, 5, 2, ${dark})`);
    ctx.fillStyle = plank;
    ctx.fillRect(x, 0, 58, VIEW.height);
    ctx.fillStyle = 'rgba(6, 3, 1, 0.7)';
    ctx.fillRect(x, 0, 2, VIEW.height);
  }

  // wall lamps above the shoulders of the table
  [70, 954].forEach((x) => {
    const sconce = ctx.createRadialGradient(x, 132, 4, x, 132, 210);
    sconce.addColorStop(0, 'rgba(255, 214, 148, 0.55)');
    sconce.addColorStop(0.28, 'rgba(240, 176, 96, 0.24)');
    sconce.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sconce;
    ctx.fillRect(x - 210, 0, 420, 400);
  });

  const rng = makeRng(0x0b00c);
  ctx.save();
  ctx.font = '8px "Cascadia Mono", Consolas, monospace';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 42; row += 1) {
    const y = row * 16 + 4;
    let x = -20;
    while (x < VIEW.width + 40) {
      const pair = `${(0.7 + rng() * 0.6).toFixed(3)}`;
      const delta = rng() > 0.5 ? `+${Math.floor(rng() * 9800)}` : `-${Math.floor(rng() * 9800)}`;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 208, 138, 0.11)' : 'rgba(160, 220, 200, 0.08)';
      ctx.fillText(`${pair} ${delta}`, x, y);
      x += 118 + rng() * 46;
    }
  }
  ctx.restore();

  // the key light sits behind the arch and spills over the felt
  const warm = ctx.createRadialGradient(512, 170, 20, 512, 250, 620);
  warm.addColorStop(0, 'rgba(255, 206, 130, 0.5)');
  warm.addColorStop(0.35, 'rgba(240, 172, 92, 0.24)');
  warm.addColorStop(0.72, 'rgba(150, 96, 40, 0.1)');
  warm.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // lamp pools on the floor under the near corners
  [190, 834].forEach((x) => {
    const floor = ctx.createRadialGradient(x, 604, 6, x, 604, 260);
    floor.addColorStop(0, 'rgba(255, 190, 116, 0.3)');
    floor.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floor;
    ctx.fillRect(x - 260, 380, 520, 260);
  });

  const vignette = ctx.createRadialGradient(512, 320, 260, 512, 320, 760);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.8, 'rgba(12, 6, 2, 0.22)');
  vignette.addColorStop(1, 'rgba(12, 6, 2, 0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function paintBackboard(ctx, view) {
  // the marquee sits on the cabinet shoulders, so the table has no black wedges
  const wood = ctx.createLinearGradient(0, 56, 0, 196);
  wood.addColorStop(0, '#7a5027');
  wood.addColorStop(0.3, '#5a3a1c');
  wood.addColorStop(0.72, '#3a2412');
  wood.addColorStop(1, '#241408');
  ctx.fillStyle = wood;
  ctx.fillRect(146, 56, 732, 142);

  // plank grain and a lit face under the marquee lamps
  const grainRng = makeRng(0x7b1);
  ctx.save();
  for (let i = 0; i < 40; i += 1) {
    const x = 146 + grainRng() * 732;
    ctx.fillStyle = grainRng() > 0.5 ? 'rgba(255, 212, 150, 0.07)' : 'rgba(20, 10, 4, 0.18)';
    ctx.fillRect(x, 56, 1 + grainRng() * 2, 142);
  }
  ctx.restore();

  const face = ctx.createRadialGradient(512, 128, 20, 512, 150, 420);
  face.addColorStop(0, 'rgba(255, 214, 146, 0.34)');
  face.addColorStop(0.5, 'rgba(240, 176, 96, 0.13)');
  face.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = face;
  ctx.fillRect(146, 56, 732, 142);

  // brass bead and rivets on the marquee band
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(150, 58);
  ctx.lineTo(874, 58);
  ctx.stroke();
  for (let x = 156; x < 874; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 63, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 226, 164, 0.45)';
    ctx.fill();
  }
  ctx.restore();

  type(ctx, 'THE ODD LOT EXCHANGE', 512, 86, {
    size: 13.5, family: '"Palatino Linotype", Palatino, Georgia, serif', weight: '600',
    color: '#fff0c4', align: 'center', spacing: 4,
    shadow: { color: 'rgba(255, 190, 90, 0.55)', blur: 12 },
  });
  type(ctx, 'EST. 1847   ·   OPEN OUTCRY   ·   TABLE 07', 512, 99, {
    size: 6.8, family: 'Consolas, monospace', color: 'rgba(255, 230, 176, 0.85)', align: 'center', spacing: 2,
  });

  [196, 828].forEach((x) => {
    glow(ctx, x, 132, 58, 'rgba(255, 200, 110, 0.7)', 0.55);
    ctx.save();
    roundRect(ctx, x - 9, 118, 18, 6, 2);
    ctx.fillStyle = brass(ctx, x - 9, 118, x + 9, 124);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, 113, 9, 11, 0, 0, Math.PI * 2);
    const glass = ctx.createRadialGradient(x - 3, 109, 1, x, 113, 11);
    glass.addColorStop(0, 'rgba(255,245,205,0.95)');
    glass.addColorStop(0.5, 'rgba(240,196,104,0.6)');
    glass.addColorStop(1, 'rgba(90,60,20,0.25)');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,44,18,0.8)';
    ctx.stroke();
    ctx.restore();
  });

  ctx.save();
  ctx.font = '6.5px Consolas, monospace';
  ctx.restore();
}

function paintFelt(ctx, view, table) {
  const outline = screenPath(view, outlinePoints(table));
  const felt = ctx.createLinearGradient(0, 80, 0, 590);
  felt.addColorStop(0, '#3f9d7b');
  felt.addColorStop(0.32, '#2c8063');
  felt.addColorStop(0.72, '#1e6551');
  felt.addColorStop(1, '#154c3b');
  ctx.save();
  poly(ctx, outline);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.clip();

  const topGlow = ctx.createRadialGradient(512, 170, 10, 512, 220, 340);
  topGlow.addColorStop(0, 'rgba(255, 226, 168, 0.4)');
  topGlow.addColorStop(0.4, 'rgba(214, 226, 160, 0.14)');
  topGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(140, 78, 744, 440);

  // lamp pools: two over the flippers, one over the drop bank, so the cloth is lit
  [[372, 470, 200], [652, 470, 200], [512, 236, 180], [512, 420, 260]].forEach(([cx, cy, radius], index) => {
    const pool = ctx.createRadialGradient(cx, cy, 6, cx, cy, radius);
    pool.addColorStop(0, index === 3 ? 'rgba(255, 236, 190, 0.16)' : 'rgba(255, 226, 160, 0.26)');
    pool.addColorStop(0.55, 'rgba(255, 220, 150, 0.09)');
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  });

  // the far corners of the cloth fall away from the lamps
  const fall = ctx.createRadialGradient(512, 400, 130, 512, 380, 430);
  fall.addColorStop(0, 'rgba(0,0,0,0)');
  fall.addColorStop(0.68, 'rgba(3, 16, 12, 0.14)');
  fall.addColorStop(1, 'rgba(2, 10, 8, 0.42)');
  ctx.fillStyle = fall;
  ctx.fillRect(140, 78, 744, 520);

  // a printed border inset from the rail: the cloth is a printed playfield, not a blank field
  ctx.save();
  const border = outline.map((point) => ({
    x: 512 + (point.x - 512) * 0.9, y: 340 + (point.y - 340) * 0.9,
  }));
  poly(ctx, screenPath(view, border));
  ctx.strokeStyle = 'rgba(255, 232, 176, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  poly(ctx, outline.map((point) => ({
    x: 512 + (point.x - 512) * 0.872, y: 340 + (point.y - 340) * 0.872,
  })));
  ctx.strokeStyle = 'rgba(255, 232, 176, 0.16)';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();

  // brass quotation rosettes on the dead flanks, echoing the house seal
  [[-1, 300], [1, 300], [-1, 690], [1, 690]].forEach(([direction, ly], index) => {
    const cx = 512 + direction * 250;
    const cy = view.y(ly);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255, 226, 160, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 28, Math.sin(angle) * 18);
      ctx.lineTo(Math.cos(angle) * 34, Math.sin(angle) * 22);
      ctx.strokeStyle = 'rgba(255, 226, 160, 0.34)';
      ctx.stroke();
    }
    type(ctx, ['SALT', 'TIN', 'BRASS', 'COPPER'][index], 0, 4, {
      size: 5.5, family: 'Consolas, monospace', weight: '700',
      color: 'rgba(255, 226, 160, 0.45)', align: 'center', spacing: 1.2,
    });
    ctx.restore();
  });

  // printed guilloche: concentric ledger rings around the exchange seal
  ctx.save();
  ctx.translate(512, view.y(492));
  for (let i = 0; i < 20; i += 1) {
    const radius = 26 + i * 10.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.92, radius * view.yScale * 1.02, 0, 0, Math.PI * 2);
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(255, 214, 140, 0.28)' : 'rgba(240, 226, 186, 0.1)';
    ctx.lineWidth = i % 4 === 0 ? 1.2 : 0.7;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(34, 96, 78, 0.16)';
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 60, Math.sin(angle) * 60 * view.yScale);
    ctx.lineTo(Math.cos(angle) * 214, Math.sin(angle) * 214 * view.yScale);
    ctx.stroke();
  }
  ctx.restore();

  // the house seal, printed into the cloth under the centre of the playfield
  const sealX = 512;
  const sealY = view.y(474);
  const squash = 0.74;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.strokeStyle = 'rgba(255, 226, 158, 0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 168, 168 * squash, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 226, 158, 0.2)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 154, 154 * squash, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 48; i += 1) {
    const angle = (i / 48) * Math.PI * 2;
    const long = i % 4 === 0;
    const inner = long ? 146 : 150;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner * squash);
    ctx.lineTo(Math.cos(angle) * (long ? 166 : 160), Math.sin(angle) * (long ? 166 : 160) * squash);
    ctx.strokeStyle = long ? 'rgba(255, 226, 158, 0.46)' : 'rgba(255, 226, 158, 0.2)';
    ctx.lineWidth = long ? 1.3 : 0.7;
    ctx.stroke();
  }
  type(ctx, 'OPEN BOOK', 0, -4, {
    size: 30, family: '"Palatino Linotype", Palatino, Georgia, serif', weight: '700',
    color: 'rgba(255, 224, 152, 0.3)', align: 'center', baseline: 'middle', spacing: 5,
  });
  type(ctx, 'THE ODD LOT EXCHANGE', 0, 18, {
    size: 7.5, family: 'Consolas, monospace', color: 'rgba(255, 230, 170, 0.48)', align: 'center', spacing: 3,
  });
  type(ctx, 'EST. 1847  ·  TABLE 07', 0, 30, {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(255, 230, 170, 0.34)', align: 'center', spacing: 2,
  });
  const marks = [
    ['COPPER', -172, 0, 'rgba(255, 150, 82, 0.6)'],
    ['SALT', 172, 0, 'rgba(245, 236, 206, 0.6)'],
    ['BRASS', 0, -172 * squash - 10, 'rgba(255, 212, 108, 0.62)'],
    ['TIN', 0, 172 * squash + 14, 'rgba(196, 226, 238, 0.6)'],
  ];
  marks.forEach((mark) => {
    type(ctx, mark[0], mark[1], mark[2], {
      size: 7, family: 'Consolas, monospace', weight: '700', color: mark[3], align: 'center', spacing: 2.5,
    });
  });
  ctx.restore();

  // candlestick tape across the lower felt
  const rng = makeRng(0x51a17);
  let previous = 0.9;
  for (let i = 0; i < 30; i += 1) {
    const lx = 108 + i * 13;
    const ly = 694;
    const open = previous;
    const close = Math.max(0.6, Math.min(1.3, open + (rng() - 0.5) * 0.16));
    previous = close;
    const high = Math.max(open, close) + rng() * 0.06;
    const low = Math.min(open, close) - rng() * 0.06;
    const x = view.x(lx, ly);
    const yOpen = view.y(ly) - open * 42;
    const yClose = view.y(ly) - close * 42;
    const yHigh = view.y(ly) - high * 42;
    const yLow = view.y(ly) - low * 42;
    const up = close >= open;
    ctx.strokeStyle = up ? 'rgba(90, 240, 168, 0.62)' : 'rgba(250, 120, 96, 0.6)';
    ctx.fillStyle = up ? 'rgba(80, 232, 160, 0.52)' : 'rgba(246, 108, 84, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, yHigh);
    ctx.lineTo(x, yLow);
    ctx.stroke();
    const width = Math.max(2.5, 9 * view.k(ly));
    ctx.fillRect(x - width / 2, Math.min(yOpen, yClose), width, Math.max(1.5, Math.abs(yClose - yOpen)));
  }

  // horizontal ledger ruling
  ctx.save();
  for (let ly = 210; ly < 880; ly += 42) {
    const y = view.y(ly);
    const half = 216 + (150 * ly) / 920;
    ctx.strokeStyle = 'rgba(226, 240, 210, 0.07)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(512 - half + 8, y);
    ctx.lineTo(512 + half - 8, y);
    ctx.stroke();
  }
  ctx.restore();

  // lamp glints: small, hot, and sharp-edged so the cloth is not one flat wash
  [[286, 196, 46], [742, 206, 40], [330, 512, 52], [700, 500, 46], [512, 330, 60]].forEach(([cx, cy, radius], index) => {
    const glint = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    glint.addColorStop(0, index === 4 ? 'rgba(255, 246, 214, 0.3)' : 'rgba(255, 238, 190, 0.34)');
    glint.addColorStop(0.35, 'rgba(255, 226, 160, 0.13)');
    glint.addColorStop(1, 'rgba(255, 220, 150, 0)');
    ctx.fillStyle = glint;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  });

  // printed ticket lines low on either flank
  type(ctx, 'LOT 1,000 NOTIONAL  ·  SETTLES ON THE DRAIN', 512, 474, {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(24, 78, 62, 0.5)', align: 'center', spacing: 2.4,
  });
  type(ctx, 'STAMPED IN THE BOOK AT THE CLOSE', 512, 488, {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(24, 78, 62, 0.42)', align: 'center', spacing: 2.4,
  });

  // cabinet grain
  const grain = makeRng(0x9911);
  for (let i = 0; i < 900; i += 1) {
    const lx = grain() * 600;
    const ly = 70 + grain() * 850;
    const x = view.x(lx, ly);
    const y = view.y(ly);
    ctx.fillStyle = grain() > 0.5 ? 'rgba(240, 255, 235, 0.075)' : 'rgba(0,0,0,0.075)';
    ctx.fillRect(x, y, 1 + grain() * 3, 0.9);
  }

  const edge = ctx.createRadialGradient(512, 340, 190, 512, 340, 440);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(0.82, 'rgba(0,0,0,0.08)');
  edge.addColorStop(1, 'rgba(0,0,0,0.36)');
  ctx.fillStyle = edge;
  ctx.fillRect(140, 60, 744, 540);

  // etched house motto, low on the felt
  type(ctx, 'EVERY TARGET IS A PRICE', 512, 566, {
    size: 7.5, family: 'Consolas, monospace', color: 'rgba(255, 232, 170, 0.62)', align: 'center', spacing: 3,
  });
  ctx.restore();

  // a dark felt line under the rail so the play surface reads inset
  ctx.save();
  poly(ctx, outline);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();
}

function paintRampDecks(ctx, view, table) {
  table.ramps.forEach((ramp) => {
    const copper = ramp.id === 'COPPER';
    const deckTint = copper ? '223, 139, 79' : '230, 217, 183';
    const points = screenPath(view, ramp.path.map(([x, y]) => ({ x, y })));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.strokeStyle = 'rgba(255, 208, 132, 0.16)';
    ctx.lineWidth = 48;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(3, 12, 11, 0.55)';
    ctx.lineWidth = 30;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${deckTint}, 0.34)`;
    ctx.lineWidth = 24;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 226, 160, 0.55)`;
    ctx.lineWidth = 27;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 42, 34, 0.72)';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${deckTint}, 0.4)`;
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.setLineDash([2, 9]);
    ctx.strokeStyle = 'rgba(210, 171, 94, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // chevrons along the deck
    [0.32, 0.58, 0.8].forEach((fraction) => {
      const index = Math.min(points.length - 2, Math.floor(fraction * (points.length - 1)));
      const a = points[index];
      const b = points[index + 1];
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(angle);
      ctx.strokeStyle = 'rgba(210,171,94,0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(2, 0);
      ctx.lineTo(-4, 5);
      ctx.stroke();
      ctx.restore();
    });

    const gate = view.point(ramp.gate.x, ramp.gate.y);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(gate.x, gate.y, ramp.gate.r * view.k(ramp.gate.y), ramp.gate.r * view.yScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 9, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,171,94,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = `rgba(${deckTint}, 0.6)`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  });

  // orbit wireform across the crown
  const orbit = screenPath(view, table.orbit.path.map(([x, y]) => ({ x, y })));
  ctx.save();
  ctx.lineCap = 'round';
  for (const offset of [-4, 4]) {
    ctx.beginPath();
    orbit.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y + offset) : ctx.lineTo(point.x, point.y + offset)));
    ctx.strokeStyle = 'rgba(255, 224, 160, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 34, 32, 0.8)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  for (let i = 2; i < orbit.length; i += 1) {
    rule(ctx, orbit[i].x, orbit[i].y - 6, orbit[i].x, orbit[i].y + 6, 'rgba(232,196,120,0.26)', 0.8);
  }
  ctx.restore();
}

function paintLane(ctx, view, table) {
  const top = view.y(300);
  const bottom = view.y(862);
  const leftTop = view.x(520, 300);
  const rightTop = view.x(574, 300);
  const leftBottom = view.x(520, 862);
  const rightBottom = view.x(574, 862);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(leftTop, top);
  ctx.lineTo(rightTop, top);
  ctx.lineTo(rightBottom, bottom);
  ctx.lineTo(leftBottom, bottom);
  ctx.closePath();
  const steel = ctx.createLinearGradient(leftTop, 0, rightTop, 0);
  steel.addColorStop(0, '#0a1413');
  steel.addColorStop(0.3, '#1b2a28');
  steel.addColorStop(0.6, '#243432');
  steel.addColorStop(1, '#080f0e');
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 210, 204, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = 'rgba(200, 220, 214, 0.09)';
  for (let i = 0; i < 12; i += 1) {
    const y = top + i * 22;
    ctx.beginPath();
    ctx.moveTo(leftTop, y);
    ctx.lineTo(rightTop, y);
    ctx.stroke();
  }
  ctx.restore();

  // lane floor plate
  ctx.save();
  ctx.fillStyle = 'rgba(180, 200, 194, 0.12)';
  ctx.fillRect(leftBottom - 2, bottom - 7, rightBottom - leftBottom + 4, 7);
  ctx.restore();

  type(ctx, 'SERVE', view.x(547, 420), view.y(420), {
    size: 8, family: 'Consolas, monospace', color: 'rgba(210,171,94,0.4)', align: 'center', spacing: 3,
  });
}

function paintDrain(ctx, view, table) {
  const y = view.y(898);
  const left = view.x(208, 898);
  const right = view.x(392, 898);
  ctx.save();
  const slot = ctx.createLinearGradient(0, y - 14, 0, y + 10);
  slot.addColorStop(0, '#020605');
  slot.addColorStop(0.55, '#000000');
  slot.addColorStop(1, '#0b1513');
  ctx.fillStyle = slot;
  roundRect(ctx, left, y - 10, right - left, 20, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(228, 97, 76, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const x = left + 16 + i * ((right - left - 32) / 6);
    ctx.moveTo(x - 4, y + 12);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x + 4, y + 12);
  }
  ctx.strokeStyle = 'rgba(228,97,76,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  type(ctx, 'FORCED LIQUIDATION · WORST PRINT', 512, y + 25, {
    size: 6.8, family: 'Consolas, monospace', color: 'rgba(228,97,76,0.55)', align: 'center', spacing: 1.5,
  });
  ctx.restore();
}

function paintRail(ctx, view, table) {
  const outline = screenPath(view, outlinePoints(table));
  ctx.save();
  ctx.lineJoin = 'round';
  poly(ctx, outline);
  ctx.strokeStyle = '#111a18';
  ctx.lineWidth = 19;
  ctx.stroke();
  poly(ctx, outline);
  ctx.strokeStyle = chrome(ctx, 134, 80, 890, 600);
  ctx.lineWidth = 13;
  ctx.stroke();
  poly(ctx, outline);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  poly(ctx, outline);
  ctx.strokeStyle = 'rgba(20, 34, 31, 0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // screws along the rail
  const points = outline.concat([outline[0]]);
  let carry = 0;
  points.forEach((point, index) => {
    if (index === 0) return;
    const previous = points[index - 1];
    const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
    carry += distance;
    if (carry > 54) {
      carry = 0;
      ctx.save();
      const grad = ctx.createRadialGradient(point.x - 1, point.y - 1, 0.5, point.x, point.y, 4);
      grad.addColorStop(0, '#f2f5f0');
      grad.addColorStop(0.55, '#9da7a3');
      grad.addColorStop(1, '#3a4542');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(point.x - 2, point.y - 2);
      ctx.lineTo(point.x + 2, point.y + 2);
      ctx.strokeStyle = 'rgba(20,24,22,0.7)';
      ctx.stroke();
      ctx.restore();
    }
  });
}

function paintTableLabels(ctx, view, table) {
  type(ctx, 'BRASS · TOP ORBIT', view.x(300, 190), view.y(190), {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(238,194,87,0.45)', align: 'center', spacing: 1.5,
  });
  type(ctx, 'TIN · DROP BANK', view.x(436, 604), view.y(604), {
    size: 6.5, family: 'Consolas, monospace', color: 'rgba(169,201,214,0.5)', align: 'right', spacing: 1,
  });
  type(ctx, 'LONG ↑', view.x(212, 584), view.y(584), {
    size: 8, family: 'Consolas, monospace', color: 'rgba(67,215,140,0.45)', align: 'center',
  });
  type(ctx, 'SHORT ↓', view.x(392, 584), view.y(584), {
    size: 8, family: 'Consolas, monospace', color: 'rgba(228,97,76,0.45)', align: 'center',
  });

  // faint ramp names running beside the decks
  ctx.save();
  const left = view.point(76, 402);
  ctx.translate(left.x, left.y);
  ctx.rotate(-Math.PI / 2 + 0.12);
  type(ctx, 'COPPER', 0, 0, { size: 7.5, family: 'Consolas, monospace', color: 'rgba(223,139,79,0.55)', align: 'center', spacing: 3 });
  ctx.restore();
  ctx.save();
  const right = view.point(536, 402);
  ctx.translate(right.x, right.y);
  ctx.rotate(Math.PI / 2 - 0.12);
  type(ctx, 'SALT', 0, 0, { size: 7.5, family: 'Consolas, monospace', color: 'rgba(230,217,183,0.55)', align: 'center', spacing: 3 });
  ctx.restore();

  // shoulder plates
  [162, 862].forEach((lx, index) => {
    const point = view.point(index === 0 ? 44 : 556, 760);
    ctx.save();
    roundRect(ctx, point.x - 16, point.y - 8, 32, 16, 3);
    ctx.fillStyle = 'rgba(8, 18, 16, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,171,94,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    type(ctx, index === 0 ? 'L' : 'S', point.x, point.y + 0.5, {
      size: 9, family: 'Consolas, monospace', weight: '700', color: index === 0 ? PALETTE.green : PALETTE.red, align: 'center', baseline: 'middle',
    });
    ctx.restore();
  });
}

export function bakeCabinet(view, table) {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  paintRoom(ctx);
  paintBackboard(ctx, view);
  paintFelt(ctx, view, table);
  paintRampDecks(ctx, view, table);
  paintLane(ctx, view, table);
  paintDrain(ctx, view, table);
  paintTableLabels(ctx, view, table);
  paintRail(ctx, view, table);

  // corner brass plates that tie the cabinet to the frame
  ctx.save();
  [[302, 86], [722, 86], [164, 548], [860, 548]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = brass(ctx, x - 3, y - 3, x + 3, y + 3);
    ctx.fill();
  });
  ctx.restore();

  return canvas;
}

export { outlinePoints };
