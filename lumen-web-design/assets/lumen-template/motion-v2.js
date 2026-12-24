/* Lumen v2 — motion, phase A: first-load choreography + scroll reveal + sparkline draw (A),
   clip-path segmented label (E), range-switch blur crossfade (F). Press, popovers, dialogs, toasts and
   number-flow live in motion-v2.css plus small hooks in v2.js. Loaded after v2b.js; uses window.Lumen. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, RM, raf2 } = L;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const EASE_OUT = tok('--ease-out', 'cubic-bezier(.23,1,.32,1)');
  const reduced = () => RM.matches;

  // WAAPI helper: one running animation per element per key, cancelled before a new one starts
  function play(el, key, kf, o) {
    if (!el || !el.animate) return null;
    el._m = el._m || {};
    if (el._m[key]) el._m[key].cancel();
    const a = el.animate(kf, o);
    el._m[key] = a;
    a.finished.then(() => { if (el._m[key] === a) delete el._m[key]; }, () => {});
    return a;
  }
  const rise = (el, key, y, delay, dur) =>
    play(el, key, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: dur, delay, easing: EASE_OUT, fill: 'backwards' });

  /* ---------- sparklines (inline SVG, built from a stable series per range) ---------- */
  const KEYS = ['rev', 'orders', 'conv', 'users'];
  const hash = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  function series(key, k) {
    let seed = hash(key + ':' + k);
    const r = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let n;
    if (key.includes('_')) { const [a, b] = key.split('_'); n = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; }
    else n = +key;
    n = Math.max(7, Math.min(45, n || 30));
    const d = $(`[data-d="${k}"]`), trend = d && d.classList.contains('down') ? -1 : 1;
    const out = []; let v = 0;
    for (let i = 0; i < n; i++) { v += (r() - 0.5) * 0.9 + trend * 0.12; out.push(v); }
    return out;
  }
  let sparkKey = '30';
  function drawSpark(svg) {
    const k = svg.dataset.spark, pts = series(sparkKey, k), path = svg.firstElementChild;
    const w = Math.max(40, svg.clientWidth || 160), hgt = 28, pad = 2;
    const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
    svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`);
    path.setAttribute('d', pts.map((p, i) => `${i ? 'L' : 'M'}${(pad + (i / (pts.length - 1)) * (w - pad * 2)).toFixed(1)} ${(hgt - pad - ((p - lo) / span) * (hgt - pad * 2)).toFixed(1)}`).join(''));
  }
  const sparks = $$('.kpi__spark');
  const drawAll = () => sparks.forEach(drawSpark);
  drawAll();
  if (window.ResizeObserver) { let rw = 0; new ResizeObserver(() => { const w = sparks[0] && sparks[0].clientWidth; if (w && w !== rw) { rw = w; drawAll(); } }).observe($('.kpis')); }

  /* ---------- F. range switch: KPIs digit-roll (number-flow), sparks + table body crossfade through blur ---------- */
  const MASK = [{ filter: 'blur(2px)', opacity: 0.6 }, { filter: 'blur(0px)', opacity: 1 }];
  L.onRangeSwap = (kind, key) => {
    sparkKey = key || sparkKey;
    drawAll();
    if (reduced()) return;
    const o = { duration: 200, easing: EASE_OUT };
    sparks.forEach((s) => play(s, 'swap', MASK, o));
    if (kind === 'dates') play($('#rows'), 'swap', MASK, o);
  };

  /* ---------- E. segmented: active label is a clipped copy that travels with the pill ---------- */
  (function segClip() {
    const seg = $('#range');
    if (!seg) return;
    const ind = seg.querySelector('.seg__ind'), btns = $$('button', seg);
    const clip = document.createElement('div');
    clip.className = 'seg__clip'; clip.setAttribute('aria-hidden', 'true');
    btns.forEach((b) => { const s = document.createElement('span'); s.textContent = b.textContent; s.dataset.for = b.dataset.range; clip.append(s); });
    seg.classList.add('has-clip', 'no-t');
    seg.append(clip);
    const sync = () => {
      const m = /translateX\(([-\d.]+)px\)/.exec(ind.style.transform), l = m ? +m[1] : 0, w = parseFloat(ind.style.width) || 0;
      clip.style.clipPath = `inset(0 ${Math.max(0, seg.clientWidth - l - w)}px 0 ${l}px round 6px)`;
    };
    const layout = () => {
      btns.forEach((b, i) => { const s = clip.children[i]; s.style.left = b.offsetLeft + 'px'; s.style.top = b.offsetTop + 'px'; s.style.width = b.offsetWidth + 'px'; s.style.height = b.offsetHeight + 'px'; });
      const on = btns.find((b) => b.getAttribute('aria-checked') === 'true');
      if (on) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
      sync();
    };
    new MutationObserver(sync).observe(ind, { attributes: true, attributeFilter: ['style'] });
    layout();
    raf2(() => seg.classList.remove('no-t'));
    if (window.ResizeObserver) new ResizeObserver(layout).observe(seg);
    if (document.fonts) document.fonts.ready.then(layout);
  })();

  /* ---------- A. first load (rare → delight) + one-time scroll reveal ---------- */
  function firstLoad() {
    if (reduced()) return;
    const vh = innerHeight;
    // lead: page title block
    rise($('#overview .sec__head'), 'enter', 12, 0, 500);
    // KPI row at 60ms; digits roll up from 0 with shrinking gaps; sparklines land with the digits
    const kpis = $('.kpis');
    // v3 (Data Awakening) takes over the overview: module order, count-up, trend draw, bars grow
    if (L.awaken) L.awaken({ play, base: 60 });
    else if (kpis) play(kpis, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 60, easing: EASE_OUT, fill: 'backwards' });
    const GAPS = [0, 50, 90, 120];
    if (!L.awaken) $$('.kpi').forEach((kpi, i) => {
      const delay = 60 + (GAPS[i] || 120);
      $$('.nf__col', kpi).forEach((col) => {
        const lh = col.firstElementChild ? col.firstElementChild.getBoundingClientRect().height : 0;
        if (!lh) return;
        const t = col._t != null ? col._t : 10;
        play(col, 'roll', [{ transform: `translateY(${-10 * lh}px)` }, { transform: `translateY(${-t * lh}px)` }], { duration: 700, delay, easing: EASE_OUT, fill: 'backwards' });
      });
      const path = kpi.querySelector('.kpi__spark path');
      if (path) play(path, 'draw', [{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.08 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 800, delay: Math.max(0, delay - 100), easing: EASE_OUT, fill: 'backwards' });
    });
    // orders toolbar + table: one unit, 8px, at 130ms (if it is on screen at load)
    const later = $$('#activity, #board, #calendar, #files');
    const orders = $('#orders');
    if (orders) { if (orders.getBoundingClientRect().top < vh) rise(orders, 'enter', 8, 130, 500); else later.unshift(orders); }
    // below the fold: each section container reveals once on scroll; children not staggered
    const wait = later.filter((s) => s.getBoundingClientRect().top > vh);
    if (!wait.length || !window.IntersectionObserver) return;
    wait.forEach((s) => s.classList.add('m-wait'));
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.remove('m-wait');
        if (!reduced()) rise(en.target, 'enter', 12, 0, 500);
      });
    }, { rootMargin: '0px 0px -80px 0px' });
    wait.forEach((s) => io.observe(s));
    // safety: never leave a section hidden (e.g. a jump past it, or a print)
    addEventListener('beforeprint', () => wait.forEach((s) => s.classList.remove('m-wait')));
  }
  // run once every script has loaded, so later phases can extend it (Lumen.awaken)
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', firstLoad, { once: true });
  else firstLoad();
})();
