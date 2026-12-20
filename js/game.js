import { TAU } from './geom.js';
import { PAGE, drawPicture, drawNumbers } from './render.js';
import { analyze } from './analyze.js';
import { loadSave, writeSave } from './store.js';

const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  fit: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  restart: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

// Message handlers that the iOS app installs on its web view. In a browser
// this is undefined and the game uses web APIs.
const native = window.webkit?.messageHandlers;

function buzz() {
  if (native?.haptic) native.haptic.postMessage('light');
  else navigator.vibrate?.(8);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function textOn(hex) {
  const v = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
  return lum > 150 ? '#1d1d24' : '#fff';
}

// Mounts the coloring screen for a picture inside root.
// Returns a function that tears it down.
export function mountGame(root, pic, onExit) {
  root.innerHTML = `
    <div class="game">
      <header class="bar">
        <button class="icon" data-act="back" aria-label="Back to gallery">${ICON.back}</button>
        <div class="bar-title"><strong></strong><span class="pct"></span></div>
        <button class="icon" data-act="hint" aria-label="Show an empty cell">${ICON.hint}</button>
        <button class="icon" data-act="fit" aria-label="Fit picture to screen">${ICON.fit}</button>
        <button class="icon" data-act="restart" aria-label="Start over">${ICON.restart}</button>
      </header>
      <div class="stage"><canvas></canvas></div>
      <footer class="palette"></footer>
      <footer class="finished" hidden>
        <p>Finished</p>
        <div>
          <button data-act="replay">Replay</button>
          <button data-act="save">Save image</button>
          <button data-act="back">Gallery</button>
        </div>
      </footer>
      <div class="confirm" hidden>
        <div role="alertdialog" aria-label="Start over">
          <p>Clear this picture and start over?</p>
          <button data-act="cancel">Cancel</button>
          <button data-act="clear">Start over</button>
        </div>
      </div>
    </div>`;
  const el = root.firstElementChild;
  const stage = el.querySelector('.stage');
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const paletteEl = el.querySelector('.palette');
  const finishedEl = el.querySelector('.finished');
  const pctEl = el.querySelector('.pct');
  const confirmEl = el.querySelector('.confirm');
  el.querySelector('.bar-title strong').textContent = pic.title;

  const n = pic.shapes.length;
  const info = analyze(pic);
  // Shapes that are fully covered by later ones cannot be tapped.
  // They start out filled and stay out of the counts.
  const hidden = Uint8Array.from(info.best, (b) => (b ? 0 : 1));
  const filled = Uint8Array.from(hidden);
  const total = new Array(pic.colors.length).fill(0);
  const count = new Array(pic.colors.length).fill(0);
  pic.shapes.forEach((s, i) => { if (!hidden[i]) total[s.c]++; });
  const cells = total.reduce((a, b) => a + b, 0);

  const save = loadSave(pic.id);
  save.order = [...new Set(save.order)].filter((i) => Number.isInteger(i) && i >= 0 && i < n && !hidden[i]);
  for (const i of save.order) { filled[i] = 1; count[pic.shapes[i].c]++; }

  let sel = -1;
  let replay = null;
  let dead = false;
  const anims = new Map();
  const view = { s: 1, x: 0, y: 0 };
  let W = 0, H = 0, fitScale = 1, tween = null, frame = 0;

  // ---- palette -------------------------------------------------------------

  paletteEl.innerHTML = pic.colors.map((hex, c) => `
    <button class="swatch" data-c="${c}" style="--c:${hex};--t:${textOn(hex)}" aria-label="Color ${c + 1}">
      <span class="num">${c + 1}</span>${ICON.check}
    </button>`).join('');
  const swatches = [...paletteEl.children];

  function refreshUI() {
    const done = save.order.length;
    pctEl.textContent = `${Math.floor((done / cells) * 100)}%`;
    swatches.forEach((b, c) => {
      b.classList.toggle('sel', c === sel);
      b.classList.toggle('done', count[c] >= total[c]);
      b.style.setProperty('--p', `${(count[c] / total[c]) * 360}deg`);
    });
    const complete = done >= cells;
    paletteEl.hidden = complete;
    finishedEl.hidden = !complete;
  }

  function select(c) {
    sel = c;
    refreshUI();
    if (c >= 0) swatches[c].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    draw();
  }

  function nextOpenColor(from) {
    for (let k = 1; k <= pic.colors.length; k++) {
      const c = (from + k) % pic.colors.length;
      if (count[c] < total[c]) return c;
    }
    return -1;
  }

  // ---- view ----------------------------------------------------------------

  function fitView() {
    return { s: fitScale, x: (W - PAGE * fitScale) / 2, y: (H - PAGE * fitScale) / 2 };
  }

  function clampView() {
    view.s = clamp(view.s, fitScale * 0.8, fitScale * 14);
    view.x = clamp(view.x, W / 2 - PAGE * view.s, W / 2);
    view.y = clamp(view.y, H / 2 - PAGE * view.s, H / 2);
  }

  function zoomAt(cx, cy, factor) {
    const s = clamp(view.s * factor, fitScale * 0.8, fitScale * 14);
    const f = s / view.s;
    view.x = cx - (cx - view.x) * f;
    view.y = cy - (cy - view.y) * f;
    view.s = s;
    clampView();
    draw();
  }

  function glideTo(to) {
    tween = { from: { ...view }, to, t0: performance.now(), dur: 380 };
    draw();
  }

  function resize() {
    const wasFit = W === 0 || Math.abs(view.s - fitScale) < 1e-6;
    W = stage.clientWidth;
    H = stage.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    fitScale = (Math.min(W, H) / PAGE) * 0.94;
    if (wasFit) Object.assign(view, fitView());
    clampView();
    draw();
  }

  // ---- drawing ---------------------------------------------------------------

  function draw() {
    if (!frame && !dead) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    if (tween) {
      const t = Math.min(1, (now - tween.t0) / tween.dur);
      const e = t * t * (3 - 2 * t);
      for (const k of ['s', 'x', 'y']) view[k] = tween.from[k] + (tween.to[k] - tween.from[k]) * e;
      if (t >= 1) tween = null;
    }
    if (replay) stepReplay(now);
    for (const [i, a] of anims) if (now - a.t0 >= a.dur) anims.delete(i);

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y);
    ctx.shadowColor = 'rgba(40, 30, 20, 0.18)';
    ctx.shadowBlur = 24 * dpr;
    ctx.shadowOffsetY = 6 * dpr;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAGE, PAGE);
    ctx.shadowColor = 'transparent';
    drawPicture(ctx, pic, filled, { sel: replay ? -1 : sel, lw: Math.max(1.2, 0.9 / view.s), anims, now });
    if (!replay) drawNumbers(ctx, pic, filled, info.labels, { sel, scale: view.s });

    if (tween || replay || anims.size) draw();
  }

  // ---- filling ---------------------------------------------------------------

  const probe = document.createElement('canvas').getContext('2d');

  function shapeAt(x, y) {
    if (x < 0 || y < 0 || x > PAGE || y > PAGE) return -1;
    for (let i = n - 1; i >= 0; i--) {
      if (!hidden[i] && probe.isPointInPath(pic.shapes[i].path, x, y)) return i;
    }
    return -1;
  }

  const open = (i) => i >= 0 && !filled[i] && pic.shapes[i].c === sel;

  function spread(i, x, y, dur = 420) {
    const b = info.box[i];
    const r = Math.max(Math.hypot(x - b[0], y - b[1]), Math.hypot(x - b[2], y - b[1]),
      Math.hypot(x - b[0], y - b[3]), Math.hypot(x - b[2], y - b[3]));
    anims.set(i, { kind: 'fill', x, y, r, t0: performance.now(), dur });
  }

  function fill(i, x, y) {
    const c = pic.shapes[i].c;
    filled[i] = 1;
    count[c]++;
    save.order.push(i);
    save.done = save.order.length >= cells;
    writeSave(pic.id, save);
    spread(i, x, y);
    buzz();
    if (save.done) {
      sel = -1;
      setTimeout(() => { if (!dead) { glideTo(fitView()); confetti(el, pic.colors); } }, 350);
    } else if (count[c] >= total[c]) {
      sel = nextOpenColor(c);
    }
    refreshUI();
    draw();
  }

  // A tap fills the cell under the finger if it takes the selected color.
  // Otherwise a matching cell within a fingertip of the tap is filled, so
  // that small cells stay reachable. A tap on another empty cell flashes it.
  function tap(px, py) {
    if (replay || sel < 0) return;
    const x = (px - view.x) / view.s, y = (py - view.y) / view.s;
    const i = shapeAt(x, y);
    if (open(i)) return fill(i, x, y);
    const r = 14 / view.s;
    for (let k = 0; k < 8; k++) {
      const j = shapeAt(x + r * Math.cos((k * TAU) / 8), y + r * Math.sin((k * TAU) / 8));
      if (open(j)) return fill(j, x, y);
    }
    if (i >= 0 && !filled[i]) {
      anims.set(i, { kind: 'flash', color: '#e5484d', t0: performance.now(), dur: 380 });
      draw();
    }
  }

  // A long press picks up the color of the cell under the finger.
  function pick(px, py) {
    if (replay) return;
    const i = shapeAt((px - view.x) / view.s, (py - view.y) / view.s);
    if (i >= 0 && !filled[i]) { buzz(); select(pic.shapes[i].c); }
  }

  // Glides to the empty cell of the selected color that is closest to the
  // middle of the screen, zooming in until the cell spans about a third of the screen.
  function hint() {
    if (replay || sel < 0) return;
    const cx = (W / 2 - view.x) / view.s, cy = (H / 2 - view.y) / view.s;
    let target = -1, bestD = Infinity;
    for (let i = 0; i < n; i++) {
      if (!open(i)) continue;
      const d = Math.hypot(info.best[i].x - cx, info.best[i].y - cy);
      if (d < bestD) { bestD = d; target = i; }
    }
    if (target < 0) return;
    const b = info.best[target];
    const [x0, y0, x1, y1] = info.box[target];
    const roomy = (Math.min(W, H) * 0.3) / Math.max(x1 - x0, y1 - y0);
    const s = clamp(Math.max(view.s, roomy), fitScale, fitScale * 14);
    glideTo({ s, x: W / 2 - b.x * s, y: H / 2 - b.y * s });
    anims.set(target, { kind: 'flash', color: pic.colors[sel], t0: performance.now() + 200, dur: 1100 });
  }

  // ---- finished picture ------------------------------------------------------

  function startReplay() {
    if (replay) return;
    anims.clear();
    filled.set(hidden);
    replay = { order: save.order.slice(), shown: 0, t0: performance.now() + 300 };
    replay.dur = clamp(replay.order.length * 45, 2500, 9000);
    glideTo(fitView());
  }

  function stepReplay(now) {
    const { order } = replay;
    const due = Math.min(order.length, Math.floor(((now - replay.t0) / replay.dur) * order.length));
    while (replay.shown < due) {
      const i = order[replay.shown++];
      filled[i] = 1;
      spread(i, info.best[i].x, info.best[i].y, 300);
    }
    if (replay.shown >= order.length) replay = null;
  }

  async function saveImage() {
    const out = document.createElement('canvas');
    out.width = out.height = 1600;
    const c = out.getContext('2d');
    c.scale(1.6, 1.6);
    drawPicture(c, pic, filled, { lw: 1.2 });
    if (native?.share) return native.share.postMessage(out.toDataURL('image/png'));
    const blob = await new Promise((res) => out.toBlob(res, 'image/png'));
    const file = new File([blob], `${pic.id}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function restart() {
    if (replay || !save.order.length) return;
    confirmEl.hidden = false;
  }

  function clearAll() {
    confirmEl.hidden = true;
    save.order = [];
    save.done = false;
    writeSave(pic.id, save);
    anims.clear();
    filled.set(hidden);
    count.fill(0);
    select(nextOpenColor(-1));
  }

  // ---- input -----------------------------------------------------------------

  const pointers = new Map();
  let gesture = null, longTimer = 0;
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.set(e.pointerId, p);
    clearTimeout(longTimer);
    tween = null;
    if (pointers.size === 1) {
      gesture = { x: p.x, y: p.y, moved: false, held: false };
      const g = gesture;
      longTimer = setTimeout(() => { if (!g.moved) { g.held = true; pick(g.x, g.y); } }, 480);
    } else if (gesture) {
      gesture.moved = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev || !gesture) return;
    const p = local(e);
    if (pointers.size === 1) {
      if (!gesture.moved && Math.hypot(p.x - gesture.x, p.y - gesture.y) > 8) gesture.moved = true;
      if (gesture.moved) {
        view.x += p.x - prev.x;
        view.y += p.y - prev.y;
        clampView();
        draw();
      }
    } else if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
      const d1 = Math.hypot(p.x - other.x, p.y - other.y) || 1;
      view.x += (p.x - prev.x) / 2;
      view.y += (p.y - prev.y) / 2;
      zoomAt((p.x + other.x) / 2, (p.y + other.y) / 2, d1 / d0);
    }
    pointers.set(e.pointerId, p);
  });

  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    clearTimeout(longTimer);
    const g = gesture;
    if (pointers.size === 0) gesture = null;
    if (e.type === 'pointerup' && g && !g.moved && !g.held && pointers.size === 0) tap(g.x, g.y);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = local(e);
    tween = null;
    zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  el.addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch');
    if (sw) return select(+sw.dataset.c);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') onExit();
    else if (act === 'hint') hint();
    else if (act === 'fit') glideTo(fitView());
    else if (act === 'restart') restart();
    else if (act === 'cancel') confirmEl.hidden = true;
    else if (act === 'clear') clearAll();
    else if (act === 'replay') startReplay();
    else if (act === 'save') saveImage();
  });

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();
  select(save.order.length >= cells ? -1 : nextOpenColor(-1));

  return () => {
    dead = true;
    ro.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(longTimer);
  };
}

// A short burst of paper bits in the picture's own colors.
function confetti(host, colors) {
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  host.append(cv);
  const w = (cv.width = host.clientWidth), h = (cv.height = host.clientHeight);
  const c = cv.getContext('2d');
  const bits = Array.from({ length: 140 }, (_, i) => ({
    x: w / 2 + (Math.random() - 0.5) * w * 0.3, y: h * 0.45,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 4,
    size: 5 + Math.random() * 7, spin: Math.random() * TAU, color: colors[i % colors.length],
  }));
  const t0 = performance.now();
  (function tick(now) {
    const age = now - t0;
    if (age > 2800 || !cv.isConnected) return cv.remove();
    c.clearRect(0, 0, w, h);
    c.globalAlpha = Math.min(1, (2800 - age) / 600);
    for (const b of bits) {
      b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.spin += 0.2;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.spin);
      c.fillStyle = b.color;
      c.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      c.restore();
    }
    requestAnimationFrame(tick);
  })(t0);
}
