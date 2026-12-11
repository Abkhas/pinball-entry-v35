// One job: hold the frame. Bakes the cabinet once, steps the 960 Hz simulation on a
// fixed accumulator, and paints the felt, the desk and any paper on top. Exposes a
// read-only snapshot so the capture harness can wait for real moments.

import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { createView } from './render/draw.js';
import { bakeCabinet } from './render/table.js';
import { drawScene } from './render/scene.js';
import { drawHud } from './render/hud.js';
import { drawCards } from './render/cards.js';

const canvas = document.getElementById('table');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const view = createView();
const input = createInput(window);
const game = createGame(input);
const cabinet = bakeCabinet(view, game.table);

let last = performance.now();
let carry = 0;

function paint() {
  const shake = game.state.shake;
  const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.drawImage(cabinet, 0, 0);
  drawScene(ctx, view, game);
  ctx.restore();

  drawHud(ctx, view, game);
  drawCards(ctx, game);
}

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  carry += dt;
  let guard = 0;
  while (carry >= STEP && guard < 1200) {
    game.update(STEP);
    carry -= STEP;
    guard += 1;
  }
  if (guard >= 1200) carry = 0;
  paint();
  requestAnimationFrame(frame);
}

window.__openBook = Object.freeze({
  version: 1,
  snapshot: () => game.snapshot(),
  size: { width: VIEW.width, height: VIEW.height },
});

requestAnimationFrame(frame);
