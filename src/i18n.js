'use strict';
// ================= languages =================
// Every text the player reads goes through loc('key'). The texts live in one file per language,
// src/lang/<code>.js, each filling LANG.<code> = { 'key': 'text', ... }.
// To add a language: copy src/lang/en.js to src/lang/<code>.js, translate the texts, add the code
// to LANGS below (and its name, written in that language), and list the file in index.html and sw.js.
// Rules for the texts:
//  - {name} in a text is replaced by the value given: loc('race.lap', { n: 3 });
//  - a key whose value is an array is a list (e.g. the radio phrases): locl('radio.fast');
//  - a key missing in a language falls back to Italian, then to the key itself (so it shows up).
const LANG = {};
const LANGS = [['it', 'Italiano', 'it-IT'], ['pt', 'Português', 'pt-BR'], ['en', 'English', 'en-GB']];
function langCode() { const l = LANGS[S.lang | 0]; return l ? l[0] : 'it'; }
function langLocale() { const l = LANGS[S.lang | 0]; return l ? l[2] : 'it-IT'; }
function loc(key, vars) {
  const L = LANG[langCode()];
  let s = L && L[key] != null ? L[key] : LANG.it && LANG.it[key] != null ? LANG.it[key] : key;
  if (Array.isArray(s)) s = s[0];
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m);
  return s;
}
function locl(key) {
  const L = LANG[langCode()], s = L && L[key] != null ? L[key] : LANG.it ? LANG.it[key] : null;
  return Array.isArray(s) ? s : s != null ? [s] : [key];
}
// a number with the decimal separator of the language: dec(2.5, 1) -> "2,5" in Italian, "2.5" in English
function dec(x, d) { const s = (+x).toFixed(d == null ? 1 : d); return langCode() === 'en' ? s : s.replace('.', ','); }
// the language of a new player: the browser's, if we have it
function langDefault() {
  const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || 'it').toLowerCase().slice(0, 2);
  const k = LANGS.findIndex(l => l[0] === nav); return k >= 0 ? k : 2;   // unknown: English
}
// fixed texts in index.html: data-i18n (text), data-i18n-aria (aria-label), data-i18n-title (title)
function applyLang() {
  document.documentElement.lang = langCode();
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = loc(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', loc(e.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = loc(e.dataset.i18nTitle); });
}
