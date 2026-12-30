'use strict';

const IDS = ['xuan', 'ha', 'thu', 'dong'];
const FX = ['none', 'petals', 'leaves', 'snow'];
const DEFAULTS = {
  mode: 'auto',
  seasons: {
    xuan: { from: '01-16', fx: 'petals', hero: '' },
    ha: { from: '05-01', fx: 'none', hero: '' },
    thu: { from: '09-01', fx: 'leaves', hero: '' },
    dong: { from: '12-01', fx: 'none', hero: '' }
  }
};

// 2001 is not a leap year, so 02-29 is refused: a season must start every year.
const isDay = s => typeof s === 'string' && /^\d\d-\d\d$/.test(s) &&
  !Number.isNaN(Date.parse('2001-' + s)) && new Date('2001-' + s).toISOString().slice(5, 10) === s;
// goes into a CSS url(""): no quote, backslash, bracket or space
const isImage = s => typeof s === 'string' && /^https?:\/\/[^\s"'()\\<>]+$/.test(s);

// Never throws: each missing or bad value falls back to its default, so the site always builds.
function parseSeasons(text) {
  let data;
  try { data = JSON.parse(String(text).trim()); } catch { /* defaults */ } // trim also drops a BOM
  const seasons = {};
  for (const id of IDS) {
    const s = data?.seasons?.[id] ?? {};
    const d = DEFAULTS.seasons[id];
    seasons[id] = { from: isDay(s.from) ? s.from : d.from, fx: FX.includes(s.fx) ? s.fx : d.fx, hero: isImage(s.hero) ? s.hero : '' };
  }
  return { mode: ['auto', 'off', ...IDS].includes(data?.mode) ? data.mode : DEFAULTS.mode, seasons };
}

// Also runs in the browser (inlined by scripts/season.js), so it must not use anything outside itself.
// A season lasts until the next one starts; before the first start of the year the last one is still on.
function pickSeason(config, today, forced) {
  var mode = /^(xuan|ha|thu|dong|off)$/.test(forced || '') ? forced : config.mode;
  if (mode !== 'auto') return mode;
  var ids = Object.keys(config.seasons).sort(function (a, b) { return config.seasons[a].from < config.seasons[b].from ? -1 : 1; });
  var found = ids[ids.length - 1];
  ids.forEach(function (id) { if (config.seasons[id].from <= today) found = id; });
  return found;
}

module.exports = { parseSeasons, pickSeason, DEFAULTS };
