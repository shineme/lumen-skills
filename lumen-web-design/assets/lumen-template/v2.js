/* Lumen v2 — phase 1. Vanilla JS: floating-ui, number-flow, sonner, TanStack-style table, cmdk. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const MOBILE = matchMedia('(max-width: 760px)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const raf2 = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmtInt = new Intl.NumberFormat('zh-CN');
  const money = (v) => '¥' + v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const ICONS = {
    success: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm3.28 5.28-3.75 4a.75.75 0 0 1-1.08.02l-1.75-1.75a.75.75 0 1 1 1.06-1.06l1.2 1.2 3.22-3.44a.75.75 0 1 1 1.1 1.03Z"/></svg>',
    error: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5a.75.75 0 0 1 1.5 0v4a.75.75 0 0 1-1.5 0v-4ZM8 12a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
    trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11M6.5 4.5V3h3v1.5M4 4.5l.7 8.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.6"/></svg>',
    go: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    act: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8l1-5.5Z"/></svg>',
    doc: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 1.5h5.5L12 4v10.5H4z"/><path d="M6 8h4M6 11h4" stroke-linecap="round"/></svg>',
  };
  const svgEl = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };

  /* ---------- data ---------- */
  let seed = 20250618;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const CUST = ['上海禾木文化传媒有限公司', '杭州云栖网络科技有限公司', '深圳拓界智能硬件有限公司', '北京知行教育咨询有限公司', '成都蜀锦餐饮管理有限公司', '苏州澄湖供应链管理有限公司', '广州南岭国际贸易有限公司', '南京紫金医疗器械有限公司', '武汉江城物流有限公司', '厦门鹭岛咖啡有限公司', '青岛海岸食品有限公司', '西安长安文旅发展有限公司', '宁波甬港进出口有限公司', '重庆山城餐饮连锁有限公司', '长沙星沙传媒有限公司', '合肥科大讯达信息技术有限公司', '无锡太湖精密机械有限公司', '福州闽江茶业有限公司', '佛山顺德家电科技有限公司', '东莞松山湖电子有限公司', '珠海横琴设计有限公司', '温州瓯江鞋业有限公司'];
  const CHAN = ['官网', '微信小程序', '天猫', '京东', '线下门店'];
  const STATUSES = ['已完成', '处理中', '已发货', '待付款', '已退款']; // v4a: 已发货 (set from the row menu)
  const pad2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const ids = new Set();
  const mkId = (d) => { let id; do id = `LM-${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${1000 + Math.floor(rnd() * 9000)}`; while (ids.has(id)); ids.add(id); return id; };
  let ORDERS = Array.from({ length: 40 }, () => {
    const d = new Date(2025, 5, 18 - Math.floor(rnd() * 90));
    const r = rnd();
    return { id: mkId(d), cust: pick(CUST), amt: Math.round((380 + rnd() ** 2.2 * 67000) * 100) / 100, status: r < 0.55 ? '已完成' : r < 0.75 ? '处理中' : r < 0.9 ? '待付款' : '已退款', date: iso(d), chan: pick(CHAN) };
  }).sort((a, b) => b.date.localeCompare(a.date));

  /* ---------- floating-ui: flip / shift / arrow / origin ---------- */
  function place(anchor, el, side = 'bottom', align = 'center', gap = 8) {
    el.style.left = '0px'; el.style.top = '0px';
    const a = anchor.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight, vw = innerWidth, vh = innerHeight, pad = 8;
    const room = { top: a.top - pad, bottom: vh - a.bottom - pad, left: a.left - pad, right: vw - a.right - pad };
    const vert0 = side === 'top' || side === 'bottom';
    const opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side];
    if (room[side] < (vert0 ? ht : w) + gap && room[opp] > room[side]) side = opp;
    const vert = side === 'top' || side === 'bottom';
    let x, y;
    if (vert) {
      y = side === 'top' ? a.top - gap - ht : a.bottom + gap;
      x = align === 'start' ? a.left : align === 'end' ? a.right - w : a.left + a.width / 2 - w / 2;
      x = clamp(x, pad, vw - w - pad);
    } else {
      x = side === 'left' ? a.left - gap - w : a.right + gap;
      y = align === 'start' ? a.top : a.top + a.height / 2 - ht / 2;
      y = clamp(y, pad, vh - ht - pad);
    }
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; el.dataset.side = side;
    const ax = clamp(a.left + a.width / 2 - x, 12, w - 12), ay = clamp(a.top + a.height / 2 - y, 12, ht - 12);
    const ar = el.querySelector(':scope > .arrow');
    if (ar) { ar.style.left = vert ? ax - 4 + 'px' : ''; ar.style.top = vert ? '' : ay - 4 + 'px'; }
    el.style.transformOrigin = vert ? `${ax}px ${side === 'top' ? '100%' : '0'}` : `${side === 'left' ? '100%' : '0'} ${ay}px`;
  }

  // tooltips with group delay: 400ms for the first, instant for neighbours
  const tip = $('#tip'), tipTxt = $('#tipTxt');
  let tipFor = null, tipPending = null, tipTimer = 0, tipHideT = 0, tipClosedAt = 0;
  const tipText = (el) => ('tipTrunc' in el.dataset ? (el.scrollWidth > el.clientWidth ? el.textContent : null) : el.dataset.tip);
  function showTip(el) {
    const t = tipText(el);
    if (!t || el.getAttribute('aria-expanded') === 'true') return;
    clearTimeout(tipTimer); clearTimeout(tipHideT);
    const warm = !!tipFor || Date.now() - tipClosedAt < 300;
    tipPending = el;
    tipTimer = setTimeout(() => {
      tipPending = null; tipFor = el; tipTxt.textContent = t; tip.hidden = false;
      tip.classList.toggle('is-instant', warm);
      place(el, tip, el.dataset.tipSide || 'top', 'center', 6);
      if (warm) tip.classList.add('is-open'); else raf2(() => tipFor === el && tip.classList.add('is-open'));
    }, warm ? 0 : 400);
  }
  function hideTip() {
    clearTimeout(tipTimer); tipPending = null;
    if (!tipFor) return;
    tipFor = null; tipClosedAt = Date.now();
    tip.classList.remove('is-open', 'is-instant');
    tipHideT = setTimeout(() => { if (!tipFor) tip.hidden = true; }, 150);
  }
  const tipTarget = (n) => n && n.closest && n.closest('[data-tip],[data-tip-trunc]');
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const el = tipTarget(e.target);
    if (el === tipFor || el === tipPending) return;
    hideTip(); if (el) showTip(el);
  });
  document.addEventListener('pointerdown', hideTip, true);
  document.addEventListener('focusin', (e) => { const el = tipTarget(e.target); if (el && el.matches(':focus-visible')) { hideTip(); showTip(el); } });
  document.addEventListener('focusout', hideTip);
  addEventListener('scroll', hideTip, { passive: true, capture: true });

  // popovers
  let openPop = null;
  function openPopover(btn) {
    if (openPop) closePop(false);
    hideTip();
    const el = $('#' + btn.dataset.pop);
    openPop = { btn, el };
    el.hidden = false; el.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const inSide = btn.closest('.side');
    const side = inSide ? (MOBILE.matches ? 'top' : 'right') : 'bottom';
    place(btn, el, side, inSide && !MOBILE.matches ? 'center' : btn.id === 'avatarBtn' ? 'end' : 'start', 8);
    raf2(() => {
      if (!openPop || openPop.el !== el) return;
      el.classList.add('is-open');
      const f = el.querySelector('button, input');
      if (f) f.focus({ preventScroll: true });
    });
  }
  function closePop(refocus = true) {
    if (!openPop) return;
    const { btn, el } = openPop;
    openPop = null;
    btn.setAttribute('aria-expanded', 'false');
    el.classList.remove('is-open');
    setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; }, 160);
    if (refocus) btn.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pop]');
    if (b) { openPop && openPop.btn === b ? closePop() : openPopover(b); return; }
    const r = e.target.closest('[data-run]');
    if (r) { closePop(); RUN[r.dataset.run](); }
  });
  document.addEventListener('pointerdown', (e) => { if (openPop && !openPop.el.contains(e.target) && !openPop.btn.contains(e.target)) closePop(false); });
  document.addEventListener('keydown', (e) => {
    if (!openPop || !openPop.el.contains(document.activeElement) || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault();
    const f = $$('button, input', openPop.el), i = f.indexOf(document.activeElement);
    f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length].focus();
  });
  const reposition = () => { if (openPop) place(openPop.btn, openPop.el, openPop.el.dataset.side, openPop.btn.id === 'avatarBtn' ? 'end' : 'start', 8); };
  addEventListener('resize', reposition);
  addEventListener('scroll', reposition, { passive: true, capture: true });

  /* ---------- mode toggle with View Transition circle ---------- */
  function setMode(m, from) {
    if (root.dataset.mode === m) return;
    const apply = () => {
      root.dataset.mode = m;
      $('#modeToggle').setAttribute('aria-label', m === 'dark' ? '切换浅色模式' : '切换深色模式');
      try { localStorage.setItem('lumen-mode', m); } catch (_) {}
    };
    if (!document.startViewTransition || RM.matches) return apply();
    const r = (from || $('#modeToggle')).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 500, easing: getComputedStyle(root).getPropertyValue('--ease-in-out').trim() || 'cubic-bezier(.77,0,.175,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  const toggleMode = (from) => setMode(root.dataset.mode === 'dark' ? 'light' : 'dark', from);
  try { const m = localStorage.getItem('lumen-mode'); if (m === 'dark' || m === 'light') root.dataset.mode = m; } catch (_) {}
  $('#modeToggle').setAttribute('aria-label', root.dataset.mode === 'dark' ? '切换浅色模式' : '切换深色模式');
  $('#modeToggle').addEventListener('click', (e) => toggleMode(e.currentTarget));

  /* ---------- sidebar with sliding indicator ---------- */
  const ind = $('.side__ind'), links = $$('#side a');
  const SEC_LINK = { overview: 'overview', orders: 'orders', activity: 'activity', board: 'calendar', calendar: 'calendar', files: 'files', settings: 'settings', recap: 'recap', changelog: 'changelog' };
  let current = links[0], navLock = 0;
  function moveInd(a) {
    current = a;
    links.forEach((l) => (l === a ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (MOBILE.matches) { ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; }
    else { ind.style.width = ''; ind.style.transform = `translateY(${a.offsetTop}px)`; }
  }
  function go(id) {
    const sec = document.getElementById(id);
    const a = links.find((l) => l.dataset.sec === SEC_LINK[id]);
    if (a) moveInd(a);
    $('#crumbNow').textContent = sec.dataset.crumb;
    navLock = Date.now() + 1100;
    // v5f: Lenis takes the jump when it runs (Lumen.smoothTo returns true)
    if (!(window.Lumen && Lumen.smoothTo && Lumen.smoothTo(sec))) sec.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' });
  }
  links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.sec); history.replaceState(null, '', '#' + a.dataset.sec); }));
  const io = new IntersectionObserver((ents) => {
    if (Date.now() < navLock) return;
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const a = links.find((l) => l.dataset.sec === SEC_LINK[en.target.id]);
      if (a && a !== current) moveInd(a);
      $('#crumbNow').textContent = en.target.dataset.crumb;
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  $$('.main > .sec').forEach((s) => io.observe(s));
  addEventListener('resize', () => moveInd(current));
  MOBILE.addEventListener('change', () => moveInd(current));

  /* ---------- number-flow ---------- */
  const isD = (c) => c >= '0' && c <= '9';
  // motion N: each column holds 0–9 three times; a digit rolls in the direction of the value's sign
  // (up when the number grows, wrapping 9→0 forwards), then snaps back to the middle copy on transitionend.
  const numOf = (s) => { const v = parseFloat(String(s).replace(/[^\d.−-]/g, '').replace('−', '-')); return isNaN(v) ? 0 : v; };
  function snapCol(e) {
    const col = e.currentTarget;
    if (e.target !== col || col._snap == null) return;
    col.classList.add('is-snap'); col.style.setProperty('--n', col._snap); col._t = col._snap; col._snap = null;
    void col.offsetHeight; col.classList.remove('is-snap');
  }
  function setDigit(col, d, dir) {
    d = +d;
    const p = col._t, mid = 10 + d;
    let t = mid;
    if (p != null && dir && !RM.matches && p !== mid) {
      const c = [d, 10 + d, 20 + d];
      t = dir > 0 ? (c.find((x) => x >= p) ?? 20 + d) : ([...c].reverse().find((x) => x <= p) ?? d);
    }
    col._t = t; col._snap = t === mid ? null : mid;
    col.style.setProperty('--n', t);
  }
  function flow(el, str) {
    if (el._s === str) return;
    const old = el._s; el._s = str;
    const dir = old == null ? 0 : Math.sign(numOf(str) - numOf(old));
    if (!el._vis) {
      el._vis = h('span'); el._vis.style.display = 'inline-flex'; el._vis.setAttribute('aria-hidden', 'true');
      el.setAttribute('role', 'img');
      el.append(el._vis);
    }
    el.setAttribute('aria-label', str);
    const vis = el._vis, chars = [...str], kids = [...vis.children];
    // same shape: update in place so a running roll is interrupted, not restarted
    if (kids.length === chars.length && chars.every((c, i) => isD(c) === kids[i].classList.contains('nf__d'))) {
      chars.forEach((c, i) => (isD(c) ? setDigit(kids[i].firstChild, c, dir) : (kids[i].textContent = c)));
      return;
    }
    const anim = old != null && !RM.matches, oc = old ? [...old] : [], later = [];
    const nodes = chars.map((c, i) => {
      const o = oc[oc.length - (chars.length - i)];
      let n;
      if (isD(c)) {
        n = h('span', 'nf__d');
        const col = h('span', 'nf__col');
        for (let k = 0; k < 30; k++) col.append(h('span', null, String(k % 10)));
        col.addEventListener('transitionend', snapCol);
        n.append(col);
        if (anim && o !== undefined && isD(o)) { setDigit(col, o, 0); later.push(() => setDigit(col, c, dir)); }
        else setDigit(col, c, 0);
      } else n = h('span', 'nf__s', c);
      if (anim && o === undefined) { n.classList.add('is-new'); later.push(() => n.classList.remove('is-new')); }
      return n;
    });
    vis.replaceChildren(...nodes);
    if (later.length) raf2(() => later.forEach((f) => f()));
  }

  /* ---------- KPI row + range ---------- */
  const BASE = { 7: { rev: 286420, orders: 1284, conv: 3.42, users: 8912 }, 30: { rev: 1184560, orders: 5236, conv: 3.18, users: 21480 }, 90: { rev: 3462980, orders: 15902, conv: 3.05, users: 48215 } };
  const PREV = { 7: { rev: 254830, orders: 1188, conv: 3.45, users: 8437 }, 30: { rev: 1046200, orders: 4918, conv: 3.02, users: 19870 }, 90: { rev: 3128400, orders: 14960, conv: 2.96, users: 44120 } };
  const KF = { rev: (v) => '¥' + fmtInt.format(Math.round(v)), orders: (v) => fmtInt.format(Math.round(v)), conv: (v) => v.toFixed(2) + '%', users: (v) => fmtInt.format(Math.round(v)) };
  let range = 30, kv = { ...BASE[30] }, custom = null;
  // phase 2: KPIs for a calendar range, from a stable per-day series
  const nz = (t) => { const x = Math.sin(t * 12.9898) * 43758.5453; return x - Math.floor(x); };
  function periodKpi(t0, n) {
    let rev = 0, ord = 0, s = 0;
    for (let i = 0; i < n; i++) { const f = nz(t0 + i); s += f; rev += 38478 * (0.8 + 0.4 * f); ord += 176.7 * (0.8 + 0.4 * f); }
    const a = s / n;
    return { rev, orders: ord, conv: 3.05 + (a - 0.5) * 0.6, users: 48215 * Math.sqrt(n / 90) * (0.9 + 0.2 * a) };
  }
  function renderKpi() {
    for (const k in KF) {
      flow($(`[data-k="${k}"]`), KF[k](kv[k]));
      const p = (custom ? custom.prev : PREV[range])[k], d = k === 'conv' ? kv[k] - p : (kv[k] / p - 1) * 100;
      const el = $(`[data-d="${k}"]`);
      el.classList.toggle('up', d >= 0); el.classList.toggle('down', d < 0);
      flow(el, (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(k === 'conv' ? 2 : 1) + (k === 'conv' ? 'pt' : '%'));
    }
  }
  const segBtns = $$('#range button'), segInd = $('#range .seg__ind');
  function setRange(b, focus) {
    segBtns.forEach((x) => { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
    segInd.style.width = b.offsetWidth + 'px';
    segInd.style.transform = `translateX(${b.offsetLeft}px)`;
    if (focus) b.focus();
    const r = +b.dataset.range, was = !!custom;
    if (was) { setDates(null); if (window.Lumen && Lumen.onDatesCleared) Lumen.onDatesCleared(); }
    if (r !== range || was) { range = r; kv = { ...BASE[r] }; renderKpi(); if (window.Lumen && Lumen.onRangeSwap) Lumen.onRangeSwap('range', String(r)); }
  }
  segBtns.forEach((b) => b.addEventListener('click', () => setRange(b)));
  $('#range').addEventListener('keydown', (e) => {
    const i = segBtns.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); setRange(segBtns[(i + d + 3) % 3], true); }
  });
  const syncSeg = () => { const b = segBtns.find((x) => x.getAttribute('aria-checked') === 'true'); if (!b) return; segInd.style.width = b.offsetWidth + 'px'; segInd.style.transform = `translateX(${b.offsetLeft}px)`; };
  setInterval(() => {
    if (document.hidden) return;
    const s = range / 30;
    kv.rev += (600 + Math.random() * 3600) * s; kv.orders += Math.floor(Math.random() * 4 * s);
    kv.users += Math.round((Math.random() * 24 - 6) * s); kv.conv = clamp(kv.conv + (Math.random() - 0.45) * 0.03, 2.5, 4.2);
    renderKpi();
  }, 4000);

  /* ---------- sonner ---------- */
  const TL = $('#toasts'), toasts = [], GAP = 14, VISIBLE = 3;
  let expanded = false, tid = 0;
  const paused = () => expanded || document.hidden;
  function measure(t) { const p = t.el.style.height; t.el.style.height = 'auto'; t.h = t.el.offsetHeight; t.el.style.height = p; }
  function fill(t) {
    const li = t.el;
    li.replaceChildren(); li.dataset.type = t.type;
    let ic = null;
    if (t.type === 'loading') ic = h('span', 'spin');
    else if (ICONS[t.type]) { ic = svgEl(ICONS[t.type]); ic.classList.add('toast__ic'); }
    if (ic) { ic.setAttribute('aria-hidden', 'true'); li.append(ic); }
    const tx = h('div', 'toast__txt');
    tx.append(h('b', null, t.title));
    if (t.desc) tx.append(h('small', null, t.desc));
    li.append(tx);
    if (t.action) {
      const b = h('button', 'toast__act', t.action.label);
      b.type = 'button';
      b.addEventListener('click', () => { t.action.onClick(); dismiss(t); });
      li.append(b);
    }
  }
  function layout() {
    const front = toasts[0];
    let off = 0;
    toasts.forEach((t, i) => {
      if (t.h == null) measure(t);
      const li = t.el;
      li.style.zIndex = String(100 - i);
      if (expanded) { li.style.setProperty('--y', -off + 'px'); li.style.setProperty('--s', '1'); li.style.height = t.h + 'px'; li.classList.remove('is-hidden-content'); }
      else { li.style.setProperty('--y', -i * GAP + 'px'); li.style.setProperty('--s', String(1 - 0.05 * i)); li.style.height = (i ? front.h : t.h) + 'px'; li.classList.toggle('is-hidden-content', i > 0); }
      li.style.opacity = i >= VISIBLE ? '0' : '';
      li.style.pointerEvents = i >= VISIBLE ? 'none' : '';
      off += t.h + GAP;
    });
    TL.style.setProperty('--hover-h', toasts.length ? (expanded ? off : front.h + GAP * Math.min(toasts.length - 1, VISIBLE - 1)) + 'px' : '0px');
  }
  function arm(t) {
    clearTimeout(t.timer); t.timer = 0;
    if (t.dur === Infinity || t.gone || paused()) return;
    t.started = Date.now();
    t.timer = setTimeout(() => dismiss(t), Math.max(t.left, 500));
  }
  function pauseAll() { toasts.forEach((t) => { if (t.timer) { clearTimeout(t.timer); t.timer = 0; t.left -= Date.now() - t.started; } }); }
  function resumeAll() { if (!paused()) toasts.forEach(arm); }
  function setExpanded(v) { if (expanded === v) return; expanded = v; v ? pauseAll() : resumeAll(); layout(); }
  function dismiss(t, swiped) {
    if (t.gone) return;
    t.gone = true; clearTimeout(t.timer);
    const i = toasts.indexOf(t);
    if (i > -1) toasts.splice(i, 1);
    t.el.style.opacity = '';
    t.el.classList.add(swiped ? 'swiped' : 'out');
    setTimeout(() => t.el.remove(), 400);
    if (!toasts.length) setExpanded(false);
    layout();
  }
  function swipe(t) {
    const li = t.el;
    let x0 = 0, dx = 0, on = false, trail = [];
    li.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      on = true; x0 = e.clientX; dx = 0; trail = [{ x: 0, t: performance.now() }];
      li.setPointerCapture(e.pointerId); li.classList.add('swiping');
    });
    li.addEventListener('pointermove', (e) => {
      if (!on) return;
      const d = e.clientX - x0, now = performance.now();
      dx = d < 0 ? -Math.sqrt(-d) * 2 : d; // rubber-band the wrong way
      trail.push({ x: dx, t: now });
      while (trail.length > 2 && now - trail[0].t > 100) trail.shift();
      li.style.setProperty('--sx', dx + 'px');
      li.style.opacity = dx > 0 ? String(1 - Math.min(dx / li.offsetWidth, 1) * 0.7) : '';
    });
    const end = () => {
      if (!on) return;
      on = false; li.classList.remove('swiping');
      // motion H: release velocity over the last ~100ms (px/ms), not the gesture's average
      const a = trail[0], b = trail[trail.length - 1], v = b && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
      if (dx > li.offsetWidth * 0.4 || (dx > 8 && v > 0.11)) { li.style.setProperty('--exit-d', Math.round(clamp((li.offsetWidth * 1.1 - dx) / Math.max(v, 0.6), 120, 260)) + 'ms'); dismiss(t, true); }
      else { li.style.setProperty('--sx', '0px'); li.style.opacity = ''; }
      if (!TL.matches(':hover')) setExpanded(false);
    };
    li.addEventListener('pointerup', end);
    li.addEventListener('pointercancel', end);
  }
  function toast(title, o = {}) {
    const t = { id: ++tid, title, desc: o.desc, action: o.action, type: o.type || 'default' };
    t.dur = o.duration != null ? o.duration : t.type === 'loading' ? Infinity : 4000;
    t.left = t.dur;
    t.el = h('li', 'toast');
    t.el.setAttribute('role', t.type === 'error' ? 'alert' : 'status');
    fill(t);
    TL.prepend(t.el); toasts.unshift(t);
    swipe(t); layout();
    raf2(() => t.el.classList.add('in'));
    arm(t);
    if (toasts.length > 12) dismiss(toasts[toasts.length - 1]);
    return t;
  }
  function update(t, o) {
    if (t.gone) return toast(o.title, o);
    Object.assign(t, o);
    t.dur = o.duration != null ? o.duration : 4000; t.left = t.dur;
    fill(t); measure(t); layout(); arm(t);
  }
  const norm = (x, v) => { x = typeof x === 'function' ? x(v) : x; return typeof x === 'string' ? { title: x } : x; };
  toast.promise = (p, m) => {
    const t = toast(m.loading, { type: 'loading' });
    p.then((v) => update(t, { type: 'success', desc: undefined, ...norm(m.success, v) }), (e) => update(t, { type: 'error', desc: undefined, ...norm(m.error, e) }));
    return p;
  };
  const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
  TL.addEventListener('pointerenter', () => setExpanded(true));
  TL.addEventListener('pointerleave', () => { if (!TL.querySelector('.swiping')) setExpanded(false); });
  TL.addEventListener('focusin', () => setExpanded(true));
  TL.addEventListener('focusout', (e) => { if (!TL.contains(e.relatedTarget)) setExpanded(false); });
  document.addEventListener('visibilitychange', () => (document.hidden ? pauseAll() : resumeAll()));

  /* ---------- TanStack-style orders table ---------- */
  const S = { sort: { col: 'date', dir: 'desc' }, q: '', status: new Set(), page: 0, size: 10, sel: new Set() };
  let flashId = null;
  const tbl = $('#tbl'), tbody = $('#rows'), q = $('#q');
  function view() {
    let r = ORDERS;
    const s = S.q.trim().toLowerCase();
    if (s) r = r.filter((o) => `${o.id} ${o.cust} ${o.chan} ${o.status}`.toLowerCase().includes(s));
    if (S.from) r = r.filter((o) => o.date >= S.from && o.date <= S.to);
    if (window.Lumen && Lumen.rowFilter) r = r.filter(Lumen.rowFilter); // v4c: 客户 multi-select
    const faceted = r;
    if (S.status.size) r = r.filter((o) => S.status.has(o.status));
    if (S.sort.dir) {
      const { col, dir } = S.sort, m = dir === 'asc' ? 1 : -1;
      r = [...r].sort((a, b) => (col === 'amt' ? a.amt - b.amt : String(a[col]).localeCompare(String(b[col]), 'zh-CN')) * m);
    }
    return { r, faceted };
  }
  function cell(c, label, cls, content) {
    const td = h('td', cls);
    td.dataset.c = c; td.dataset.label = label;
    typeof content === 'string' ? (td.textContent = content) : td.append(content);
    return td;
  }
  // motion G: callers tag why the table re-renders; motion-v2b.js snapshots before and animates after
  let why = null;
  const M = () => window.Lumen && Lumen.tblAfter ? Lumen : null;
  function render() {
    const kind = why; why = null;
    const snap = M() ? Lumen.tblSnap() : null;
    const { r, faceted } = view();
    const pages = Math.max(1, Math.ceil(r.length / S.size));
    S.page = clamp(S.page, 0, pages - 1);
    const pg = r.slice(S.page * S.size, (S.page + 1) * S.size);
    tbody.replaceChildren();
    if (!pg.length) {
      const tr = h('tr', 'empty'), td = h('td', null, ORDERS.length ? '没有匹配的订单' : '暂无订单');
      td.colSpan = 8; tr.append(td); tbody.append(tr);
    }
    pg.forEach((o) => {
      const tr = h('tr'), on = S.sel.has(o.id);
      tr.dataset.row = o.id;
      tr.setAttribute('aria-selected', String(on));
      if (o.id === flashId) tr.classList.add('is-new');
      const c0 = h('td', 'c-sel'), cb = h('input', 'check');
      cb.type = 'checkbox'; cb.checked = on; cb.dataset.id = o.id; cb.setAttribute('aria-label', '选择订单 ' + o.id);
      c0.append(cb);
      const cust = h('span', 'trunc', o.cust); cust.dataset.tipTrunc = '';
      const badge = h('span', 'badge', o.status); badge.dataset.s = o.status;
      // v4a: the row's "⋯" DropdownMenu trigger (menu lives in v4a.js; 删除 is one of its items)
      const act = h('td', 'c-act'), del = h('button', 'icon-btn row-more');
      del.type = 'button'; del.dataset.rowmenu = o.id;
      del.setAttribute('aria-haspopup', 'menu'); del.setAttribute('aria-expanded', 'false');
      del.setAttribute('aria-label', '订单 ' + o.id + ' 的操作');
      del.append(svgEl('<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="12.5" cy="8" r="1.25"/></svg>')); act.append(del);
      tr.append(c0, cell('id', '订单号', 'mono', o.id), cell('cust', '客户', 'c-cust', cust), cell('amt', '金额', 'c-num mono', money(o.amt)), cell('status', '状态', '', badge), cell('date', '日期', 'mono', o.date), cell('chan', '渠道', '', o.chan), act);
      tbody.append(tr);
    });
    flashId = null;
    $$('#tbl thead th[data-c]').forEach((th) => th.setAttribute('aria-sort', th.dataset.c === S.sort.col && S.sort.dir ? (S.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'));
    const sa = $('#selAll'), n = pg.filter((o) => S.sel.has(o.id)).length;
    sa.checked = pg.length > 0 && n === pg.length; sa.indeterminate = n > 0 && n < pg.length;
    $('#pageInfo').textContent = `第 ${S.page + 1} / ${pages} 页`;
    $$('[data-page]').forEach((b) => (b.disabled = /first|prev/.test(b.dataset.page) ? S.page === 0 : S.page >= pages - 1));
    $('#foundN').textContent = `${r.length} 条订单`;
    flow($('#sumNf'), money(r.reduce((a, o) => a + o.amt, 0)));
    $('#meta').textContent = S.sel.size ? `已选 ${S.sel.size} 项 · 共 ${ORDERS.length} 条` : `共 ${ORDERS.length} 条`;
    STATUSES.forEach((st) => {
      const lab = $(`#statusOpts [data-st="${st}"]`);
      lab.querySelector('input').checked = S.status.has(st);
      lab.querySelector('.n').textContent = faceted.filter((o) => o.status === st).length;
    });
    const sc = $('#statusCount'); sc.hidden = !S.status.size; sc.textContent = S.status.size;
    bulk();
    if (snap && M()) Lumen.tblAfter(kind, snap);
  }
  STATUSES.forEach((st) => {
    const lab = h('label'), cb = h('input', 'check'), b = h('span', 'badge', st);
    lab.dataset.st = st; cb.type = 'checkbox'; cb.value = st; b.dataset.s = st;
    lab.append(cb, b, h('span', 'n'));
    $('#statusOpts').append(lab);
  });
  $('#statusOpts').addEventListener('change', (e) => { e.target.checked ? S.status.add(e.target.value) : S.status.delete(e.target.value); S.page = 0; why = { kind: 'filter' }; render(); });
  $('#statusClear').addEventListener('click', () => { S.status.clear(); why = { kind: 'filter' }; S.page = 0; render(); closePop(); });
  $('#colPop').addEventListener('change', (e) => tbl.classList.toggle('hide-' + e.target.dataset.col, !e.target.checked));
  let qT = 0;
  q.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { S.q = q.value; why = { kind: 'filter' }; S.page = 0; render(); }, 80); });
  $$('.sort').forEach((b) => b.addEventListener('click', () => {
    const c = b.dataset.sort, s = S.sort;
    if (s.col !== c) S.sort = { col: c, dir: c === 'amt' || c === 'date' ? 'desc' : 'asc' };
    else S.sort = { col: c, dir: s.dir === 'asc' ? 'desc' : s.dir === 'desc' ? (c === 'amt' || c === 'date' ? 'asc' : null) : 'asc' };
    if (s.col === c && (c === 'amt' || c === 'date') && s.dir === 'asc') S.sort.dir = null;
    why = { kind: 'sort' };
    render();
  }));
  $('#selAll').addEventListener('change', (e) => {
    const { r } = view(), pg = r.slice(S.page * S.size, (S.page + 1) * S.size);
    pg.forEach((o) => (e.target.checked ? S.sel.add(o.id) : S.sel.delete(o.id)));
    render();
  });
  tbody.addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    if (!id) return;
    e.target.checked ? S.sel.add(id) : S.sel.delete(id);
    e.target.closest('tr').setAttribute('aria-selected', String(e.target.checked));
    render();
    const cb = tbody.querySelector(`[data-id="${id}"]`); if (cb) cb.focus({ preventScroll: true });
  });
  tbody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const row = [...tbody.children].indexOf(b.closest('tr'));
    deleteRows([b.dataset.del]);
    const next = tbody.querySelectorAll('[data-del]')[row] || tbody.querySelector('[data-del]:last-of-type');
    (next || q).focus({ preventScroll: true });
  });
  $$('[data-page]').forEach((b) => b.addEventListener('click', () => {
    const p = b.dataset.page;
    S.page = p === 'first' ? 0 : p === 'prev' ? S.page - 1 : p === 'next' ? S.page + 1 : 1e6;
    render();
  }));
  function deleteRows(list) {
    const removed = list.map((id) => ({ i: ORDERS.findIndex((o) => o.id === id) })).filter((x) => x.i > -1).map((x) => ({ i: x.i, o: ORDERS[x.i] })).sort((a, b) => a.i - b.i);
    if (!removed.length) return;
    ORDERS = ORDERS.filter((o) => !list.includes(o.id));
    why = { kind: 'delete' };
    list.forEach((id) => S.sel.delete(id));
    hideTip(); render();
    const one = removed.length === 1 ? removed[0].o : null;
    toast(one ? `已删除订单 ${one.id}` : `已删除 ${removed.length} 条订单`, {
      desc: one ? `${one.cust} · ${money(one.amt)}` : '4 秒内可以撤销',
      action: { label: '撤销', onClick: () => { removed.forEach(({ i, o }) => ORDERS.splice(Math.min(i, ORDERS.length), 0, o)); why = { kind: 'undo', ids: removed.map((x) => x.o.id) }; render(); toast(one ? `已恢复订单 ${one.id}` : `已恢复 ${removed.length} 条订单`, { type: 'success' }); } },
    });
  }

  /* bulk bar */
  const bulkEl = $('#bulk');
  function bulk() {
    const n = S.sel.size, open = n > 0;
    $('#bulkN').textContent = `已选 ${n} 项`;
    if (open === bulkEl.classList.contains('is-open')) return;
    bulkEl.classList.toggle('is-open', open);
    bulkEl.toggleAttribute('inert', !open);
    bulkEl.setAttribute('aria-hidden', String(!open));
  }
  function exportRows(n) {
    toast.promise(wait(1300), { loading: `正在导出 ${n} 条订单…`, success: { title: `已导出 ${n} 条订单`, desc: 'lumen-orders-20250618.csv' }, error: '导出失败，请重试' });
  }
  $('#bulkExport').addEventListener('click', () => exportRows(S.sel.size));
    const deleteSelected = () => { deleteRows([...S.sel]); q.focus({ preventScroll: true }); };
  // motion G: when motion-v2b.js arms hold-to-delete, a plain click no longer deletes
  $('#bulkDelete').addEventListener('click', () => {
    if (window.Lumen && Lumen.holdDelete) return; deleteRows([...S.sel]); q.focus({ preventScroll: true }); });
  $('#bulkClear').addEventListener('click', () => { S.sel.clear(); render(); q.focus({ preventScroll: true }); });

  /* ---------- dialogs ---------- */
  let activeDlg = null;
  const FOCUSABLE = 'button:not([disabled]), input, select, [tabindex]:not([tabindex="-1"])';
  // motion D: `instant` (keyboard-triggered) shows/hides with no transition at all
  function openDialog(ov, focusEl, instant) {
    closePop(false); hideTip();
    ov._ret = document.activeElement;
    ov.classList.toggle('is-instant', !!instant);
    ov.hidden = false; activeDlg = ov;
    if (instant) ov.classList.add('is-open');
    else raf2(() => activeDlg === ov && ov.classList.add('is-open'));
    focusEl.focus({ preventScroll: true });
  }
  function closeDialog(ov, restore = true, instant) {
    if (!ov || ov.hidden) return;
    if (instant) ov.classList.add('is-instant');
    ov.classList.remove('is-open');
    if (activeDlg === ov) activeDlg = null;
    if (instant) ov.hidden = true;
    else setTimeout(() => { if (!ov.classList.contains('is-open')) ov.hidden = true; }, 160);
    if (restore && ov._ret && ov._ret.focus) ov._ret.focus({ preventScroll: true });
  }
  $$('.overlay').forEach((ov) => ov.addEventListener('pointerdown', (e) => { if (e.target === ov) closeDialog(ov); }));

  // new order
  const dlg = $('#orderDlg');
  function openOrder() { $('#fErr').textContent = ''; $('#fCust').value = ''; $('#fAmt').value = ''; openDialog(dlg, $('#fCust')); }
  function saveOrder() {
    const cust = $('#fCust').value.trim(), amt = parseFloat($('#fAmt').value.replace(/[,¥\s]/g, ''));
    if (!cust) { $('#fErr').textContent = '请填写客户名称'; return $('#fCust').focus(); }
    if (!(amt > 0)) { $('#fErr').textContent = '金额需要是大于 0 的数字'; return $('#fAmt').focus(); }
    const chan = $('#fChan').value;
    closeDialog(dlg);
    toast.promise(wait(900), {
      loading: '正在保存订单…',
      success: () => {
        const o = { id: mkId(new Date(2025, 5, 18)), cust, amt: Math.round(amt * 100) / 100, status: '待付款', date: '2025-06-18', chan };
        ORDERS.unshift(o); flashId = o.id; S.page = 0; render();
        return { title: `订单 ${o.id} 已创建`, desc: `${cust} · ${money(o.amt)}` };
      },
      error: '保存失败',
    });
  }
  $('#newOrder').addEventListener('click', openOrder);
  $('#fSave').addEventListener('click', saveOrder);
  dlg.querySelector('[data-close]').addEventListener('click', () => closeDialog(dlg));
  dlg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); saveOrder(); } });

  /* ---------- cmdk palette ---------- */
  const cmd = $('#cmd'), cmdQ = $('#cmdQ'), cmdList = $('#cmdList'), cmdBody = $('#cmdBody'), cmdHl = $('#cmdHl');
  const GROUPS = ['跳转', '操作', '最近订单'];
  let cmdItems = [], flat = [], act = 0;
  const clearFilters = () => { why = { kind: 'filter' }; q.value = ''; S.q = ''; S.status.clear(); S.page = 0; render(); };

  /* phase 2: calendar range → orders filter + KPIs */
  const md = (s) => `${+s.slice(5, 7)}月${+s.slice(8)}日`;
  function setDates(from, to) {
    const chip = $('#dateChip');
    if (!from) {
      if (!custom && !S.from) return;
      custom = null; S.from = S.to = null;
      const b = segBtns.find((x) => +x.dataset.range === range);
      segBtns.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      $('#range').classList.remove('is-custom'); syncSeg();
      kv = { ...BASE[range] }; chip.hidden = true;
      $('#ordersEyebrow').textContent = '近 90 天 · 全部渠道';
    } else {
      if (to < from) [from, to] = [to, from];
      const t0 = Date.parse(from) / 864e5, n = Math.round(Date.parse(to) / 864e5 - t0) + 1;
      custom = { cur: periodKpi(t0, n), prev: periodKpi(t0 - n, n) };
      kv = { ...custom.cur }; S.from = from; S.to = to;
      segBtns.forEach((x) => x.setAttribute('aria-checked', 'false'));
      $('#range').classList.add('is-custom');
      const lab = from === to ? md(from) : `${md(from)} – ${md(to)}`;
      chip.hidden = false; $('#dateChipTxt').textContent = lab;
      $('#ordersEyebrow').textContent = `${lab} · ${n} 天 · 全部渠道`;
    }
    S.page = 0; renderKpi(); render();
    if (window.Lumen && Lumen.onRangeSwap) Lumen.onRangeSwap('dates', from ? `${S.from}_${S.to}` : String(range));
  }
  $('#dateChip').addEventListener('click', () => { setDates(null); if (window.Lumen && Lumen.onDatesCleared) Lumen.onDatesCleared(); q.focus({ preventScroll: true }); });
  const commands = () => [
    { g: '跳转', label: '总览', kw: 'zonglan overview kpi', icon: 'go', run: () => go('overview') },
    { g: '跳转', label: '订单', kw: 'dingdan orders', icon: 'go', run: () => go('orders') },
    { g: '跳转', label: '近期活动', kw: 'kehu huodong activity customers', icon: 'go', run: () => go('activity') },
    { g: '跳转', label: '今日任务', kw: 'renwu tasks board', icon: 'go', run: () => go('board') },
    { g: '跳转', label: '日程', kw: 'richeng calendar', icon: 'go', run: () => go('calendar') },
    { g: '跳转', label: '文件', kw: 'wenjian files', icon: 'go', run: () => go('files') },
    { g: '跳转', label: '年度回顾', kw: 'niandu huigu recap year review 2026', icon: 'go', run: () => go('recap') },
    { g: '操作', label: root.dataset.mode === 'dark' ? '切换到浅色模式' : '切换到深色模式', kw: 'mode theme dark light waiguan', icon: 'act', delay: 220, run: () => toggleMode() },
    { g: '操作', label: '新建订单', kw: 'xinjian new order create', icon: 'act', run: openOrder },
    { g: '操作', label: '导出当前筛选的订单', kw: 'daochu export csv', icon: 'act', run: () => exportRows(view().r.length) },
    { g: '操作', label: '清除订单筛选', kw: 'qingchu clear filter reset', icon: 'act', run: () => { clearFilters(); go('orders'); } },
    { g: '操作', label: '发送测试通知', kw: 'tongzhi toast notify test', icon: 'act', run: () => toast('测试通知已送达', { type: 'success', desc: '悬停可展开通知栈，向右滑动可关闭' }) },
    ...[...ORDERS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((o) => ({
      g: '最近订单', label: `${o.id} ${o.cust}`, hint: money(o.amt), kw: `${o.chan} ${o.status}`, icon: 'doc',
      run: () => { q.value = o.id; S.q = o.id; S.status.clear(); S.page = 0; render(); go('orders'); },
    })),
  ];
  function fuzzy(qs, s) {
    if (!qs) return { score: 0, idx: [] };
    const Q = [...qs.toLowerCase().replace(/\s+/g, '')], A = [...s.toLowerCase()], idx = [];
    let j = 0, score = 0, prev = -2;
    for (let i = 0; i < A.length && j < Q.length; i++) {
      if (A[i] !== Q[j]) continue;
      idx.push(i); score += i === prev + 1 ? 3 : 1;
      if (i === 0 || /[\s\-·]/.test(A[i - 1])) score += 2;
      prev = i; j++;
    }
    return j === Q.length ? { score: score - A.length * 0.02, idx } : null;
  }
  function highlight(el, s, idx) {
    const set = new Set(idx);
    let buf = '', mk = false;
    const flush = () => { if (buf) el.append(mk ? h('mark', null, buf) : document.createTextNode(buf)); buf = ''; };
    [...s].forEach((ch, i) => { const m = set.has(i); if (m !== mk) { flush(); mk = m; } buf += ch; });
    flush();
  }
  function cmdRender() {
    const qs = cmdQ.value.trim(), res = [];
    for (const c of cmdItems) {
      let m = fuzzy(qs, c.label);
      if (!m && c.kw) { const k = fuzzy(qs, c.kw); if (k) m = { score: k.score - 4, idx: [] }; }
      if (m) res.push({ c, m });
    }
    flat = []; cmdList.replaceChildren();
    GROUPS.forEach((g) => {
      const items = res.filter((x) => x.c.g === g);
      if (!items.length) return;
      if (qs) items.sort((a, b) => b.m.score - a.m.score);
      const grp = h('div'), head = h('div', 'cmd__group', g);
      head.id = 'cg-' + GROUPS.indexOf(g);
      grp.setAttribute('role', 'group'); grp.setAttribute('aria-labelledby', head.id); grp.append(head);
      items.forEach(({ c, m }) => {
        const el = h('div', 'cmd__item'), lab = h('span');
        el.id = 'ci-' + flat.length; el.dataset.i = flat.length; el.setAttribute('role', 'option');
        const ic = svgEl(ICONS[c.icon]); ic.setAttribute('aria-hidden', 'true');
        highlight(lab, c.label, m.idx);
        el.append(ic, lab);
        if (c.hint) el.append(h('span', 'hint', c.hint));
        grp.append(el); flat.push({ c, el });
      });
      cmdList.append(grp);
    });
    $('#cmdEmpty').hidden = flat.length > 0;
    setActive(0, false);
    sizeBody();
  }
  function sizeBody() {
    const max = Math.min(380, innerHeight * (MOBILE.matches ? 0.6 : 0.5));
    cmdBody.style.height = Math.min($('.cmd__list').scrollHeight, max) + 'px';
  }
  function setActive(i, scroll = true) {
    if (!flat.length) { cmdHl.style.opacity = '0'; cmdQ.removeAttribute('aria-activedescendant'); return; }
    act = (i + flat.length) % flat.length;
    flat.forEach((f, k) => f.el.setAttribute('aria-selected', String(k === act)));
    const el = flat[act].el;
    cmdHl.style.opacity = '1';
    cmdHl.style.transform = `translateY(${el.offsetTop}px)`;
    cmdQ.setAttribute('aria-activedescendant', el.id);
    if (scroll) el.scrollIntoView({ block: 'nearest' });
  }
  function runItem(i, byKey) {
    const f = flat[i];
    if (!f) return;
    closeCmd(byKey);
    setTimeout(f.c.run, f.c.delay || 0);
  }
  function openCmd(byKey) {
    if (activeDlg === cmd) return;
    cmdItems = commands(); cmdQ.value = '';
    cmdBody.style.transition = 'none'; cmdHl.style.transition = 'none';
    openDialog(cmd, cmdQ, byKey === true);
    cmdRender();
    raf2(() => { cmdBody.style.transition = ''; cmdHl.style.transition = ''; });
  }
  const closeCmd = (byKey) => closeDialog(cmd, true, byKey === true);
  $('#openCmd').addEventListener('click', () => openCmd(false));
  cmdQ.addEventListener('input', cmdRender);
  cmdQ.addEventListener('keydown', (e) => {
    const k = e.key, ctl = e.ctrlKey && !e.metaKey;
    if (k === 'ArrowDown' || (ctl && k === 'n')) { e.preventDefault(); setActive(act + 1); }
    else if (k === 'ArrowUp' || (ctl && k === 'p')) { e.preventDefault(); setActive(act - 1); }
    else if (k === 'Home') { e.preventDefault(); setActive(0); }
    else if (k === 'End') { e.preventDefault(); setActive(flat.length - 1); }
    else if (k === 'Enter' && !e.isComposing) { e.preventDefault(); runItem(act, true); }
  });
  cmdList.addEventListener('pointermove', (e) => { const it = e.target.closest('.cmd__item'); if (it && +it.dataset.i !== act) setActive(+it.dataset.i, false); });
  cmdList.addEventListener('click', (e) => { const it = e.target.closest('.cmd__item'); if (it) runItem(+it.dataset.i); });

  /* ---------- menu actions ---------- */
  const RUN = {
    mode: () => toggleMode(),
    profile: () => toast('林夏 · 产品运营', { desc: 'linxia@lumen.cn · 上海运营中心' }),
    logout: () => toast('预览环境不能退出登录', { type: 'error', desc: '正式环境中会返回登录页' }),
    notify: () => toast('通知偏好已保存', { type: 'success', desc: '只接收订单与审批提醒' }),
    otp: () => {}, // replaced by v2b.js (input-otp dialog)
  };

  /* ---------- global keys ---------- */
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); activeDlg === cmd ? closeCmd(true) : openCmd(true); return; }
    if (e.altKey && e.code === 'KeyT') { e.preventDefault(); const b = TL.querySelector('.toast__act'); if (b) b.focus(); return; }
    if (e.key === 'Escape') {
      if (activeDlg) { e.preventDefault(); closeDialog(activeDlg, true, activeDlg === cmd && cmd.classList.contains('is-instant')); }
      else if (openPop) closePop();
      else if (tipFor) hideTip();
      return;
    }
    if (e.key === 'Tab' && activeDlg) {
      const f = $$(FOCUSABLE, activeDlg).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- init ---------- */
  renderKpi();
  render();
  moveInd(links[0]);
  syncSeg();
  if (document.fonts) document.fonts.ready.then(() => { syncSeg(); moveInd(current); });
  addEventListener('resize', () => { syncSeg(); if (activeDlg === cmd) sizeBody(); });
  // shared API for phase 2 (v2b.js)
  window.Lumen = {
    $, $$, h, svgEl, ICONS, RM, MOBILE, clamp, raf2, fmtInt, money, wait,
    toast, place, hideTip, flow, openDialog, closeDialog, go, RUN, setDates,
    orders: () => ORDERS, onDatesCleared: null, deleteSelected, tbl, tbody,
    // v4a hooks: delete with the undo toast, and re-render the table after a row's status changes
    deleteRows, STATUSES, rerender: (kind) => { why = kind || null; render(); },
    // v4c: an outside filter changed (客户) — back to page 1 with the FLIP filter animation
    refilter: () => { S.page = 0; why = { kind: 'filter' }; render(); },
    // v4e: the validated 新建订单 form inserts its order at the top (page 1, enters like an undo with the accent wash)
    addOrder: (o) => { o.id = o.id || mkId(new Date(2025, 5, 18)); ORDERS.unshift(o); S.page = 0; why = { kind: 'undo', ids: [o.id] }; render(); return o; },
    clearFilters: () => clearFilters(),
  };
  const h0 = location.hash.slice(1);
  if (SEC_LINK[h0]) { const a = links.find((l) => l.dataset.sec === SEC_LINK[h0]); if (a) moveInd(a); }
})();
