// Every language has to say the same things, in the same shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS, LANGUAGES, deviceLanguage } from '../js/text.js';

const { en } = TEXTS;
const { ro } = TEXTS;
// [path, value] for every phrase.
const flat = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => flat(x, path ? `${path}.${k}` : k)) : [[path, v]]);
const shape = (t) => flat(t).map(([path, v]) => `${path} ${typeof v} ${typeof v === 'function' ? v.length : ''}`).sort();

for (const [code, text] of Object.entries(TEXTS)) {
  test(`${code}: has every phrase, and nothing extra`, () => {
    assert.deepEqual(shape(text), shape(en));
    for (const [path, v] of flat(text)) if (typeof v === 'string') assert.ok(v.trim() === v && v.length, path);
  });
}

test('the device decides the language until the reader does', () => {
  assert.deepEqual(Object.keys(LANGUAGES), Object.keys(TEXTS));
  assert.deepEqual([['en-GB'], ['de'], []].map((list) => deviceLanguage(list)), ['en', 'en', 'en']);
  assert.equal(deviceLanguage(['fr-FR', 'ro-RO', 'en']), 'ro');
});

test('Romanian: counts take "de" from twenty on', () => {
  assert.deepEqual([0, 1, 2, 19, 20, 100, 101, 119, 120].map(ro.lines), ['0 linii', 'o linie', '2 linii', '19 linii', '20 de linii', '100 de linii', '101 linii', '119 linii', '120 de linii']);
});

test('Romanian: comma-below letters, not the old cedilla ones', () => {
  for (const [path, v] of flat(ro)) assert.ok(!/[\u015f\u0163\u015e\u0162]/.test(String(v)), path);
});
