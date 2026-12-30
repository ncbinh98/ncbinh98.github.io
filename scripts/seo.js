/* global hexo */
'use strict';
const { fixH1, excerpt, json, meta, esc } = require('../lib/seo');

const SITE = 'Sunbeam Homestay';
const DEFAULT_IMAGE = 'https://i.ibb.co/VSq7yPn/87e231f6923f33616a2e8.jpg';

// priority 1: before Hexo cuts post.excerpt out of the content
hexo.extend.filter.register('after_post_render', data => {
  data.content = fixH1(data.content, data.title);
  return data;
}, 1);

const norm = p => decodeURI(String(p || '')).replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '');
let pairs; // path -> { vi, en }, built from the `alternate:` front matter
hexo.extend.filter.register('before_generate', () => { pairs = null; });

function buildPairs() {
  const map = new Map();
  const all = [...hexo.locals.get('posts').toArray(), ...hexo.locals.get('pages').toArray()];
  const byPath = new Map(all.map(p => [norm(p.path), p]));
  for (const post of all) {
    if (!post.alternate) continue;
    const own = post.lang === 'en' || norm(post.path).startsWith('en/') ? 'en' : 'vi';
    for (const [lang, path] of Object.entries(post.alternate)) {
      if (lang === own || !['vi', 'en'].includes(lang) || !byPath.has(norm(path))) continue;
      const pair = { [own]: norm(post.path), [lang]: norm(path) };
      map.set(pair.vi, pair);
      map.set(pair.en, pair);
    }
  }
  return map;
}

hexo.extend.helper.register('seo_head', function () {
  const page = this.page;
  const absolute = p => this.config.url.replace(/\/$/, '') + '/' + encodeURI(p ? p + '/' : '');
  const path = norm(this.path);
  const lang = page.lang === 'en' || page.language === 'en' || path === 'en' || path.startsWith('en/') ? 'en' : 'vi';
  const isPost = !!page.__post;
  const isHome = !!page.__index && (path === '' || path === 'en');

  let name = page.title;
  if (page.type === 'categories') name = this.__('title.all') + this.__('title.category');
  else if (page.type === 'tags') name = this.__('title.all') + this.__('title.tag');
  else if (page.type === '404' || path === '404.html') name = this.__('title.not_found');
  else if (page.category) name = `${this.__('title.category')}: ${page.category}`;
  else if (page.tag) name = `${this.__('title.tag')}: ${page.tag}`;
  else if (page.archive) name = [this.__('title.archive'), page.year, page.month].filter(Boolean).join(' ');
  // About and booking both say "Sunbeam Homestay" in front matter: name them by menu entry instead.
  const section = path.match(/^(?:en\/)?(about|booking)$/);
  if (section && name === SITE) name = this.__(`menu.${section[1]}`);
  if (page.current > 1) name = `${name || this.__('meta.title')} (${lang === 'en' ? 'page' : 'trang'} ${page.current})`;
  const title = !name ? this.__('meta.title') : name === SITE ? name : `${name} - ${SITE}`;

  const article = isPost || (!page.__index && !page.tag && !page.category && !page.archive);
  const description = String(page.description || (article && excerpt(page.content)) || this.__('meta.description')).replace(/\s+/g, ' ').trim();
  const cover = page.cover || (page.photos && page.photos[0]);
  const image = cover ? new URL(this._image_url(String(cover), page.path), this.config.url + '/').href : DEFAULT_IMAGE;
  const url = this._permapath(this.url);

  const out = [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', description),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:type', isPost ? 'article' : 'website'),
    meta('property', 'og:image', image),
    ...(image === DEFAULT_IMAGE ? [meta('property', 'og:image:width', 1965), meta('property', 'og:image:height', 1157), meta('property', 'og:image:type', 'image/jpeg')] : []),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image)
  ];

  // Only an explicit `updated:` counts: otherwise Hexo uses the file mtime, which in CI is the checkout time.
  const front = String(page.raw || '').split(/^---\s*$/m)[1] || '';
  const published = isPost && page.date.toISOString();
  const modified = isPost && (/^updated:/m.test(front) ? page.updated : page.date).toISOString();
  if (isPost) out.push(meta('property', 'article:published_time', published), meta('property', 'article:modified_time', modified));

  const pair = (pairs || (pairs = buildPairs())).get(path);
  if (pair) {
    for (const [hreflang, p] of [['vi', pair.vi], ['en', pair.en], ['x-default', pair.vi]]) {
      out.push(`<link rel="alternate" hreflang="${hreflang}" href="${esc(absolute(p))}">`);
    }
  }

  const organization = { '@type': 'Organization', name: SITE, url: absolute('') };
  let data;
  if (isPost) {
    data = {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: page.title, description, image, inLanguage: lang,
      datePublished: published, dateModified: modified,
      mainEntityOfPage: url, author: organization, publisher: organization
    };
  } else if (isHome || /^(en\/)?about$/.test(path)) {
    // Facts from source/about, source/contact and the theme config.
    data = {
      '@context': 'https://schema.org', '@type': 'LodgingBusiness',
      name: SITE, url: absolute(''), description: this.__('meta.description'), image: DEFAULT_IMAGE,
      telephone: '+84326130505', email: 'sunbeam.homestay.vt@gmail.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: lang === 'en' ? '165A Thuy Van Street, Thang Tam Ward' : '165A Đường Thùy Vân, Phường Thắng Tam',
        addressLocality: lang === 'en' ? 'Vung Tau' : 'Vũng Tàu',
        addressCountry: 'VN'
      },
      sameAs: ['https://www.facebook.com/sunbeamhomestay', 'https://www.instagram.com/sunbeam.homestay', 'https://airbnb.com/h/sunbeam-homestay']
    };
  }
  if (data) out.push(`<script type="application/ld+json">${json(data)}</script>`);
  return out.join('\n');
});
