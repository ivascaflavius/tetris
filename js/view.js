// view.js
// Draws the game on one canvas that covers the screen. The page's own elements
// say where the well, Hold and Next go; words and buttons stay in the page.

import { COLS, HEIGHT, HIDDEN, ROWS, SHAPES, landing, stackHeight } from './rules.js';
import { colour, drawPiece, tile } from './tiles.js';

const SLIDE = 26; // how briskly the falling piece catches up with where it is

export function createView(canvas, { look, calm }) {
  const ctx = canvas.getContext('2d');
  let dots = 1, width = 0, height = 0;
  let well = { left: 0, top: 0, cell: 20 };
  let holdBox = null, nextBox = null;
  const slide = { x: 0, y: 0 }; // cells the drawn piece is behind the real one
  let seen = null; // the piece as last drawn
  let dirty = true;

  // Boxes are DOMRects. Everything after this works in those.
  function measure({ wellBox, hold, next, cell }) {
    dots = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    const w = Math.round(width * dots), h = Math.round(height * dots);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    well = { left: wellBox.left, top: wellBox.top, cell };
    holdBox = hold; nextBox = next;
    dirty = true;
  }

  function drawWell(s) {
    const { cell } = well;
    const w = cell * COLS, h = cell * ROWS;
    ctx.fillStyle = colour('well');
    ctx.beginPath(); ctx.roundRect(-5, -5, w + 10, h + 10, 10); ctx.fill();
    ctx.strokeStyle = colour('line'); ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = colour('grid'); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h); }
    for (let y = 1; y < ROWS; y++) { ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); }
    ctx.stroke();
    return s;
  }

  const put = (cell, x, y) => ctx.drawImage(tile(cell, well.cell, dots, look()), x * well.cell, (y - HIDDEN) * well.cell, well.cell, well.cell);

  function drawGhost(s) {
    const { type, rot, x } = s.piece;
    const y = landing(s.board, s.piece);
    if (y === s.piece.y) return;
    const { cell } = well;
    ctx.strokeStyle = colour(type); ctx.fillStyle = colour(type); ctx.lineWidth = Math.max(1.5, cell * 0.08);
    for (const [cx, cy] of SHAPES[type][rot]) {
      ctx.beginPath(); ctx.roundRect((x + cx) * cell + cell * 0.1, (y + cy - HIDDEN) * cell + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.15);
      ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke();
    }
    ctx.globalAlpha = 1;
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

  // Returns whether anything is still moving.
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
    const moving = !!(slide.x || slide.y);
    if (!dirty && !moving) return false;
    dirty = moving;

    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(well.left, well.top);
    drawWell(s);
    ctx.beginPath(); ctx.rect(0, 0, well.cell * COLS, well.cell * ROWS); ctx.clip();
    for (let y = HIDDEN; y < HEIGHT; y++) for (let x = 0; x < COLS; x++) if (s.board[y][x]) put(s.board[y][x], x, y);
    if (s.piece) {
      if (ghost) drawGhost(s);
      const { type, rot, x, y, spark } = s.piece;
      SHAPES[type][rot].forEach(([cx, cy], i) => put(i === spark ? type.toLowerCase() : type, x + cx + slide.x, y + cy + slide.y));
    }
    ctx.restore();
    drawSlots(s);
    return moving;
  }

  return {
    measure,
    draw,
    events() { dirty = true; },
    touch() { dirty = true; },
    clear() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); },
    place: () => well,
    danger: (s) => stackHeight(s.board) >= 15,
  };
}
