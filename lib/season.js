'use strict';

// written by the manager app; the folders it names are in source/season/{themes,effects}
const isId = s => typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s);
// 2001 is not a leap year, so 02-29 is refused: a range must work every year.
const isDay = s => typeof s === 'string' && /^\d\d-\d\d$/.test(s) &&
  !Number.isNaN(Date.parse('2001-' + s)) && new Date('2001-' + s).toISOString().slice(5, 10) === s;
// goes into a CSS url(""): no quote, backslash, bracket or space
const isImage = s => typeof s === 'string' && /^https?:\/\/[^\s"'()\\<>]+$/.test(s);

/** Never throws: anything unusable is dropped, so the site always builds. has(kind, id) says whether that folder is there. */
function parseConfig(text, has) {
  let data;
  try { data = JSON.parse(String(text).trim()); } catch { /* no themes */ } // trim also drops a BOM
  const look = l => ({
    theme: isId(l?.theme) && has('themes', l.theme) ? l.theme : '',
    effect: isId(l?.effect) && has('effects', l.effect) ? l.effect : '',
    hero: isImage(l?.hero) ? l.hero : ''
  });
  const slots = (Array.isArray(data?.slots) ? data.slots : [])
    .filter(s => isDay(s?.from) && isDay(s?.to))
    .map(s => ({ from: s.from, to: s.to, ...look(s) }))
    .filter(s => s.theme);
  const mode = ['calendar', 'fixed'].includes(data?.mode) ? data.mode : 'off';
  return { mode, base: look(data?.base), slots: mode === 'calendar' ? slots : [] };
}

// Also runs in the browser (inlined by scripts/season.js), so it must not use anything outside itself.
// Ranges repeat every year and may cross New Year. When several cover a day the shortest wins, so Tet can sit inside spring.
function pickLook(config, today) {
  if (config.mode === 'off') return null;
  function day(md) { return Date.parse('2001-' + md) / 864e5; }
  var best = null, bestLength = 1e9;
  config.slots.forEach(function (s) {
    var on = s.from <= s.to ? s.from <= today && today <= s.to : today >= s.from || today <= s.to;
    var length = (day(s.to) - day(s.from) + 365) % 365;
    if (on && length < bestLength) { best = s; bestLength = length; }
  });
  best = best || config.base;
  return best.theme ? best : null;
}

module.exports = { parseConfig, pickLook };
