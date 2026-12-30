'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseSeasons, contrast } = require('../lib/season');
const { pickSeason } = require('../themes/shoka/source/js/season.js');

const tet = { id: 'tet', name: 'Tết', effect: 'blossom', accent: '#d6336c', from: '2027-01-25', to: '2027-02-20', density: 'medium' };
const file = seasons => JSON.stringify({ enabled: true, seasons });

test('a broken, disabled or bad file never throws; bad seasons are skipped', () => {
  for (const text of ['', '{', 'null', '{"enabled":false,"seasons":[]}', '{"enabled":true,"seasons":{}}']) {
    assert.deepStrictEqual(parseSeasons(text), []);
  }
  const bad = [null, { ...tet, accent: 'red;}' }, { ...tet, effect: 'x' }, { ...tet, from: '2027-02-30' }, { ...tet, id: '<script>' }, { ...tet, to: '2026-01-01' }];
  assert.deepStrictEqual(parseSeasons(file([...bad, tet])).map(s => s.id), ['tet']);
});

test('accent is readable in both themes, even for a pale or very dark one', () => {
  for (const accent of ['#d6336c', '#ffee00', '#000033']) {
    const [s] = parseSeasons(file([{ ...tet, accent }]));
    assert.ok(contrast(s.light, '#f7f7f7') >= 4.5 && contrast(s.dark, '#363636') >= 4.5);
  }
});

test('season follows the Vietnam date; ?season forces or disables', () => {
  const list = [tet, { ...tet, id: 'later', from: '2027-02-01' }];
  const at = iso => pickSeason(list, '', Date.parse(iso))?.id;
  assert.strictEqual(at('2027-01-24T16:59:00Z'), undefined);
  assert.strictEqual(at('2027-01-24T17:00:00Z'), 'tet');
  assert.strictEqual(at('2027-02-10T00:00:00Z'), 'tet');
  assert.strictEqual(pickSeason(list, '?season=later', 0).id, 'later');
  assert.strictEqual(pickSeason(list, '?season=off', Date.parse('2027-02-10')), null);
});
