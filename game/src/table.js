// The table itself: every rail, bumper, sling, drop target, ramp gate and ride path
// in 600 x 920 logical units. Art, physics and the side panels all read this one map.

import { MARKETS } from './config.js';

const W = 600;
const H = 920;

function segment(ax, ay, bx, by, extra = {}) {
  return { ax, ay, bx, by, bounce: 0.46, ...extra };
}

function arcPoints() {
  // The top of the cabinet is a shallow arc: wide at the shoulders, lifting to the
  // lock rail. Sampled once here so the physics and the paint agree exactly.
  const points = [];
  const steps = 18;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = 26 + t * 548;
    const y = 64 + Math.pow((x - 300) / 300, 2) * 96;
    points.push({ x, y });
  }
  return points;
}

const topArc = arcPoints();

const walls = [
  // left shoulder and rail
  segment(26, 144, 26, 722),
  // right shoulder and rail, straight down past the plunger lane
  segment(574, 144, 574, 862),
  // lower side rails funnel toward the apron
  segment(26, 722, 150, 862, { bounce: 0.4 }),
  segment(520, 722, 450, 862, { bounce: 0.4 }),
  // apron lips beside the drain
  segment(150, 862, 208, 904, { bounce: 0.32 }),
  segment(450, 862, 392, 904, { bounce: 0.32 }),
  // plunger lane inner wall
  segment(520, 300, 520, 862, { bounce: 0.36 }),
  // plunger lane floor
  segment(520, 862, 574, 862, { bounce: 0.12 }),
  // chamfer the lane mouth: a ball landing here slides back into the field
  segment(494, 318, 520, 300, { bounce: 0.34 }),
];

for (let i = 0; i < topArc.length - 1; i += 1) {
  walls.push(segment(topArc[i].x, topArc[i].y, topArc[i + 1].x, topArc[i + 1].y, { bounce: 0.6 }));
}

const bumpers = [
  { x: 232, y: 302, r: 31, label: 'RALLY' },
  { x: 368, y: 302, r: 31, label: 'RALLY' },
  { x: 300, y: 222, r: 29, label: 'FLOW' },
];

const slings = [
  { ax: 190, ay: 716, bx: 112, by: 754, tri: [[108, 664], [190, 716], [112, 754]], side: 'sell' },
  { ax: 396, ay: 716, bx: 474, by: 754, tri: [[478, 664], [396, 716], [474, 754]], side: 'sell' },
];

const dropBank = {
  x: 470,
  items: [
    { y: 478, up: true },
    { y: 518, up: true },
    { y: 558, up: true },
  ],
  halfHeight: 14,
  halfWidth: 6,
  resetIn: 0,
};

const flippers = [
  { side: 'left', pivot: { x: 190, y: 790 }, angle: 0.56, rest: 0.56, up: -0.42, omega: 0, pressed: false },
  { side: 'right', pivot: { x: 410, y: 790 }, angle: Math.PI - 0.56, rest: Math.PI - 0.56, up: Math.PI + 0.42, omega: 0, pressed: false },
];

const ramps = [
  {
    id: 'COPPER',
    gate: { x: 148, y: 566, r: 32 },
    path: [
      [148, 566], [116, 516], [94, 448], [84, 370], [90, 292], [110, 224], [150, 172], [204, 140], [262, 126],
    ],
    deck: 30,
    speed: 660,
    release: { vx: 320, vy: 120 },
    cooldown: 0,
  },
  {
    id: 'SALT',
    gate: { x: 452, y: 566, r: 32 },
    path: [
      [452, 566], [482, 516], [502, 448], [510, 372], [505, 294], [488, 230], [458, 186],
    ],
    deck: 30,
    speed: 640,
    release: { vx: -260, vy: 180 },
    cooldown: 0,
  },
];

const orbit = {
  id: 'BRASS',
  zone: { x: 300, y: 118, r: 84 },
  path: [[300, 118], [364, 110], [428, 128], [474, 164], [498, 216], [500, 262]],
  release: { vx: -140, vy: 520 },
  cooldown: 0,
};

const plunger = {
  laneX: 547,
  restY: 846,
  floorY: 862,
  charge: 0,
  launchSpeed: 1580,
};

const drain = { y: 902, label: 'FORCED LIQUIDATION' };

const quotes = MARKETS.map((market, index) => ({
  id: market.id,
  index,
  mid: 1,
  impact: 0,
  noise: 0,
  velocity: 0,
  spark: new Array(36).fill(1),
  sparkTick: 0,
}));

const insertSpots = {
  COPPER: { x: 110, y: 612, label: 'COPPER' },
  SALT: { x: 502, y: 552, label: 'SALT' },
  BRASS: { x: 300, y: 200, label: 'BRASS' },
  TIN: { x: 420, y: 606, label: 'TIN' },
};

export function createTable() {
  return {
    width: W,
    height: H,
    walls,
    topArc,
    bumpers,
    slings,
    dropBank,
    flippers,
    ramps,
    orbit,
    plunger,
    drain,
    quotes,
    insertSpots,
  };
}

export function resetTable(table) {
  table.quotes.forEach((quote) => {
    quote.impact = 0;
    quote.noise = 0;
    quote.velocity = 0;
    quote.mid = 1;
    quote.spark.fill(1);
    quote.sparkTick = 0;
  });
  table.ramps.forEach((ramp) => { ramp.cooldown = 0; });
  table.orbit.cooldown = 0;
  table.dropBank.items.forEach((item) => { item.up = true; });
  table.dropBank.resetIn = 0;
  table.plunger.charge = 0;
}
