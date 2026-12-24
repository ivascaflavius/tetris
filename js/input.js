// input.js
// Fingers, mouse and keys, turned into the same few actions:
// left, right, down, cw, ccw, hold, drop.

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'soft', KeyS: 'soft',
  ArrowUp: 'cw', KeyX: 'cw', KeyW: 'cw', KeyZ: 'ccw', ControlLeft: 'ccw', Space: 'drop',
  KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold',
};
// Milliseconds before a held key repeats, and between repeats.
export const REPEATS = { calm: [220, 60], normal: [165, 40], fast: [110, 20] };

const TAP = 14; // px a finger may wander and still be tapping
const FLICK = 0.75; // px per ms

// What a finished touch means, from where it went. Pure, so it can be tested.
export function gestureOf({ dx, dy, ms, speed, dragged }) {
  if (!dragged && Math.hypot(dx, dy) < TAP && ms < 350) return 'tap';
  if (dy > 36 && speed > FLICK && dy > Math.abs(dx)) return 'drop';
  if (!dragged && dy < -36 && -dy > Math.abs(dx) * 1.2) return 'hold';
  return null;
}

// act(action) does it and says whether it worked. place() gives the well's
// { left, top, cell } on the screen, repeat() the chosen pair from REPEATS.
export function createInput({ surface, active, act, place, repeat }) {
  let dir = 0; // -1 or 1 while left or right is held
  let wait = 0;
  let softKeys = 0;
  const held = new Set();
  let touch = null;
  let aim = null; // the column the mouse points at
  let wheelAt = 0;

  function press(action) {
    if (action === 'left' || action === 'right') {
      dir = action === 'left' ? -1 : 1;
      wait = repeat()[0];
      act(action);
    } else if (action === 'soft') softKeys = 1;
    else act(action);
  }
  function release(action) {
    if (action === 'soft') softKeys = 0;
    if (action !== 'left' && action !== 'right') return;
    // Letting go of one while the other is still down goes on with that one.
    const other = action === 'left' ? 'right' : 'left';
    const was = dir === (action === 'left' ? -1 : 1);
    if (was) { dir = 0; if (held.has(other)) press(other); }
  }
  function reset() { dir = 0; softKeys = 0; held.clear(); touch = null; aim = null; }

  const onKeyDown = (e) => {
    const action = KEYS[e.code];
    if (!action || !active() || e.metaKey || e.altKey) return;
    e.preventDefault(); // or Space presses whatever button has the focus
    if (e.repeat || held.has(action)) return;
    held.add(action);
    aim = null;
    press(action);
  };
  const onKeyUp = (e) => {
    const action = KEYS[e.code];
    if (!action || !held.delete(action)) return;
    release(action);
  };

  const inWell = (e) => { const { left, top, cell } = place(); return e.clientX >= left && e.clientX < left + cell * 10 && e.clientY >= top && e.clientY < top + cell * 20; };

  const onDown = (e) => {
    const pad = e.target.closest?.('[data-act]');
    if (!active()) return;
    if (pad) {
      e.preventDefault();
      pad.setPointerCapture?.(e.pointerId);
      const action = pad.dataset.act;
      held.add(action);
      press(action);
      const up = () => { held.delete(action); release(action); pad.removeEventListener('pointerup', up); pad.removeEventListener('pointercancel', up); };
      pad.addEventListener('pointerup', up);
      pad.addEventListener('pointercancel', up);
      return;
    }
    if (e.target.closest?.('button')) return;
    if (e.pointerType === 'mouse') {
      if (!inWell(e)) return;
      e.preventDefault();
      if (e.button === 0) act('drop');
      else if (e.button === 2) act('cw');
      return;
    }
    if (touch) return; // a second finger does nothing
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, at: e.timeStamp, trail: [], dragged: false, down: true };
  };

  const onMove = (e) => {
    if (!active()) return;
    if (e.pointerType === 'mouse') {
      const { left, cell } = place();
      aim = inWell(e) ? (e.clientX - left) / cell : null;
      return;
    }
    if (!touch || e.pointerId !== touch.id) return;
    const step = Math.min(40, Math.max(22, place().cell * 0.9));
    touch.trail.push([e.timeStamp, e.clientY]);
    if (touch.trail.length > 6) touch.trail.shift();
    for (let dx = e.clientX - touch.ax; Math.abs(dx) >= step; dx = e.clientX - touch.ax) {
      act(dx > 0 ? 'right' : 'left');
      touch.ax += Math.sign(dx) * step;
      touch.ay = e.clientY; // sideways travel shouldn't also count as down
      touch.dragged = true;
    }
    // A sideways drag needs a clear pull before it also moves the piece down.
    for (let dy = e.clientY - touch.ay; touch.down && dy >= step * (touch.dragged ? 1.4 : 1); dy = e.clientY - touch.ay) {
      act('down');
      touch.ay += step;
      touch.dragged = true;
    }
  };

  const onUp = (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const t = touch;
    touch = null;
    if (e.type === 'pointercancel' || !active()) return;
    const [at, y] = t.trail[0] || [t.at, t.y];
    const speed = (e.clientY - y) / Math.max(1, e.timeStamp - at);
    const what = gestureOf({ dx: e.clientX - t.x, dy: e.clientY - t.y, ms: e.timeStamp - t.at, speed: t.down ? speed : 0, dragged: t.dragged });
    if (what === 'tap') { const { left, cell } = place(); act(e.clientX < left + cell * 5 ? 'ccw' : 'cw'); } else if (what) act(what);
  };

  const onWheel = (e) => {
    if (!active() || !inWell(e) || e.timeStamp - wheelAt < 110 || !e.deltaY) return;
    wheelAt = e.timeStamp;
    act(e.deltaY > 0 ? 'cw' : 'ccw');
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', reset); // a key let go in another window never tells this one
  surface.addEventListener('pointerdown', onDown);
  surface.addEventListener('pointermove', onMove);
  surface.addEventListener('pointerup', onUp);
  surface.addEventListener('pointercancel', onUp);
  surface.addEventListener('wheel', onWheel, { passive: true });

  return {
    reset,
    soft: () => softKeys > 0,
    // A finger still pulling down belongs to the piece that just landed.
    newPiece() { if (touch) touch.down = false; },
    // Call every frame: repeats held keys, and brings the piece under the mouse.
    update(ms, piece, width) {
      if (dir) {
        for (wait -= ms; wait <= 0; wait += Math.max(1, repeat()[1])) if (!act(dir < 0 ? 'left' : 'right')) { wait = 0; break; }
      }
      if (aim !== null && piece) {
        const x = Math.round(aim - width / 2);
        for (let i = Math.abs(x - piece.x); i > 0 && act(x > piece.x ? 'right' : 'left'); i--);
      }
    },
    destroy() {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', reset);
      surface.removeEventListener('pointerdown', onDown);
      surface.removeEventListener('pointermove', onMove);
      surface.removeEventListener('pointerup', onUp);
      surface.removeEventListener('pointercancel', onUp);
      surface.removeEventListener('wheel', onWheel);
    },
  };
}
