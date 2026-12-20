import { builder, poly } from '../geom.js';

// Patchwork of 5x5 blocks. Blocks alternate between a pinwheel and a
// diamond-in-square, each made of 8 triangles.
export function build() {
  const B = builder({
    navy: '#27406b', brick: '#c8553d', mustard: '#e9b44c', cream: '#f6ead2', sage: '#8fb39a', sky: '#7fb6d6',
  });
  const S = 200;
  const pairs = [['navy', 'cream'], ['brick', 'mustard'], ['sage', 'cream'], ['sky', 'navy']];
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
      const x = i * S, y = j * S, m = S / 2;
      const c = [x + m, y + m];
      const rim = [[x, y], [x + m, y], [x + S, y], [x + S, y + m], [x + S, y + S], [x + m, y + S], [x, y + S], [x, y + m]];
      const [a, b] = pairs[(i * 2 + j * 3) % pairs.length];
      if ((i + j) % 2 === 0) {
        for (let k = 0; k < 8; k++) B.add(k % 2 ? a : b, poly([c, rim[k], rim[(k + 1) % 8]]));
      } else {
        for (let k = 0; k < 4; k++) {
          const corner = rim[k * 2], e0 = rim[(k * 2 + 7) % 8], e1 = rim[k * 2 + 1];
          B.add(k % 2 ? a : b, poly([e0, corner, e1]));
          B.add(k % 2 ? 'mustard' : 'brick', poly([c, e0, e1]));
        }
      }
    }
  }
  return B.done();
}
