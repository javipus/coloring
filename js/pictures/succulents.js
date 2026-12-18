import { TAU, builder, rect, circle, ellipse, poly, petal, blade } from '../geom.js';

export function build() {
  const B = builder({
    wall: '#f6e7d8', wallStripe: '#efd5c0', shelf: '#b07a4f', shelfDark: '#8c5a36', skirting: '#d8b99c',
    terracotta: '#d9744f', terracottaRim: '#c05a38', blue: '#5b8fb9', blueRim: '#3f6f96',
    yellow: '#f2c14e', yellowRim: '#d9a02e', green: '#5fa777', greenDark: '#3f8560', greenLight: '#8cc9a1',
    flower: '#ef6f91', paper: '#fffaf0', sun: '#f7b267',
  });

  for (let i = 0; i < 10; i++) B.add(i % 2 ? 'wall' : 'wallStripe', rect(i * 100, 0, 100, 770));
  B.add('skirting', rect(0, 840, 1000, 160));
  for (const x of [170, 830]) B.add('shelfDark', poly([[x - 60, 840], [x + 60, 840], [x, 930]]));
  B.add('shelf', rect(0, 760, 1000, 50));
  B.add('shelfDark', rect(0, 810, 1000, 30));

  // Framed picture on the wall.
  B.add('shelfDark', rect(395, 60, 210, 180));
  B.add('paper', rect(415, 80, 170, 140));
  B.add('sun', circle(500, 150, 34));
  B.add('green', poly([[415, 220], [415, 190], [470, 160], [530, 195], [585, 170], [585, 220]]));

  // Cactus.
  B.add('greenDark', ellipse(118, 470, 30, 62));
  B.add('greenDark', ellipse(284, 430, 30, 72));
  B.add('green', ellipse(200, 470, 62, 155));
  B.add('greenLight', ellipse(200, 480, 17, 130));
  B.add('flower', circle(200, 318, 26));
  B.add('sun', circle(200, 318, 10));
  pot(B, 200, 600, 190, 'terracotta', 'terracottaRim');

  // Rosette. Only the leaves that point above the pot rim are drawn.
  const tiers = [[10, 30, 185, 'greenDark', 0], [8, 22, 130, 'green', 0.5], [6, 12, 78, 'greenLight', 0]];
  for (const [n, r0, r1, color, off] of tiers) {
    for (let i = 0; i < n; i++) {
      const a = ((i + off) * TAU) / n;
      if (Math.sin(a) < 0.3) B.add(color, petal(500, 570, a, r0, r1, (TAU / n) * 0.62));
    }
  }
  B.add('flower', circle(500, 570, 20));
  pot(B, 500, 620, 210, 'blue', 'blueRim');

  // Snake plant.
  for (const [x, h, w, lean, c] of [[755, 330, 28, -50, 'greenDark'], [845, 300, 26, 50, 'green'], [800, 420, 30, 6, 'greenLight'], [780, 215, 20, -14, 'green']]) {
    B.add(c, blade(x, 650, h, w, lean));
  }
  pot(B, 800, 610, 180, 'yellow', 'yellowRim');
  return B.done();
}

function pot(B, cx, top, w, body, rim) {
  B.add(body, poly([[cx - w / 2, top], [cx + w / 2, top], [cx + w * 0.36, 760], [cx - w * 0.36, 760]]));
  B.add(rim, rect(cx - w * 0.56, top - 28, w * 1.12, 40));
}
