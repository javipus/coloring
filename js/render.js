import { TAU } from './geom.js';

export const PAGE = 1000;
const LINE = '#9a9aa6';
const HIGHLIGHT = '#c5c8d4';

const easeOut = (t) => 1 - (1 - t) ** 3;

// Paints the page in the current transform of ctx. Shapes go down in paint
// order: a filled shape gets its palette color, an unfilled one stays white
// with a gray outline, or gray if it belongs to the selected color.
// anims maps a shape index to a running effect:
//   fill:  the color spreads as a growing disc from the tapped point
//   flash: a translucent color fades out over the shape
export function drawPicture(ctx, pic, filled, { sel = -1, lw = 1.5, anims = null, now = 0 } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PAGE, PAGE);
  ctx.clip();
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  for (let i = 0; i < pic.shapes.length; i++) {
    const s = pic.shapes[i];
    const color = pic.colors[s.c];
    const a = anims && anims.get(i);
    if (filled[i] && !a) {
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.fill(s.path);
      ctx.stroke(s.path);
      continue;
    }
    ctx.fillStyle = !filled[i] && s.c === sel ? HIGHLIGHT : '#fff';
    ctx.fill(s.path);
    if (a) {
      const t = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
      ctx.save();
      ctx.clip(s.path);
      if (a.kind === 'fill') {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r * easeOut(t), 0, TAU);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.55 * (1 - t);
        ctx.fillStyle = a.color;
        ctx.fillRect(0, 0, PAGE, PAGE);
      }
      ctx.restore();
    }
    ctx.strokeStyle = LINE;
    ctx.stroke(s.path);
  }
  ctx.restore();
}

// Writes the color number at every label whose cell is still empty.
// Labels that would come out smaller than minPx on screen are left out,
// and show up once the player zooms in.
export function drawNumbers(ctx, pic, filled, labels, { sel, scale, minPx = 6.5 }) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let font = 0;
  for (const l of labels) {
    if (filled[l.shape] || l.size * scale < minPx) continue;
    if (l.size !== font) { font = l.size; ctx.font = `600 ${font}px system-ui, sans-serif`; }
    const c = pic.shapes[l.shape].c;
    ctx.fillStyle = c === sel ? '#1d1d24' : '#6b6b78';
    ctx.fillText(String(c + 1), l.x, l.y + font * 0.06);
  }
}
