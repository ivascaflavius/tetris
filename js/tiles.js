// tiles.js
// What one tile looks like. Each is painted once per size and kept, then only
// copied, so a full board costs next to nothing to draw.

import { SHAPES, sizeOf } from './rules.js';

const kept = new Map();
let colours = {};
const NAMES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z', 'G'];

// The colours live in style.css, one set per theme.
export function readColours() {
  const css = getComputedStyle(document.documentElement);
  const get = (name) => css.getPropertyValue(`--${name}`).trim();
  colours = Object.fromEntries(NAMES.map((n) => [n, get(`tile-${n.toLowerCase()}`)]));
  for (const n of ['well', 'grid', 'ink', 'soft', 'line', 'go', 'danger', 'spark']) colours[n] = get(n);
  colours.dark = css.colorScheme.includes('dark');
  kept.clear();
}
export const colour = (name) => colours[name];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Mixes towards white (over 0) or black (under 0).
export function shade(hex, by) {
  const to = by > 0 ? 255 : 0;
  return `rgb(${rgb(hex).map((c) => Math.round(c + (to - c) * Math.abs(by))).join(' ')})`;
}

const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// Each paints a tile of side n, leaving a hair of space around it.
const STYLES = {
  // Glazed ceramic: a soft curve of light, a darker foot, a bright corner.
  glaze(c, n, hex) {
    const g = n * 0.035, r = n * 0.2;
    box(c, g, g, n - g * 2, n - g * 2, r); c.fillStyle = shade(hex, -0.32); c.fill();
    const body = c.createLinearGradient(0, 0, 0, n);
    body.addColorStop(0, shade(hex, 0.2)); body.addColorStop(0.55, hex); body.addColorStop(1, shade(hex, -0.1));
    box(c, g, g, n - g * 2, n * 0.87 - g, r); c.fillStyle = body; c.fill();
    const shine = c.createLinearGradient(0, n * 0.08, 0, n * 0.5);
    shine.addColorStop(0, 'rgb(255 255 255 / .5)'); shine.addColorStop(1, 'rgb(255 255 255 / 0)');
    box(c, n * 0.12, n * 0.1, n * 0.76, n * 0.36, r * 0.75); c.fillStyle = shine; c.fill();
  },
  // One calm colour, softly rounded.
  flat(c, n, hex) {
    box(c, n * 0.03, n * 0.03, n * 0.94, n * 0.94, n * 0.24); c.fillStyle = hex; c.fill();
    box(c, n * 0.27, n * 0.27, n * 0.46, n * 0.46, n * 0.14); c.fillStyle = shade(hex, 0.22); c.fill();
  },
  // How this game's blocks looked in its first version.
  original(c, n, hex) {
    const u = n / 30;
    c.fillStyle = hex; c.fillRect(u, u, 28 * u, 28 * u);
    c.fillStyle = 'rgb(255 255 255 / .3)'; c.fillRect(2 * u, 2 * u, 24 * u, 3 * u);
    c.fillStyle = 'rgb(0 0 0 / .3)'; c.fillRect(2 * u, 25 * u, 26 * u, 3 * u);
    c.strokeStyle = 'rgb(255 255 255 / .2)'; c.lineWidth = u; c.strokeRect(u, u, 28 * u, 28 * u);
  },
  // Eight dots across, like an old handheld.
  pixel(c, n, hex) {
    const map = ['DDDDDDDD', 'DLLLLLBD', 'DLWLBBBD', 'DLLBBBBD', 'DLBBBBSD', 'DLBBBSSD', 'DBBSSSSD', 'DDDDDDDD'];
    const ink = { D: shade(hex, -0.55), L: shade(hex, 0.35), W: '#fff', B: hex, S: shade(hex, -0.25) };
    const at = (i) => Math.round((i * n) / 8);
    map.forEach((row, y) => [...row].forEach((k, x) => { c.fillStyle = ink[k]; c.fillRect(at(x), at(y), at(x + 1) - at(x), at(y + 1) - at(y)); }));
  },
  // Coloured glass with the light coming through.
  glass(c, n, hex) {
    const g = n * 0.05;
    box(c, g, g, n - g * 2, n - g * 2, n * 0.16);
    const body = c.createLinearGradient(0, 0, n, n);
    body.addColorStop(0, shade(hex, 0.5)); body.addColorStop(0.5, hex); body.addColorStop(1, shade(hex, 0.15));
    c.globalAlpha = 0.62; c.fillStyle = body; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = shade(hex, colours.dark ? 0.45 : -0.2); c.lineWidth = n * 0.06; c.stroke();
    c.save(); c.clip(); c.fillStyle = 'rgb(255 255 255 / .38)';
    c.beginPath(); c.moveTo(n * 0.12, n * 0.62); c.lineTo(n * 0.62, n * 0.12); c.lineTo(n * 0.82, n * 0.12); c.lineTo(n * 0.12, n * 0.82); c.fill(); c.restore();
  },
  // A bent tube of light over a dark tile.
  neon(c, n, hex) {
    box(c, n * 0.04, n * 0.04, n * 0.92, n * 0.92, n * 0.2); c.fillStyle = shade(hex, -0.78); c.fill();
    box(c, n * 0.19, n * 0.19, n * 0.62, n * 0.62, n * 0.14);
    for (const [wide, alpha] of [[0.3, 0.16], [0.2, 0.3], [0.11, 1]]) { c.globalAlpha = alpha; c.strokeStyle = hex; c.lineWidth = n * wide; c.stroke(); }
    c.globalAlpha = 0.9; c.strokeStyle = shade(hex, 0.75); c.lineWidth = n * 0.04; c.stroke(); c.globalAlpha = 1;
  },
};
export const STYLE_NAMES = Object.keys(STYLES);

// A small sign per kind, for anyone who can't tell the colours apart.
function mark(c, n, type) {
  const m = n / 2, r = n * 0.17;
  c.strokeStyle = c.fillStyle = 'rgb(0 0 0 / .62)';
  c.lineWidth = n * 0.09; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  if (type === 'O') { c.rect(m - r, m - r, r * 2, r * 2); c.stroke(); }
  if (type === 'I') { c.moveTo(m, m - r * 1.3); c.lineTo(m, m + r * 1.3); c.stroke(); }
  if (type === 'T') { c.arc(m, m, r * 0.85, 0, 7); c.fill(); }
  if (type === 'S') { c.arc(m, m, r, 0, 7); c.stroke(); }
  if (type === 'Z') { c.moveTo(m - r, m - r); c.lineTo(m + r, m + r); c.moveTo(m + r, m - r); c.lineTo(m - r, m + r); c.stroke(); }
  if (type === 'J') { c.moveTo(m + r * 0.6, m - r); c.lineTo(m - r * 0.7, m); c.lineTo(m + r * 0.6, m + r); c.stroke(); }
  if (type === 'L') { c.moveTo(m, m - r * 1.1); c.lineTo(m + r * 1.15, m + r); c.lineTo(m - r * 1.15, m + r); c.closePath(); c.fill(); }
}

// Cracked stone: plainly not one of the seven.
function rubble(c, n, hex) {
  const g = n * 0.035;
  box(c, g, g, n - g * 2, n - g * 2, n * 0.12); c.fillStyle = shade(hex, -0.25); c.fill();
  box(c, g, g, n - g * 2, n * 0.9 - g, n * 0.12); c.fillStyle = hex; c.fill();
  c.strokeStyle = shade(hex, -0.3); c.lineWidth = n * 0.05; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(n * 0.2, n * 0.3); c.lineTo(n * 0.45, n * 0.45); c.lineTo(n * 0.38, n * 0.7); c.moveTo(n * 0.45, n * 0.45); c.lineTo(n * 0.78, n * 0.36); c.stroke();
}

// A white-hot core with four points.
function sparkOn(c, n) {
  const m = n / 2;
  const glow = c.createRadialGradient(m, m, 0, m, m, n * 0.46);
  glow.addColorStop(0, 'rgb(255 255 255 / .95)'); glow.addColorStop(0.45, 'rgb(255 244 190 / .55)'); glow.addColorStop(1, 'rgb(255 230 140 / 0)');
  c.fillStyle = glow; c.fillRect(0, 0, n, n);
  c.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? n * 0.1 : n * 0.36, a = (i * Math.PI) / 4 - Math.PI / 2; c.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = 'rgb(120 60 0 / .7)'; c.lineWidth = n * 0.035; c.stroke();
}

// cell: as on the board. size in CSS px, dots: device pixels per CSS px.
export function tile(cell, size, dots, { style = 'glaze', marks = false } = {}) {
  const n = Math.max(2, Math.round(size * dots));
  const key = `${cell} ${n} ${style} ${marks}`;
  let got = kept.get(key);
  if (got) return got;
  got = document.createElement('canvas');
  got.width = got.height = n;
  const c = got.getContext('2d');
  const type = cell.toUpperCase();
  if (type === 'G') rubble(c, n, colours.G);
  else {
    (STYLES[style] || STYLES.glaze)(c, n, colours[type]);
    if (marks && cell === type) mark(c, n, type);
    if (cell !== type) sparkOn(c, n);
  }
  kept.set(key, got);
  return got;
}

// A whole piece in the middle of a box, for Hold and Next.
export function drawPiece(ctx, { type, spark = -1 }, x, y, w, h, size, dots, look, alpha = 1) {
  if (type === 'G') { // rubble has no shape of its own: a short row with a gap
    [0, 1, 3].forEach((cx) => ctx.drawImage(tile('G', size, dots, look), x + cx * size, y + (h - size) / 2, size, size));
    return;
  }
  const n = sizeOf(type);
  const rows = type === 'O' || n === 3 ? 2 : 1;
  const left = x + (w - n * size) / 2;
  const top = y + (h - rows * size) / 2 - (type === 'I' ? size : 0);
  ctx.globalAlpha = alpha;
  SHAPES[type][0].forEach(([cx, cy], i) => ctx.drawImage(tile(i === spark ? type.toLowerCase() : type, size, dots, look), left + cx * size, top + cy * size, size, size));
  ctx.globalAlpha = 1;
}
