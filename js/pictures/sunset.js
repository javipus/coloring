import { builder, poly, rng } from '../geom.js';

// Low-poly sunset. A jittered grid is cut into triangles, and every triangle
// takes the color that the scene function gives at its centroid.
export function build() {
  const B = builder({
    dusk: '#3b2a6b', violet: '#8a3f8f', pink: '#e0567a', orange: '#f88d5b', amber: '#fdc55d',
    sun: '#fff1b0', far: '#6a68ad', farShade: '#4b4985', snow: '#e9e6f5',
    near: '#2f3a6b', nearShade: '#1f2547', water: '#3e6fa3', deep: '#2a4d7c', glow: '#f4a36b',
  });
  const rand = rng(7);
  const N = 14, S = 1000 / N;

  const pts = [];
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const edgeX = i === 0 || i === N, edgeY = j === 0 || j === N;
      pts.push([i * S + (edgeX ? 0 : (rand() - 0.5) * S * 0.42), j * S + (edgeY ? 0 : (rand() - 0.5) * S * 0.42)]);
    }
  }
  const P = (i, j) => pts[j * (N + 1) + i];

  const peaks = (x, list) => {
    let best = { h: 0, side: 0 };
    for (const [px, h, slope] of list) {
      const v = h - Math.abs(x - px) * slope;
      if (v > best.h) best = { h: v, side: x < px ? 0 : 1 };
    }
    return best;
  };
  const HORIZON = 700;

  function colorAt(x, y) {
    if (y > HORIZON) {
      if (Math.abs(x - 350) < 50 && y < 900) return 'glow';
      return y < 840 ? 'water' : 'deep';
    }
    const near = peaks(x, [[190, 230, 0.75], [860, 250, 0.7]]);
    if (y > HORIZON - near.h) return near.side ? 'nearShade' : 'near';
    const far = peaks(x, [[640, 400, 0.85], [60, 300, 0.8]]);
    if (y > HORIZON - far.h) {
      if (y < HORIZON - far.h + 80 && far.h > 230) return 'snow';
      return far.side ? 'farShade' : 'far';
    }
    if (Math.hypot(x - 350, y - 440) < 115) return 'sun';
    return y < 120 ? 'dusk' : y < 250 ? 'violet' : y < 380 ? 'pink' : y < 520 ? 'orange' : 'amber';
  }

  const tri = (a, b, c) => B.add(colorAt((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3), poly([a, b, c]));
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      if (rand() < 0.5) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    }
  }
  return B.done();
}
