// browser.mjs
// Opens the real page at every size and checks what unit tests can't see:
// nothing cut off, covered or too small to tap, and that touch, saving,
// pausing and offline play work. Run with: npm run test:browser
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './server.mjs';

const SIZES = [[320, 568, 1], [360, 640, 1], [390, 844, 1], [780, 360, 1], [744, 1133, 1], [1133, 744, 1], [1366, 650, 0], [1440, 800, 0], [1920, 960, 0], [2560, 1080, 0]];
let server, browser;
before(async () => { server = await serve(); browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); mkdirSync('tests/out', { recursive: true }); });
after(async () => { await browser.close(); server.close(); });

async function visit({ size: [width, height, touch] = [390, 844, 1], lang = 'en', saved = {}, path = '', theme = 'dark', calm = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, locale: lang, colorScheme: theme, reducedMotion: calm ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((all) => { if (!sessionStorage.seen) { sessionStorage.seen = 1; for (const [k, v] of Object.entries(all)) localStorage.setItem(`teracota.${k}`, JSON.stringify(v)); } }, { 'settings.v1': { seenHelp: true }, ...saved });
  await page.goto(server.base + path);
  await page.waitForSelector('.main');
  return { page, context, errors, close: async () => { assert.deepEqual(errors, []); await context.close(); } };
}

// Everything that can be pressed: inside the window, not covered, big enough.
const faults = (page, touch) => page.evaluate((small) => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push('page wider than the window');
  const top = document.querySelector('#overlay .sheet') || document.getElementById('app');
  for (const el of top.querySelectorAll('button, a, input')) {
    if (!el.checkVisibility()) continue;
    const name = el.getAttribute('aria-label') || el.textContent;
    const scroller = el.closest('.scroll');
    if (scroller) el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`${name}: outside the window`);
    if (small && (r.width < 43.5 || r.height < 43.5)) out.push(`${name}: ${Math.round(r.width)} x ${Math.round(r.height)}`);
    if (el.scrollWidth > el.clientWidth + 1) out.push(`${name}: words cut off`);
    if (el.scrollHeight > el.clientHeight + 2) out.push(`${name}: words spill out below`);
    if (el.disabled) continue;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(el.contains(hit) || hit.contains(el) && hit.tagName === 'LABEL')) out.push(`${name}: covered by ${hit?.className || hit?.tagName}`);
  }
  // Title, contents and last buttons share one middle line, scrollbar or not.
  const middle = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
  const inside = document.querySelector('.sheet .scroll > *:is(.grid, .styles, .awards, p)');
  if (inside && Math.abs(middle(inside) - middle(document.querySelector('.sheet h2'))) > 1.5) out.push('dialog contents off centre');
  const well = document.querySelector('.well');
  if (well && !document.querySelector('.sheet')) {
    const w = well.getBoundingClientRect();
    if (w.top < 0 || w.bottom > innerHeight || w.left < 0 || w.right > innerWidth) out.push('board outside the window');
    for (const el of document.querySelectorAll('.play > *:not(.well)')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.left < w.right - 1 && r.right > w.left + 1 && r.top < w.bottom - 1 && r.bottom > w.top + 1) out.push(`${el.className} overlaps the board`);
      if (el.scrollHeight > el.clientHeight + 3) out.push(`${el.className}: too tall for its place`);
    }
  }
  return out;
}, touch);

const FULL = {
  'records.v1': { best: { marathon: [{ value: 1234567, date: '2026-12-01' }], sprint: [{ value: 754300, date: '2026-12-01' }] }, totals: { games: 1234, lines: 98765, pieces: 250000, time: 1e8, quads: 4321, spins: 999 }, daily: { date: new Date().toISOString().slice(0, 10), best: 123456, streak: 128 } },
  'awards.v1': { line: '2026-12-01', quad: '2026-12-01', spin: '2026-12-01' },
};

for (const lang of ['en', 'ro']) for (const size of SIZES) {
  test(`${size[0]} x ${size[1]}, ${lang}: everything fits and can be pressed`, async () => {
    const { page, close } = await visit({ size, lang, saved: FULL, path: '?play=marathon&seed=abc&beat=1234567&level=12', theme: lang === 'en' ? 'dark' : 'light' });
    const look = async (what) => {
      await page.waitForTimeout(280);
      const found = await faults(page, size[2]);
      if (found.length) await page.screenshot({ path: `tests/out/${size[0]}-${lang}-${what}.png` });
      assert.deepEqual(found, [], what);
    };
    await look('menu');
    for (let i = 1; i <= 5; i++) {
      await page.click(`.row.small .btn:nth-child(${i})`);
      await look(`dialog ${i}`);
      await page.keyboard.press('Escape');
    }
    await page.click('.challenge .btn');
    await page.evaluate(() => { document.querySelector('.stat b').textContent = '1,234,567'; });
    await look('playing');
    await page.keyboard.press('Escape');
    await look('paused');
    await page.click('.sheet .end .btn:last-child');
    await page.waitForTimeout(1700);
    for (let i = 0; i < 30; i++) await page.keyboard.press('Space');
    await page.waitForSelector('.big');
    await look('result');
    await close();
  });
}

// Real touches, sent the way a phone does.
async function finger(page, points, ms = 16) {
  const client = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [{ x: points[0][0], y: points[0][1] }]);
  for (const [x, y] of points.slice(1)) { await page.waitForTimeout(ms); await send('touchMove', [{ x, y }]); }
  await send('touchEnd', []);
  await page.waitForTimeout(80);
}
const path = (x1, y1, x2, y2, n) => Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
// Pausing saves the game, which shows where things are.
const peek = async (page) => {
  await page.keyboard.press('Escape');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('teracota.game.v1')));
  await page.click('.sheet .end .btn:last-child');
  await page.waitForTimeout(1650);
  return s;
};

test('gestures: drag moves, tap turns, flick drops, swipe up holds', async () => {
  const { page, close } = await visit();
  await page.click('.mode.zen');
  await page.click('.main');
  await page.waitForTimeout(1700);
  await page.keyboard.press('Space'); // nothing is saved before the first piece
  const start = await peek(page);
  await finger(page, path(200, 400, 80, 404, 10));
  const left = await peek(page);
  assert.ok(left.piece.x <= start.piece.x - 3, `dragged from ${start.piece.x} to ${left.piece.x}`);
  assert.equal(left.pieces, start.pieces, 'a drag never drops');
  await finger(page, [[300, 400]]);
  const turned = await peek(page);
  if (start.piece.type !== 'O') assert.equal(turned.piece.rot, 1);
  await finger(page, path(200, 500, 204, 380, 5));
  const held = await peek(page);
  assert.equal(held.hold.type, start.piece.type);
  await finger(page, path(200, 300, 202, 480, 4), 8);
  assert.equal((await peek(page)).pieces, start.pieces + 1);
  await close();
});

test('touch buttons: holding left goes on to the wall', async () => {
  const { page, close } = await visit();
  await page.click('.mode.zen');
  await page.click('.main');
  await page.waitForTimeout(1700);
  await page.locator('[data-act="drop"]').tap();
  const box = await page.locator('[data-act="left"]').boundingBox();
  await finger(page, Array(40).fill([box.x + 20, box.y + 20]));
  const s = await peek(page);
  assert.equal(s.pieces, 1);
  assert.ok(s.piece.x <= 0, `stopped at ${s.piece.x}`);
  await close();
});

test('mouse: the piece follows, and a click drops it there', async () => {
  const { page, close } = await visit({ size: [1440, 800, 0] });
  await page.click('.mode.zen');
  await page.click('.main');
  await page.waitForTimeout(1700);
  const well = await page.locator('.well').boundingBox();
  await page.mouse.move(well.x + well.width - 5, well.y + 300, { steps: 5 });
  await page.waitForTimeout(120);
  await page.mouse.down(); await page.mouse.up();
  const s = await peek(page);
  assert.equal(s.pieces, 1);
  assert.ok(s.board.some((row) => row[9]), 'landed at the right wall');
  await close();
});

test('a game left halfway is offered again, and carries on', async () => {
  const { page, close } = await visit();
  await page.click('.mode.cascade');
  await page.click('.main');
  await page.waitForTimeout(1700);
  for (let i = 0; i < 3; i++) await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('teracota.game.v1')));
  await page.reload();
  await page.click('.btn.second');
  await page.waitForTimeout(1600);
  const s = await peek(page);
  assert.deepEqual([s.seed, s.pieces, s.board], [saved.seed, 3, saved.board]);
  await close();
});

test('Back pauses, resumes, and never leaves in the middle of a game', async () => {
  const { page, close } = await visit();
  await page.click('.main');
  await page.goBack(); await page.waitForSelector('.sheet');
  await page.goBack(); await page.waitForSelector('.sheet', { state: 'detached' });
  assert.ok(await page.locator('.play').isVisible());
  await close();
});

test('the challenge link can be copied and opened', async () => {
  const { page, close } = await visit({ size: [1440, 800, 0] });
  await page.click('.mode.blitz');
  await page.click('.main');
  await page.waitForTimeout(1700);
  for (let i = 0; i < 30; i++) await page.keyboard.press('Space');
  await page.click('.scroll .btn.second');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(text.match(/http\S+/)[0]);
  await page.waitForSelector('.challenge');
  await close();
});

test('it opens and plays without a network', async () => {
  const { page, context, close } = await visit({ path: '?sw' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.click('.main');
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(() => document.fonts.check('16px Rubik')));
  await close();
});

test('reduced motion plays the same, and leaves the menu still', async () => {
  const { page, close } = await visit({ calm: true });
  await page.evaluate(() => { const real = window.requestAnimationFrame; window.frames_ = 0; window.requestAnimationFrame = (f) => { window.frames_++; return real(f); }; });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.frames_), 0);
  await page.click('.main');
  await page.waitForTimeout(1700);
  for (let i = 0; i < 30; i++) await page.keyboard.press('Space');
  await page.waitForSelector('.big');
  await close();
});

test('the title finishes falling even if the menu is redrawn meanwhile', async () => {
  const { page, close } = await visit();
  const tiles = () => page.evaluate(() => { const c = document.querySelector('.title'); const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height); let n = 0; for (let i = 3; i < data.length; i += 4) n += data[i] > 0; return n; });
  for (let i = 0; i < 6; i++) { await page.click(i % 2 ? '.mode.zen' : '.mode.blitz'); await page.waitForTimeout(200); }
  const soon = await tiles();
  await page.waitForTimeout(1500);
  assert.equal(soon, await tiles());
  await close();
});

test('every choice in Settings is still there after a reload', async () => {
  const { page, close } = await visit({ saved: { 'awards.v1': { ...FULL['awards.v1'], zen: '2026-12-01' } } });
  const pressed = () => page.$$eval('.sheet [aria-pressed]', (all) => all.map((b) => `${b.textContent} ${b.ariaPressed}`));
  const settings = () => page.click('.row.small .btn:nth-child(3)');
  await settings();
  const first = await pressed();
  assert.ok(first.includes('Vibration true') && first.includes('Stove true') && first.includes('Normal true'), 'as they come');
  for (const label of ['Dark', 'Mute', 'Painted', 'Landing preview', 'Touch buttons', 'Vibration', 'Fast']) await page.locator('.sheet button').getByText(label, { exact: true }).click();
  const chosen = await pressed();
  assert.notDeepEqual(chosen, first);
  await page.reload();
  await settings();
  assert.deepEqual(await pressed(), chosen);
  await close();
});

test('what was saved under the old name comes along', async () => {
  const { page, close } = await visit();
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(`tetris.${k}`, JSON.stringify(v)); }, { ...FULL, 'settings.v1': { seenHelp: true, mode: 'sprint', style: 'neon' } });
  await page.reload();
  assert.ok(await page.getByText('Best: 12:34.3').isVisible());
  assert.equal(await page.locator('.mode.sprint').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('tetris.'))), []);
  await close();
});

test('the menu shows the chosen mode being played, and stops when nobody can see it', async () => {
  const { page, close } = await visit();
  const picture = () => page.evaluate(() => document.querySelector('.door').toDataURL());
  const moves = async () => { const one = await picture(); await page.waitForTimeout(700); return one !== await picture(); };
  for (const mode of ['marathon', 'sprint', 'blitz', 'dig', 'tide', 'cascade', 'zen', 'daily']) {
    await page.click(`.mode.${mode}`);
    assert.ok(await moves(), mode);
  }
  await page.waitForTimeout(6000);
  assert.ok(await moves(), 'still going after a while');
  await page.click('.row.small .btn:nth-child(3)');
  assert.equal(await moves(), false, 'behind a dialog');
  await page.keyboard.press('Escape');
  assert.ok(await moves(), 'and on again');
  await close();
});

test('the preview fits, and finds room for seven rows, on every screen', async () => {
  for (const size of SIZES) {
    const { page, close } = await visit({ size });
    const { width, height } = await page.locator('.door').boundingBox();
    assert.ok(width >= 200 && height >= 90, `${size}: ${Math.round(width)} x ${Math.round(height)}`);
    await close();
  }
});
