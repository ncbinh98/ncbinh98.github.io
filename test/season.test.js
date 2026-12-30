'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseSeasons, pickSeason, DEFAULTS } = require('../lib/season');

test('a missing, broken or old-format file gives the defaults; a bad value falls back alone', () => {
  for (const text of ['', '{', 'null', '[]', '{"enabled":true,"seasons":[{"id":"tet"}]}']) assert.deepStrictEqual(parseSeasons(text), DEFAULTS);
  const c = parseSeasons(JSON.stringify({ mode: 'x', seasons: {
    xuan: { from: '02-29', fx: 'rain', hero: 'https://a.vn/x.jpg");}body{display:none' },
    ha: { from: '04-20', fx: 'snow', hero: 'https://i.ibb.co/a/b.jpg' } } }));
  assert.strictEqual(c.mode, 'auto');
  assert.deepStrictEqual(c.seasons.xuan, DEFAULTS.seasons.xuan);
  assert.deepStrictEqual(c.seasons.ha, { from: '04-20', fx: 'snow', hero: 'https://i.ibb.co/a/b.jpg' });
});

test('a season runs until the next start and across New Year; mode and ?season win', () => {
  const at = (day, forced, mode = 'auto') => pickSeason({ ...DEFAULTS, mode }, day, forced);
  assert.deepStrictEqual(['01-01', '01-15', '01-16', '04-30', '05-01', '09-01', '11-30', '12-01', '12-31'].map(d => at(d)),
    ['dong', 'dong', 'xuan', 'xuan', 'ha', 'thu', 'thu', 'dong', 'dong']);
  assert.strictEqual(at('07-01', null, 'thu'), 'thu');
  assert.strictEqual(at('07-01', null, 'off'), 'off');
  assert.strictEqual(at('07-01', 'dong', 'off'), 'dong');
  assert.strictEqual(at('07-01', '<script>'), 'ha');
});
