import { PAGE } from './render.js';

// Works out where the visible parts of each shape are, so the game can place
// numbers and aim hints.
//
// The picture is painted at N x N with every shape in its own flat color, so
// each pixel tells which shape is on top there. Pixels on antialiased edges
// carry blended colors that decode to no shape. They count as boundary.
//
// A shape can be visible in several separate pieces when later shapes cut
// across it. Every piece gets a label at the center of its largest inscribed
// circle, found with a chamfer distance transform.
//
// Returns:
//   labels  [{ shape, x, y, size }]   page coordinates, size is the font size
//   best    per shape, { x, y, r } of its roomiest piece, or null if hidden
//   box     per shape, [x0, y0, x1, y1] of its visible pixels
export function analyze(pic, N = 512) {
  const n = pic.shapes.length;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const k = N / PAGE;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const decode = new Map();
  pic.shapes.forEach((s, i) => {
    const v = ((i + 1) * 0x9e3779) & 0xffffff;
    decode.set(v, i);
    ctx.fillStyle = `#${v.toString(16).padStart(6, '0')}`;
    ctx.fill(s.path);
  });
  const px = ctx.getImageData(0, 0, N, N).data;
  const id = new Int32Array(N * N);
  for (let p = 0; p < N * N; p++) {
    const v = (px[p * 4] << 16) | (px[p * 4 + 1] << 8) | px[p * 4 + 2];
    id[p] = decode.has(v) ? decode.get(v) : -1;
  }

  // Chamfer 3-4 distance to the nearest pixel of another shape.
  const dist = new Uint16Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const p = y * N + x, v = id[p];
      const inner = v >= 0 && x > 0 && y > 0 && x < N - 1 && y < N - 1 &&
        id[p - 1] === v && id[p + 1] === v && id[p - N] === v && id[p + N] === v;
      dist[p] = inner ? 65535 : 0;
    }
  }
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const p = y * N + x;
      dist[p] = Math.min(dist[p], dist[p - 1] + 3, dist[p - N] + 3, dist[p - N - 1] + 4, dist[p - N + 1] + 4);
    }
  }
  for (let y = N - 2; y > 0; y--) {
    for (let x = N - 2; x > 0; x--) {
      const p = y * N + x;
      dist[p] = Math.min(dist[p], dist[p + 1] + 3, dist[p + N] + 3, dist[p + N + 1] + 4, dist[p + N - 1] + 4);
    }
  }

  // Flood-fill the pieces. Each piece remembers its deepest pixel.
  const seen = new Uint8Array(N * N);
  const stack = new Int32Array(N * N);
  const pieces = Array.from({ length: n }, () => []);
  const box = Array.from({ length: n }, () => [PAGE, PAGE, 0, 0]);
  for (let start = 0; start < N * N; start++) {
    const v = id[start];
    if (v < 0 || seen[start]) continue;
    let top = 0, bestP = start;
    stack[top++] = start;
    seen[start] = 1;
    const b = box[v];
    while (top) {
      const p = stack[--top];
      if (dist[p] > dist[bestP]) bestP = p;
      const x = p % N, y = (p - x) / N;
      if (x / k < b[0]) b[0] = x / k;
      if (y / k < b[1]) b[1] = y / k;
      if ((x + 1) / k > b[2]) b[2] = (x + 1) / k;
      if ((y + 1) / k > b[3]) b[3] = (y + 1) / k;
      if (x > 0 && !seen[p - 1] && id[p - 1] === v) { seen[p - 1] = 1; stack[top++] = p - 1; }
      if (x < N - 1 && !seen[p + 1] && id[p + 1] === v) { seen[p + 1] = 1; stack[top++] = p + 1; }
      if (y > 0 && !seen[p - N] && id[p - N] === v) { seen[p - N] = 1; stack[top++] = p - N; }
      if (y < N - 1 && !seen[p + N] && id[p + N] === v) { seen[p + N] = 1; stack[top++] = p + N; }
    }
    const x = bestP % N, y = (bestP - x) / N;
    pieces[v].push({ x: (x + 0.5) / k, y: (y + 0.5) / k, r: (dist[bestP] / 3 + 0.5) / k });
  }

  const labels = [];
  const best = pieces.map((list, shape) => {
    if (!list.length) return null;
    list.sort((a, b) => b.r - a.r);
    const wide = pic.shapes[shape].c >= 9 ? 0.8 : 1;
    list.forEach((piece, j) => {
      if (j > 0 && piece.r < 4.5) return;
      const size = Math.max(3, Math.min(26, Math.round(piece.r * 0.95 * wide)));
      labels.push({ shape, x: piece.x, y: piece.y, size });
    });
    return list[0];
  });
  labels.sort((a, b) => a.size - b.size);
  return { labels, best, box };
}
