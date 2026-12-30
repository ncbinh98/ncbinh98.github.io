(function () {
  'use strict';

  // First match wins. ?season=<id> forces one, ?season=off none. Vietnam has no DST: UTC+7.
  function pickSeason(seasons, search, now) {
    const forced = new URLSearchParams(search).get('season');
    if (forced === 'off') return null;
    const today = new Date(now + 7 * 3600e3).toISOString().slice(0, 10);
    return seasons.find(s => forced ? s.id === forced : s.from <= today && today <= s.to) || null;
  }

  if (typeof module !== 'undefined') { module.exports = { pickSeason }; return; }

  const config = document.getElementById('season-config');
  if (!config) return;
  const season = pickSeason(JSON.parse(config.textContent), location.search, Date.now());
  if (!season) return;

  const root = document.documentElement;
  const style = document.createElement('style');
  style.textContent =
    ':root{--primary-color:' + season.light + '}' +
    ':root[data-theme="dark"]{--primary-color:' + season.dark + '}' +
    '.md p a,.md li a,.md p .exturl,.md li .exturl,.breadcrumb a{color:var(--primary-color)}' +
    '.index.wrap .btn{background:var(--primary-color);color:var(--grey-0)}' +
    '#season-toggle{position:fixed;left:12px;bottom:12px;z-index:10;width:44px;height:44px;padding:0;border-radius:50%;' +
    'border:2px solid var(--primary-color);background:var(--grey-0);font-size:20px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}' +
    '#season-toggle[aria-pressed="false"]{filter:grayscale(1);opacity:.7}' +
    '#season-toggle:focus-visible{outline:3px solid var(--primary-color);outline-offset:3px}' +
    '#season-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9}';
  document.head.appendChild(style);

  const rand = (min, max) => min + Math.random() * (max - min);
  const TAU = Math.PI * 2;
  let width = 0, height = 0;

  function petal(ctx, r, color, edge) {
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.bezierCurveTo(-r * 1.1, r * 0.3, -r * 0.8, -r * 0.9, -r * 0.15, -r * 0.75);
    ctx.lineTo(0, -r * 0.55);
    ctx.lineTo(r * 0.15, -r * 0.75);
    ctx.bezierCurveTo(r * 0.8, -r * 0.9, r * 1.1, r * 0.3, 0, r);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  function glow(ctx, r, color) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
  }

  // speed: px per second, negative rises. count: medium density on a desktop.
  const EFFECTS = {
    blossom: {
      icon: '🌸', count: 30,
      make: i => ({ mai: i % 2 === 0, flower: i % 9 < 2, r: rand(6, 10), speed: rand(22, 45), angle: rand(0, TAU), spin: rand(-0.8, 0.8), flip: rand(0, TAU) }),
      draw(ctx, p, t) {
        const color = p.mai ? '#ffcb1f' : '#f783ac';
        const edge = p.mai ? '#d99400' : '#d6497d';
        ctx.rotate(p.angle + p.spin * t);
        ctx.globalAlpha = 0.85;
        if (p.flower) {
          for (let i = 0; i < 5; i++) {
            ctx.save();
            ctx.rotate(i * TAU / 5);
            ctx.translate(0, -p.r * 0.9);
            petal(ctx, p.r * 0.9, color, edge);
            ctx.restore();
          }
          ctx.fillStyle = p.mai ? '#e8590c' : '#ffe066';
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.35, 0, TAU);
          ctx.fill();
        } else {
          ctx.scale(Math.cos(p.flip + t * 1.6) * 0.8 + 0.2, 1); // turning over as it falls
          petal(ctx, p.r, color, edge);
        }
      }
    },
    snow: {
      icon: '❄️', count: 75,
      make: () => ({ r: rand(2, 5.5), speed: rand(18, 42) }),
      draw(ctx, p) {
        // blue rim so flakes still show on the white page
        glow(ctx, p.r * 1.7, 'rgba(116,160,214,0.55)');
        glow(ctx, p.r, 'rgba(255,255,255,0.95)');
      }
    },
    summer: {
      icon: '🌊', count: 30,
      make: i => ({ glint: i % 4 === 0, r: rand(4, 13), speed: -rand(12, 28), phase: rand(0, TAU) }),
      draw(ctx, p, t) {
        if (p.glint) {
          const s = Math.max(0, Math.sin(t * 1.3 + p.phase));
          ctx.globalAlpha = s * 0.9;
          glow(ctx, p.r * 1.4, 'rgba(255,196,37,0.5)');
          ctx.fillStyle = '#f0a500';
          ctx.beginPath();
          const r = p.r * (0.5 + s * 0.5);
          ctx.moveTo(0, -r);
          [[r, 0], [0, r], [-r, 0], [0, -r]].forEach(([x, y]) => ctx.quadraticCurveTo(0, 0, x, y));
          ctx.fill();
          return;
        }
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, TAU);
        ctx.fillStyle = 'rgba(102,217,232,0.14)';
        ctx.fill();
        ctx.strokeStyle = '#22a7c4';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.65, Math.PI * 1.05, Math.PI * 1.5);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    },
    lantern: {
      icon: '🏮', count: 8,
      make: i => ({ r: rand(13, 21), speed: -rand(8, 17), phase: rand(0, TAU), color: i % 3 === 2 ? '#f76707' : '#e03131', edge: i }),
      // mostly in the side margins, away from the text
      place: p => (p.edge % 2 ? rand(0.02, 0.2) : rand(0.8, 0.98)) * width,
      draw(ctx, p, t) {
        const r = p.r;
        ctx.rotate(Math.sin(t * 0.9 + p.phase) * 0.09);
        glow(ctx, r * 2.6, 'rgba(255,169,64,0.38)');
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.85, 0, 0, TAU);
        ctx.fill();
        glow(ctx, r * 0.7, 'rgba(255,224,102,0.8)');
        ctx.strokeStyle = 'rgba(255,212,59,0.7)';
        ctx.lineWidth = 1;
        [0.35, 0.7].forEach(k => {
          ctx.beginPath();
          ctx.ellipse(0, 0, r * k, r * 0.85, 0, 0, TAU);
          ctx.stroke();
        });
        ctx.fillStyle = '#e8a317';
        ctx.fillRect(-r * 0.45, -r * 1.05, r * 0.9, r * 0.25);
        ctx.fillRect(-r * 0.45, r * 0.8, r * 0.9, r * 0.25);
        ctx.strokeStyle = '#e8a317';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.05);
        ctx.lineTo(0, -r * 1.5);
        for (let x = -3; x <= 3; x += 3) {
          ctx.moveTo(0, r * 1.05);
          ctx.lineTo(x, r * 1.8);
        }
        ctx.stroke();
      }
    }
  };

  const effect = EFFECTS[season.effect];
  const english = root.lang === 'en';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DENSITY = { low: 0.6, medium: 1, high: 1.5 };
  let canvas, ctx, button, particles = [], frame = 0, last = 0, time = 0;
  let off = false;
  try { off = localStorage.getItem('season-off') === '1'; } catch (e) { /* private mode */ }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = root.clientWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function spawn(i, anywhere) {
    const p = effect.make(i);
    p.x = effect.place ? effect.place(p) : rand(0, width);
    p.y = anywhere ? rand(0, height) : p.speed > 0 ? -50 : height + 50;
    p.sway = rand(8, 26);
    p.offset = rand(0, TAU);
    p.i = i;
    return p;
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    time += dt;
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p, i) => {
      p.y += p.speed * dt;
      if (p.y > height + 60 || p.y < -60) p = particles[i] = spawn(p.i, false);
      ctx.save();
      ctx.translate(p.x + Math.sin(time * 0.7 + p.offset) * p.sway, p.y);
      effect.draw(ctx, p, time);
      ctx.restore();
    });
    frame = requestAnimationFrame(tick);
  }

  function update() {
    const run = !off && !reduced.matches && !document.hidden;
    if (button) {
      button.hidden = reduced.matches;
      button.setAttribute('aria-pressed', String(!off));
    }
    cancelAnimationFrame(frame);
    if (canvas) canvas.hidden = off || reduced.matches;
    if (!run) return;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'season-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resize();
      const phone = width < 768;
      const count = Math.max(3, Math.round(effect.count * DENSITY[season.density] * (phone ? 0.45 : 1)));
      particles = Array.from({ length: count }, (_, i) => spawn(i, true));
      window.addEventListener('resize', resize);
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    button = document.createElement('button');
    button.type = 'button';
    button.id = 'season-toggle';
    button.textContent = effect.icon;
    button.title = (english ? 'Season effect: ' : 'Hiệu ứng mùa: ') + season.name;
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => {
      off = !off;
      try { localStorage.setItem('season-off', off ? '1' : '0'); } catch (e) { /* private mode */ }
      update();
    });
    document.body.appendChild(button);
    document.addEventListener('visibilitychange', update);
    reduced.addEventListener('change', update);
    update();
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
