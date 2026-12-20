import { builder, rect, circle, poly, smooth, wave, scaleAbout, place } from '../geom.js';

const CLOUD = [[-1, 0.4], [-0.95, -0.05], [-0.6, -0.15], [-0.42, -0.65], [0, -0.8], [0.3, -0.45], [0.66, -0.52], [0.95, -0.05], [1, 0.4], [0, 0.55]];

export function build() {
  const B = builder({
    sky: '#7cc4f0', haze: '#bfe4f7', glow: '#ffeeb0', sun: '#ffd866', cloud: '#fff6df',
    hillFar: '#9fd6a4', hillMid: '#63b67c', hillNear: '#3d8f63', pine: '#2f6f4f', pineLight: '#4a9a6a', trunk: '#7a5236',
    red: '#e6534e', yellow: '#fbc02d', purple: '#7e57c2', teal: '#26a69a', orange: '#fb8c00', blue: '#3f6fd1',
    rope: '#c9a36b', basket: '#8d5a34', flower: '#f48fb1',
  });

  B.add('sky', rect(0, 0, 1000, 1000));
  B.add('haze', wave([[0, 450], [250, 415], [500, 455], [750, 410], [1000, 445]]));
  B.add('glow', circle(830, 160, 108));
  B.add('sun', circle(830, 160, 68));
  for (const [x, y, w, h] of [[170, 150, 115, 50], [600, 95, 85, 36], [120, 560, 95, 40], [880, 500, 90, 38]]) {
    B.add('cloud', smooth(place(CLOUD, x, y, w, h)));
  }

  B.add('hillFar', wave([[0, 700], [150, 640], [330, 690], [520, 625], [700, 680], [860, 630], [1000, 670]]));
  B.add('hillMid', wave([[0, 790], [200, 740], [420, 800], [640, 735], [820, 790], [1000, 740]]));
  for (const [x, y, h] of [[110, 775, 120], [300, 780, 95], [560, 765, 130], [735, 765, 100], [905, 770, 115]]) {
    B.add('trunk', rect(x - 8, y - 10, 16, 40));
    B.add('pine', poly([[x - h * 0.38, y], [x, y - h * 0.7], [x + h * 0.38, y]]));
    B.add('pineLight', poly([[x - h * 0.28, y - h * 0.42], [x, y - h], [x + h * 0.28, y - h * 0.42]]));
  }
  B.add('hillNear', wave([[0, 900], [250, 850], [500, 905], [760, 860], [1000, 900]]));
  for (const [x, y] of [[140, 940], [390, 955], [630, 935], [860, 950]]) {
    B.add('flower', circle(x, y, 20));
    B.add('sun', circle(x, y, 8));
  }

  balloon(B, 330, 320, 150, ['red', 'cloud', 'yellow']);
  balloon(B, 715, 400, 96, ['purple', 'cloud', 'teal']);
  balloon(B, 520, 150, 56, ['orange', 'cloud', 'blue']);
  return B.done();
}

function balloon(B, cx, cy, R, [outer, mid, inner]) {
  const env = place(
    [[-1, 0], [-0.72, -0.72], [0, -1], [0.72, -0.72], [1, 0], [0.6, 0.82], [0.2, 1.3], [-0.2, 1.3], [-0.6, 0.82]],
    cx, cy, R,
  );
  B.add('rope', poly([[cx - R * 0.17, cy + R * 1.3], [cx + R * 0.17, cy + R * 1.3], [cx + R * 0.15, cy + R * 1.75], [cx - R * 0.15, cy + R * 1.75]]));
  B.add(outer, smooth(env));
  B.add(mid, smooth(scaleAbout(env, cx, cy, 0.6, 1)));
  B.add(inner, smooth(scaleAbout(env, cx, cy, 0.22, 1)));
  B.add('basket', rect(cx - R * 0.2, cy + R * 1.72, R * 0.4, R * 0.28));
}
