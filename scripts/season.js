/* global hexo */
'use strict';
const fs = require('fs');
const path = require('path');
const { url_for } = require('hexo-util');
const { parseSeasons } = require('../lib/season');
const { json } = require('../lib/seo');

let snippet = '';
hexo.extend.filter.register('before_generate', () => {
  let text = '';
  try { text = fs.readFileSync(path.join(hexo.source_dir, '_data/season.json'), 'utf8'); } catch { /* no file: no season */ }
  const seasons = parseSeasons(text);
  snippet = seasons.length
    ? `<script type="application/json" id="season-config">${json(seasons)}</script>` +
      `<script defer src="${url_for.call(hexo, '/js/season.js')}"></script>`
    : '';
});

// Outside every pjax selector, so theme navigation never runs it twice.
hexo.extend.filter.register('after_render:html', html => html.replace(/<\/body>/, () => snippet + '</body>'));
