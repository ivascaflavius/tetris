// main.js
// Screens and dialogs. The rules live in rules.js, the words in text.js.

import { APP_VERSION } from './version.js';
import { LANGUAGES, T, language } from './text.js';
import { getSettings, load, save, saveSettings } from './settings.js';
import * as Rules from './rules.js';
import { createSession } from './session.js';
import { createView } from './view.js';
import { readColours } from './tiles.js';
import { showBackdrop } from './backdrop.js';
import { drawTitle, pieceIcon } from './title.js';
import { addRun, bestOf, openRecords } from './records.js';
import { button, choices, clock, h, icon, link, toggle } from './dom.js';
import { createNavigation } from './navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { playSound, setMusic, setPace, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/tetris`;
const { MODES } = Rules;

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const stage = document.getElementById('stage');

let screen = 'menu'; // menu | play
let dialog = null; // pause | result | settings | help | records | about | install | tabs
let under = null; // the dialog to go back to when this one closes
let shown = null; // the dialog on screen, which only slides in once
let session = null;
let result = null; // what the last game came to
let hud = {};
let records = openRecords(load('records.v1'));

const still = matchMedia('(prefers-reduced-motion: reduce)');
const view = createView(stage, { look: () => getSettings(), calm: () => still.matches, words });

const name = (mode) => T.modes[mode][0];
const numbers = new Intl.NumberFormat(language);
const showValue = (mode, value) => ({ score: () => numbers.format(value), lines: () => T.lines(value), time: () => clock(value, true), survive: () => clock(value, true) })[MODES[mode].best]();
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const buzz = (ms) => { if (getSettings().buzz) navigator.vibrate?.(ms); };

// What's called out over the board.
function words(e) {
  const c = T.calls;
  if (e.type === 'level') return { text: c.level(e.level) };
  const points = `+${numbers.format(e.points)}`;
  if (e.type === 'spin') return { text: c.spin, note: points };
  const text = e.perfect ? c.perfect : e.chain > 1 ? c.chain(e.chain) : e.spin ? c.spinLines(e.n) : [null, null, c.double, c.triple][e.n] ?? (e.n >= 4 ? c.quad : null);
  const extra = [e.b2b && c.b2b, e.combo > 1 && c.combo(e.combo)].filter(Boolean).join(' · ');
  return { text: text || extra || null, note: text && extra ? `${extra}  ${points}` : points };
}

// ---------- Playing ----------

function newGame(mode = getSettings().mode) {
  const seed = mode === 'daily' ? `daily ${today()}` : Math.random().toString(36).slice(2, 10);
  return Rules.createGame({ mode, seed, level: MODES[mode].levels && mode === 'marathon' ? getSettings().level : 1 });
}

function play(state) {
  session?.end();
  result = null;
  save('game.v1', null);
  screen = 'play'; dialog = null; under = null;
  hud = { mode: state.mode };
  view.reset();
  setPace(state.level, state.mode === 'zen');
  render();
  showBackdrop(state.level);
  session = createSession({ state, surface: app.firstChild, view, onEvents, onFrame: showNumbers, countdown });
  showNumbers(state);
  if (getSettings().seenHelp) session.start();
  else { session.redraw(); open('help'); }
}

function countdown(n) {
  hud.countdown.textContent = n > 0 ? n : '';
  if (n > 0) playSound('count');
}

function onEvents(events, state) {
  for (const e of events) {
    if (e.type === 'move') playSound('move');
    if (e.type === 'rotate') playSound(e.spin ? 'spin' : 'rotate');
    if (e.type === 'land') playSound('land');
    if (e.type === 'hold') playSound('hold');
    if (e.type === 'tide') playSound('tide');
    if (e.type === 'hard') { playSound('drop'); buzz(12); }
    if (e.type === 'clear') { playSound('clear', { n: e.n, combo: e.combo + e.chain - 1 }); if (e.sparks) playSound('blast'); buzz(e.n >= 4 || e.sparks ? 60 : 25); }
    if (e.type === 'level') { playSound('level'); setPace(e.level); showBackdrop(e.level); }
    if (e.type === 'over') finish(state);
  }
}

function finish(state) {
  const before = bestOf(records, state.mode);
  const run = addRun(records, state, today());
  records = run.records;
  save('records.v1', records);
  save('game.v1', null);
  result = { ...run, before, state };
  playSound(state.won ? 'win' : 'bad');
  setMusic(false);
  setTimeout(() => { if (screen === 'play' && result?.state === state) open('result'); }, 1100);
}

// A game left halfway is kept, and offered again on the menu.
function keep() {
  if (session && session.state.phase !== 'over' && session.state.pieces) save('game.v1', session.state);
}
const kept = () => Rules.restore(load('game.v1'));

// The big number, and the smaller ones under it.
const NUMBERS = {
  marathon: ['score', 'level', 'lines'], sprint: ['left', 'time'], blitz: ['score', 'time', 'level'], dig: ['rubble', 'time'],
  tide: ['time', 'lines'], cascade: ['score', 'level', 'lines'], zen: ['lines', 'score'], daily: ['score', 'pieces'],
};
const READ = {
  score: (s) => numbers.format(s.score), level: (s) => s.level, lines: (s) => s.lines,
  time: (s) => clock(MODES[s.mode].time ? MODES[s.mode].time - s.time : s.time),
  left: (s) => Math.max(0, MODES.sprint.lines - s.lines), rubble: (s) => Rules.rubble(s.board), pieces: (s) => MODES.daily.pieces - s.pieces,
};
function showNumbers(state) {
  for (const [id, el] of Object.entries(hud.numbers)) {
    const text = String(READ[id](state));
    if (el.textContent !== text) el.textContent = text;
  }
}

function playScreen() {
  const { mode } = hud;
  hud = { mode, numbers: {} };
  const stat = (id) => { hud.numbers[id] = h('b', {}); return h('div', { class: 'stat' }, h('span', {}, T.stats[id]), hud.numbers[id]); };
  const act = (id) => h('button', { type: 'button', class: 'key', 'data-act': id, 'aria-label': T.acts[id] }, icon(id));
  hud.hold = h('div', { class: 'box' });
  hud.next = h('div', { class: 'box' });
  hud.countdown = h('div', { class: 'countdown', 'aria-hidden': 'true' });
  hud.well = h('div', { class: 'well', role: 'img', 'aria-label': T.well }, hud.countdown);
  return [
    h('button', { type: 'button', class: 'slot hold', onclick: () => session?.hold() }, h('span', {}, T.hold), hud.hold),
    h('div', { class: 'stats' }, NUMBERS[mode].map(stat)),
    h('div', { class: 'slot next' }, h('span', {}, T.next), hud.next),
    h('button', { type: 'button', class: 'pausebtn', 'aria-label': T.pause, onclick: () => pause() }, icon('pause')),
    hud.well,
    h('div', { class: 'pad one' }, ['left', 'right', 'soft'].map(act)),
    h('div', { class: 'pad two' }, ['ccw', 'cw', 'drop'].map(act)),
  ];
}

// Two shapes: everything beside the well, or above and below it. Whichever
// leaves room for bigger tiles wins.
function layout() {
  if (screen !== 'play') return;
  const el = app.firstChild;
  const css = getComputedStyle(app);
  const w = innerWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const tall = innerHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  const { buttons } = getSettings();
  const pad = buttons ? 66 : 0;
  const top = Math.min(w / 10, (tall - 84 - pad) / 20) - 0.6;
  const side = Math.min((w - 2 * Math.max(104, buttons ? 152 : 0) - 32) / 10, tall / 20) - 0.6;
  const beside = side >= top;
  const cell = Math.max(8, Math.min(48, Math.floor((beside ? side : top) * 2) / 2));
  el.dataset.layout = beside ? 'beside' : 'stacked';
  el.dataset.buttons = buttons;
  el.style.setProperty('--cell', `${cell}px`);
  view.measure({ wellBox: hud.well.getBoundingClientRect(), hold: hud.hold.getBoundingClientRect(), next: hud.next.getBoundingClientRect(), cell });
  session?.redraw();
}

// ---------- Screens ----------

const ICONS = { marathon: 'J', sprint: 'L', blitz: 'S', dig: 'G', tide: 'O', cascade: 'I', zen: 'T', daily: 'Z' };
function menuScreen() {
  const { mode, level } = getSettings();
  const saved = kept();
  return [
    h('header', {}, h('h1', {}, h('canvas', { class: 'title', role: 'img', 'aria-label': T.title })), h('p', { class: 'soft' }, T.tagline)),
    h('div', { class: 'modes', role: 'group' }, Object.keys(MODES).map((id) => {
      const best = bestOf(records, id);
      const el = h('button', { type: 'button', class: `mode ${id}`, onclick: () => { saveSettings({ mode: id }); render(); } },
        h('b', {}, name(id), pieceIcon(ICONS[id], getSettings())), h('span', {}, T.modes[id][1]), best !== null && h('small', {}, T.best(showValue(id, best))));
      el.setAttribute('aria-pressed', String(id === mode));
      return el;
    })),
    h('footer', {},
      mode === 'marathon' && h('div', { class: 'stepper' }, h('span', {}, T.startLevel),
        h('button', { type: 'button', class: 'btn quiet', 'aria-label': `${T.startLevel} ${Math.max(1, level - 1)}`, onclick: () => { saveSettings({ level: Math.max(1, level - 1) }); render(); } }, '−'),
        h('b', {}, level),
        h('button', { type: 'button', class: 'btn quiet', 'aria-label': `${T.startLevel} ${Math.min(15, level + 1)}`, onclick: () => { saveSettings({ level: Math.min(15, level + 1) }); render(); } }, '+')),
      h('div', { class: 'row' },
        saved && button(T.carryOn(name(saved.mode)), () => play(saved), 'second'),
        button(T.playMode(name(mode)), () => play(newGame()), 'main')),
      h('div', { class: 'row small' },
        // Only here, so an update never interrupts a game.
        Updates.updateReady() && button(T.update, async () => { if (!await Updates.switchToUpdate()) open('tabs'); }),
        button(T.records, () => open('records'), 'quiet'),
        button(T.settings, () => open('settings'), 'quiet'),
        button(T.help, () => open('help'), 'quiet'),
        button(T.about, () => open('about'), 'quiet'),
        Updates.canInstall() && button(T.install, () => (Updates.isApple() ? open('install') : Updates.install()), 'quiet'))),
  ];
}
const screens = { menu: menuScreen, play: playScreen };

// ---------- Dialogs ----------

const set = (change) => { saveSettings(change); render(); };
const flip = (id) => toggle(T[id], getSettings()[id], () => { set({ [id]: !getSettings()[id] }); layout(); });
const mute = () => h('div', { class: 'row' }, toggle(T.mute, getSettings().muted, () => { set({ muted: !getSettings().muted }); updateSound(); }));
const volumes = () => Object.entries(T.volumes).map(([id, label]) => h('label', { class: 'volume' }, h('span', {}, label), h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('good'); },
})));
const heading = (text) => h('h3', {}, text);
const list = (rows) => h('dl', {}, rows.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));

const dialogs = {
  pause: () => ({
    title: T.paused,
    body: [mute(), h('div', { class: 'row' }, button(T.settings, () => open('settings', 'pause'), 'quiet'), button(T.help, () => open('help', 'pause'), 'quiet')),
      h('div', { class: 'row' }, button(T.restart, () => play(newGame(session.state.mode)), 'quiet'))],
    end: [button(T.menu, () => go('menu'), 'quiet'), button(T.resume, () => open(null))],
  }),
  result: () => {
    const { state, value, first, before } = result;
    const c = state.counts;
    const rows = [['score', numbers.format(state.score)], ['lines', state.lines], ['time', clock(state.time, true)], ['placed', state.pieces]];
    if (c.quads) rows.push(['quads', c.quads]);
    if (c.spins) rows.push(['spins', c.spins]);
    if (c.combo > 1) rows.push(['combo', c.combo]);
    if (c.chain > 1) rows.push(['chain', c.chain]);
    if (c.sparks) rows.push(['sparks', c.sparks]);
    return {
      title: state.won ? (MODES[state.mode].time ? T.timeUp : T.done) : T.over,
      body: [
        h('div', { class: 'big' }, value === null ? T.noTime : showValue(state.mode, value)),
        first ? h('p', { class: 'badge' }, T.newBest) : before !== null && h('p', { class: 'soft' }, T.best(showValue(state.mode, before))),
        h('div', { class: 'grid' }, rows.map(([id, v]) => h('div', { class: 'stat' }, h('span', {}, T.stats[id]), h('b', {}, v)))),
      ],
      end: [button(T.menu, () => go('menu'), 'quiet'), button(T.again, () => play(newGame(state.mode)))],
    };
  },
  settings: () => ({
    title: T.settings,
    body: [
      heading(T.language), choices(LANGUAGES, language, (id) => { saveSettings({ language: id }); keep(); location.reload(); }),
      heading(T.theme), choices(T.themes, getSettings().theme, (id) => { set({ theme: id }); applyTheme(); }),
      ...volumes(), mute(),
      heading(T.board), h('div', { class: 'row' }, flip('ghost'), flip('marks')),
      heading(T.controls), h('div', { class: 'row' }, flip('buttons'), navigator.vibrate && flip('buzz')),
      heading(T.repeat), choices(T.repeats, getSettings().repeat, (id) => set({ repeat: id })),
    ],
  }),
  help: () => {
    const touch = matchMedia('(pointer: coarse)').matches;
    const ways = [[T.byTouch, T.helpTouch], [T.byMouse, T.helpMouse], [T.byKeys, T.helpKeys]];
    return {
      title: T.help,
      body: [h('p', {}, T.helpGoal), (touch ? ways : [ways[1], ways[2], ways[0]]).map(([title, rows]) => [heading(title), list(rows)])],
      end: [getSettings().seenHelp ? button(T.close, () => open(null), 'quiet') : button(T.play, () => open(null))],
    };
  },
  records: () => {
    const played = Object.keys(MODES).filter((id) => records.best[id].length);
    const t = records.totals;
    return {
      title: T.records,
      body: t.games ? [
        h('div', { class: 'grid' }, [['games', t.games], ['time', clock(t.time)], ['lines', t.lines], ['placed', t.pieces], ['quads', t.quads], ['spins', t.spins]].map(([id, v]) => h('div', { class: 'stat' }, h('span', {}, T.stats[id]), h('b', {}, typeof v === 'number' ? numbers.format(v) : v)))),
        played.map((id) => [heading(name(id)), h('ol', { class: 'bests' }, records.best[id].map(({ value, date }) => h('li', {}, h('b', {}, showValue(id, value)), h('span', { class: 'soft' }, date))))]),
      ] : [h('p', { class: 'soft' }, T.noRecords)],
    };
  },
  about: () => ({
    title: T.about,
    body: [h('p', {}, T.author), h('div', { class: 'row' }, link(T.profile, PROFILE), link(T.source, REPOSITORY)), h('p', {}, T.privacy), h('p', {}, T.credits), h('p', {}, T.license), h('p', {}, T.trademark), h('p', { class: 'soft' }, T.version(APP_VERSION))],
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
};

// ---------- Showing it ----------

function render() {
  const focused = document.activeElement?.textContent;
  const scrolled = document.querySelector('.modes')?.scrollTop || 0;
  // The game screen is built once per game: redrawing it would drop a finger
  // that's holding a button.
  if (screen !== 'play' || !hud.live) {
    app.replaceChildren(h('div', { class: `screen ${screen}` }, screens[screen]()));
    hud.live = screen === 'play';
  }
  app.inert = !!dialog;
  document.body.dataset.screen = screen;
  if (dialog) {
    const { title, body = [], end = [button(T.close, () => open(null), 'quiet')] } = dialogs[dialog]();
    const where = overlay.querySelector('.scroll')?.scrollTop || 0;
    const steady = dialog === shown;
    overlay.replaceChildren(h('div', { class: 'backdrop' }, h('div', { class: `sheet${steady ? ' steady' : ''} ${dialog}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), h('div', { class: 'scroll' }, body), h('div', { class: 'row end' }, end))));
    if (steady) overlay.querySelector('.scroll').scrollTop = where;
  } else overlay.replaceChildren();
  shown = dialog;
  const modes = document.querySelector('.modes');
  if (modes) modes.scrollTop = scrolled;
  // Redrawing replaces the button that was just used, so hand the focus on.
  const buttons = [...(dialog ? overlay : app).querySelectorAll('button, a')];
  if (screen === 'menu' || dialog) (buttons.find((b) => b.textContent === focused) || (dialog && buttons.at(-1)))?.focus({ preventScroll: true });
  const playing = screen === 'play' && !dialog && !result;
  const title = document.querySelector('.title');
  if (title) drawTitle(title, getSettings(), still.matches);
  keepAwake(playing ? 5 : 0);
  setMusic(playing);
  navigation.refresh();
  layout();
}

function go(next) {
  if (next === 'menu' && session) { keep(); session.end(); session = null; view.clear(); showBackdrop(1); }
  screen = next; dialog = null; under = null;
  render();
}

function open(next, from = null) {
  if (next === null && under) { next = under; } else under = from;
  if (next === under) under = null;
  if (dialog === 'help' && next === null && !getSettings().seenHelp) saveSettings({ seenHelp: true });
  dialog = next;
  render();
  if (screen === 'play' && !result) { if (dialog) session.stop(); else session.start(); }
}

const pause = () => { if (screen === 'play' && !dialog && !result) { open('pause'); keep(); } };

function applyTheme() {
  const { theme } = getSettings();
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  readColours();
  showBackdrop(session?.state.level || 1);
  session?.redraw();
}

const navigation = createNavigation({
  where: () => ({ screen, dialog }),
  act: (action) => (action === 'pause' ? (result ? go('menu') : pause()) : action === 'menu' ? go('menu') : open(null)),
});

document.documentElement.lang = language;
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
preventAccidents();
watchTouches();
startAudio();
window.addEventListener('resize', () => { showBackdrop(session?.state.level || 1); layout(); if (screen === 'menu') render(); });
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); keep(); } else if (screen === 'menu') Updates.lookForUpdate();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && !(e.code === 'KeyP' && screen === 'play' && !e.repeat)) return;
  if (dialog === 'result') go('menu');
  else if (dialog) { if (e.key === 'Escape' || dialog === 'pause') open(null); } else pause();
});
Updates.startUpdates(() => { if (screen === 'menu' && !dialog) render(); });
render();
