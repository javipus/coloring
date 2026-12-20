import { TAU, builder, rect, circle, sector, petal, polar } from '../geom.js';

export function build() {
  const B = builder({
    night: '#2b2d5b', plum: '#6d3b7a', rose: '#d9537c', coral: '#f4845f', gold: '#f7c35f',
    cream: '#fdf0c8', teal: '#2a9d8f', mint: '#9bd8c5', sky: '#5aa9e6',
  });
  const C = 500;
  B.add('night', rect(0, 0, 1000, 1000));

  // Quarter fans in the page corners.
  for (const [x, y] of [[0, 0], [1000, 0], [0, 1000], [1000, 1000]]) {
    B.add('teal', circle(x, y, 175));
    B.add('gold', circle(x, y, 120));
    B.add('rose', circle(x, y, 62));
  }

  // Each ring is a band of sectors with a petal over every sector boundary.
  const rings = [
    { r0: 330, r1: 470, n: 16, off: 0, sectors: ['plum', 'teal'], petals: ['coral', 'gold'], dot: 'cream', dotR: 15 },
    { r0: 215, r1: 330, n: 16, off: 0.5, sectors: ['sky', 'mint'], petals: ['rose', 'cream'] },
    { r0: 110, r1: 215, n: 12, off: 0, sectors: ['gold', 'coral'], petals: ['teal', 'night'], dot: 'mint', dotR: 9 },
    { r0: 38, r1: 110, n: 8, off: 0.5, sectors: ['cream', 'mint'], petals: ['plum', 'rose'] },
  ];
  for (const g of rings) {
    const step = TAU / g.n;
    const angle = (i) => -Math.PI / 2 + (i + g.off) * step;
    for (let i = 0; i < g.n; i++) B.add(g.sectors[i % 2], sector(C, C, g.r0, g.r1, angle(i), angle(i + 1)));
    for (let i = 0; i < g.n; i++) B.add(g.petals[i % 2], petal(C, C, angle(i), g.r0, g.r1 - 4, step * 0.7));
    if (g.dot) {
      for (let i = 0; i < g.n; i++) {
        const [x, y] = polar(C, C, g.r0 + (g.r1 - g.r0) * 0.55, angle(i));
        B.add(g.dot, circle(x, y, g.dotR));
      }
    }
  }
  B.add('gold', circle(C, C, 38));
  B.add('night', circle(C, C, 16));
  return B.done();
}
