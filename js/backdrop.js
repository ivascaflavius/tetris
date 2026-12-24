// backdrop.js
// The wall behind everything: big, faint pieces in the colour of the level.
// It's painted once per level and size, and the browser fades between two, so
// it costs nothing while playing.

import { SHAPES, TYPES, hash } from './rules.js';
import { colour } from './tiles.js';

const HUES = [222, 188, 158, 258, 288, 330, 12, 34, 206, 242]; // one per level, then round again
let holder = null;
let now = '';

// A small generator of its own: the wall must look the same each time, and
// must not touch the game's randomness.
function dice(seed) {
  let a = hash(seed);
  return (n) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

function paint(canvas, level, w, h) {
  // Half size is plenty for something this soft.
  canvas.width = Math.ceil(w / 2); canvas.height = Math.ceil(h / 2);
  const c = canvas.getContext('2d');
  c.scale(0.5, 0.5);
  const hue = HUES[(level - 1) % HUES.length];
  const dark = colour('dark');
  const tone = (l, s = dark ? 42 : 48) => `hsl(${hue} ${s}% ${l}%)`;
  const sky = c.createLinearGradient(0, 0, w * 0.35, h);
  sky.addColorStop(0, tone(dark ? 17 : 90)); sky.addColorStop(1, tone(dark ? 9 : 80));
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const cell = Math.max(38, Math.min(84, Math.hypot(w, h) / 20));
  const across = Math.ceil(w / cell) + 4, down = Math.ceil(h / cell) + 4;
  const taken = new Set();
  const roll = dice(`wall ${level}`);
  for (let i = 0; i < across * down * 3; i++) {
    const cells = SHAPES[TYPES[roll(7)]][roll(4)];
    const x = roll(across) - 2, y = roll(down) - 2;
    const spots = cells.map(([cx, cy]) => `${x + cx},${y + cy}`);
    const lift = roll(5) - 1;
    if (spots.some((s) => taken.has(s))) continue;
    spots.forEach((s) => taken.add(s));
    const depth = (y / down) * (dark ? 5 : 7);
    for (const [cx, cy] of cells) {
      const px = (x + cx) * cell, py = (y + cy) * cell;
      c.fillStyle = tone((dark ? 15.5 : 88) - depth + lift * (dark ? 1.1 : 1.3));
      c.beginPath(); c.roundRect(px + 1.5, py + 1.5, cell - 3, cell - 3, cell * 0.16); c.fill();
    }
  }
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
