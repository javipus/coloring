import { TAU, builder, rect, circle, ellipse, poly, smooth, petal, polar, mirrorX, scaleAbout } from '../geom.js';

export function build() {
  const B = builder({
    mint: '#cdebdc', cream: '#fff5e1', leaf: '#7cc49a', leafDark: '#4f9d78',
    red: '#f25f5c', orange: '#ffb347', yellow: '#ffe066', teal: '#70c1b3', blue: '#247ba0',
    dark: '#2b2d42', pink: '#f7a1c4',
  });
  const both = (color, pts, fn = smooth) => { B.add(color, fn(pts)); B.add(color, fn(mirrorX(pts))); };
  const spots = (color, list) => {
    for (const [x, y, r] of list) { B.add(color, circle(x, y, r)); B.add(color, circle(1000 - x, y, r)); }
  };

  B.add('mint', rect(0, 0, 1000, 1000));
  for (let i = 0; i < 16; i++) B.add(i % 2 ? 'leaf' : 'leafDark', petal(500, 500, (i * TAU) / 16, 395, 492, 0.17));
  B.add('cream', circle(500, 500, 400));

  for (const [cx, cy] of [[105, 105], [895, 105], [105, 895], [895, 895]]) {
    for (let k = 0; k < 5; k++) {
      const [x, y] = polar(cx, cy, 44, (k * TAU) / 5 - Math.PI / 2);
      B.add('pink', circle(x, y, 30));
    }
    B.add('yellow', circle(cx, cy, 26));
  }

  const upper = [[492, 440], [410, 255], [265, 160], [125, 178], [92, 320], [175, 455], [335, 500]];
  both('blue', upper);
  both('teal', scaleAbout(upper, 420, 400, 0.72));
  both('yellow', scaleAbout(upper, 440, 420, 0.42));
  spots('cream', [[160, 228, 19], [128, 322, 16], [262, 190, 16]]);

  const lower = [[492, 480], [335, 525], [195, 570], [155, 705], [235, 830], [365, 800], [452, 655]];
  both('red', lower);
  both('orange', scaleAbout(lower, 400, 610, 0.66));
  both('yellow', scaleAbout(lower, 420, 590, 0.34));
  spots('cream', [[222, 745, 20], [300, 795, 14]]);

  both('dark', [[493, 322], [436, 205], [423, 212], [480, 330]], poly);
  spots('dark', [[428, 200, 15]]);
  B.add('dark', ellipse(500, 500, 24, 150));
  B.add('dark', circle(500, 335, 30));
  for (const y of [450, 520, 590]) B.add('orange', ellipse(500, y, 17, 14));
  return B.done();
}
