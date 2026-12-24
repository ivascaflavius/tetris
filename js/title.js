// title.js
// The name on the menu, built from the game's own tiles.

import { drawPiece, tile } from './tiles.js';

const LETTERS = {
  T: ['###', '.#.', '.#.', '.#.', '.#.'], E: ['###', '#..', '##.', '#..', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'], C: ['.##', '#..', '#..', '#..', '.##'], O: ['###', '#.#', '#.#', '#.#', '###'],
};
const WORD = [['T', 'I'], ['E', 'L'], ['R', 'S'], ['A', 'T'], ['C', 'O'], ['O', 'J'], ['T', 'Z'], ['A', 'I']]; // letter, colour
const WIDE = WORD.reduce((n, [l]) => n + LETTERS[l][0].length + 1, -1);
const TALL = 5;
let shown = false;
let start = null; // kept, so a menu redrawn halfway carries on instead of starting over

// Falls into place the first time, column by column, then stands still.
export function drawTitle(canvas, look, calm) {
  const box = canvas.getBoundingClientRect();
  const dots = Math.min(devicePixelRatio || 1, 2);
  const cell = Math.floor(Math.min(box.width / WIDE, box.height / TALL));
  if (cell < 2) return;
  canvas.width = box.width * dots; canvas.height = box.height * dots;
  const c = canvas.getContext('2d');
  const left = (box.width - cell * WIDE) / 2, top = (box.height - cell * TALL) / 2;
  start ??= performance.now();
  const frame = (at) => {
    if (!canvas.isConnected) return;
    c.setTransform(dots, 0, 0, dots, 0, 0);
    c.clearRect(0, 0, box.width, box.height);
    let x = 0, moving = false;
    WORD.forEach(([letter, type], i) => {
      const rows = LETTERS[letter];
      rows.forEach((row, y) => [...row].forEach((dot, dx) => {
        if (dot !== '#') return;
        const t = shown || calm ? 1 : Math.min(1, Math.max(0, (at - start - i * 70 - (TALL - 1 - y) * 55 - dx * 20) / 300));
        if (t < 1) moving = true;
        if (!t) return;
        c.drawImage(tile(type, cell, dots, look), left + (x + dx) * cell, top + (y - (1 - t * t) * 7) * cell, cell, cell);
      }));
      x += rows[0].length + 1;
    });
    if (moving) requestAnimationFrame(frame); else shown = true;
  };
  requestAnimationFrame(frame);
}

// A small picture of one piece, for buttons and lists.
export function pieceIcon(type, look, size = 9) {
  const canvas = document.createElement('canvas');
  const dots = Math.min(devicePixelRatio || 1, 2);
  canvas.width = size * 4 * dots; canvas.height = size * 2 * dots;
  canvas.style.width = `${size * 4}px`; canvas.style.height = `${size * 2}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d');
  c.scale(dots, dots);
  drawPiece(c, { type }, 0, 0, size * 4, size * 2, size, dots, look);
  return canvas;
}

// One tile, for lists.
export function tileIcon(cell, look, size = 28) {
  const dots = Math.min(devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * dots;
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d').drawImage(tile(cell, size, dots, look), 0, 0);
  return canvas;
}
