// bot.js
// A simple computer player. It plays the preview on the menu, and thousands of
// pieces in rules.test.js.

import { COLS, HEIGHT, cellsOf, fits, isFull, landing } from './rules.js';

// Lower is better: a low, smooth stack without holes.
function judge(board) {
  let holes = 0, height = 0, bumps = 0, last = null;
  for (let x = 0; x < COLS; x++) {
    let top = 0;
    for (let y = 0; y < HEIGHT; y++) {
      if (board[y][x]) { if (!top) top = HEIGHT - y; } else if (top) holes++;
    }
    height += top;
    if (last !== null) bumps += Math.abs(top - last);
    last = top;
  }
  return height * 0.51 + holes * 0.9 + bumps * 0.18;
}

// Where this piece should go: { rot, x }, or null if nothing fits.
export function plan({ board, piece }) {
  let best = null;
  for (let rot = 0; rot < 4; rot++) {
    for (let x = -2; x < COLS; x++) {
      const tried = { ...piece, rot, x };
      if (!fits(board, tried)) continue;
      tried.y = landing(board, tried);
      const after = board.map((row) => [...row]);
      for (const [cx, cy] of cellsOf(tried)) if (cy >= 0) after[cy][cx] = piece.type;
      const left = after.filter((row) => !isFull(row));
      const lines = HEIGHT - left.length;
      while (left.length < HEIGHT) left.unshift(Array(COLS).fill(''));
      const cost = judge(left) - lines * 0.76;
      if (!best || cost < best.cost) best = { rot, x, cost };
    }
  }
  return best;
}
