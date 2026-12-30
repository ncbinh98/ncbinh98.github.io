'use strict';
const { unescapeHTML, stripHTML } = require('hexo-util');

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s).replace(/[&<>"']/g, c => ENTITIES[c]);

const key = s => unescapeHTML(String(s || '')).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Drop a leading body H1 that repeats the title, turn any other body H1 into H2.
function fixH1(html, title) {
  return html.replace(/<h1\b([^>]*)>([\s\S]*?)<\/h1>\s*/g, (match, attrs, inner, offset) => {
    const text = stripHTML(inner.replace(/<a class="anchor"[\s\S]*?<\/a>/g, ''));
    const leading = !stripHTML(html.slice(0, offset)).trim();
    if (leading && key(text) && key(text) === key(title)) return '';
    return `<h2${attrs}>${inner}</h2>\n`;
  });
}

// First ~155 characters of plain text, cut at a word.
function excerpt(html, max = 155) {
  const text = unescapeHTML(stripHTML(String(html || '').replace(/<(h[1-6]|script|style|figure|pre)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' $&')))
    .replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  return cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max).replace(/[\s,.;:–-]+$/, '') + '…';
}

// "<" as a unicode escape so no value can close the script tag.
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');

const meta = (attr, name, content) => `<meta ${attr}="${name}" content="${esc(content)}">`;

module.exports = { fixH1, excerpt, json, meta, esc };
