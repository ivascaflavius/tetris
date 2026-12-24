import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureOf } from '../js/input.js';

const touch = (change) => gestureOf({ dx: 0, dy: 0, ms: 100, speed: 0, dragged: false, ...change });

test('a short touch rotates, a flick down drops, a swipe up holds', () => {
  assert.equal(touch({}), 'tap');
  assert.equal(touch({ dx: 6, dy: 5 }), 'tap');
  assert.equal(touch({ dy: 120, speed: 1.4, dragged: true }), 'drop');
  assert.equal(touch({ dy: -80, speed: -1 }), 'hold');
});

test('dragging a piece about never drops, turns or holds it by accident', () => {
  assert.equal(touch({ dx: 90, dragged: true }), null);
  assert.equal(touch({ dy: 120, speed: 0.2, dragged: true }), null);
  assert.equal(touch({ dx: 100, dy: 60, speed: 1, dragged: true }), null);
  assert.equal(touch({ dy: -80, dragged: true }), null);
  assert.equal(touch({ ms: 900 }), null);
});
