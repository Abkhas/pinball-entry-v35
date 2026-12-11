// One job: the shared drawing kit. Perspective projection from the 600 x 920 table
// into the 1024 x 640 frame, plus the gradients, rules and type helpers every other
// renderer uses. No game state is read here.

import { FONT, TABLE, VIEW } from '../config.js';

export function createView() {
  const yScale = (TABLE.bottom - TABLE.top) / TABLE.height;
  const halfAt = (ly) => TABLE.farHalf + (TABLE.nearHalf - TABLE.farHalf) * (ly / TABLE.height);
  return {
    x(lx, ly) {
      return VIEW.width / 2 + (lx - TABLE.width / 2) * (halfAt(ly) / (TABLE.width / 2));
    },
    y(ly) {
      return TABLE.top + ly * yScale;
    },
    k(ly) {
      return halfAt(ly) / (TABLE.width / 2);
    },
    yScale,
    point(lx, ly) {
      return { x: this.x(lx, ly), y: this.y(ly) };
    },
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function type(ctx, value, x, y, options = {}) {
  const {
    size = 12,
    family = FONT.sans,
    weight = '400',
    color = '#f4ecd7',
    align = 'left',
    baseline = 'alphabetic',
    spacing = null,
    alpha = 1,
    shadow = null,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (spacing !== null && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  if (shadow) {
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
    ctx.shadowOffsetX = shadow.x || 0;
    ctx.shadowOffsetY = shadow.y || 0;
  }
  ctx.fillText(value, x, y);
  ctx.restore();
}

export function rule(ctx, x1, y1, x2, y2, color, width = 1, dash = null) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function chrome(ctx, x0, y0, x1, y1) {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, '#3f4b49');
  grad.addColorStop(0.18, '#8e9c99');
  grad.addColorStop(0.34, '#e7efec');
  grad.addColorStop(0.52, '#9fabA8');
  grad.addColorStop(0.7, '#5d6a67');
  grad.addColorStop(0.86, '#c8d2cf');
  grad.addColorStop(1, '#2d3836');
  return grad;
}

export function brass(ctx, x0, y0, x1, y1) {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, '#5e4620');
  grad.addColorStop(0.22, '#c39a4f');
  grad.addColorStop(0.42, '#f4dda0');
  grad.addColorStop(0.58, '#b58c42');
  grad.addColorStop(0.78, '#e6c884');
  grad.addColorStop(1, '#6b5024');
  return grad;
}

export function glow(ctx, x, y, radius, color, alpha = 0.6) {
  if (radius <= 0) return;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function ellipse(ctx, x, y, rx, ry, fillStyle) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

export function poly(ctx, points) {
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
}

export function sparkline(ctx, x, y, w, h, values, color, fill = true) {
  if (!values || values.length < 2) return;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.001, max - min);
  const points = values.map((value, index) => ({
    x: x + (index / (values.length - 1)) * w,
    y: y + h - ((value - min) / span) * h,
  }));
  if (fill) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, y + h);
    points.forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.lineTo(points[points.length - 1].x, y + h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.restore();
}

export function keycap(ctx, x, y, size, label, active) {
  ctx.save();
  roundRect(ctx, x, y, size, size, 3);
  const grad = ctx.createLinearGradient(0, y, 0, y + size);
  grad.addColorStop(0, active ? '#f3dfae' : '#f7f0dd');
  grad.addColorStop(1, active ? '#c9a75e' : '#d7c9a8');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = active ? '#6e521f' : '#a9966d';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  type(ctx, label, x + size / 2, y + size / 2 + 1, {
    size: size * 0.58, family: FONT.mono, weight: '700', color: '#2c2416', align: 'center', baseline: 'middle',
  });
}
