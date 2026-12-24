import test from 'node:test';
import assert from 'node:assert/strict';
import { bringAlong, getSettings } from '../js/settings.js';

const storage = (start, full = false) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (k) => all.get(k) ?? null, setItem: (k, v) => { if (full) throw new Error('full'); all.set(k, v); }, removeItem: (k) => all.delete(k) };
};

test('every setting has a value to start from', () => {
  const { buzz, repeat, style } = getSettings();
  assert.deepEqual([buzz, repeat, style], [true, 'normal', 'stove']);
});

test('moving to the new name never overwrites or loses anything', () => {
  const moved = storage({ 'tetris.records.v1': 'old', 'tetris.awards.v1': 'old', 'teracota.awards.v1': 'new', 'snake.records.v1': 'other' });
  bringAlong(moved);
  assert.deepEqual(Object.fromEntries(moved.all), { 'teracota.records.v1': 'old', 'teracota.awards.v1': 'new', 'snake.records.v1': 'other' });
  const full = storage({ 'tetris.records.v1': 'old' }, true);
  bringAlong(full);
  assert.equal(full.all.get('tetris.records.v1'), 'old');
});
