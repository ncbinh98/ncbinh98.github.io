'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { fixH1, excerpt, json, meta } = require('../lib/seo');

test('a leading H1 repeating the title is dropped, other H1s become H2', () => {
  const html = '<h1 id="a"><a class="anchor" href="#a">#</a> 🌊 Chào mừng 🌊</h1>\n<p>x</p><h1 id="b">Khác</h1>';
  assert.strictEqual(fixH1(html, 'Chào mừng'), '<p>x</p><h2 id="b">Khác</h2>\n');
  assert.match(fixH1('<h1>Another heading</h1><p>y</p>', 'Title'), /^<h2>Another heading<\/h2>/);
  assert.match(fixH1('<p>intro</p><h1>Title</h1>', 'Title'), /<h2>Title<\/h2>/);
});

test('values cannot break out of JSON-LD or an attribute', () => {
  const out = json({ headline: '</script><script>alert(1)</script>' });
  assert.ok(!out.includes('<'));
  assert.strictEqual(JSON.parse(out).headline, '</script><script>alert(1)</script>');
  assert.ok(!meta('name', 'd', '"><script>').includes('"><'));
});

test('excerpt is plain text cut at a word', () => {
  assert.strictEqual(excerpt('<h2>Head</h2><p>Tom &amp; <b>Jerry</b></p>'), 'Tom & Jerry');
  const long = excerpt('<p>' + 'word '.repeat(60) + '</p>');
  assert.ok(long.length <= 156 && long.endsWith('word…'));
});
