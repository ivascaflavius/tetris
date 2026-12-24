// dom.js
// Small helpers for making page elements.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return el;
}

export const button = (label, onclick, kind = '') => h('button', { type: 'button', class: `btn ${kind}`, onclick }, label);
export const link = (label, href) => h('a', { class: 'btn quiet', href, target: '_blank', rel: 'noopener' }, label);

export function toggle(label, on, flip) {
  const el = button(label, flip, 'quiet');
  el.setAttribute('aria-pressed', String(on));
  return el;
}
export const choices = (options, chosen, pick) => h('div', { class: 'row' }, Object.entries(options).map(([id, label]) => toggle(label, id === chosen, () => pick(id))));

const PATHS = {
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', soft: 'M5 9l7 7 7-7', drop: 'M12 3v11M6 9l6 6 6-6M5 20h14',
  cw: 'M19 5v5h-5M18.5 10A7.5 7.5 0 1 0 19.5 14', ccw: 'M5 5v5h5M5.5 10A7.5 7.5 0 1 1 4.5 14', pause: 'M8 5v14M16 5v14',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export const clock = (ms, tenths = false) => {
  const s = Math.max(0, ms) / 1000;
  const whole = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return tenths ? `${whole}.${Math.floor((s * 10) % 10)}` : whole;
};
