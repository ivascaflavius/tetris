// backdrop.js
// The stove itself: a wall of moulded tiles behind everything, with a new glaze
// for every level. It's painted once per level and size, and the browser fades
// between two, so it costs nothing while playing.

import { bare } from './clay.js';
import { colour } from './tiles.js';

// Bare clay first, then one glaze per level, then round again. Kept quiet, so
// words on the wall stay easy to read.
const DARK = ['#6b2f1a', '#1f4a35', '#1f3a5e', '#5e4112', '#4a2a48', '#1b4c4d', '#5e1f1d', '#3b3b26'];
const LIGHT = ['#e6bfa0', '#bfd6c0', '#bccde2', '#eed9a8', '#dac8d8', '#b9d8d4', '#e8c1b7', '#e8dec6'];
let holder = null;
let now = '';

function paint(canvas, level, w, h) {
  const dots = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.ceil(w * dots); canvas.height = Math.ceil(h * dots);
  const c = canvas.getContext('2d');
  c.scale(dots, dots);
  const dark = colour('dark');
  const clay = (dark ? DARK : LIGHT)[(level - 1) % DARK.length];
  const size = Math.round(Math.max(84, Math.min(136, Math.min(w, h) / 5)));
  // Two moulds, set like a chessboard.
  const moulds = ['rosette', 'diamond'].map((name) => {
    const one = document.createElement('canvas');
    one.width = one.height = Math.round(size * dots);
    bare(one.getContext('2d'), one.width, clay, name, dark ? 0.38 : 0.5);
    return one;
  });
  c.fillStyle = dark ? '#160b07' : '#a98064';
  c.fillRect(0, 0, w, h);
  const across = Math.ceil(w / size) + 1;
  const left = (w - across * size) / 2;
  for (let y = 0; y * size < h + size; y++) for (let x = 0; x < across; x++) c.drawImage(moulds[(x + y) % 2], left + x * size, (y - 0.3) * size, size, size);
  // Darker towards the edges, as if lit by the fire in the middle.
  const edge = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  edge.addColorStop(0, 'rgb(20 8 4 / 0)'); edge.addColorStop(1, `rgb(20 8 4 / ${dark ? 0.55 : 0.16})`);
  c.fillStyle = edge; c.fillRect(0, 0, w, h);
}

// Call when the level, the theme or the size of the screen changes.
export function showBackdrop(level = 1) {
  holder ||= document.getElementById('backdrop');
  const w = innerWidth, h = innerHeight;
  const key = `${level} ${w} ${h} ${colour('dark')}`;
  if (key === now) return;
  const fade = now && now.split(' ')[0] !== String(level);
  now = key;
  const next = document.createElement('canvas');
  paint(next, level, w, h);
  const old = [...holder.children];
  holder.append(next);
  const tidy = () => old.forEach((c) => c.remove());
  if (fade) { next.className = 'fade'; next.addEventListener('animationend', tidy); } else tidy();
}
