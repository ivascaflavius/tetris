// preview.js
// The chosen mode, played by the computer behind the fire door on the menu.

import * as Rules from './rules.js';
import { plan } from './bot.js';
import { createView } from './view.js';

// Milliseconds between the computer's moves.
const PACE = { marathon: 130, sprint: 60, blitz: 75, dig: 120, tide: 105, cascade: 140, zen: 240, daily: 130 };
const REST = 45000; // nobody has touched the menu for this long: stop, and spare the battery

export function createPreview(canvas, { look, calm, words }) {
  const view = createView(canvas, { look, calm, words, frame: false });
  let state = null;
  let seen = 20; // rows that fit
  let goal = null;
  let wait = 0;
  let over = 0;
  let playing = false;
  let frame = 0;
  let last = 0;
  let idle = 0;

  function begin(mode) {
    state = Rules.createGame({ mode, seed: Math.random(), level: mode === 'marathon' ? 3 : 1 });
    if (mode === 'dig') for (let extra = 10 - Math.max(3, Math.min(10, seen - 5)); extra > 0; extra--) state.board[state.board.findIndex((row) => row.includes('G'))].fill('');
    // A few pieces are down already, so something is about to happen.
    for (let i = 0; i < 7 && mode !== 'dig' && state.phase === 'fall'; i++) { goal = plan(state); drive(100); Rules.hardDrop(state); while (state.phase === 'blast' || state.phase === 'drop') Rules.tick(state, 100); }
    if (mode === 'tide') { state.pending = 2; state.tide = Rules.riseTime(state) / 2; }
    Rules.takeEvents(state);
    view.reset();
    enter();
    wait = 500; over = 0;
  }

  // The top of the board is out of sight, so pieces start where they can be seen.
  function enter() {
    goal = null;
    if (!state.piece) return;
    const y = Rules.HEIGHT - Math.floor(seen);
    if (state.piece.y < y && Rules.fits(state.board, { ...state.piece, y })) { state.piece = { ...state.piece, y }; state.lowest = y; }
  }

  // One step towards the goal; false once it's there. `steps` does many at once.
  function drive(steps = 1) {
    let moved = false;
    for (; steps > 0 && goal; steps--) {
      const { rot, x } = state.piece;
      if (rot !== goal.rot && Rules.rotate(state, goal.rot === (rot + 3) % 4 ? -1 : 1)) moved = true;
      else if (x !== goal.x && Rules.move(state, Math.sign(goal.x - x))) moved = true;
      else return moved && steps > 0;
    }
    return moved;
  }

  function step(ms) {
    if (state.phase === 'over' || Rules.stackHeight(state.board) > seen - 2) {
      over += ms;
      if (over > 1600) begin(state.mode);
      return;
    }
    if (state.mode === 'tide') state.tide += ms; // twice as fast, to show the point
    Rules.tick(state, ms);
    if (state.phase !== 'fall') return;
    wait -= ms;
    if (wait > 0) return;
    wait = PACE[state.mode];
    goal ||= plan(state);
    if (!drive()) { Rules.hardDrop(state); wait *= 3; }
  }

  function loop(now) {
    frame = 0;
    if (!playing || !canvas.isConnected) return;
    const ms = Math.min(60, Math.max(0, now - last));
    last = now;
    idle += ms;
    step(ms);
    const events = Rules.takeEvents(state);
    if (events.some((e) => e.type === 'spawn')) enter();
    if (events.length) view.events(events, state);
    view.draw(state, ms);
    if (idle < REST) frame = requestAnimationFrame(loop); else playing = false;
  }

  return {
    // Call after every change of the menu.
    show(mode, play) {
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 20 || height < 20) { this.stop(); return; }
      // Smaller tiles rather than fewer than seven rows.
      const cell = Math.min(width / Rules.COLS, height / 7);
      seen = Math.min(Rules.ROWS, height / cell);
      view.measure({ wellBox: { left: (width - cell * Rules.COLS) / 2, top: height - cell * Rules.ROWS }, cell, size: [width, height] });
      if (state?.mode !== mode) begin(mode);
      view.draw(state, 0);
      if (!play || calm()) { this.stop(); return; }
      idle = 0;
      playing = true;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
    },
    stop() { playing = false; cancelAnimationFrame(frame); frame = 0; },
      playing: () => playing,
  };
}
