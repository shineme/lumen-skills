/* Lumen v4 — phase D (SPEC_V4.md 8–9). Vanilla JS, loaded after v4c.js; uses window.Lumen (flow, RM, awaken,
   onRangeSwap) and Lumen.v3 (cssEase, mods).
   8  Recharts-style 营收趋势: hover crosshair + tooltip that glides between points (transform 120ms), active dots,
      legend chips toggling 本期 / 上期 (dashed) with the line fading and the y-axis rescaling (300ms ease-in-out),
      plus the 渠道占比 donut (segments grow in, hover pops a segment out 4px, centre number via number-flow).
      v3's Data Awakening is kept: the same .trend__line / __area / __dot nodes are reused (nothing is moved in the
      DOM), and Lumen.awaken is extended, not replaced. While the pointer is on the chart the module carries
      .is-busy, which v3a (tilt) and v3c (hold-to-drag) already respect; flips and 聚合 are untouched.
   9  Swiper "cards" effect: 报告封面 stack in 近期活动 — swipe the top card away (touch or mouse), the next rises
      from behind (±4°, scale .94 → 1), loops, fraction pagination. The Embla carousel above it is left alone. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, RM } = L;
  const V = L.v3 || {};
  const reduced = () => RM.matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const ease = (s, f) => (V.cssEase ? V.cssEase(s, f) : f);
  const EASE_IO = ease('cubic-bezier(.77,0,.175,1)', (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2));
  const EASE_OUT = ease('cubic-bezier(.23,1,.32,1)', (t) => 1 - Math.pow(1 - t, 4));
  const EASE_OUT_S = 'cubic-bezier(.23,1,.32,1)';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const yuan = (v) => '¥' + fmt.format(Math.round(v));
  const wan = (v) => '¥' + (v / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
  const numOf = (s) => { const v = parseFloat(String(s || '').replace(/[^\d.]/g, '')); return isNaN(v) ? 0 : v; };
  const raf2 = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
  // per-frame tween (SVG geometry, like v3's draw-in); returns a cancel so every tween is interruptible
  function tween(dur, fn, step, done) {
    let raf = 0, t0 = 0, dead = false;
    const f = (now) => {
      if (dead) return;
      if (!t0) t0 = now;
      const k = Math.min(1, (now - t0) / dur);
      step(fn(k));
      if (k < 1) raf = requestAnimationFrame(f); else if (done) done();
    };
    raf = requestAnimationFrame(f);
    return () => { dead = true; cancelAnimationFrame(raf); };
  }
  // the module stays .is-busy while a pointer is on its chart or controls: no tilt, no hold-to-drag
  function guard(mod, area) {
    const on = () => mod.classList.add('is-busy');
    const off = () => mod.classList.remove('is-busy');
    area.addEventListener('pointerenter', on);
    area.addEventListener('pointerdown', on);
    area.addEventListener('pointerleave', off);
    area.addEventListener('pointercancel', off);
  }

  /* ================= 8. 营收趋势 ================= */
  const svg = $('#trend');
  const mod = svg && svg.closest('.mod');
  const face = svg && svg.closest('.mod__face');
  const ov = $('#ov');
  const stacked = () => !!(ov && ov.classList.contains('is-stacked'));
  let pieApi = null;

  if (svg && mod && face) {
    const line = svg.querySelector('.trend__line'), area = svg.querySelector('.trend__area'), endDot = svg.querySelector('.trend__dot');
    const xAxis = face.querySelector('.trend__x'), head = face.querySelector('.mod__head');
    const H = 132, PAD = 4;
    const TODAY = Date.UTC(2025, 5, 18);
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    const md = (t) => { const d = new Date(t); return String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); };
    // same range + seeded series as v3a, so 本期 keeps exactly the shape v3 draws in
    const trendRange = (key) => {
      if (key.includes('_')) { const [a, b] = key.split('_'); const t0 = Date.parse(a), t1 = Date.parse(b); return { t0, t1, n: Math.round((t1 - t0) / 864e5) + 1 }; }
      const n = +key || 30; return { t0: TODAY - (n - 1) * 864e5, t1: TODAY, n };
    };
    const trendSeries = (key, n) => {
      let seed = 0; for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) | 0;
      const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const out = [];
      for (let i = 0; i < n; i++) out.push(1 + 0.18 * Math.sin((i / 7) * Math.PI * 2) + (rnd() - 0.5) * 0.3 + (i / n) * 0.18);
      const m = out.reduce((a, b) => a + b, 0) / n;
      return out.map((v) => v / m);
    };
    // 上期 revenue relative to 本期 (v2's PREV / BASE); a calendar range compares at 0.9
    const PREV_RATIO = { 7: 254830 / 286420, 30: 1046200 / 1184560, 90: 3128400 / 3462980 };

    const st = { key: '30', cur: true, prev: true, w: 0, data: null, dom: null, stop: null, act: -1, lastD: '', hideT: 0 };

    // --- extra nodes (appended around the existing paths; the v3 nodes are not moved) ---
    face.classList.add('v4r-face');
    svg.classList.add('v4r');
    svg.removeAttribute('focusable');
    svg.setAttribute('tabindex', '0');
    const hint = el('span', 'v4r-sr', '方向键逐日查看本期与上期营收，Esc 收起');
    hint.id = 'v4rHint';
    svg.setAttribute('aria-describedby', 'v4rHint');
    const grid = sv('g', { class: 'v4r-grid', 'aria-hidden': 'true' });
    svg.insertBefore(grid, svg.firstChild);
    const prevPath = sv('path', { class: 'v4r-prev', 'aria-hidden': 'true' });
    svg.insertBefore(prevPath, line);
    const cross = sv('line', { class: 'v4r-x', x1: 0, x2: 0, y1: 0, y2: H, 'aria-hidden': 'true' });
    const mkAct = (k) => { const g = sv('g', { class: 'v4r-act v4r-act--' + k, 'aria-hidden': 'true' }); g.append(sv('circle', { class: 'v4r-act__halo', r: 8 }), sv('circle', { class: 'v4r-act__dot', r: 4 })); return g; };
    const actPrev = mkAct('prev'), actCur = mkAct('cur');
    svg.append(cross, actPrev, actCur);
    const anchor = el('div', 'v4r-anchor');
    anchor.setAttribute('aria-hidden', 'true');
    svg.before(anchor);

    // legend chips
    const leg = el('div', 'v4r-leg');
    leg.setAttribute('role', 'group');
    leg.setAttribute('aria-label', '显示的曲线');
    const chip = (k, name) => {
      const b = el('button', 'v4r-chip'); b.type = 'button'; b.dataset.s = k; b.setAttribute('aria-pressed', 'true');
      const sw = el('i', 'v4r-chip__sw v4r-chip__sw--' + k); sw.setAttribute('aria-hidden', 'true');
      b.append(sw, el('span', null, name));
      b.addEventListener('click', () => toggle(k, b));
      return b;
    };
    leg.append(chip('cur', '本期'), chip('prev', '上期'));
    head.after(leg);

    // tooltip + live region (keyboard only)
    const tt = el('div', 'v4r-tt'); tt.setAttribute('aria-hidden', 'true');
    const ttDate = el('p', 'v4r-tt__d mono');
    const row = (k, name) => { const p = el('p', 'v4r-tt__r v4r-tt__r--' + k), b = el('b', 'mono'); p.append(el('i'), el('span', null, name), b); return { p, b }; };
    const rCur = row('cur', '本期'), rPrev = row('prev', '上期');
    const ttDelta = el('p', 'v4r-tt__delta'), ttDeltaB = el('b');
    ttDelta.append('较上期 ', ttDeltaB);
    tt.append(ttDate, rCur.p, rPrev.p, ttDelta);
    const live = el('p', 'v4r-sr'); live.setAttribute('aria-live', 'polite');
    face.append(tt, live, hint);

    // --- data + scales ---
    function compute() {
      const r = trendRange(st.key), n = Math.max(2, r.n);
      const total = numOf($('[data-k="rev"]') && $('[data-k="rev"]').getAttribute('aria-label'));
      const mean = r.n ? total / r.n : 0;
      const ratio = PREV_RATIO[st.key] || 0.9;
      const a = trendSeries(st.key, n), b = trendSeries(st.key + '·上期', n);
      st.data = { t0: r.t0, n, cur: a.map((v) => v * mean), prev: b.map((v) => v * mean * ratio) };
    }
    function target() {
      const d = st.data, vals = [].concat(st.cur ? d.cur : [], st.prev ? d.prev : []);
      if (!vals.length) return st.dom;
      const lo = Math.min(...vals) * 0.92, hi = Math.max(...vals);
      return { lo, hi: hi > lo ? hi : lo + 1 };
    }
    const X = (i) => PAD + (i / (st.data.n - 1)) * (st.w - PAD * 2);
    const Y = (v) => H - PAD - ((v - st.dom.lo) / (st.dom.hi - st.dom.lo)) * (H - PAD * 2);
    const pathOf = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');

    // y ticks: a "nice" step for ~3 lines; ticks leaving the axis fade while the scale glides
    const ticks = new Map();
    function niceTicks(dom) {
      const raw = (dom.hi - dom.lo) / 3 || 1, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
      const step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = [];
      for (let v = Math.ceil(dom.lo / step) * step; v <= dom.hi + 1e-6; v += step) out.push(Math.round(v));
      return out;
    }
    function mkTick(v) {
      const g = sv('g', { class: 'v4r-tick is-new' });
      const ln = sv('line', { x1: 0, x2: st.w, y1: 0, y2: 0 }), tx = sv('text', { x: 0, y: -4 });
      tx.textContent = wan(v);
      g.append(ln, tx); grid.append(g);
      raf2(() => g.classList.remove('is-new'));
      return { g, ln };
    }
    const sweep = () => ticks.forEach((t, v) => { if (t.out) { t.g.remove(); ticks.delete(v); } });

    function paint() {
      const d = st.data;
      const lc = pathOf(d.cur);
      st.lastD = lc;
      line.setAttribute('d', lc);
      area.setAttribute('d', `${lc}L${X(d.n - 1).toFixed(1)} ${H}L${X(0).toFixed(1)} ${H}Z`);
      endDot.setAttribute('cx', X(d.n - 1).toFixed(1)); endDot.setAttribute('cy', Y(d.cur[d.n - 1]).toFixed(1));
      prevPath.setAttribute('d', pathOf(d.prev));
      ticks.forEach((t, v) => {
        const y = Y(v);
        t.g.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
        t.g.classList.toggle('is-clip', y < 18 || y > H - 2);
      });
      if (st.act >= 0) place();
    }
    function setWidth() {
      st.w = Math.max(80, svg.clientWidth || 400);
      svg.setAttribute('viewBox', `0 0 ${st.w} ${H}`);
      ticks.forEach((t) => t.ln.setAttribute('x2', st.w));
    }
    function retarget(anim) {
      const to = target();
      if (!to) return;
      const want = niceTicks(to);
      want.forEach((v) => { let t = ticks.get(v); if (!t) { t = mkTick(v); ticks.set(v, t); } t.out = false; t.g.classList.remove('is-out'); });
      ticks.forEach((t, v) => { if (!want.includes(v)) { t.out = true; t.g.classList.add('is-out'); } });
      if (st.stop) { st.stop(); st.stop = null; }
      const from = st.dom;
      if (!anim || !from || reduced()) { st.dom = to; paint(); sweep(); return; }
      st.stop = tween(300, EASE_IO, (k) => { st.dom = { lo: from.lo + (to.lo - from.lo) * k, hi: from.hi + (to.hi - from.hi) * k }; paint(); }, () => { st.stop = null; sweep(); });
    }

    // --- crosshair, active dots, tooltip ---
    function fill(i) {
      const d = st.data, t = d.t0 + i * 864e5;
      ttDate.textContent = `${md(t)} 周${WD[new Date(t).getUTCDay()]}`;
      rCur.b.textContent = yuan(d.cur[i]); rPrev.b.textContent = yuan(d.prev[i]);
      rCur.p.hidden = !st.cur; rPrev.p.hidden = !st.prev;
      const p = (d.cur[i] / d.prev[i] - 1) * 100;
      ttDeltaB.textContent = `${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%`;
      ttDelta.classList.toggle('is-down', p < 0);
      ttDelta.hidden = !(st.cur && st.prev);
    }
    function place() {
      const i = st.act, d = st.data, x = X(i);
      cross.style.transform = `translate(${x.toFixed(1)}px, 0)`;
      const yc = Y(d.cur[i]), yp = Y(d.prev[i]);
      actCur.style.transform = `translate(${x.toFixed(1)}px, ${yc.toFixed(1)}px)`;
      actPrev.style.transform = `translate(${x.toFixed(1)}px, ${yp.toFixed(1)}px)`;
      const ys = [].concat(st.cur ? yc : [], st.prev ? yp : []);
      const top = ys.length ? Math.min(...ys) : H / 2;
      const tw = tt.offsetWidth, th = tt.offsetHeight, fw = face.clientWidth;
      const ax = anchor.offsetLeft, ay = anchor.offsetTop;
      let left = ax + x + 16;
      if (left + tw > fw - 6) left = ax + x - 16 - tw;
      left = clamp(left, 6, Math.max(6, fw - tw - 6));
      const y = ay + clamp(top - th / 2, -6, H - th + 6);
      tt.style.transform = `translate3d(${left.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    function show(i) {
      clearTimeout(st.hideT);
      const first = st.act < 0;
      if (i === st.act) return;
      st.act = i;
      if (first) { svg.classList.add('v4r-snap'); tt.classList.add('is-snap'); }
      fill(i); place();
      svg.classList.add('v4r-hover'); tt.classList.add('is-open');
      if (first) raf2(() => { svg.classList.remove('v4r-snap'); tt.classList.remove('is-snap'); });
    }
    function hide() {
      clearTimeout(st.hideT);
      if (st.act < 0) return;
      st.act = -1;
      svg.classList.remove('v4r-hover'); tt.classList.remove('is-open');
    }
    const idxAt = (cx) => {
      const r = svg.getBoundingClientRect(), x = ((cx - r.left) / (r.width || 1)) * st.w;
      return clamp(Math.round(((x - PAD) / (st.w - PAD * 2)) * (st.data.n - 1)), 0, st.data.n - 1);
    };
    function say(i) {
      const d = st.data, t = d.t0 + i * 864e5, parts = [`${md(t)} 周${WD[new Date(t).getUTCDay()]}`];
      if (st.cur) parts.push(`本期 ${yuan(d.cur[i])}`);
      if (st.prev) parts.push(`上期 ${yuan(d.prev[i])}`);
      if (st.cur && st.prev) { const p = (d.cur[i] / d.prev[i] - 1) * 100; parts.push(`较上期 ${p >= 0 ? '增长' : '下降'} ${Math.abs(p).toFixed(1)}%`); }
      live.textContent = parts.join('，');
    }

    guard(mod, svg);
    guard(mod, leg);
    svg.addEventListener('pointermove', (e) => { if (!stacked()) show(idxAt(e.clientX)); });
    svg.addEventListener('pointerdown', (e) => { if (!stacked()) show(idxAt(e.clientX)); });
    const leave = (e) => {
      if (e.pointerType === 'mouse') { hide(); return; }
      clearTimeout(st.hideT); st.hideT = setTimeout(hide, 1600); // touch: keep the reading a moment after lifting
    };
    svg.addEventListener('pointerleave', leave);
    svg.addEventListener('pointercancel', () => hide());
    svg.addEventListener('focus', () => { if (svg.matches(':focus-visible') && !stacked()) { const i = st.act < 0 ? st.data.n - 1 : st.act; show(i); say(i); } });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', (e) => {
      if (stacked()) return;
      const n = st.data.n;
      let i = st.act < 0 ? n - 1 : st.act;
      if (e.key === 'ArrowLeft') i -= 1;
      else if (e.key === 'ArrowRight') i += 1;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      else if (e.key === 'Escape') { if (st.act >= 0) { e.preventDefault(); hide(); } return; }
      else return;
      e.preventDefault();
      i = clamp(i, 0, n - 1);
      show(i); say(i);
    });
    if (ov) new MutationObserver(() => { if (stacked()) hide(); }).observe(ov, { attributes: true, attributeFilter: ['class'] });

    // --- legend toggles: fade the line, glide the y-scale ---
    function toggle(k, b) {
      const on = !st[k], other = k === 'cur' ? 'prev' : 'cur';
      if (!on && !st[other]) {
        live.textContent = '至少保留一条曲线';
        if (!reduced()) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 240, easing: EASE_OUT_S });
        return;
      }
      st[k] = on;
      b.setAttribute('aria-pressed', String(on));
      svg.classList.toggle('v4r-off-' + k, !on);
      retarget(true);
      if (st.act >= 0) { fill(st.act); place(); }
      live.textContent = `${k === 'cur' ? '本期' : '上期'}曲线已${on ? '显示' : '隐藏'}`;
    }

    // --- keep in step with v3: its drawTrend rewrites the line on resize / range swap; repaint over it ---
    compute(); setWidth(); retarget(false);
    new MutationObserver(() => {
      if (line.getAttribute('d') === st.lastD) return;
      const w = st.w; setWidth();
      if (w !== st.w) hide();
      paint();
    }).observe(line, { attributes: true, attributeFilter: ['d'] });
    if (window.ResizeObserver) { let rw = st.w; new ResizeObserver(() => { const w = svg.clientWidth; if (w && w !== rw) { rw = w; setWidth(); hide(); paint(); } }).observe(svg); }
    const prevSwap = L.onRangeSwap;
    L.onRangeSwap = (kind, key) => {
      if (prevSwap) prevSwap(kind, key);
      if (key) st.key = key;
      hide(); compute(); setWidth(); retarget(false);
      if (pieApi) pieApi.range(st.key);
    };

    // --- extend Data Awakening: 上期 + grid fade in after v3's line draw; the donut grows in ---
    const prevAwaken = L.awaken;
    L.awaken = (o) => {
      if (prevAwaken) prevAwaken(o);
      if (reduced() || !o || !o.play) return;
      const DEL = [0, 60, 100, 130, 150, 165, 175, 180];
      const idx = Array.from(V.mods || $$('#ov > .mod')).indexOf(mod);
      const d = (o.base || 60) + (DEL[idx] != null ? DEL[idx] : 180);
      o.play(grid, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: d + 200, easing: EASE_OUT_S, fill: 'backwards' });
      o.play(leg, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: d + 300, easing: EASE_OUT_S, fill: 'backwards' });
      o.play(prevPath, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: d + 800, easing: EASE_OUT_S, fill: 'backwards' });
      if (pieApi) pieApi.grow(d + 300);
    };

    /* ---------- 渠道占比 donut ---------- */
    const CH = ['直接', '搜索', '社交', '邮件'];
    const SHARES = { 7: [39, 29, 20, 12], 30: [42, 27, 19, 12], 90: [44, 26, 18, 12] };
    const GAP = 0.9, POP = 3.6; // gap in % of the ring; POP: 3.6 units ≈ 4px at the 112px size
    const pie = el('div', 'v4r-pie');
    pie.setAttribute('role', 'group');
    const pt = el('p', 'kpi__label v4r-pie__t', '渠道占比'); pt.id = 'v4rPieT';
    pie.setAttribute('aria-labelledby', 'v4rPieT');
    const fig = el('div', 'v4r-pie__fig');
    const psvg = sv('svg', { class: 'v4r-pie__svg', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    const center = el('div', 'v4r-pie__c'), num = el('span', 'nf v4r-pie__num'), cname = el('span', 'v4r-pie__n');
    center.append(num, cname);
    const ul = el('ul', 'v4r-pie__leg');
    const P = { shown: (SHARES[30]).slice(), to: SHARES[30].slice(), k: 1, sel: 0, hov: -1, stop: null, growT: 0 };
    const segs = CH.map((name, i) => {
      const g = sv('g', { class: 'v4r-seg v4r-seg--' + i });
      const c = sv('circle', { cx: 50, cy: 50, r: 40, pathLength: 100 });
      g.append(c); psvg.append(g);
      g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && FINE.matches) hover(i); });
      g.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover(-1); });
      g.addEventListener('click', () => select(i));
      const li = el('li'), b = el('button', 'v4r-pie__it'), sw = el('i'), pc = el('b');
      b.type = 'button'; sw.setAttribute('aria-hidden', 'true');
      b.append(sw, el('span', null, name), pc);
      b.addEventListener('click', () => select(i));
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && FINE.matches) hover(i); });
      b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover(-1); });
      b.addEventListener('focus', () => hover(i));
      b.addEventListener('blur', () => hover(-1));
      li.append(b); ul.append(li);
      return { g, c, b, pc, mid: 0 };
    });
    fig.append(psvg, center);
    pie.append(pt, fig, ul);
    (xAxis || svg).after(pie);
    guard(mod, pie);

    const active = () => (P.hov >= 0 ? P.hov : P.sel);
    function drawPie() {
      let acc = 0;
      segs.forEach((s, i) => {
        const len = P.shown[i] * P.k, start = acc * P.k;
        acc += P.shown[i];
        const dash = Math.max(0, len - GAP);
        s.c.setAttribute('stroke-dasharray', `${dash.toFixed(2)} ${(100 - dash).toFixed(2)}`);
        s.c.setAttribute('transform', `rotate(${(-90 + (start + GAP / 2) * 3.6).toFixed(2)} 50 50)`);
        s.mid = ((-90 + (start + len / 2) * 3.6) * Math.PI) / 180;
      });
      popActive();
    }
    function popActive() {
      const a = active();
      segs.forEach((s, i) => {
        const on = i === a && P.k > 0.98;
        s.g.classList.toggle('is-on', i === a);
        s.g.style.transform = on && !reduced() ? `translate(${(POP * Math.cos(s.mid)).toFixed(2)}px, ${(POP * Math.sin(s.mid)).toFixed(2)}px)` : '';
      });
      pie.classList.toggle('is-hov', P.hov >= 0);
    }
    function label() {
      const total = numOf($('[data-k="rev"]') && $('[data-k="rev"]').getAttribute('aria-label'));
      const a = active();
      L.flow(num, P.to[a] + '%');
      cname.textContent = CH[a];
      segs.forEach((s, i) => {
        s.pc.textContent = P.to[i] + '%';
        s.b.setAttribute('aria-pressed', String(i === P.sel));
        s.b.setAttribute('aria-label', `${CH[i]} ${P.to[i]}%，约 ${yuan((total * P.to[i]) / 100)}`);
      });
    }
    function hover(i) { if (P.hov === i) return; P.hov = i; popActive(); label(); }
    function select(i) { P.sel = i; popActive(); label(); }
    function morph(to) {
      P.to = to.slice();
      if (P.stop) { P.stop(); P.stop = null; }
      const from = P.shown.slice();
      label();
      if (reduced()) { P.shown = P.to.slice(); drawPie(); return; }
      P.stop = tween(300, EASE_IO, (k) => { P.shown = from.map((v, i) => v + (P.to[i] - v) * k); drawPie(); }, () => { P.stop = null; });
    }
    pieApi = {
      range: (key) => morph(SHARES[key] || SHARES[30]),
      // grow in: the ring sweeps open from 12 o'clock, every segment scaling its angle together
      grow: (delay) => {
        if (reduced()) return;
        if (P.stop) { P.stop(); P.stop = null; }
        P.k = 0; drawPie();
        L.flow(num, '10%');
        clearTimeout(P.growT);
        P.growT = setTimeout(() => {
          label();
          P.stop = tween(900, EASE_OUT, (k) => { P.k = k; drawPie(); }, () => { P.stop = null; P.k = 1; drawPie(); });
        }, delay);
      },
    };
    drawPie(); label();
  }

  /* ================= 9. 报告封面 — Swiper cards effect ================= */
  const stage = $('#repStage');
  if (stage) {
    const cards = $$('.v4s__card', stage), N = cards.length;
    const frac = $('#repFrac'), infoT = $('#repInfoT'), infoB = $('#repInfoB');
    const prevBtn = $('#repPrev'), nextBtn = $('#repNext');
    let cur = 0, drag = null, fly = null;
    const depth = (i) => (i - cur + N) % N;
    // each card keeps one side: alternate cards lean ±4° behind the top one
    const pose = (i, d) => {
      const s = i % 2 ? 1 : -1;
      if (d === 0) return { t: 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)', o: 1, z: N + 1 };
      if (d === 1) return { t: `translate3d(${s * 12}px, 10px, 0) rotate(${s * 4}deg) scale(.94)`, o: 1, z: N };
      if (d === 2) return { t: `translate3d(${s * 8}px, 18px, 0) rotate(${s * 4}deg) scale(.88)`, o: 0.6, z: N - 1 };
      return { t: 'translate3d(0px, 24px, 0) rotate(0deg) scale(.82)', o: 0, z: 1 };
    };
    const setPose = (c, p) => { c.style.transform = p.t; c.style.opacity = String(p.o); c.style.zIndex = String(p.z); };
    function info() {
      const c = cards[cur];
      frac.textContent = `${cur + 1} / ${N}`;
      infoT.textContent = c.querySelector('h4').textContent;
      const more = c.querySelector('.v4s__more');
      const kids = more ? [...more.children].map((n) => n.cloneNode(true)) : [];
      infoB.replaceChildren(...kids);
      if (!reduced()) infoB.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 250, easing: EASE_OUT_S });
    }
    function layout() {
      cards.forEach((c, i) => {
        const d = depth(i);
        const top = d === 0;
        c.setAttribute('aria-label', `${i + 1} / ${N}：${c.querySelector('h4').textContent}`);
        c.setAttribute('aria-hidden', String(!top));
        c.inert = !top;
        if (fly && fly.el === c) return;
        setPose(c, pose(i, d));
      });
    }
    // a card that flew out snaps (invisible) to its new place in the stack, then fades in if it shows there
    function land() {
      if (!fly) return;
      const f = fly; fly = null;
      clearTimeout(f.t);
      const i = cards.indexOf(f.el), p = pose(i, depth(i));
      f.el.classList.remove('is-fly');
      f.el.classList.add('is-snap');
      f.el.style.transform = p.t; f.el.style.zIndex = String(p.z); f.el.style.opacity = '0';
      void f.el.offsetWidth;
      f.el.classList.remove('is-snap');
      f.el.style.opacity = String(p.o);
    }
    // dir −1: swiped left → next; dir +1: swiped right → previous
    function go(dir) {
      land();
      const top = cards[cur];
      cur = dir < 0 ? (cur + 1) % N : (cur - 1 + N) % N;
      top.classList.add('is-fly');
      top.style.zIndex = String(N + 2);
      top.style.transform = `translate3d(${dir * 125}%, ${-12}px, 0) rotate(${dir * 12}deg) scale(1)`;
      top.style.opacity = '0';
      fly = { el: top, t: setTimeout(land, 200) };
      layout(); info();
    }
    function dragPose(dx) {
      const w = cards[cur].offsetWidth || 236, p = Math.min(1, Math.abs(dx) / w);
      cards[cur].style.transform = `translate3d(${dx}px, ${(-Math.abs(dx) * 0.03).toFixed(1)}px, 0) rotate(${((dx / w) * 10).toFixed(2)}deg) scale(1)`;
      const ni = cards.findIndex((c, i) => depth(i) === 1);
      if (ni < 0) return;
      const s = ni % 2 ? 1 : -1, q = 1 - p;
      cards[ni].style.transform = `translate3d(${(s * 12 * q).toFixed(1)}px, ${(10 * q).toFixed(1)}px, 0) rotate(${(s * 4 * q).toFixed(2)}deg) scale(${(0.94 + 0.06 * p).toFixed(3)})`;
    }

    stage.addEventListener('pointerdown', (e) => {
      const top = cards[cur];
      if (!top.contains(e.target) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false, pts: [[e.timeStamp, e.clientX]] };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // vertical: let the page scroll
        drag.on = true;
        land();
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        stage.classList.add('is-drag');
      }
      e.preventDefault();
      drag.dx = dx;
      drag.pts.push([e.timeStamp, e.clientX]);
      if (drag.pts.length > 6) drag.pts.shift();
      dragPose(dx);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.on) return;
      stage.classList.remove('is-drag');
      const a = d.pts[0], b = d.pts[d.pts.length - 1], v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]);
      const w = cards[cur].offsetWidth || 236;
      if (e.type !== 'pointercancel' && (Math.abs(d.dx) > w * 0.3 || (Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(d.dx)))) go(d.dx < 0 ? -1 : 1);
      else layout();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('lostpointercapture', (e) => { if (drag && drag.on && e.pointerId === drag.id) end(e); });
    stage.addEventListener('dragstart', (e) => e.preventDefault());
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }
    });
    prevBtn.addEventListener('click', () => go(1));
    nextBtn.addEventListener('click', () => go(-1));

    stage.classList.add('is-drag'); // first layout without transitions
    layout(); info();
    raf2(() => stage.classList.remove('is-drag'));
  }
})();
