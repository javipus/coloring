import { builder, rect, circle, ellipse, poly, smooth, wave, star, blade } from '../geom.js';

export function build() {
  const B = builder({
    shallow: '#62b6d9', mid: '#2f86b5', deep: '#1f5f8b', sand: '#f1d9a0', sandDark: '#dcbc7c',
    weed: '#3f9d6b', weedDark: '#2c7a55', coral: '#f0717b', coralPink: '#f7a5b8', rock: '#6b708d',
    orange: '#f79a3e', cream: '#fdf3e0', yellow: '#ffd24a', purple: '#7a5bb5', dark: '#2a2f45',
    bubble: '#d6f1fb', star: '#f4c542',
  });

  B.add('shallow', rect(0, 0, 1000, 1000));
  B.add('mid', wave([[0, 300], [200, 260], [450, 310], [700, 255], [1000, 300]]));
  B.add('deep', wave([[0, 560], [250, 520], [500, 570], [780, 515], [1000, 560]]));

  // Seaweed, coral and rock stand behind the sand ridges.
  for (const [x, h, w, lean, c] of [[70, 330, 26, 30, 'weedDark'], [130, 420, 28, -25, 'weed'], [195, 290, 24, 35, 'weedDark'], [935, 380, 26, -30, 'weed'], [985, 280, 24, 20, 'weedDark']]) {
    B.add(c, blade(x, 900, h, w, lean));
  }
  for (const [x, y, r, c] of [[735, 790, 48, 'coralPink'], [800, 745, 58, 'coral'], [865, 790, 50, 'coralPink'], [795, 815, 44, 'coral']]) {
    B.add(c, circle(x, y, r));
  }
  B.add('rock', smooth([[250, 900], [270, 800], [340, 760], [420, 790], [450, 900]]));
  B.add('sandDark', wave([[0, 845], [300, 805], [600, 850], [1000, 808]]));
  B.add('sand', wave([[0, 905], [250, 872], [550, 918], [800, 878], [1000, 902]]));
  B.add('star', star(560, 945, 5, 46, 20, -1.2));
  B.add('coralPink', ellipse(140, 950, 34, 20));
  B.add('cream', ellipse(140, 950, 14, 9));

  // Big fish, facing left.
  B.add('yellow', poly([[640, 430], [800, 320], [765, 430], [800, 540]]));
  B.add('yellow', smooth([[390, 345], [470, 245], [610, 290], [570, 350]]));
  B.add('yellow', smooth([[430, 520], [500, 600], [580, 570], [560, 510]]));
  B.add('orange', ellipse(480, 430, 190, 110));
  B.add('cream', ellipse(425, 430, 28, 92));
  B.add('cream', ellipse(550, 430, 24, 78));
  B.add('yellow', ellipse(490, 468, 44, 20, 0.45));
  B.add('cream', circle(345, 405, 24));
  B.add('dark', circle(340, 405, 11));

  smallFish(B, 190, 180, 1, 1, 'purple', 'coralPink');
  smallFish(B, 800, 620, 0.85, -1, 'yellow', 'orange');
  smallFish(B, 130, 660, 0.7, 1, 'coral', 'yellow');

  // Jellyfish.
  for (const [x, lean] of [[790, -14], [822, 6], [855, 18]]) B.add('coralPink', blade(x, 335, -150, 9, lean));
  B.add('purple', smooth([[755, 335], [772, 265], [822, 238], [872, 265], [890, 335], [822, 352]]));
  B.add('coralPink', ellipse(822, 300, 34, 20));

  for (const [x, y, r] of [[300, 250, 18], [282, 195, 12], [305, 150, 8], [660, 190, 20], [690, 130, 12], [70, 470, 14], [920, 180, 16]]) {
    B.add('bubble', circle(x, y, r));
  }
  return B.done();
}

// dir = 1 faces right, -1 faces left.
function smallFish(B, cx, cy, s, dir, body, tail) {
  const X = (v) => cx + v * s * dir;
  B.add(tail, poly([[X(-45), cy], [X(-100), cy - 38 * s], [X(-85), cy], [X(-100), cy + 38 * s]]));
  B.add(body, ellipse(cx, cy, 62 * s, 36 * s));
  B.add(tail, ellipse(X(-5), cy + 6 * s, 20 * s, 10 * s));
  B.add('cream', circle(X(32), cy - 8 * s, 10 * s));
}
