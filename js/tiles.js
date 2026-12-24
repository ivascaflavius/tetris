// tiles.js
// One tile for every kind and style. Each is painted once per size and kept,
// then only copied, so a full board costs next to nothing to draw.

import { SHAPES, sizeOf } from './rules.js';
import { PIECE_MOTIF, bare, coal, glazed, lustre, mended, painted, raw, sherds } from './clay.js';

// The glazes. They look the same in both themes, because the inside of the
// stove is always dark. Each style has its own seven.
const STOVE = { I: '#a8332b', J: '#2d5aa0', L: '#dd9a2b', O: '#3f8450', S: '#ecdcb8', T: '#3fa39c', Z: '#7a4674' };
const STYLES = {
  stove: [glazed, STOVE],
  painted: [painted, { I: '#b5382a', J: '#24508f', L: '#d48a1c', O: '#3d7a3f', S: '#6b3a22', T: '#2f8f8c', Z: '#84406b' }],
  raw: [raw, { I: '#b0452f', J: '#5478ad', L: '#e0a23c', O: '#6f9450', S: '#efe0c4', T: '#58aaa2', Z: '#94608c' }],
  lustre: [lustre, { I: '#a3342a', J: '#2f4a96', L: '#c58f22', O: '#4a7d34', S: '#cfc0a2', T: '#16808a', Z: '#8a3478' }],
  mended: [mended, { I: '#9c2f2a', J: '#2a4f8c', L: '#c07c22', O: '#33714a', S: '#d9ccb0', T: '#2d8a88', Z: '#6d3c6c' }],
};
export const STYLE_NAMES = Object.keys(STYLES);

const kept = new Map();
let colours = {};

// Everything but the glazes lives in style.css. Call again when the theme or
// the style changes.
export function readColours(style = 'stove') {
  const css = getComputedStyle(document.documentElement);
  colours = { ...STYLES[style][1], G: '#96796a', C: '#b9653c' };
  for (const n of ['well', 'grid', 'cream', 'clay', 'rim', 'ember', 'danger']) colours[n] = css.getPropertyValue(`--${n}`).trim();
  colours.dark = css.colorScheme.includes('dark');
}
export const colour = (name) => colours[name];

export function paint(size, key, draw) {
  const n = Math.max(2, Math.round(size));
  const id = `${key} ${n}`;
  let got = kept.get(id);
  if (got) return got;
  got = document.createElement('canvas');
  got.width = got.height = n;
  draw(got.getContext('2d'), n);
  kept.set(id, got);
  return got;
}

// cell: as on the board, or 'C' for bare clay. size in CSS px, dots: device
// pixels per CSS px.
export function tile(cell, size, dots, { style = 'stove' } = {}) {
  return paint(size * dots, `${cell} ${style}`, (c, n) => {
    const type = cell.toUpperCase();
    if (type === 'G') sherds(c, n);
    else if (type === 'C') bare(c, n, '#a4552f', null, 1.2, false);
    else {
      const [draw, glazes] = STYLES[style];
      draw(c, n, glazes[type], PIECE_MOTIF[type]);
      if (cell !== type) coal(c, n);
    }
  });
}

// A whole piece in the middle of a box, for Hold and Next.
export function drawPiece(ctx, { type, spark = -1 }, x, y, w, h, size, dots, look, alpha = 1) {
  const n = sizeOf(type);
  const rows = type === 'O' || n === 3 ? 2 : 1;
  const left = x + (w - n * size) / 2;
  const top = y + (h - rows * size) / 2 - (type === 'I' ? size : 0);
  ctx.globalAlpha = alpha;
  SHAPES[type][0].forEach(([cx, cy], i) => ctx.drawImage(tile(i === spark ? type.toLowerCase() : type, size, dots, look), left + cx * size, top + cy * size, size, size));
  ctx.globalAlpha = 1;
}
