// title.js
// The name on the menu, on eight glazed tiles, and single tiles for buttons
// and lists.

import { bare, glazed } from './clay.js';
import { paint, tile } from './tiles.js';

const WORD = [...'TERACOTA'];
const GAP = 0.05; // of a tile
const dotsNow = () => Math.min(window.devicePixelRatio || 1, 2);
const lettering = document.fonts.load('40px "Yeseva One"', 'TERACO').catch(() => {});
let shown = false;
let start = null; // kept, so a menu redrawn halfway carries on instead of starting over

const letter = (l, size, dots) => paint(size * dots, `letter ${l}`, (c, n) => {
  glazed(c, n, '#3f8450', null);
  c.font = `${n * 0.6}px "Yeseva One", serif`;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  [['rgb(0 0 0 / .5)', 0.03], ['rgb(255 255 255 / .55)', -0.018], ['#f6e6c8', 0]].forEach(([ink, by]) => { c.fillStyle = ink; c.fillText(l, n * (0.5 + by), n * (0.715 + by)); });
});

// The tiles drop into place the first time, one after another.
export async function drawTitle(canvas, calm) {
  await lettering;
  const box = canvas.getBoundingClientRect();
  const dots = dotsNow();
  const size = Math.floor(Math.min(box.width / (WORD.length * (1 + GAP)), box.height));
  if (size < 4) return;
  const step = size * (1 + GAP);
  canvas.width = box.width * dots; canvas.height = box.height * dots;
  const c = canvas.getContext('2d');
  const left = (box.width - step * WORD.length + size * GAP) / 2, top = (box.height - size) / 2;
  start ??= performance.now();
  const frame = (at) => {
    if (!canvas.isConnected) return;
    c.setTransform(dots, 0, 0, dots, 0, 0);
    c.clearRect(0, 0, box.width, box.height);
    let moving = false;
    WORD.forEach((l, i) => {
      const t = shown || calm ? 1 : Math.min(1, Math.max(0, (at - start - i * 80) / 260));
      if (t < 1) moving = true;
      if (t) c.drawImage(letter(l, size, dots), left + i * step, top - (1 - t * t) * (top + size), size, size);
    });
    if (moving) requestAnimationFrame(frame); else shown = true;
  };
  requestAnimationFrame(frame);
}

function copy(size, from) {
  const canvas = document.createElement('canvas');
  const dots = dotsNow();
  canvas.width = canvas.height = Math.round(size * dots);
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d').drawImage(from(dots), 0, 0, canvas.width, canvas.height);
  return canvas;
}
// One tile, for lists.
export const tileIcon = (cell, look, size = 30) => copy(size, (dots) => tile(cell, size, dots, look));
// A mode's own tile: bare clay, or glazed once it's chosen. Sized by CSS.
export function modeTile(name, chosen) {
  const canvas = copy(96, (dots) => paint(96 * dots, `mode ${name} ${chosen}`, (c, n) => (chosen ? glazed(c, n, '#dd9a2b', name) : bare(c, n, '#b9653c', name, 1.5))));
  canvas.removeAttribute('style');
  return canvas;
}
