// effects.js
// Everything that flies, flashes or shakes over the well. Positions are in
// cells, so turning the screen in the middle changes nothing. None of it holds
// up the game: the rules have already moved on.

import { COLS, HIDDEN, ROWS } from './rules.js';
import { shade } from './clay.js';
import { colour } from './tiles.js';

const MOST = 420; // pieces in the air at once
const PULL = 42; // cells per second squared
const any = (from, to) => from + Math.random() * (to - from);

export function createEffects({ calm }) {
  let bits = [];
  let flashes = [];
  let trails = [];
  let rings = [];
  let calls = [];
  const shake = { x: 0, y: 0, vx: 0, vy: 0 };

  // A tile breaks into sherds, thrown away from `from`. One in four shows the
  // clay under the glaze, and a few embers rise.
  function shatter(cells, from, force = 1) {
    if (calm()) return;
    for (const [x, y, cell] of cells) {
      const hex = colour(cell.toUpperCase());
      for (let i = 0; i < 4; i++) {
        const bx = x + (i % 2 ? 0.72 : 0.28), by = y - HIDDEN + (i > 1 ? 0.72 : 0.28);
        const away = Math.atan2(by - from[1] - 0.5, bx - from[0]) + any(-0.6, 0.6);
        const speed = any(3, 11) * force;
        bits.push({ x: bx, y: by, vx: Math.cos(away) * speed, vy: Math.sin(away) * speed - any(3, 9) * force, turn: any(0, 6), spin: any(-12, 12), size: any(0.2, 0.44), hex: i === 0 ? colour('C') : i === 1 ? shade(hex, 0.25) : hex, corners: Array.from({ length: 4 }, () => any(0.55, 1.25)), life: any(0.5, 0.95), age: 0 });
      }
      if (Math.random() < 0.6) bits.push(ember(x + Math.random(), y - HIDDEN + Math.random()));
    }
    if (bits.length > MOST) bits = bits.slice(-MOST);
  }

  const ember = (x, y) => ({ x, y, vx: any(-2.5, 2.5), vy: any(-9, -3), size: any(0.12, 0.26), glow: true, life: any(0.6, 1.3), age: 0 });

  function dust(cells) {
    if (calm()) return;
    for (const [x, y] of cells) for (let i = 0; i < 2; i++) bits.push({ x: x + Math.random(), y: y - HIDDEN + 0.95, vx: any(-5, 5), vy: any(-5, -1), turn: 0, spin: 0, size: any(0.07, 0.15), hex: colour('clay'), life: any(0.2, 0.4), age: 0 });
  }

  function confetti() {
    if (calm()) return;
    const kinds = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    for (let i = 0; i < 120; i++) {
      const left = i % 2;
      bits.push({ x: left ? -1 : COLS + 1, y: ROWS * 0.7, vx: any(4, 17) * (left ? 1 : -1), vy: any(-36, -16), turn: any(0, 6), spin: any(-10, 10), size: any(0.25, 0.5), hex: colour(kinds[i % 7]), corners: [1, 0.8, 1.1, 0.9], life: any(1.2, 2), age: 0 });
    }
  }

  return {
    shatter, dust, confetti,
    flash(cells, long = 0.16, strength = 0.75) { flashes.push(...cells.map(([x, y]) => ({ x, y: y - HIDDEN, long, strength, age: 0 }))); },
    row(y, long = 0.24) { flashes.push({ x: 0, y: y - HIDDEN, wide: true, long, strength: 0.95, age: 0 }); },
    trail(from, rows, piece) {
      if (calm() || rows < 2) return;
      const top = new Map(); // one streak per column, from its highest tile
      for (const [x, y] of from) top.set(x, Math.min(y, top.get(x) ?? 99));
      for (const [x, y] of top) trails.push({ x, y: y - HIDDEN, rows, hex: colour(piece), age: 0 });
    },
    ring(x, y, size, hex = colour('ember')) { if (!calm()) rings.push({ x, y: y - HIDDEN, size, hex, age: 0 }); },
    // Pushes the well; a spring brings it back.
    push(x, y) { if (!calm()) { shake.vx += x; shake.vy += y; } },
    call({ text, note, y, hex, big = false }) {
      const at = Math.min(ROWS - 3, Math.max(4, y - HIDDEN));
      for (const c of calls) if (Math.abs(c.y - at) < 4) c.age = Math.max(c.age, 0.75); // hurry out whatever is in the way
      calls.push({ text, note, y: at, hex, big, age: 0 });
    },
    clear() { bits = []; flashes = []; trails = []; rings = []; calls = []; Object.assign(shake, { x: 0, y: 0, vx: 0, vy: 0 }); },
    busy: () => !!(bits.length || flashes.length || trails.length || rings.length || calls.length || shake.x || shake.y || shake.vx || shake.vy),
    offset: () => [shake.x, shake.y],

    update(ms) {
      const t = ms / 1000;
      for (const b of bits) { b.age += t; b.vy += (b.glow ? -4 : PULL) * t; b.x += b.vx * t; b.y += b.vy * t; b.turn += b.spin * t; }
      for (const list of [flashes, trails, rings, calls]) for (const one of list) one.age += t;
      bits = bits.filter((b) => b.age < b.life && b.y < ROWS + 12);
      flashes = flashes.filter((f) => f.age < f.long);
      trails = trails.filter((f) => f.age < 0.22);
      rings = rings.filter((r) => r.age < 0.45);
      calls = calls.filter((c) => c.age < 1.1);
      // Small steps, or a slow frame would throw the spring out of balance.
      for (let left = Math.min(t, 0.1); left > 0; left -= 0.008) {
        const dt = Math.min(left, 0.008);
        for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) { shake[v] += (-900 * shake[p] - 38 * shake[v]) * dt; shake[p] += shake[v] * dt; }
      }
      if (Math.hypot(shake.x, shake.y) < 0.05 && Math.hypot(shake.vx, shake.vy) < 1) Object.assign(shake, { x: 0, y: 0, vx: 0, vy: 0 });
    },

    // Behind the falling piece, inside the well.
    drawUnder(ctx, cell) {
      for (const t of trails) {
        const fade = 1 - t.age / 0.22;
        const g = ctx.createLinearGradient(0, t.y * cell, 0, (t.y + t.rows) * cell);
        g.addColorStop(0, `${t.hex}00`); g.addColorStop(1, t.hex);
        ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = g;
        const thin = (1 - fade) * 0.35 * cell;
        ctx.fillRect(t.x * cell + thin, t.y * cell, cell - thin * 2, t.rows * cell);
      }
      for (const f of flashes) {
        const left = 1 - f.age / f.long;
        ctx.globalAlpha = f.strength * left; ctx.fillStyle = f.wide ? '#ffd9a0' : '#fff3df';
        if (f.wide) { const h = cell * (calm() ? 1 : left); ctx.fillRect(0, f.y * cell + (cell - h) / 2, COLS * cell, h); } else ctx.fillRect(f.x * cell, f.y * cell, cell, cell);
      }
      ctx.globalAlpha = 1;
    },

    // Over everything, and allowed to leave the well.
    drawOver(ctx, cell) {
      for (const r of rings) {
        const k = r.age / 0.45;
        ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.hex; ctx.lineWidth = cell * 0.5 * (1 - k);
        ctx.beginPath(); ctx.arc(r.x * cell, r.y * cell, r.size * cell * (1 - (1 - k) ** 3), 0, 7); ctx.stroke();
      }
      for (const b of bits) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - b.age / b.life) * 2.2);
        ctx.translate(b.x * cell, b.y * cell);
        const r = (b.size / 2) * cell;
        if (b.glow) {
          ctx.globalCompositeOperation = 'lighter';
          for (const [size, hex] of [[2.4, 'rgb(255 90 10 / .28)'], [1.3, 'rgb(255 150 40 / .6)'], [0.6, '#fff0b8']]) { ctx.beginPath(); ctx.arc(0, 0, r * size, 0, 7); ctx.fillStyle = hex; ctx.fill(); }
        } else {
          ctx.rotate(b.turn);
          ctx.fillStyle = b.hex;
          ctx.beginPath();
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i) => ctx.lineTo(x * r * (b.corners?.[i] ?? 1), y * r * (b.corners?.[i] ?? 1)));
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (const c of calls) {
        const pop = calm() ? 1 : Math.min(1, c.age / 0.12);
        const size = Math.max(20, cell * (c.big ? 1.75 : 1.3)) * (calm() ? 1 : 1.35 - 0.35 * pop);
        ctx.globalAlpha = Math.min(1, (1.1 - c.age) * 3.5);
        const y = (c.y - (calm() ? 0 : c.age * 1.1)) * cell;
        const say = (text, px, at, fill) => {
          ctx.font = `${px}px "Yeseva One", serif`;
          const wide = ctx.measureText(text).width;
          const fit = Math.min(1, (COLS * cell - 8) / wide);
          ctx.save(); ctx.translate((COLS / 2) * cell, at); ctx.scale(fit, fit);
          ctx.strokeStyle = colour('well'); ctx.lineWidth = Math.max(5, px * 0.26); ctx.strokeText(text, 0, 0);
          ctx.fillStyle = fill; ctx.fillText(text, 0, 0); ctx.restore();
        };
        if (c.text) say(c.text, size, y, c.hex || colour('cream'));
        if (c.note) say(c.note, Math.max(15, cell * 0.8), y + (c.text ? size * 0.95 : 0), colour('cream'));
      }
      ctx.globalAlpha = 1;
    },
  };
}
