import { pictures, getPicture } from './pictures/index.js';
import { loadSave } from './store.js';
import { drawPicture } from './render.js';
import { mountGame } from './game.js';

const app = document.getElementById('app');
const FILTERS = [['all', 'All'], ['progress', 'In progress'], ['done', 'Finished']];
let unmount = null;
let filter = 'all';

function route() {
  unmount?.();
  unmount = null;
  const m = location.hash.match(/^#\/p\/([\w-]+)$/);
  const pic = m && getPicture(m[1]);
  if (pic) unmount = mountGame(app, pic, () => { location.hash = '#/'; });
  else showGallery();
}

function showGallery() {
  const items = pictures.map((def) => {
    const pic = getPicture(def.id);
    const save = loadSave(def.id);
    const status = save.done ? 'done' : save.order.length ? 'progress' : 'new';
    return { pic, save, status };
  }).filter((it) => filter === 'all' || it.status === filter);

  app.innerHTML = `
    <div class="gallery">
      <header class="top">
        <h1>Tintwork</h1>
        <nav class="tabs">${FILTERS.map(([id, label]) =>
          `<button data-filter="${id}" class="${id === filter ? 'on' : ''}">${label}</button>`).join('')}</nav>
      </header>
      <main class="grid">${items.map(({ pic, save, status }) => `
        <a class="card" href="#/p/${pic.id}">
          <canvas width="400" height="400"></canvas>
          <div class="meta">
            <strong>${pic.title}</strong>
            <span>${status === 'done' ? 'Finished' : `${pic.shapes.length} cells, ${pic.colors.length} colors`}</span>
          </div>
          ${status === 'progress' ? `<div class="meter"><i style="width:${(save.order.length / pic.shapes.length) * 100}%"></i></div>` : ''}
        </a>`).join('') || '<p class="empty">Nothing here yet.</p>'}
      </main>
    </div>`;

  app.querySelectorAll('.card canvas').forEach((cv, k) => {
    const { pic, save } = items[k];
    const filled = new Uint8Array(pic.shapes.length);
    for (const i of save.order) filled[i] = 1;
    const ctx = cv.getContext('2d');
    ctx.scale(0.4, 0.4);
    drawPicture(ctx, pic, filled, { lw: 2.5 });
  });
  app.querySelector('.tabs').addEventListener('click', (e) => {
    const f = e.target.dataset.filter;
    if (f) { filter = f; showGallery(); }
  });
}

addEventListener('hashchange', route);
route();

// Offline support for the web version. The iOS app serves its files from the
// bundle on app://, where service workers are unavailable and unnecessary.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
