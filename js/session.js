// session.js
// One game being played: the loop that ties rules, input and drawing together.

import * as Rules from './rules.js';
import { REPEATS, createInput } from './input.js';
import { getSettings } from './settings.js';

const LONGEST = 100; // a frame that took longer counts as this, so a hiccup never drops a piece

// onEvents(events, state) hears everything that happened. onFrame(state) runs
// after each frame, for the numbers beside the well.
export function createSession({ state, surface, view, onEvents, onFrame, countdown }) {
  let running = false;
  let frame = 0;
  let last = 0;
  let ready = 0; // ms left of "3, 2, 1"
  let said = 0;

  const input = createInput({
    surface,
    active: () => running && ready <= 0 && state.phase !== 'over',
    place: view.place,
    repeat: () => REPEATS[getSettings().repeat] || REPEATS.normal,
    act: (action) => ({
      left: () => Rules.move(state, -1),
      right: () => Rules.move(state, 1),
      down: () => Rules.nudge(state),
      cw: () => Rules.rotate(state, 1),
      ccw: () => Rules.rotate(state, -1),
      hold: () => Rules.hold(state),
      drop: () => Rules.hardDrop(state),
    })[action](),
  });

  function report() {
    const events = Rules.takeEvents(state);
    if (!events.length) return;
    if (events.some((e) => e.type === 'spawn')) input.newPiece();
    view.events(events, state);
    onEvents(events, state);
  }

  function loop(now) {
    frame = 0;
    if (!running) return;
    const ms = Math.min(LONGEST, Math.max(0, now - last));
    last = now;
    if (ready > 0) {
      ready -= ms;
      const n = Math.ceil(ready / 500);
      if (n !== said) { said = n; countdown(n); }
    } else if (state.phase !== 'over') {
      input.update(ms, state.piece, state.piece ? Rules.sizeOf(state.piece.type) : 0);
      Rules.tick(state, ms, input.soft());
    }
    report();
    const moving = view.draw(state, ms, { ghost: getSettings().ghost });
    onFrame(state);
    // Once it's over, only the last animations still need drawing.
    if (state.phase === 'over' && !moving) running = false;
    if (running) frame = requestAnimationFrame(loop);
  }

  return {
    state,
    // Counts down first, so nobody comes back to a piece already falling.
    start(beats = 3) {
      if (running) return;
      running = true;
      ready = beats * 500;
      said = 0;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    stop() { running = false; cancelAnimationFrame(frame); input.reset(); countdown(0); },
    redraw() { view.touch(); if (!running) view.draw(state, 1000, { ghost: getSettings().ghost }); },
    hold: () => { if (running && ready <= 0) { Rules.hold(state); report(); } },
    end() { this.stop(); input.destroy(); },
  };
}
