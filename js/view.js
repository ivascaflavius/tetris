// view.js
// Draws the game on one canvas that covers the screen. The page's own elements
// say where the well, Hold and Next go; words and buttons stay in the page.

import { COLS, HEIGHT, HIDDEN, MODES, ROWS, SHAPES, isSpark, landing, riseTime, stackHeight } from './rules.js';
import { createEffects } from './effects.js';
import { shade } from './clay.js';
import { colour, drawPiece, tile } from './tiles.js';

const SLIDE = 26; // how briskly the falling piece catches up with where it is
const HANG = 110; // ms the rows above a clear wait before they come down
const FALL = 150; // cells per second squared
const GREY = 26; // ms per row as the glaze goes from the board at the end

export function createView(canvas, { look, calm, words, frame = true }) {
  const ctx = canvas.getContext('2d');
  let dots = 1, width = 0, height = 0;
  let well = { left: 0, top: 0, cell: 20 };
  let holdBox = null, nextBox = null;
  const slide = { x: 0, y: 0 }; // cells the drawn piece is behind the real one
  let seen = null; // the piece as last drawn
  let dirty = true;
  const fx = createEffects({ calm });
  // Tiles are drawn away from where they are, and catch up: whole rows after a
  // clear or a rise, single tiles in Cascade.
  let rows = Array(HEIGHT).fill(0);
  let loose = new Map(); // 'x,y' -> cells above where it belongs
  let hang = 0, speed = 0;
  let ended = null; // ms since the game was lost
  let beat = 0;

  // Boxes are DOMRects. Everything after this works in those.
  function measure({ wellBox, hold = null, next = null, cell, size = [window.innerWidth, window.innerHeight] }) {
    dots = Math.min(window.devicePixelRatio || 1, 2);
    [width, height] = size;
    const w = Math.round(width * dots), h = Math.round(height * dots);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    well = { left: wellBox.left, top: wellBox.top, cell };
    holdBox = hold; nextBox = next;
    dirty = true;
  }

  function drawWell() {
    const { cell } = well;
    const w = cell * COLS, h = cell * ROWS;
    if (frame) {
      for (const [out, wide, hex] of [[4, 8, 'rgb(0 0 0 / .45)'], [4, 5, colour('rim')], [6, 1.2, 'rgb(255 225 190 / .6)']]) { ctx.beginPath(); ctx.roundRect(-out, -out, w + out * 2, h + out * 2, 7); ctx.strokeStyle = hex; ctx.lineWidth = wide; ctx.stroke(); }
    }
    ctx.fillStyle = colour('well'); ctx.fillRect(-1, -1, w + 2, h + 2);
    const fire = ctx.createLinearGradient(0, h, 0, h * 0.25);
    fire.addColorStop(0, 'rgb(255 110 30 / .3)'); fire.addColorStop(1, 'rgb(255 110 30 / 0)');
    ctx.fillStyle = fire; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = colour('grid'); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h); }
    for (let y = 1; y < ROWS; y++) { ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); }
    ctx.stroke();
  }

  // Tide: rubble on its way in red, and the time until the next row above it.
  function drawGauge(s) {
    if (!MODES[s.mode].rise) return;
    const { cell } = well;
    const h = cell * ROWS, x = -11;
    const waiting = Math.min(ROWS - 1, s.pending) * cell;
    ctx.fillStyle = colour('danger'); ctx.fillRect(x, h - waiting, 4, waiting);
    ctx.fillStyle = colour('G'); ctx.fillRect(x, h - waiting - (s.tide / riseTime(s)) * cell * 4, 4, (s.tide / riseTime(s)) * cell * 4);
  }

  // The top glows red when the stack gets near it.
  function drawDanger(s) {
    if (s.phase === 'over' || MODES[s.mode].endless || stackHeight(s.board) < 15) return;
    const h = well.cell * 7;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, colour('danger')); g.addColorStop(1, `${colour('danger')}00`);
    ctx.globalAlpha = calm() ? 0.28 : 0.26 + 0.12 * Math.sin(beat / 180);
    ctx.fillStyle = g; ctx.fillRect(0, 0, well.cell * COLS, h);
    ctx.globalAlpha = 1;
  }

  const put = (cell, x, y) => ctx.drawImage(tile(cell, well.cell, dots, look()), x * well.cell, (y - HIDDEN) * well.cell, well.cell, well.cell);

  function drawGhost(s) {
    const { type, rot, x } = s.piece;
    const y = landing(s.board, s.piece);
    if (y === s.piece.y) return;
    const { cell } = well;
    const hex = shade(colour(type), 0.35);
    ctx.strokeStyle = hex; ctx.fillStyle = hex; ctx.lineWidth = Math.max(1.5, cell * 0.07);
    ctx.setLineDash([cell * 0.17, cell * 0.12]);
    for (const [cx, cy] of SHAPES[type][rot]) {
      ctx.beginPath(); ctx.roundRect((x + cx) * cell + cell * 0.1, (y + cy - HIDDEN) * cell + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.15);
      ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
  }

  function drawSlots(s) {
    if (holdBox && s.hold) {
      const size = Math.min(holdBox.width / 4.4, holdBox.height / 2.6, well.cell * 0.9);
      drawPiece(ctx, s.hold, holdBox.left, holdBox.top, holdBox.width, holdBox.height, size, dots, look(), s.held ? 0.35 : 1);
    }
    if (!nextBox) return;
    const across = nextBox.width > nextBox.height;
    const long = across ? nextBox.width : nextBox.height;
    const n = Math.max(1, Math.min(5, Math.floor(long / (across ? 46 : 38))));
    for (let i = 0; i < n; i++) {
      const w = across ? nextBox.width / n : nextBox.width;
      const h = across ? nextBox.height : nextBox.height / n;
      const size = Math.min(w / 4.4, h / 2.5, well.cell * 0.9) * (i ? 0.86 : 1);
      drawPiece(ctx, s.queue[i], nextBox.left + (across ? i * w : 0), nextBox.top + (across ? 0 : i * h), w, h, size, dots, look(), i ? 0.8 : 1);
    }
  }

  // What just happened, as something to see.
  function events(list, s) {
    dirty = true;
    for (const e of list) {
      if (e.type === 'lock') fx.flash(e.cells);
      if (e.type === 'hard') { fx.trail(e.from, e.rows, e.piece); fx.push(0, 40 + Math.min(18, e.rows) * 7); fx.dust(e.from.map(([x, y]) => [x, y + e.rows])); }
      if (e.type === 'rise') { rows = rows.map((v) => v + 1); fx.push(0, -60); }
      if (e.type === 'clear') cleared(e);
      if (e.type === 'spin') { const w = words(e); fx.call({ ...w, y: e.cells[0][1], hex: colour('T') }); }
      if (e.type === 'fall') { speed = 0; if (!calm()) for (const [x, y, by] of e.falls) loose.set(`${x},${y}`, by); }
      if (e.type === 'level') { fx.call({ ...words(e), y: HIDDEN + 5, hex: colour('ember'), big: true }); fx.ring(COLS / 2, HIDDEN + ROWS / 2, 14, colour('ember')); }
      if (e.type === 'wipe') { fx.shatter(e.board.flatMap((row, y) => row.flatMap((cell, x) => (cell && y % 2 ? [[x, y, cell]] : []))), [COLS / 2, ROWS / 2]); rows.fill(0); }
      if (e.type === 'over') { ended = e.won ? null : 0; if (e.won) { fx.confetti(); fx.ring(COLS / 2, HIDDEN + ROWS / 2, 16, colour('ember')); } else fx.push(130, 90); }
    }
    if (s.phase === 'over' && calm()) ended = ended === null ? null : 1e4;
  }

  function cleared(e) {
    const middle = e.rows.reduce((a, b) => a + b, 0) / e.rows.length;
    const tiles = [...e.rows.flatMap((y) => e.before[y].map((cell, x) => [x, y, cell])), ...e.blasted.map(([x, y]) => [x, y, e.before[y][x]])].filter(([, , cell]) => cell);
    e.rows.forEach((y) => fx.row(y));
    fx.shatter(tiles, [COLS / 2, middle - HIDDEN + 1], e.n >= 4 || e.spin ? 1.5 : 1);
    for (const [x, y, cell] of tiles) if (isSpark(cell)) { fx.ring(x + 0.5, y + 0.5, 3); fx.push((Math.random() - 0.5) * 120, 60); }
    if (e.n >= 4 || e.perfect) { fx.ring(COLS / 2, middle + 0.5, 11); fx.push(0, 260); }
    fx.call({ ...words(e), y: middle - 1, hex: e.spin ? colour('T') : e.chain > 1 ? colour('ember') : e.n >= 4 ? colour('ember') : colour('cream'), big: e.n >= 4 || e.perfect });
    if (e.loose || calm()) return;
    // Where each remaining row came from decides how far it still has to fall.
    const now = Array(HEIGHT).fill(0);
    for (let y = HEIGHT - 1, to = y; y >= 0; y--) if (!e.rows.includes(y)) { now[to] = to - y - rows[y]; to--; }
    rows = now.map((v) => -v);
    hang = HANG; speed = 0;
  }

  // Returns whether anything is still moving.
  function catchUp(ms) {
    if (hang > 0) { hang -= ms; return true; }
    const off = rows.some(Boolean) || loose.size;
    if (!off) return false;
    speed += (FALL * ms) / 1000;
    const by = Math.max(speed, 6) * (ms / 1000);
    const nearer = (v) => (Math.abs(v) <= by ? 0 : v - Math.sign(v) * by);
    rows = rows.map(nearer);
    for (const [k, v] of loose) { const left = nearer(v); if (left) loose.set(k, left); else loose.delete(k); }
    return true;
  }

  function draw(s, ms, { ghost = true } = {}) {
    if (s.piece !== seen) dirty = true;
    if (s.piece && seen && s.piece !== seen && s.piece.type === seen.type && !calm()) {
      if (Math.abs(s.piece.x - seen.x) <= 2) slide.x += seen.x - s.piece.x;
      if (s.piece.y - seen.y > 0 && s.piece.y - seen.y <= 2) slide.y += seen.y - s.piece.y;
    }
    seen = s.piece;
    const keep = Math.exp((-SLIDE * ms) / 1000);
    slide.x *= keep; slide.y *= keep;
    if (Math.abs(slide.x) < 0.01) slide.x = 0;
    if (Math.abs(slide.y) < 0.01) slide.y = 0;
    beat += ms;
    fx.update(ms);
    if (ended !== null) ended += ms;
    const greying = ended !== null && ended < GREY * ROWS + 60;
    const moving = !!(slide.x || slide.y) | catchUp(ms) | fx.busy() | greying;
    const pulsing = s.phase !== 'over' && (!!MODES[s.mode].rise || (!calm() && stackHeight(s.board) >= 15));
    if (!dirty && !moving && !pulsing) return false;
    dirty = !!moving;

    const { cell } = well;
    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawSlots(s);
    ctx.save();
    const [sx, sy] = fx.offset();
    ctx.translate(well.left + sx, well.top + sy);
    drawWell();
    drawGauge(s);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, cell * COLS, cell * ROWS); ctx.clip();
    drawDanger(s);
    const grey = ended === null ? -1 : ended / GREY;
    for (let y = HIDDEN - 1; y < HEIGHT; y++) {
      for (let x = 0; x < COLS; x++) {
        const got = s.board[y][x];
        if (got) put(HEIGHT - 1 - y < grey ? 'C' : got, x, y + rows[y] - (loose.get(`${x},${y}`) || 0));
      }
    }
    fx.drawUnder(ctx, cell);
    if (s.piece) {
      if (ghost && s.phase !== 'over') drawGhost(s);
      const { type, rot, x, y, spark } = s.piece;
      SHAPES[type][rot].forEach(([cx, cy], i) => put(grey > 0 ? 'C' : i === spark ? type.toLowerCase() : type, x + cx + slide.x, y + cy + slide.y));
    }
    ctx.restore();
    fx.drawOver(ctx, cell);
    ctx.restore();
    return !!moving;
  }

  return {
    measure,
    draw,
    events,
    reset() { fx.clear(); rows.fill(0); loose.clear(); hang = 0; ended = null; seen = null; slide.x = slide.y = 0; },
    touch() { dirty = true; },
    clear() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); },
    place: () => well,
  };
}
