// text.js
// All wording, in the reader's language. Nothing else holds words people see.
// It's chosen once, as the app opens, so changing it reloads the page.

import { en } from './text/en.js';
import { ro } from './text/ro.js';
import { getSettings } from './settings.js';

export const TEXTS = {
  en,
  ro,
};
export const LANGUAGES = {
  en: 'English',
  ro: 'Română',
};

// The first language this device is set to that the app speaks.
export function deviceLanguage(wanted = globalThis.navigator?.languages || []) {
  return wanted.map((tag) => String(tag).slice(0, 2).toLowerCase()).find((code) => Object.hasOwn(TEXTS, code)) || 'en';
}

const chosen = getSettings().language;
export const language = Object.hasOwn(TEXTS, chosen) ? chosen : deviceLanguage();
export const T = TEXTS[language];
