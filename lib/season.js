'use strict';

const EFFECTS = ['blossom', 'snow', 'summer', 'lantern'];
const DENSITIES = ['low', 'medium', 'high'];

const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = c => {
  const [r, g, b] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Mix the accent towards black or white until it reads as text (4.5:1) on the given background.
function readable(hex, background, towards) {
  for (let t = 0; t <= 1; t += 0.05) {
    const out = '#' + rgb(hex).map(v => Math.round(v + (towards - v) * t).toString(16).padStart(2, '0')).join('');
    if (contrast(out, background) >= 4.5) return out;
  }
  return towards ? '#ffffff' : '#000000';
}

// Bad values drop that season; bad or disabled file drops everything. Never throws.
function parseSeasons(text) {
  let data;
  try { data = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch { return []; }
  if (!data || data.enabled !== true || !Array.isArray(data.seasons)) return [];
  return data.seasons.filter(s => s &&
    typeof s.id === 'string' && /^[a-z0-9-]{1,40}$/.test(s.id) && s.id !== 'off' &&
    typeof s.name === 'string' && s.name.trim() && s.name.length <= 60 &&
    EFFECTS.includes(s.effect) && DENSITIES.includes(s.density) &&
    typeof s.accent === 'string' && /^#[0-9a-f]{6}$/i.test(s.accent) &&
    isDate(s.from) && isDate(s.to) && s.from <= s.to
  ).map(({ id, name, effect, accent, from, to, density }) => ({
    id, name, effect, from, to, density,
    light: readable(accent, '#f7f7f7', 0),   // theme's darkest light surface
    dark: readable(accent, '#363636', 255)   // theme's lightest dark surface
  }));
}

module.exports = { parseSeasons, contrast };
