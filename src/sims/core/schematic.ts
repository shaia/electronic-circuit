/**
 * Schematic symbols drawn on a figure's canvas: wires, resistors (IEC box or US zig-zag), voltage
 * and current sources, ground, terminals, junction dots, value labels and a current arrow. Screen
 * coordinates in CSS px. A schematic is circuit space: it always reads left to right, whatever the
 * page direction, and its labels are symbols and values, never words.
 */

import type { Palette } from './canvas';

export interface Ink {
  color: string;
  width?: number;
}

export function wire(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], s: Ink) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width ?? 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

/** A resistor between two points (horizontal or vertical), as a zig-zag of `teeth` with leads. */
export function resistor(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, s: Ink, teeth = 6) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const body = Math.min(L * 0.6, 54);
  const lead = (L - body) / 2;
  const amp = Math.min(7, body / 5);
  const pts: [number, number][] = [
    [x1, y1],
    [x1 + ux * lead, y1 + uy * lead],
  ];
  for (let i = 0; i < teeth; i++) {
    const t = lead + ((i + 0.5) * body) / teeth;
    const side = i % 2 ? amp : -amp;
    pts.push([x1 + ux * t - uy * side, y1 + uy * t + ux * side]);
  }
  pts.push([x2 - ux * lead, y2 - uy * lead], [x2, y2]);
  wire(ctx, pts, s);
}

/** A DC voltage source as a circle with + and − marks, + towards (xp, yp). */
export function voltageSource(ctx: CanvasRenderingContext2D, xm: number, ym: number, xp: number, yp: number, s: Ink, r = 16) {
  const cx = (xm + xp) / 2;
  const cy = (ym + yp) / 2;
  const L = Math.hypot(xp - xm, yp - ym);
  const ux = (xp - xm) / L;
  const uy = (yp - ym) / L;
  wire(ctx, [[xm, ym], [cx - ux * r, cy - uy * r]], s);
  wire(ctx, [[cx + ux * r, cy + uy * r], [xp, yp]], s);
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width ?? 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const g = r * 0.3;
  const px = cx + ux * r * 0.45;
  const py = cy + uy * r * 0.45;
  const mx = cx - ux * r * 0.45;
  const my = cy - uy * r * 0.45;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(px - g, py);
  ctx.lineTo(px + g, py);
  ctx.moveTo(px, py - g);
  ctx.lineTo(px, py + g);
  ctx.moveTo(mx - g, my);
  ctx.lineTo(mx + g, my);
  ctx.stroke();
  ctx.restore();
}

/** An ideal current source as a circle with an arrow pointing from (xa, ya) to (xb, yb). */
export function currentSource(ctx: CanvasRenderingContext2D, xa: number, ya: number, xb: number, yb: number, s: Ink, r = 16) {
  const cx = (xa + xb) / 2;
  const cy = (ya + yb) / 2;
  const L = Math.hypot(xb - xa, yb - ya);
  const ux = (xb - xa) / L;
  const uy = (yb - ya) / L;
  wire(ctx, [[xa, ya], [cx - ux * r, cy - uy * r]], s);
  wire(ctx, [[cx + ux * r, cy + uy * r], [xb, yb]], s);
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineWidth = s.width ?? 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const a = r * 0.6;
  ctx.beginPath();
  ctx.moveTo(cx - ux * a, cy - uy * a);
  ctx.lineTo(cx + ux * a * 0.4, cy + uy * a * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + ux * a, cy + uy * a);
  ctx.lineTo(cx + ux * a * 0.2 - uy * a * 0.45, cy + uy * a * 0.2 + ux * a * 0.45);
  ctx.lineTo(cx + ux * a * 0.2 + uy * a * 0.45, cy + uy * a * 0.2 - ux * a * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A capacitor between two points: two plates across the line. */
export function capacitor(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, s: Ink, gap = 7, plate = 13) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  wire(ctx, [[x1, y1], [mx - ux * gap / 2, my - uy * gap / 2]], s);
  wire(ctx, [[mx + ux * gap / 2, my + uy * gap / 2], [x2, y2]], s);
  for (const d of [-gap / 2, gap / 2]) {
    wire(ctx, [[mx + ux * d - uy * plate, my + uy * d + ux * plate], [mx + ux * d + uy * plate, my + uy * d - ux * plate]], { ...s, width: (s.width ?? 2) + 0.8 });
  }
}

/** An inductor between two points: `loops` half-circle bumps. */
export function inductor(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, s: Ink, loops = 4) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const body = Math.min(L * 0.6, 48);
  const lead = (L - body) / 2;
  const r = body / loops / 2;
  wire(ctx, [[x1, y1], [x1 + ux * lead, y1 + uy * lead]], s);
  wire(ctx, [[x2 - ux * lead, y2 - uy * lead], [x2, y2]], s);
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width ?? 2;
  const ang = Math.atan2(uy, ux);
  for (let i = 0; i < loops; i++) {
    const c = lead + r * (2 * i + 1);
    ctx.beginPath();
    ctx.arc(x1 + ux * c, y1 + uy * c, r, ang + Math.PI, ang, false);
    ctx.stroke();
  }
  ctx.restore();
}

/** Ground symbol hanging below (x, y). */
export function ground(ctx: CanvasRenderingContext2D, x: number, y: number, s: Ink) {
  wire(ctx, [[x, y], [x, y + 8]], s);
  for (const [k, w] of [
    [8, 12],
    [13, 8],
    [18, 4],
  ] as const) {
    wire(ctx, [[x - w, y + k], [x + w, y + k]], { ...s, width: 1.8 });
  }
}

/** A junction dot. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, r = 3.6) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** An open terminal (a small ring) with an optional name beside it. */
export function terminal(ctx: CanvasRenderingContext2D, x: number, y: number, p: Palette, name?: string, side: 'left' | 'right' = 'right') {
  ctx.save();
  ctx.fillStyle = p.paper;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (name) {
    ctx.font = `600 13px ${p.fontUi}`;
    ctx.fillStyle = p.ink;
    ctx.direction = 'ltr';
    ctx.textAlign = side === 'right' ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x + (side === 'right' ? 9 : -9), y);
  }
  ctx.restore();
}

/** A value label: a symbol line and a value line, centred at (x, y). */
export function label(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lines: readonly string[],
  p: Palette,
  opts: { color?: string; align?: CanvasTextAlign; size?: number } = {},
) {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = 'middle';
  const size = opts.size ?? 12;
  lines.forEach((t, i) => {
    ctx.font = `${i === 0 ? 600 : 400} ${size}px ${p.fontUi}`;
    ctx.fillStyle = i === 0 ? (opts.color ?? p.ink) : p.ink2;
    ctx.fillText(t, x, y + (i - (lines.length - 1) / 2) * (size + 3));
  });
  ctx.restore();
}
