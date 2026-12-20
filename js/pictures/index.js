import { build as mandala } from './mandala.js';
import { build as sunset } from './sunset.js';
import { build as quilt } from './quilt.js';
import { build as balloons } from './balloons.js';
import { build as reef } from './reef.js';
import { build as cat } from './cat.js';
import { build as butterfly } from './butterfly.js';
import { build as succulents } from './succulents.js';

export const pictures = [
  { id: 'cat', title: 'Ginger Cat', build: cat },
  { id: 'balloons', title: 'Balloon Morning', build: balloons },
  { id: 'butterfly', title: 'Butterfly', build: butterfly },
  { id: 'reef', title: 'Reef', build: reef },
  { id: 'succulents', title: 'Plant Shelf', build: succulents },
  { id: 'mandala', title: 'Mandala', build: mandala },
  { id: 'quilt', title: 'Patchwork', build: quilt },
  { id: 'sunset', title: 'Low-poly Sunset', build: sunset },
];

const cache = new Map();

// Builds a picture once, drops palette entries that no shape uses, and attaches
// a Path2D to every shape. Color numbers shown to the player are index + 1.
export function getPicture(id) {
  if (cache.has(id)) return cache.get(id);
  const def = pictures.find((p) => p.id === id);
  if (!def) return null;
  const raw = def.build();
  const used = [...new Set(raw.shapes.map((s) => s.c))].sort((a, b) => a - b);
  const pic = {
    id: def.id,
    title: def.title,
    colors: used.map((c) => raw.colors[c]),
    shapes: raw.shapes.map((s) => ({ c: used.indexOf(s.c), path: new Path2D(s.d) })),
  };
  cache.set(id, pic);
  return pic;
}
