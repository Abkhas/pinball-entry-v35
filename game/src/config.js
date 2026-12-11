// Every number that shapes OPEN BOOK lives here: the cabinet frame, the ball's physics,
// the flipper's snap, the four priced markets on the table, and the book's exact costs.
// The table is a fixed 600 x 920 logical playfield, drawn in perspective inside 1024 x 640.

export const VIEW = { width: 1024, height: 640 };

export const TABLE = {
  width: 600,
  height: 920,
  top: 88,
  bottom: 596,
  center: 512,
  farHalf: 244,
  nearHalf: 400,
};

/** The simulation runs at a fixed 960 Hz whatever the display does; the strip says so. */
export const STEP = 1 / 960;

export const BALL = {
  radius: 16,
  gravity: 1500,
  maxSpeed: 2550,
  wallBounce: 0.48,
  wallGrip: 0.996,
  airDrag: 0.9995,
};

export const FLIPPER = {
  leftPivot: { x: 190, y: 790 },
  rightPivot: { x: 410, y: 790 },
  length: 95,
  radius: 11,
  restAngle: 0.56,
  liftAngle: 0.42,
  upRate: 25,
  downRate: 9,
  restitution: 0.5,
  kick: 1.45,
};

/** Four priced instruments. beta is how hard the table's flow pulls that quote. */
export const MARKETS = [
  { id: 'COPPER', name: 'COPPER', shot: 'LEFT RAMP', beta: 0.25, phase: 0.0, wobble: 0.05, tempo: 0.13, tint: '#df8b4f' },
  { id: 'SALT', name: 'SALT', shot: 'RIGHT RAMP', beta: 0.18, phase: 1.9, wobble: 0.04, tempo: 0.11, tint: '#e6d9b7' },
  { id: 'BRASS', name: 'BRASS', shot: 'TOP ORBIT', beta: 0.29, phase: 3.4, wobble: 0.05, tempo: 0.09, tint: '#eec257' },
  { id: 'TIN', name: 'TIN', shot: 'DROP BANK', beta: 0.21, phase: 5.1, wobble: 0.04, tempo: 0.15, tint: '#a9c9d6' },
];

/** The book: every fill is a 0.2 lot. Costs and print lines are exact, in credits. */
export const BOOK = {
  notional: 600000,
  lotExposure: 0.2,
  spread: 0.004,
  slipBase: 0.0015,
  slipMax: 0.0035,
  impact: 0.01,
  take: 0.05,
  flip: 0.1,
  drainSlip: 0.03,
  closeFee: 0.01,
  reverseFee: 0.02,
  drainFee: 0.01,
  commission: 2500,
  maxLots: 6,
  startCredits: 0,
};

export const RIVAL = { name: 'BROKER', score: 1240600, rank: 2, field: 12 };

export const BALLS = 3;

/** Score thresholds for the season's twelve seats, high to low. */
export const SEATS = [2410000, 1240600, 986400, 704200, 528800, 397000, 288400, 196800, 122400, 64800, 21800, 0];

export const PALETTE = {
  ink: '#050d0c',
  lacquer: '#0a1917',
  felt: '#0c2b27',
  feltDeep: '#061715',
  brass: '#d2ab5e',
  brassLight: '#f0d79a',
  brassDark: '#7d5f2c',
  paper: '#ede2c4',
  paperShade: '#d9cba7',
  text: '#f4ecd7',
  muted: '#93a89f',
  green: '#43d78c',
  greenDark: '#12915b',
  red: '#e4614c',
  redDark: '#a53227',
  teal: '#38d6bf',
  chrome: '#c9d4d2',
  chromeDark: '#4c5b59',
};

export const FONT = {
  serif: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  sans: '"Segoe UI", system-ui, -apple-system, sans-serif',
  mono: '"Cascadia Mono", Consolas, "Segoe UI Mono", ui-monospace, monospace',
};

export const BEST_KEY = 'open-book.best';
