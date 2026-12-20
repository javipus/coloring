// Progress lives in localStorage, one entry per picture:
// { order: [shape index, ...] in the order the player filled them, done: boolean }.

const key = (id) => `tintwork:v1:${id}`;

export function loadSave(id) {
  try {
    const s = JSON.parse(localStorage.getItem(key(id)));
    if (s && Array.isArray(s.order)) return { order: s.order, done: !!s.done };
  } catch {}
  return { order: [], done: false };
}

export function writeSave(id, save) {
  try { localStorage.setItem(key(id), JSON.stringify(save)); } catch {}
}
