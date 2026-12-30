/* global hexo */
'use strict';
const fs = require('fs');
const path = require('path');
const { url_for } = require('hexo-util');
const { parseConfig, pickLook } = require('../lib/season');
const { json } = require('../lib/seo');

// Vietnam is UTC+7 with no DST. document.write keeps the stylesheets render-blocking, so the page never paints without its theme.
// ?theme=&effect=&hero= tries a look, only on this computer: the manager's preview also serves themes that are not in the repo.
const boot = `(function(c,pick,root){var r=document.documentElement,l=null,id=/^[a-z0-9-]{1,60}$/;
if(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)){var s=location.search;try{if(/[?&]theme=/.test(s))sessionStorage.setItem('look',s);s=sessionStorage.getItem('look')||s}catch(e){}
s=new URLSearchParams(s);if(s.has('theme'))l={theme:s.get('theme'),effect:s.get('effect')||'',hero:s.get('hero')||''}}
l=l||pick(c,new Date(Date.now()+252e5).toISOString().slice(5,10));if(!l||!id.test(l.theme))return;
function css(p){document.write('<link rel="stylesheet" href="'+root+'season/'+p+'.css">')}
r.setAttribute('data-season',l.theme);css('themes/'+l.theme+'/theme');
if(id.test(l.effect)){r.setAttribute('data-fx',l.effect);css('effects/'+l.effect+'/effect')}
if(/^https?:\\/\\/[^\\s"'()\\\\<>]+$/.test(l.hero))r.style.setProperty('--s-hero','url("'+l.hero+'")')})`;

let head = '';
hexo.extend.filter.register('before_generate', () => {
  const read = file => { try { return fs.readFileSync(path.join(hexo.source_dir, file), 'utf8'); } catch { return ''; } };
  const has = (kind, id) => read(`season/${kind}/${id}/${kind === 'themes' ? 'theme' : 'effect'}.css`) !== '';
  head = `<link rel="stylesheet" href="${url_for.call(hexo, '/css/season.css')}">` +
    `<script>${boot}(${json(parseConfig(read('_data/season.json'), has))},${pickLook},${json(url_for.call(hexo, '/'))})</script>`;
});

hexo.extend.filter.register('after_render:html', html => html.replace(/<\/head>/, () => head + '</head>'));
