// One job: move the ball. Fixed 960 Hz substeps, segment and circle collisions, moving
// flipper capsules, ramp rides and the drain. The module only reports what was hit;
// the book decides what a hit is worth.

import { BALL, FLIPPER, STEP } from './config.js';

const TAU = Math.PI * 2;

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function createBall() {
  return {
    x: 547,
    y: 846,
    vx: 0,
    vy: 0,
    r: BALL.radius,
    mode: 'lane',
    ride: null,
    rideT: 0,
    rideLength: 0,
    rideSpeed: 0,
    release: null,
    trail: [],
    lastHit: 0,
  };
}

export function placeOnPlunger(ball) {
  ball.x = 547;
  ball.y = 846;
  ball.vx = 0;
  ball.vy = 0;
  ball.mode = 'lane';
  ball.ride = null;
  ball.trail.length = 0;
}

export function launchBall(ball, charge) {
  // The shooter lane climbs the right side and hands the ball over the crown from
  // the top right: a real habitrail, so a served ball never drops back on the plunger.
  const power = clamp(charge, 0, 1);
  const path = [[547, 846], [547, 690], [546, 510], [546, 360], [542, 300], [532, 250], [514, 220]];
  startRide(ball, path, 880 + power * 640, { vx: -430 - power * 120, vy: 40 }, 'SERVE');
  ball.trail.length = 0;
}

function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = clamp(t, 0, 1);
  return { x: ax + dx * t, y: ay + dy * t, t };
}

function resolveSegment(ball, ax, ay, bx, by, bounce, thickness = 0, kick = 0) {
  const point = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  let nx = ball.x - point.x;
  let ny = ball.y - point.y;
  const minDist = ball.r + thickness;
  let dist = Math.hypot(nx, ny);
  if (dist > minDist) return false;
  if (dist < 0.0001) {
    nx = -((by - ay));
    ny = bx - ax;
    dist = Math.hypot(nx, ny) || 1;
  }
  nx /= dist;
  ny /= dist;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + bounce) * vn * nx;
    ball.vy -= (1 + bounce) * vn * ny;
    if (kick > 0) {
      ball.vx += nx * kick;
      ball.vy += ny * kick;
    }
  }
  const push = minDist - Math.hypot(ball.x - point.x, ball.y - point.y);
  ball.x += nx * push;
  ball.y += ny * push;
  return true;
}

function resolveCircle(ball, cx, cy, radius, bounce, kick) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const minDist = ball.r + radius;
  let dist = Math.hypot(nx, ny);
  if (dist > minDist) return false;
  if (dist < 0.001) {
    nx = 0;
    ny = -1;
    dist = 1;
  }
  nx /= dist;
  ny /= dist;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + bounce) * vn * nx;
    ball.vy -= (1 + bounce) * vn * ny;
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }
  const push = minDist - Math.hypot(ball.x - cx, ball.y - cy);
  ball.x += nx * push;
  ball.y += ny * push;
  return true;
}

export function armFlipper(flipper, pressed) {
  flipper.pressed = pressed;
}

function stepFlipper(flipper, dt) {
  const target = flipper.pressed ? flipper.up : flipper.rest;
  const delta = target - flipper.angle;
  const rate = flipper.pressed ? FLIPPER.upRate : FLIPPER.downRate;
  const move = clamp(delta, -rate * dt, rate * dt);
  const previous = flipper.angle;
  flipper.angle += move;
  flipper.omega = (flipper.angle - previous) / dt;
  if (Math.abs(flipper.angle - target) < 0.0005) {
    flipper.angle = target;
    flipper.omega = 0;
  }
}

function flipperTip(flipper) {
  return {
    x: flipper.pivot.x + Math.cos(flipper.angle) * FLIPPER.length,
    y: flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER.length,
  };
}

function collideFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const point = closestOnSegment(ball.x, ball.y, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y);
  let nx = ball.x - point.x;
  let ny = ball.y - point.y;
  const minDist = ball.r + FLIPPER.radius;
  let dist = Math.hypot(nx, ny);
  if (dist > minDist) return false;
  if (dist < 0.001) {
    nx = 0;
    ny = -1;
    dist = 1;
  }
  nx /= dist;
  ny /= dist;

  // Surface velocity of the rotating capsule at the contact point.
  const rx = point.x - flipper.pivot.x;
  const ry = point.y - flipper.pivot.y;
  const surfaceX = -ry * flipper.omega;
  const surfaceY = rx * flipper.omega;

  const relX = ball.vx - surfaceX;
  const relY = ball.vy - surfaceY;
  const vn = relX * nx + relY * ny;
  if (vn < 0) {
    ball.vx -= (1 + FLIPPER.restitution) * vn * nx;
    ball.vy -= (1 + FLIPPER.restitution) * vn * ny;
    const approach = Math.max(0, -(relX * nx + relY * ny));
    const snap = Math.min(1, Math.abs(flipper.omega) / 14);
    const kick = (260 + approach * 0.35) * snap;
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }

  const push = minDist - Math.hypot(ball.x - point.x, ball.y - point.y);
  ball.x += nx * push;
  ball.y += ny * push;
  return true;
}

function stepRide(ball, dt, events) {
  ball.rideT += dt * ball.rideSpeed;
  if (ball.rideT >= ball.rideLength) {
    const path = ball.ride;
    const end = path[path.length - 1];
    ball.x = end.x;
    ball.y = end.y;
    ball.vx = ball.release.vx;
    ball.vy = ball.release.vy;
    ball.mode = 'free';
    ball.ride = null;
    events.push({ type: 'ride-end', id: ball.rideId });
    return;
  }
  const path = ball.ride;
  let remaining = ball.rideT;
  for (let i = 0; i < path.length - 1; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (remaining <= length) {
      const t = length > 0 ? remaining / length : 0;
      ball.x = a.x + (b.x - a.x) * t;
      ball.y = a.y + (b.y - a.y) * t;
      return;
    }
    remaining -= length;
  }
}

export function startRide(ball, points, speed, release, id) {
  const path = points.map(([x, y]) => ({ x, y }));
  let length = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    length += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
  }
  ball.mode = 'ride';
  ball.ride = path;
  ball.rideT = 0;
  ball.rideLength = length;
  ball.rideSpeed = speed;
  ball.release = release;
  ball.rideId = id;
  ball.vx = 0;
  ball.vy = 0;
}

export function stepWorld(table, ball, dt, options = {}) {
  const events = [];
  const target = options.paused ? 0 : dt;
  if (target === 0) {
    table.flippers.forEach((flipper) => { flipper.omega = 0; });
    return events;
  }
  table.flippers.forEach((flipper) => stepFlipper(flipper, STEP));

  if (ball.mode === 'lane') {
    ball.trail.length = 0;
    return events;
  }

  if (ball.mode === 'ride') {
    stepRide(ball, target, events);
    return events;
  }

  // gravity and integration
  ball.vy += BALL.gravity * target;
  ball.vx *= BALL.airDrag;
  ball.vy *= BALL.airDrag;

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }

  ball.x += ball.vx * target;
  ball.y += ball.vy * target;

  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 7) ball.trail.shift();

  // rails
  for (let i = 0; i < table.walls.length; i += 1) {
    const wall = table.walls[i];
    if (resolveSegment(ball, wall.ax, wall.ay, wall.bx, wall.by, wall.bounce)) {
      events.push({ type: 'wall', index: i });
    }
  }

  // slingshots: rubber that sells the tape
  table.slings.forEach((sling, index) => {
    const hit = resolveSegment(ball, sling.ax, sling.ay, sling.bx, sling.by, 1.15, 8, 0);
    if (hit) {
      ball.vx += (ball.x < 300 ? 210 : -210);
      ball.vy -= 150;
      events.push({ type: 'sling', index });
    }
  });

  // pop bumpers
  table.bumpers.forEach((bumper, index) => {
    if (resolveCircle(ball, bumper.x, bumper.y, bumper.r, 0.9, 620)) {
      events.push({ type: 'bumper', index });
    }
  });

  // drop target bank (vertical plates facing left)
  table.dropBank.items.forEach((item, index) => {
    if (!item.up) return;
    const x = table.dropBank.x;
    const incoming = ball.vx;
    const hit = resolveSegment(ball, x, item.y - table.dropBank.halfHeight, x, item.y + table.dropBank.halfHeight, 0.55, table.dropBank.halfWidth);
    if (hit && incoming > 40) {
      item.up = false;
      events.push({ type: 'drop', index });
    }
  });

  // flippers
  table.flippers.forEach((flipper, index) => {
    if (collideFlipper(ball, flipper)) events.push({ type: 'flipper', index });
  });

  // drain
  if (ball.y > table.drain.y) {
    events.push({ type: 'drain' });
  }

  // keep a little energy in the cabinet
  if (Math.abs(ball.vx) < 2) ball.vx = 0;
  return events;
}

export function flipperGeometry(flipper) {
  const tip = flipperTip(flipper);
  return { pivot: flipper.pivot, tip, angle: flipper.angle };
}

export function normalizeAngle(angle) {
  let value = angle % TAU;
  if (value < 0) value += TAU;
  return value;
}
