'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseConfig, pickLook } = require('../lib/season');

const has = (kind, id) => !id.startsWith('gone');
const look = (theme, extra) => ({ theme, effect: '', hero: '', ...extra });
const slot = (from, to, theme) => ({ from, to, ...look(theme) });

test('a missing, broken or old-format file means no theme and never throws', () => {
  for (const text of ['', '{', 'null', '[]', '{"mode":"auto","seasons":{"xuan":{}}}']) {
    assert.strictEqual(pickLook(parseConfig(text, has), '02-01'), null);
  }
});

test('unusable values are dropped one by one', () => {
  const c = parseConfig(JSON.stringify({ mode: 'calendar',
    base: look('nen', { effect: 'gone-fx', hero: 'https://a.vn/x.jpg");}body{display:none' }),
    slots: [slot('02-29', '03-01', 'a'), slot('01-01', '01-02', 'gone'), slot('01-01', '01-02', '../x'), slot('03-01', '03-02', 'ok')] }), has);
  assert.deepStrictEqual(c, { mode: 'calendar', base: look('nen'), slots: [slot('03-01', '03-02', 'ok')] });
});

test('the shortest range wins, ranges cross New Year, other days use the base', () => {
  const c = { mode: 'calendar', base: look('nen'), slots: [slot('01-16', '04-30', 'xuan'), slot('02-01', '02-12', 'tet'), slot('12-01', '01-15', 'dong')] };
  assert.deepStrictEqual(['01-15', '01-16', '02-01', '02-12', '02-13', '05-01', '12-31'].map(d => pickLook(c, d).theme),
    ['dong', 'xuan', 'tet', 'tet', 'xuan', 'nen', 'dong']);
  assert.strictEqual(pickLook({ ...c, mode: 'fixed', slots: [] }, '02-05').theme, 'nen');
  assert.strictEqual(pickLook({ ...c, mode: 'off' }, '02-05'), null);
});
