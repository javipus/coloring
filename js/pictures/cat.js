import { TAU, builder, circle, ellipse, poly, smooth, sector, mirrorX } from '../geom.js';

export function build() {
  const B = builder({
    peach: '#ffd9a0', apricot: '#ffc27a', fur: '#f29f4b', stripe: '#c9712a', cream: '#fff1dc',
    pink: '#f59aa5', eye: '#7ecb8f', dark: '#2d2a32', collar: '#3a86c8', bell: '#ffd23f',
  });
  const both = (color, pts, fn = poly) => { B.add(color, fn(pts)); B.add(color, fn(mirrorX(pts))); };

  for (let i = 0; i < 16; i++) B.add(i % 2 ? 'peach' : 'apricot', sector(500, 520, 0, 900, (i * TAU) / 16, ((i + 1) * TAU) / 16));

  B.add('fur', smooth([[240, 1060], [265, 860], [380, 760], [620, 760], [735, 860], [760, 1060]]));
  B.add('cream', ellipse(500, 950, 115, 110));
  B.add('collar', ellipse(500, 770, 195, 48));

  both('fur', [[255, 340], [245, 105], [455, 235]]);
  both('pink', [[290, 300], [283, 172], [400, 245]]);
  B.add('fur', ellipse(500, 470, 290, 250));

  B.add('stripe', poly([[478, 226], [522, 226], [500, 335]]));
  both('stripe', [[400, 248], [438, 236], [446, 328]]);
  both('stripe', [[222, 440], [312, 456], [226, 482]]);
  both('stripe', [[234, 520], [318, 516], [248, 562]]);

  B.add('cream', ellipse(500, 645, 72, 52));
  B.add('cream', ellipse(438, 595, 86, 66));
  B.add('cream', ellipse(562, 595, 86, 66));
  B.add('pink', smooth([[466, 532], [534, 532], [500, 570]]));

  for (const x of [385, 615]) {
    B.add('eye', ellipse(x, 440, 56, 62));
    B.add('dark', ellipse(x, 440, 19, 50));
    B.add('cream', circle(x + 14, 414, 10));
  }

  B.add('bell', circle(500, 822, 32));
  B.add('dark', circle(500, 832, 9));
  return B.done();
}
