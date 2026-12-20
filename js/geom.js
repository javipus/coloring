// Path helpers for authoring pictures. Every helper returns an SVG path string
// in the 1000x1000 page coordinate system, unless its name says it returns points.

export const TAU = Math.PI * 2;

const f = (n) => +n.toFixed(1);
const pt = (p) => `${f(p[0])} ${f(p[1])}`;

export const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

export const poly = (pts) => `M${pts.map(pt).join('L')}Z`;

export const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

export function ellipse(cx, cy, rx, ry = rx, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const a = [cx - rx * c, cy - rx * s], b = [cx + rx * c, cy + rx * s];
  const arc = `A${f(rx)} ${f(ry)} ${f((rot * 180) / Math.PI)} 1 1 `;
  return `M${pt(a)}${arc}${pt(b)}${arc}${pt(a)}Z`;
}

export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

// Catmull-Rom segments through pts, written as cubic Beziers.
function curveThrough(pts, closed) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = '';
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}

// Closed smooth outline through the given points.
export const smooth = (pts) => `M${pt(pts[0])}${curveThrough(pts, true)}Z`;

// Smooth curve along the top points, closed off below the page bottom.
// Used for hills, water layers and sand.
export function wave(pts, bottom = 1040) {
  const last = pts[pts.length - 1];
  return `M${pt(pts[0])}${curveThrough(pts, false)}L${f(last[0])} ${bottom}L${f(pts[0][0])} ${bottom}Z`;
}

// Annular sector between radii r0 and r1, from angle a0 to a1. r0 = 0 gives a wedge.
export function sector(cx, cy, r0, r1, a0, a1) {
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const outer = `L${pt(polar(cx, cy, r1, a0))}A${f(r1)} ${f(r1)} 0 ${big} 1 ${pt(polar(cx, cy, r1, a1))}`;
  if (r0 <= 0) return `M${f(cx)} ${f(cy)}${outer}Z`;
  return `M${pt(polar(cx, cy, r0, a0))}${outer}L${pt(polar(cx, cy, r0, a1))}A${f(r0)} ${f(r0)} 0 ${big} 0 ${pt(polar(cx, cy, r0, a0))}Z`;
}

// Petal pointing away from (cx, cy) along angle a, from radius r0 to r1.
// da is the angular offset of the two control points.
export function petal(cx, cy, a, r0, r1, da) {
  const base = polar(cx, cy, r0, a), tip = polar(cx, cy, r1, a);
  const rm = (r0 + r1) / 2;
  return `M${pt(base)}Q${pt(polar(cx, cy, rm, a - da))} ${pt(tip)}Q${pt(polar(cx, cy, rm, a + da))} ${pt(base)}Z`;
}

export function star(cx, cy, n, R, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(cx, cy, i % 2 ? r : R, rot + (i * Math.PI) / n));
  return poly(pts);
}

// Leaf-like blade growing up from (x, base), h tall, w half-wide, tip shifted by lean.
export function blade(x, base, h, w, lean = 0) {
  return smooth([
    [x - w, base], [x - w * 0.8 + lean * 0.45, base - h * 0.5], [x + lean, base - h],
    [x + w * 0.8 + lean * 0.45, base - h * 0.5], [x + w, base],
  ]);
}

// Point-list transforms.
export const mirrorX = (pts, cx = 500) => pts.map(([x, y]) => [2 * cx - x, y]);
export const scaleAbout = (pts, ax, ay, kx, ky = kx) =>
  pts.map(([x, y]) => [ax + (x - ax) * kx, ay + (y - ay) * ky]);
export const place = (pts, x, y, sx = 1, sy = sx) => pts.map(([px, py]) => [x + px * sx, y + py * sy]);

// Deterministic random numbers in [0, 1), so procedural pictures come out
// identical on every load and saved progress keeps pointing at the same cells.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Collects shapes in paint order. Later shapes cover earlier ones.
export function builder(palette) {
  const names = Object.keys(palette);
  const shapes = [];
  return {
    add(name, d) {
      const c = names.indexOf(name);
      if (c < 0) throw new Error(`unknown color ${name}`);
      shapes.push({ c, d });
    },
    done: () => ({ colors: names.map((n) => palette[n]), shapes }),
  };
}
