/* global hexo */
'use strict';
const fs = require('fs');
const path = require('path');
const { url_for } = require('hexo-util');
const { parseSeasons, pickSeason } = require('../lib/season');
const { json } = require('../lib/seo');

// ?season=<id|off> forces a season for this tab, for previews. Vietnam is UTC+7 with no DST.
const boot = `(function(c,pick){var r=document.documentElement,q=new URLSearchParams(location.search),s=q.get('season'),f=q.get('fx');
try{if(s)sessionStorage.setItem('season',s);s=sessionStorage.getItem('season')}catch(e){}
s=pick(c,new Date(Date.now()+252e5).toISOString().slice(5,10),s);if(s==='off')return;
r.setAttribute('data-season',s);f=f||c.seasons[s].fx;if(/^(petals|leaves|snow)$/.test(f))r.setAttribute('data-fx',f);
if(c.seasons[s].hero)r.style.setProperty('--s-hero','url("'+c.seasons[s].hero+'")')})`;

let script = '';
let styles = '';
hexo.extend.filter.register('before_generate', () => {
  let text = '';
  try { text = fs.readFileSync(path.join(hexo.source_dir, '_data/season.json'), 'utf8'); } catch { /* no file: defaults */ }
  script = `<script>${boot}(${json(parseSeasons(text))},${pickSeason})</script>`;
  styles = ['season', 'season-fx'].map(name => `<link rel="stylesheet" href="${url_for.call(hexo, `/css/${name}.css`)}">`).join('');
});

// The script goes before the first stylesheet, so the page never paints without its season.
hexo.extend.filter.register('after_render:html', html => html
  .replace(/<link rel="stylesheet"/, tag => script + tag)
  .replace(/<\/head>/, () => styles + '</head>'));
