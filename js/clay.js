// clay.js
// How everything ceramic is painted: relief motifs, bare clay and glazes. Only
// drawing, with no state: tiles.js, backdrop.js and title.js keep the results.

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Mixes towards white (over 0) or black (under 0).
export function shade(hex, by) {
  const to = by > 0 ? 255 : 0;
  return `rgb(${rgb(hex).map((c) => Math.round(c + (to - c) * Math.abs(by))).join(' ')})`;
}
export function blend(a, b, by) {
  const y = rgb(b);
  return `#${rgb(a).map((c, i) => Math.round(c + (y[i] - c) * by).toString(16).padStart(2, '0')).join('')}`;
}
export const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// Traditional stove and pottery motifs, in a square of side 1 around 0, 0. The
// first seven belong to the pieces, the rest to modes. `line` ones aren't filled.
const spokes = (c, n, from, to) => { for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n; c.moveTo(Math.cos(a) * from, Math.sin(a) * from); c.lineTo(Math.cos(a) * to, Math.sin(a) * to); } };
const MOTIFS = {
  wheat(c) { c.moveTo(0, 0.34); c.lineTo(0, -0.32); for (const y of [-0.2, -0.03, 0.14]) for (const s of [-1, 1]) { c.moveTo(0, y + 0.08); c.quadraticCurveTo(s * 0.2, y + 0.06, s * 0.22, y - 0.12); c.quadraticCurveTo(s * 0.04, y - 0.08, 0, y + 0.08); } },
  heart(c) { c.moveTo(0, 0.3); c.bezierCurveTo(-0.46, -0.02, -0.26, -0.38, 0, -0.13); c.bezierCurveTo(0.26, -0.38, 0.46, -0.02, 0, 0.3); },
  sun(c) { c.moveTo(0.13, 0); c.arc(0, 0, 0.13, 0, 7); spokes(c, 12, 0.2, 0.33); },
  rosette(c) { for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.moveTo(0, -0.06); c.quadraticCurveTo(0.13, -0.2, 0, -0.33); c.quadraticCurveTo(-0.13, -0.2, 0, -0.06); c.restore(); } c.moveTo(0.055, 0); c.arc(0, 0, 0.055, 0, 7); },
  spiral(c) { for (let a = 0; a < 15; a += 0.2) { const r = 0.03 + a * 0.0195; c[a ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
  tulip(c) { c.moveTo(0, 0.32); c.lineTo(0, 0.05); c.moveTo(-0.2, -0.24); c.quadraticCurveTo(-0.24, 0.08, 0, 0.08); c.quadraticCurveTo(0.24, 0.08, 0.2, -0.24); c.quadraticCurveTo(0.08, -0.18, 0, -0.3); c.quadraticCurveTo(-0.08, -0.18, -0.2, -0.24); for (const s of [-1, 1]) { c.moveTo(0, 0.3); c.quadraticCurveTo(s * 0.2, 0.28, s * 0.22, 0.12); c.quadraticCurveTo(s * 0.04, 0.14, 0, 0.3); } },
  diamond(c) { for (const r of [0.33, 0.15]) { c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); } },
  arrows(c) { for (const x of [-0.24, -0.02, 0.2]) { c.moveTo(x - 0.08, -0.24); c.lineTo(x + 0.12, 0); c.lineTo(x - 0.08, 0.24); } },
  bolt(c) { c.moveTo(0.08, -0.34); c.lineTo(-0.2, 0.05); c.lineTo(-0.02, 0.05); c.lineTo(-0.08, 0.34); c.lineTo(0.2, -0.07); c.lineTo(0.02, -0.07); c.closePath(); },
  pick(c) { c.moveTo(-0.24, 0.3); c.lineTo(0.12, -0.14); c.moveTo(-0.16, -0.27); c.quadraticCurveTo(0.2, -0.3, 0.3, 0.12); },
  waves(c) { for (const y of [-0.2, 0, 0.2]) { c.moveTo(-0.32, y); for (const x of [-0.32, 0]) c.bezierCurveTo(x + 0.1, y - 0.17, x + 0.2, y + 0.17, x + 0.32, y); } },
  spark(c) { for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.12 : i % 4 ? 0.22 : 0.35, a = (i * Math.PI) / 8 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); },
};
const LINES = new Set(['spiral', 'sun', 'arrows', 'pick', 'waves']);
export const PIECE_MOTIF = { I: 'wheat', J: 'heart', L: 'sun', O: 'rosette', S: 'spiral', T: 'tulip', Z: 'diamond' };

export function motif(c, name, n, x, y, line, wide, fill) {
  c.save();
  c.translate(x + n / 2, y + n / 2); c.scale(n, n);
  c.beginPath(); MOTIFS[name](c);
  c.lineWidth = wide; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = line; c.stroke();
  if (fill && !LINES.has(name)) { c.fillStyle = fill; c.fill(); }
  c.restore();
}

const relief = (c, name, n, x, y, hex) => {
  motif(c, name, n, x + n * 0.02, y + n * 0.025, shade(hex, -0.55), 0.055, shade(hex, -0.5));
  motif(c, name, n, x, y, shade(hex, 0.45), 0.055, shade(hex, 0.2));
};

// Moulded clay under a thick glaze, pooling dark at the edges.
export function glazed(c, n, hex, name) {
  const edge = n * 0.025, q = n * 0.06;
  box(c, edge, edge, n - edge * 2, n - edge * 2, n * 0.09); c.fillStyle = '#6d3019'; c.fill();
  box(c, q, q, n - q * 2, n - q * 2, n * 0.07);
  const body = c.createRadialGradient(n * 0.42, n * 0.36, 0, n * 0.5, n * 0.5, n * 0.72);
  body.addColorStop(0, shade(hex, 0.2)); body.addColorStop(0.55, hex); body.addColorStop(1, shade(hex, -0.42));
  c.fillStyle = body; c.fill();
  c.save(); c.clip();
  const f = n * 0.15, inner = n - f * 2;
  c.lineWidth = n * 0.035;
  box(c, f + n * 0.014, f + n * 0.014, inner, inner, n * 0.05); c.strokeStyle = shade(hex, -0.5); c.stroke();
  box(c, f, f, inner, inner, n * 0.05); c.strokeStyle = shade(hex, 0.32); c.stroke();
  if (name) relief(c, name, n * 0.86, n * 0.07, n * 0.07, hex);
  const shine = c.createLinearGradient(0, 0, n * 0.7, n * 0.8);
  shine.addColorStop(0, 'rgb(255 255 255 / .4)'); shine.addColorStop(0.28, 'rgb(255 255 255 / .06)'); shine.addColorStop(0.5, 'rgb(255 255 255 / 0)');
  c.fillStyle = shine; c.fillRect(0, 0, n, n);
  c.beginPath(); c.ellipse(n * 0.25, n * 0.13, n * 0.13, n * 0.025, -0.12, 0, 7); c.fillStyle = 'rgb(255 255 255 / .75)'; c.fill();
  c.restore();
}

// Fired but never glazed. `depth` is how strongly the relief shows.
export function bare(c, n, hex, name, depth = 1, grain = true) {
  box(c, n * 0.012, n * 0.012, n * 0.976, n * 0.976, n * 0.05); c.fillStyle = hex; c.fill();
  c.save(); c.clip();
  const light = c.createLinearGradient(0, 0, n, n);
  light.addColorStop(0, `rgb(255 220 180 / ${0.16 * depth})`); light.addColorStop(1, `rgb(0 0 0 / ${0.22 * depth})`);
  c.fillStyle = light; c.fillRect(0, 0, n, n);
  if (grain) {
    let a = 7; // the same grain every time
    const next = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    for (let i = 0; i < n * 1.2; i++) { c.fillStyle = next() > 0.5 ? 'rgb(0 0 0 / .08)' : 'rgb(255 225 190 / .08)'; c.fillRect(next() * n, next() * n, n * 0.014, n * 0.014); }
  }
  const f = n * 0.09, inner = n - f * 2, low = n * 0.016;
  c.lineWidth = n * 0.02;
  box(c, f + low, f + low, inner, inner, n * 0.04); c.strokeStyle = `rgb(0 0 0 / ${0.3 * depth})`; c.stroke();
  box(c, f, f, inner, inner, n * 0.04); c.strokeStyle = `rgb(255 215 175 / ${0.24 * depth})`; c.stroke();
  if (name) { motif(c, name, n, n * 0.02, n * 0.025, `rgb(0 0 0 / ${0.36 * depth})`, 0.032); motif(c, name, n, 0, 0, `rgb(255 220 185 / ${0.36 * depth})`, 0.032); }
  c.restore();
}

// Cream slip with brushwork, like a painted plate.
export function painted(c, n, hex, name) {
  const slip = '#f6ead0', p = n * 0.03;
  box(c, p, p, n - p * 2, n - p * 2, n * 0.14); c.fillStyle = '#b4683c'; c.fill();
  box(c, p, p, n - p * 2, n * 0.93 - p * 2, n * 0.14); c.fillStyle = slip; c.fill();
  c.save(); c.clip();
  c.lineWidth = n * 0.13; box(c, n * 0.09, n * 0.08, n * 0.82, n * 0.78, n * 0.09); c.strokeStyle = hex; c.stroke();
  c.fillStyle = slip;
  for (let i = 0; i < 6; i++) for (const [x, y] of [[0.16 + i * 0.136, 0.078], [0.16 + i * 0.136, 0.862], [0.09, 0.155 + i * 0.126], [0.91, 0.155 + i * 0.126]]) { c.beginPath(); c.arc(x * n, y * n, n * 0.02, 0, 7); c.fill(); }
  motif(c, name, n * 0.8, n * 0.1, n * 0.075, hex, 0.055, name === 'diamond' ? null : hex);
  const shine = c.createLinearGradient(0, 0, n * 0.6, n * 0.6);
  shine.addColorStop(0, 'rgb(255 255 255 / .5)'); shine.addColorStop(0.4, 'rgb(255 255 255 / 0)');
  c.fillStyle = shine; c.fillRect(0, 0, n, n);
  c.restore();
}

// Metallic glaze that changes colour across the tile, with drawn gold lines.
export function lustre(c, n, hex, name) {
  const p = n * 0.025;
  box(c, p, p, n - p * 2, n - p * 2, n * 0.06);
  const body = c.createLinearGradient(0, 0, n, n);
  body.addColorStop(0, shade(hex, 0.35)); body.addColorStop(0.38, hex); body.addColorStop(0.68, blend(hex, '#5a2f7a', 0.4)); body.addColorStop(1, blend(hex, '#123a4a', 0.45));
  c.fillStyle = body; c.fill();
  c.save(); c.clip();
  const glow = c.createRadialGradient(n * 0.3, n * 0.2, 0, n * 0.3, n * 0.2, n * 0.6);
  glow.addColorStop(0, 'rgb(255 245 215 / .5)'); glow.addColorStop(1, 'rgb(255 245 215 / 0)');
  c.fillStyle = glow; c.fillRect(0, 0, n, n);
  c.lineWidth = n * 0.028; c.strokeStyle = '#ecca80'; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) { c.save(); c.translate(n / 2, n / 2); c.rotate((i * Math.PI) / 2); c.beginPath(); c.moveTo(-n * 0.42, -n * 0.06); c.bezierCurveTo(-n * 0.42, -n * 0.42, -n * 0.2, -n * 0.42, -n * 0.08, -n * 0.4); c.stroke(); c.restore(); }
  motif(c, name, n * 0.86, n * 0.085, n * 0.09, 'rgb(0 0 0 / .5)', 0.05);
  motif(c, name, n * 0.86, n * 0.07, n * 0.07, '#f6dfa8', 0.045);
  c.restore();
  c.lineWidth = n * 0.03; c.strokeStyle = 'rgb(0 0 0 / .45)'; box(c, p, p, n - p * 2, n - p * 2, n * 0.06); c.stroke();
}

// Clay coloured all the way through, with the motif pressed in.
export function raw(c, n, hex, name) {
  const body = blend(hex, '#c98a63', 0.2), p = n * 0.03;
  box(c, p, p, n - p * 2, n - p * 2, n * 0.16); c.fillStyle = shade(body, -0.35); c.fill();
  box(c, p, p, n - p * 2, n * 0.92 - p, n * 0.16); c.fillStyle = body; c.fill();
  motif(c, name, n * 0.92, n * 0.04, n * 0.025, shade(body, 0.35), 0.075);
  motif(c, name, n * 0.92, n * 0.04, n * 0.01, shade(body, -0.5), 0.065);
}

// Broken once, and mended with gold.
export function mended(c, n, hex, name) {
  const p = n * 0.03;
  box(c, p, p, n - p * 2, n - p * 2, n * 0.12);
  const body = c.createLinearGradient(0, 0, n * 0.4, n);
  body.addColorStop(0, shade(hex, 0.06)); body.addColorStop(1, shade(hex, -0.4));
  c.fillStyle = body; c.fill();
  c.save(); c.clip();
  motif(c, name, n * 0.84, n * 0.08, n * 0.08, shade(hex, 0.5), 0.05);
  c.lineCap = c.lineJoin = 'round';
  for (const [line, wide] of [['#6b430c', 0.075], ['#f2c14e', 0.05], ['#fff0b8', 0.015]]) {
    c.beginPath(); c.moveTo(0, n * 0.3); c.lineTo(n * 0.26, n * 0.24); c.lineTo(n * 0.4, 0); c.moveTo(n * 0.26, n * 0.24); c.lineTo(n * 0.34, n * 0.62); c.lineTo(n * 0.72, n * 0.76); c.lineTo(n, n * 0.62); c.moveTo(n * 0.34, n * 0.62); c.lineTo(n * 0.2, n); c.moveTo(n * 0.72, n * 0.76); c.lineTo(n * 0.8, n);
    c.strokeStyle = line; c.lineWidth = n * wide; c.stroke();
  }
  c.restore();
}

// Broken pieces, dull and grey: plainly not one of the seven.
export function sherds(c, n) {
  box(c, n * 0.03, n * 0.03, n * 0.94, n * 0.94, n * 0.08); c.fillStyle = '#33241d'; c.fill();
  [['#96796a', [[0.07, 0.07], [0.52, 0.07], [0.42, 0.42], [0.07, 0.5]]], ['#7d6357', [[0.59, 0.07], [0.93, 0.07], [0.93, 0.44], [0.49, 0.45]]],
    ['#8a6d5f', [[0.07, 0.57], [0.43, 0.49], [0.56, 0.93], [0.07, 0.93]]], ['#a08373', [[0.5, 0.52], [0.93, 0.51], [0.93, 0.93], [0.63, 0.93]]]].forEach(([hex, points]) => {
    c.beginPath(); points.forEach(([x, y]) => c.lineTo(x * n, y * n)); c.closePath(); c.fillStyle = hex; c.fill();
    c.beginPath(); c.moveTo(points[0][0] * n, points[0][1] * n); c.lineTo(points[1][0] * n, points[1][1] * n); c.strokeStyle = 'rgb(255 225 200 / .4)'; c.lineWidth = n * 0.03; c.stroke();
  });
}

// A live coal inside the tile, seen through a hole burnt in it.
export function coal(c, n) {
  const m = n / 2;
  const heat = c.createRadialGradient(m, m, 0, m, m, n * 0.5);
  heat.addColorStop(0, '#fffbe0'); heat.addColorStop(0.3, '#ffd257'); heat.addColorStop(0.55, 'rgb(255 110 20 / .9)'); heat.addColorStop(1, 'rgb(255 70 0 / 0)');
  c.fillStyle = heat; c.fillRect(0, 0, n, n);
  motif(c, 'spark', n * 1.05, -n * 0.025, -n * 0.025, 'rgb(130 40 0 / .85)', 0.045, '#fffdf0');
}
