/* Lumen v3 — phase 1 (SPEC_V3.md): overview modules (trend, sources, uptime), 1 liquid-glass capsule for the
   sidebar and the 7/30/90 segmented, 2 spotlight + tilt, 3 border beam, 5 glass dock, 11 light wave + ripple.
   Loaded after motion-v2b.js; reuses window.Lumen and the motion tokens. Exposes Lumen.v3 for phases 2 and 3. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, RM, MOBILE } = L;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => RM.matches;
  const span = (cls) => { const s = document.createElement('span'); s.className = cls; s.setAttribute('aria-hidden', 'true'); return s; };
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  /* ---------- easing from the tokens ---------- */
  function bezier(x1, y1, x2, y2) {
    const f = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (f(t, x1, x2) < x) lo = t; else hi = t; }
      return f(t, y1, y2);
    };
  }
  function cssEase(str, fallback) {
    const b = /cubic-bezier\(([^)]+)\)/.exec(str);
    if (b) { const p = b[1].split(',').map(parseFloat); return bezier(p[0], p[1], p[2], p[3]); }
    const m = /linear\((.*)\)/.exec(str);
    if (!m) return fallback;
    const pts = m[1].split(',').map((s) => { const a = s.trim().split(/\s+/); return { v: +a[0], x: a[1] != null ? parseFloat(a[1]) / 100 : null }; });
    if (pts[0].x == null) pts[0].x = 0;
    if (pts[pts.length - 1].x == null) pts[pts.length - 1].x = 1;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].x != null) continue;
      let j = i; while (pts[j].x == null) j++;
      const a = pts[i - 1].x, b2 = pts[j].x, n = j - i + 1;
      for (let k = i; k < j; k++) pts[k].x = a + ((b2 - a) * (k - i + 1)) / n;
      i = j;
    }
    return (t) => {
      if (t <= 0) return 0; if (t >= 1) return 1;
      let i = 1; while (pts[i].x < t) i++;
      const p = pts[i - 1], q = pts[i];
      return p.v + (q.v - p.v) * ((t - p.x) / (q.x - p.x || 1));
    };
  }
  const EASE_OUT_S = tok('--ease-out', 'cubic-bezier(.23,1,.32,1)');
  const easeOut = cssEase(EASE_OUT_S, (t) => 1 - Math.pow(1 - t, 4));
  const spring = cssEase(tok('--spring', ''), easeOut);

  /* ---------- 1. liquid-glass capsule: leading edge springs, trailing edge lags 60ms, stretch ≤1.6× ---------- */
  function capsule(box, items, isOn, attr, onFrame) {
    const cap = span('cap mat-glass');
    box.prepend(cap);
    box.classList.add('has-cap');
    const D = 450, LAG = 60, MAXS = 1.6;
    let cur = null, from = null, to = null, t0 = 0, raf = 0, active = null;
    const rectOf = (el) => ({ l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight });
    const paint = () => {
      cap.style.left = cur.l + 'px'; cap.style.top = cur.t + 'px';
      cap.style.width = Math.max(0, cur.r - cur.l) + 'px'; cap.style.height = Math.max(0, cur.b - cur.t) + 'px';
      if (onFrame) onFrame(cur);
    };
    function axis(a0, a1, b0, b1, A, B, e) {
      // a = start edge (left/top), b = end edge (right/bottom); the edge facing the motion leads
      const dir = Math.sign((a1 + b1) - (a0 + b0));
      const pl = spring(clamp01(e / D)), pt = spring(clamp01((e - LAG) / D));
      let a, b;
      if (dir >= 0) { b = b0 + (b1 - b0) * pl; a = a0 + (a1 - a0) * pt; } else { a = a0 + (a1 - a0) * pl; b = b0 + (b1 - b0) * pt; }
      const max = MAXS * Math.max(b1 - a1, 1);
      if (b - a > max) { if (dir >= 0) a = b - max; else b = a + max; }
      cur[A] = a; cur[B] = b;
    }
    function frame(now) {
      const e = now - t0;
      axis(from.l, to.l, from.r, to.r, 'l', 'r', e);
      axis(from.t, to.t, from.b, to.b, 't', 'b', e);
      paint();
      raf = e < D + LAG ? requestAnimationFrame(frame) : 0;
      if (!raf) { cur = { ...to }; paint(); }
    }
    function move(el, snap) {
      if (!el) return;
      active = el;
      to = rectOf(el);
      if (!cur || snap || reduced() || !box.offsetWidth) { cancelAnimationFrame(raf); raf = 0; cur = { ...to }; paint(); return; }
      from = { ...cur }; t0 = performance.now();          // interruptible: always start from where it is now
      if (!raf) raf = requestAnimationFrame(frame);
    }
    const sync = () => { const on = items().find(isOn); if (on && on !== active) move(on); };
    const mo = new MutationObserver(sync);
    items().forEach((el) => mo.observe(el, { attributes: true, attributeFilter: [attr] }));
    const resnap = () => move(items().find(isOn) || active, true);
    resnap();
    addEventListener('resize', resnap);
    MOBILE.addEventListener('change', () => requestAnimationFrame(resnap));
    if (document.fonts) document.fonts.ready.then(resnap);
    if (window.ResizeObserver) new ResizeObserver(resnap).observe(box);
    return { el: cap, move, resnap };
  }

  const side = $('#side');
  const sideCap = side && capsule(side, () => $$('#side a'), (a) => a.getAttribute('aria-current') === 'true', 'aria-current');
  const seg = $('#range');
  const segClip = seg && seg.querySelector('.seg__clip');
  let clipBox = null, clipSer = '';
  const writeClip = () => {
    if (!segClip || !clipBox) return;
    segClip.style.clipPath = `inset(0 ${Math.max(0, seg.clientWidth - clipBox.r).toFixed(2)}px 0 ${Math.max(0, clipBox.l).toFixed(2)}px round 6px)`;
    clipSer = segClip.style.clipPath;
  };
  const segCap = seg && capsule(seg, () => $$('button', seg), (b) => b.getAttribute('aria-checked') === 'true', 'aria-checked', (c) => { clipBox = { l: c.l, r: c.r }; writeClip(); });
  // motion-v2's clip sync writes once per click from the old indicator; put the label back on the capsule
  if (segClip) new MutationObserver(() => { if (segClip.style.clipPath !== clipSer) writeClip(); }).observe(segClip, { attributes: true, attributeFilter: ['style'] });

  /* ---------- overview modules: trend, sources, uptime ---------- */
  const ov = $('#ov');
  const mods = $$('#ov > .mod');
  const TODAY = Date.UTC(2025, 5, 18);
  const md = (t) => { const d = new Date(t); return String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); };
  const numOf = (s) => { const v = parseFloat(String(s || '').replace(/[^\d.]/g, '')); return isNaN(v) ? 0 : v; };
  let trendKey = '30';
  function trendRange(key) {
    if (key.includes('_')) { const [a, b] = key.split('_'); const t0 = Date.parse(a), t1 = Date.parse(b); return { t0, t1, n: Math.round((t1 - t0) / 864e5) + 1 }; }
    const n = +key || 30; return { t0: TODAY - (n - 1) * 864e5, t1: TODAY, n };
  }
  function trendSeries(key, n) {
    let seed = 0; for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) | 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = [];
    for (let i = 0; i < n; i++) out.push(1 + 0.18 * Math.sin((i / 7) * Math.PI * 2) + (rnd() - 0.5) * 0.3 + (i / n) * 0.18);
    const m = out.reduce((a, b) => a + b, 0) / n;
    return out.map((v) => v / m);
  }
  const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  function drawTrend() {
    const svg = $('#trend');
    if (!svg) return;
    const { t0, t1, n } = trendRange(trendKey);
    const pts = trendSeries(trendKey, Math.max(2, n));
    const total = numOf($('[data-k="rev"]') && $('[data-k="rev"]').getAttribute('aria-label'));
    const mean = total / n;
    const w = Math.max(80, svg.clientWidth || 400), hgt = 132, pad = 4;
    const lo = Math.min(...pts) * 0.92, hi = Math.max(...pts), sp = hi - lo || 1;
    const X = (i) => pad + (i / (pts.length - 1)) * (w - pad * 2), Y = (v) => hgt - pad - ((v - lo) / sp) * (hgt - pad * 2);
    const line = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`);
    svg.querySelector('.trend__line').setAttribute('d', line);
    svg.querySelector('.trend__area').setAttribute('d', `${line}L${X(pts.length - 1).toFixed(1)} ${hgt}L${X(0).toFixed(1)} ${hgt}Z`);
    const dot = svg.querySelector('.trend__dot');
    dot.setAttribute('cx', X(pts.length - 1).toFixed(1)); dot.setAttribute('cy', Y(pts[pts.length - 1]).toFixed(1));
    const peak = pts.indexOf(Math.max(...pts));
    $('#trendMeta').textContent = mean ? `日均 ¥${fmt.format(mean)}` : '';
    $('#trendFrom').textContent = md(t0); $('#trendTo').textContent = md(t1);
    svg.setAttribute('aria-label', `${md(t0)} 至 ${md(t1)} 每日营收走势，日均 ¥${fmt.format(mean)}，峰值在 ${md(t0 + peak * 864e5)}，约 ¥${fmt.format(mean * pts[peak])}`);
  }
  const SHORT = { 微信小程序: '小程序', 线下门店: '门店' };
  function drawBars() {
    const ul = $('#srcBars');
    if (!ul) return;
    const c = {};
    (L.orders() || []).forEach((o) => { c[o.chan] = (c[o.chan] || 0) + 1; });
    const rows = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const sum = rows.reduce((a, r) => a + r[1], 0) || 1, max = rows[0] ? rows[0][1] : 1;
    ul.replaceChildren(...rows.map(([name, n]) => {
      const li = document.createElement('li');
      const b = document.createElement('b'); b.textContent = Math.round((n / sum) * 100) + '%';
      const i = document.createElement('i'); i.style.setProperty('--v', (n / max).toFixed(3)); i.setAttribute('aria-hidden', 'true');
      const s = document.createElement('span'); s.textContent = SHORT[name] || name; s.title = name;
      li.setAttribute('aria-label', `${name} ${n} 单，占 ${Math.round((n / sum) * 100)}%`);
      li.append(b, i, s); return li;
    }));
  }
  function drawUptime() {
    const u = $('#uptime');
    if (!u || u.children.length) return;
    for (let i = 0; i < 30; i++) { const s = document.createElement('span'); if (i === 20) s.className = 'is-warn'; u.append(s); }
  }
  drawTrend(); drawBars(); drawUptime();
  if (window.ResizeObserver && $('#trend')) { let rw = 0; new ResizeObserver(() => { const w = $('#trend').clientWidth; if (w && w !== rw) { rw = w; drawTrend(); } }).observe($('#trend')); }
  const prevSwap = L.onRangeSwap;
  L.onRangeSwap = (kind, key) => {
    if (prevSwap) prevSwap(kind, key);
    if (key) trendKey = key;
    drawTrend(); drawBars();
    if (!reduced() && $('#trend')) $('#trend').animate([{ filter: 'blur(2px)', opacity: 0.6 }, { filter: 'blur(0px)', opacity: 1 }], { duration: 200, easing: EASE_OUT_S });
  };

  /* ---------- 2. spotlight + tilt, 11. ripple, 3. beam + light wave ---------- */
  const canSpot = () => FINE.matches && !MOBILE.matches;
  const canTilt = () => canSpot() && !reduced();
  const MAX_TILT = 4, LERP = 0.18;
  mods.forEach((m) => {
    const fx = span('mod__fx'), light = span('mod__light'), edge = span('mod__edge');
    fx.append(light);
    m.prepend(fx); m.append(edge);
    const s = { x: 0, y: 0, tx: 0, ty: 0, rx: 0, ry: 0, trx: 0, try_: 0, lit: 0, tlit: 0, raf: 0, out: null };
    const write = () => {
      m.style.setProperty('--mx', s.x.toFixed(1) + 'px'); m.style.setProperty('--my', s.y.toFixed(1) + 'px');
      m.style.setProperty('--rx', s.rx.toFixed(3)); m.style.setProperty('--ry', s.ry.toFixed(3));
      m.style.setProperty('--lit', s.lit.toFixed(3));
    };
    const tick = () => {
      s.x += (s.tx - s.x) * LERP * 1.6; s.y += (s.ty - s.y) * LERP * 1.6;
      s.rx += (s.trx - s.rx) * LERP; s.ry += (s.try_ - s.ry) * LERP; s.lit += (s.tlit - s.lit) * LERP;
      write();
      const still = Math.abs(s.tx - s.x) < 0.3 && Math.abs(s.ty - s.y) < 0.3 && Math.abs(s.trx - s.rx) < 0.01 && Math.abs(s.try_ - s.ry) < 0.01 && Math.abs(s.tlit - s.lit) < 0.005;
      s.raf = still ? 0 : requestAnimationFrame(tick);
    };
    const busy = () => m.classList.contains('is-busy') || (ov && ov.classList.contains('is-stacked'));
    m.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !canSpot()) return;
      if (s.out) { s.out.cancel = true; s.out = null; }
      const r = m.getBoundingClientRect();
      const nx = clamp01((e.clientX - r.left) / r.width), ny = clamp01((e.clientY - r.top) / r.height);
      s.tx = e.clientX - r.left; s.ty = e.clientY - r.top;
      if (!m.classList.contains('is-track')) { s.x = s.tx; s.y = s.ty; m.classList.add('is-track'); }
      const tilt = canTilt() && !busy();
      s.trx = tilt ? (0.5 - ny) * 2 * MAX_TILT : 0; s.try_ = tilt ? (nx - 0.5) * 2 * MAX_TILT : 0; s.tlit = 1;
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    });
    m.addEventListener('pointerleave', () => {
      if (!m.classList.contains('is-track')) return;
      cancelAnimationFrame(s.raf); s.raf = 0;
      // ease back 400ms --ease-out from wherever it is
      const a = { rx: s.rx, ry: s.ry, lit: s.lit }, t0 = performance.now(), job = { cancel: false };
      s.out = job; s.trx = s.try_ = s.tlit = 0;
      const back = (now) => {
        if (job.cancel) return;
        const k = easeOut(clamp01((now - t0) / 400));
        s.rx = a.rx * (1 - k); s.ry = a.ry * (1 - k); s.lit = a.lit * (1 - k); write();
        if (k < 1) requestAnimationFrame(back); else { s.out = null; m.classList.remove('is-track'); }
      };
      requestAnimationFrame(back);
    });
    // 11. ripple ring from the cursor on click
    m.addEventListener('pointerdown', (e) => {
      if (reduced() || (e.button && e.pointerType === 'mouse')) return;
      const r = fx.getBoundingClientRect(), ring = span('mod__ripple');
      ring.style.left = e.clientX - r.left + 'px'; ring.style.top = e.clientY - r.top + 'px';
      fx.append(ring);
      const a = ring.animate([{ transform: 'scale(.2)', opacity: 0.25 }, { transform: 'scale(2.2)', opacity: 0 }], { duration: 700, easing: EASE_OUT_S });
      a.finished.then(() => ring.remove(), () => ring.remove());
    });
  });

  const hero = $('#ov .mod--hero');
  if (hero) {
    const beam = span('mod__beam');
    hero.append(beam);
    hero.querySelector('.mod__fx').append(span('mod__sweep'));
    const sizeBeam = () => { const p = 2 * (hero.offsetWidth + hero.offsetHeight); if (p) beam.style.setProperty('--span', Math.min(60, (80 / p) * 360).toFixed(2) + 'deg'); };
    sizeBeam();
    if (window.ResizeObserver) new ResizeObserver(sizeBeam).observe(hero);
    if (window.IntersectionObserver) new IntersectionObserver((ents) => ents.forEach((en) => hero.classList.toggle('is-off', !en.isIntersecting))).observe(hero);
    document.addEventListener('visibilitychange', () => hero.classList.toggle('is-off', document.hidden));
  }

  /* ---------- 5. glass dock: cosine magnification, neighbours make room, lerp-smoothed ---------- */
  const dock = $('#dock');
  if (dock) {
    const els = $$('.dock__it, .dock__sep', dock), its = els.filter((x) => x.classList.contains('dock__it'));
    const tip = $('#dockTip');
    const MAXS = 1.5, R = 120;
    let base = [], mx = null, raf = 0, hoverIt = null;
    const cur = els.map(() => 1), dx = els.map(() => 0);
    const measure = () => { const dr = dock.getBoundingClientRect(); base = els.map((el) => ({ c: el.offsetLeft + el.offsetWidth / 2, abs: dr.left + el.offsetLeft + el.offsetWidth / 2, w: el.offsetWidth, h: el.offsetHeight, it: el.classList.contains('dock__it') })); };
    const placeTip = () => {
      if (!hoverIt) { tip.hidden = true; return; }
      const i = els.indexOf(hoverIt), b = base[i];
      if (!b) return;
      tip.textContent = hoverIt.getAttribute('aria-label').replace(' ⌘K', '');
      tip.hidden = false;
      tip.style.left = b.c + dx[i] + 'px';
      tip.style.bottom = Math.round(7 + b.h * cur[i] + 8) + 'px';
    };
    const tick = () => {
      let moving = false;
      els.forEach((el, i) => {
        const b = base[i]; let t = 1;
        if (mx != null && b.it && !reduced()) { const d = Math.abs(mx - b.abs); t = d < R ? 1 + (MAXS - 1) * (1 + Math.cos((Math.PI * d) / R)) / 2 : 1; }
        cur[i] += (t - cur[i]) * 0.22;
        if (Math.abs(t - cur[i]) > 0.002) moving = true; else cur[i] = t;
      });
      const extra = els.map((el, i) => base[i].w * (cur[i] - 1)), total = extra.reduce((a, b) => a + b, 0);
      let acc = 0;
      els.forEach((el, i) => {
        dx[i] = acc + extra[i] / 2 - total / 2; acc += extra[i];
        el.style.setProperty('--dx', dx[i].toFixed(2) + 'px');
        if (base[i].it) el.style.setProperty('--s', cur[i].toFixed(4));
      });
      dock.style.setProperty('--grow', total.toFixed(2) + 'px');
      placeTip();
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    dock.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; measure(); });
    dock.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!base.length) measure();
      mx = e.clientX; hoverIt = e.target.closest('.dock__it'); kick(); placeTip();
    });
    dock.addEventListener('pointerleave', () => { mx = null; hoverIt = null; placeTip(); kick(); });
    dock.addEventListener('focusin', (e) => { measure(); hoverIt = e.target.closest('.dock__it'); placeTip(); });
    dock.addEventListener('focusout', () => { hoverIt = null; placeTip(); });
    addEventListener('resize', () => { base = []; });
    its.forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.go;
      hoverIt = null; placeTip();
      if (g === 'cmd') { const o = $('#openCmd'); if (o) o.click(); return; }
      if (g === 'settings') { const s2 = $('#side [data-pop]'); if (s2) s2.click(); return; }
      L.go(g); history.replaceState(null, '', '#' + g);
    }));
    measure();
  }

  // 转化率 查看详情: the in-place expansion lives in v3b.js

  L.v3 = { easeOut, spring, cssEase, sideCap, segCap, mods, drawTrend, drawBars, ov };
})();
