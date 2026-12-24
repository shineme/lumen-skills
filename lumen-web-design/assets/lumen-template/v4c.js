/* Lumen v4 — phase C (SPEC_V4.md 6–7). Vanilla JS, loaded after v4b.js; uses window.Lumen.
   6 React Resizable Panels: 订单 becomes a split view — the table (and its footer) left, a quick-preview of the
     focused row right. 1px separator with an 8px hit area (role=separator, aria-valuenow = the table's %),
     drag between 30% and 75%, drag past the max to collapse the preview (200ms snap), double-click resets 60/40,
     ←→ (Shift ×5) / Home / End / Enter when focused. Below 960px the panes stack and the separator hides.
     The preview reuses v4b's order data (Lumen.orderData) and 「展开详情」 opens v4b's drawer.
   7 React Select: 客户 multi-select in the toolbar — search, chips, simulated 300ms async load, ↑↓ Enter,
     Backspace removes the last chip, 创建「xxx」 keyword when nothing matches, clear-all ×. It sets
     Lumen.rowFilter, which v2's view() applies alongside the status and date filters, and re-renders with the
     existing FLIP filter animation (Lumen.refilter → tblSnap / tblAfter, kind 'filter'). */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L || !L.tbl || !L.tbody) return;
  const { $, $$, h, svgEl, money } = L;
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const WIDE = matchMedia('(min-width: 960px)');
  const reduced = () => RM.matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EASE_OUT = 'cubic-bezier(.23,1,.32,1)', IN_OUT = 'cubic-bezier(.77,0,.175,1)';
  const D = L.orderData || null;
  const orderOf = (id) => L.orders().find((o) => o.id === id);
  const tbody = L.tbody, sec = $('#orders');
  const box = L.tbl.closest('.tablebox'), foot = sec && sec.querySelector('.tfoot');
  if (!sec || !box) return;

  const IC = {
    expand: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7"/></svg>',
    chev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>',
    users: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="5.5" r="2.5"/><path d="M1.5 13.5c.6-2.3 2.3-3.5 4.5-3.5s3.9 1.2 4.5 3.5"/><path d="M10.5 3.2a2.5 2.5 0 0 1 0 4.6M12 10.3c1.2.5 2 1.6 2.5 3.2"/></svg>',
    plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>',
  };
  const icon = (k) => svgEl(IC[k]);

  /* =====================================================================
     6. resizable split view
     ===================================================================== */
  const split = h('div', 'v4c-split'), left = h('div', 'v4c-pane v4c-pane--l'), sep = h('div', 'v4c-sep'), right = h('aside', 'v4c-pane v4c-pane--r');
  box.before(split);
  left.append(box);
  if (foot) left.append(foot);
  sep.append(h('span', 'v4c-sep__grip'));
  split.append(left, sep, right);
  right.id = 'v4cPrev';
  right.setAttribute('aria-label', '订单快速预览');
  sep.tabIndex = 0;
  sep.setAttribute('role', 'separator');
  sep.setAttribute('aria-orientation', 'vertical');
  sep.setAttribute('aria-controls', 'v4cPrev');
  sep.setAttribute('aria-label', '调整订单列表与预览的宽度');
  sep.setAttribute('aria-valuemin', '30');
  sep.setAttribute('aria-valuemax', '100');
  sep.dataset.tip = '拖动调整宽度 · 双击还原';

  const MIN = 30, MAX = 75, DEF = 60, COLLAPSE_AT = 83, KEY = 'lumen.v4c.split';
  let pct = DEF, collapsed = false, snapT = 0;
  // the page runs in a sandboxed iframe without allow-same-origin, where touching localStorage throws:
  // every access sits in try/catch and the split falls back to this in-memory copy for the session
  const mem = { v: null };
  const store = {
    get() { try { const r = window.localStorage.getItem(KEY); if (r != null) return JSON.parse(r); } catch (_) {} return mem.v; },
    set(v) { mem.v = v; try { window.localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} },
  };
  try { const s = store.get(); if (s) { pct = clamp(+s.pct || DEF, MIN, MAX); collapsed = !!s.c; } } catch (_) {}
  const previewShown = () => WIDE.matches && !collapsed;

  function apply(snap) {
    const v = collapsed ? 100 : pct;
    if (snap && !reduced()) {
      split.classList.add('is-snap');
      clearTimeout(snapT);
      snapT = setTimeout(() => split.classList.remove('is-snap'), 220);
    }
    split.style.setProperty('--v4c-l', String(v));
    split.classList.toggle('is-collapsed', collapsed);
    right.inert = collapsed && WIDE.matches;
    sep.setAttribute('aria-valuenow', String(Math.round(v)));
    sep.setAttribute('aria-valuetext', collapsed ? '预览已收起，订单列表 100%' : `订单列表 ${Math.round(pct)}%，预览 ${100 - Math.round(pct)}%`);
  }
  const save = () => store.set({ pct: Math.round(pct * 10) / 10, c: collapsed });
  function setCollapsed(c) { if (c === collapsed) return; collapsed = c; apply(true); save(); }

  // drag: pointer capture on the separator; past 75% + a little the preview snaps closed, back under it re-opens
  let drag = null;
  sep.addEventListener('pointerdown', (e) => {
    if (!WIDE.matches || e.button !== 0) return;
    e.preventDefault();
    if (L.hideTip) L.hideTip();
    sep.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId };
    split.classList.add('is-drag');
    document.documentElement.classList.add('v4c-resizing');
  });
  sep.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const r = split.getBoundingClientRect();
    const raw = ((e.clientX - r.left - 8) / (r.width - 16)) * 100;
    if (raw > COLLAPSE_AT) { if (!collapsed) { collapsed = true; apply(true); } return; }
    const was = collapsed;
    collapsed = false; pct = clamp(raw, MIN, MAX);
    apply(was);
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    split.classList.remove('is-drag');
    document.documentElement.classList.remove('v4c-resizing');
    save();
  };
  sep.addEventListener('pointerup', endDrag);
  sep.addEventListener('pointercancel', endDrag);
  sep.addEventListener('lostpointercapture', endDrag);
  sep.addEventListener('dblclick', () => { collapsed = false; pct = DEF; apply(true); save(); });
  sep.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 2;
    let snap = false;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const d = e.key === 'ArrowLeft' ? -step : step;
      if (collapsed) { if (d > 0) return e.preventDefault(); collapsed = false; pct = MAX; snap = true; }
      else pct = clamp(pct + d, MIN, MAX);
    } else if (e.key === 'Home') { collapsed = false; pct = MIN; snap = true; }
    else if (e.key === 'End') { collapsed = true; snap = true; }
    else if (e.key === 'Enter') { collapsed = !collapsed; snap = true; }
    else return;
    e.preventDefault();
    apply(snap); save();
  });
  const onWide = () => { apply(false); if (drag) { drag = null; split.classList.remove('is-drag'); document.documentElement.classList.remove('v4c-resizing'); } };
  if (WIDE.addEventListener) WIDE.addEventListener('change', onWide); else if (WIDE.addListener) WIDE.addListener(onWide);
  apply(false);

  /* ---------- quick-preview of the focused row ---------- */
  const pv = h('div', 'v4c-prev');
  right.append(pv);
  let cur = null, key = '', rowFocus = false;
  const rows = () => $$('tr[data-row]', tbody);
  const rowFor = (id) => rows().find((tr) => tr.dataset.row === id) || null;

  function sec2(label, ...kids) { const s = h('section', 'v4d__sec'); s.append(h('h3', null, label), ...kids); return s; }
  function summary(o) {
    const sum = h('p', 'v4d__sum'), bd = h('span', 'badge', o.status);
    bd.dataset.s = o.status;
    sum.append(bd, h('span', 'v4d__amt', money(o.amt)), h('span', 'v4d__date', o.date));
    return sum;
  }
  function paintEmpty() {
    const e = h('div', 'v4c-prev__empty');
    e.append(h('b', null, L.orders().length ? '没有匹配的订单' : '暂无订单'), h('span', null, '调整客户、状态或日期筛选后，这里显示所选订单的摘要'));
    pv.replaceChildren(e);
  }
  function paintOrder(o) {
    const head = h('header', 'v4c-prev__head');
    head.append(h('p', 'eyebrow', `快速预览 · ${o.chan}`), h('h3', 'v4c-prev__id', o.id), summary(o));

    const acts = h('div', 'v4c-prev__acts');
    const more = h('button', 'btn btn--primary');
    more.type = 'button';
    more.append(icon('expand'), h('span', null, '展开详情'));
    more.setAttribute('aria-haspopup', 'dialog');
    more.setAttribute('aria-label', `展开订单 ${o.id} 的详情`);
    if (!L.orderDetail) more.disabled = true;
    more.addEventListener('click', () => L.orderDetail && L.orderDetail(o.id));
    const cp = h('button', 'icon-btn');
    cp.type = 'button'; cp.append(icon('copy'));
    cp.setAttribute('aria-label', '复制订单号'); cp.dataset.tip = '复制订单号';
    cp.addEventListener('click', () => {
      const p = D && D.copyText ? D.copyText(o.id) : navigator.clipboard ? navigator.clipboard.writeText(o.id) : Promise.reject();
      p.then(() => (L.hot ? L.hot('已复制订单号', { desc: o.id }) : L.toast('已复制订单号', { desc: o.id })),
        () => L.toast('复制失败', { type: 'error', desc: '浏览器不允许访问剪贴板' }));
    });
    acts.append(more, cp);

    const body = h('div', 'v4c-prev__body');
    const dl = h('dl', 'v4d__cust');
    const c = D && D.customer ? D.customer(o) : null;
    const pairs = c
      ? [['公司', o.cust], ['联系人', c.contact], ['电话', c.phone], ['近 90 天', `${c.n} 笔 · ${money(c.sum)}`]]
      : [['公司', o.cust], ['渠道', o.chan]];
    pairs.forEach(([k, v]) => dl.append(h('dt', null, k), h('dd', k === '电话' ? 'mono' : null, v)));
    const parts = [sec2('客户', dl)];
    if (D && D.items) {
      const it = D.items(o), ul = h('ul', 'v4d__items'), shown = it.lines.slice(0, 3);
      shown.forEach((l) => {
        const li = h('li');
        li.append(h('span', null, l.name), h('span', 'mono', money(Math.round(l.unit * l.qty * 100) / 100)), h('small', null, `${l.qty} × ${money(l.unit)}`));
        ul.append(li);
      });
      const kids = [ul];
      if (it.lines.length > shown.length) kids.push(h('p', 'v4c-prev__more', `另有 ${it.lines.length - shown.length} 项商品，展开详情查看`));
      const tot = h('dl', 'v4d__tot'), row = h('div');
      row.append(h('dt', null, '实付'), h('dd', null, money(o.amt)));
      tot.append(row); kids.push(tot);
      parts.push(sec2('商品', ...kids));
    }
    if (D && D.tlList) parts.push(sec2('进度', D.tlList(o)));
    body.append(...parts);
    pv.replaceChildren(head, acts, body);
  }
  function paint(animate) {
    const o = cur ? orderOf(cur) : null;
    const k = o ? `${o.id}|${o.status}|${o.amt}|${o.cust}` : '∅';
    if (k === key) return;
    const prevId = key.split('|')[0];
    key = k;
    if (!o) { paintEmpty(); return; }
    paintOrder(o);
    if (!animate) return;
    if (prevId !== o.id) {
      pv.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: reduced() ? 100 : 180, easing: EASE_OUT });
    } else {
      const b = pv.querySelector('.v4d__sum .badge');
      if (b) b.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: reduced() ? 100 : 200, easing: EASE_OUT });
    }
  }
  function markRows() {
    rows().forEach((tr) => {
      const on = tr.dataset.row === cur;
      tr.classList.toggle('v4c-cur', on);
      tr.tabIndex = on ? 0 : -1;
      if (on) tr.setAttribute('aria-current', 'true'); else tr.removeAttribute('aria-current');
    });
  }
  function setCur(id) {
    if (id === cur) return;
    cur = id; markRows(); paint(true);
  }
  // every table render (filter, sort, page, status change, delete, undo, new order) replaces the rows
  function sync() {
    const rs = rows();
    if (!cur || !rs.some((tr) => tr.dataset.row === cur)) cur = rs.length ? rs[0].dataset.row : null;
    markRows();
    const ae = document.activeElement;
    if (rowFocus && (!ae || ae === document.body)) { const tr = rowFor(cur); if (tr) tr.focus({ preventScroll: true }); }
    paint(true);
  }
  new MutationObserver(sync).observe(tbody, { childList: true });

  document.addEventListener('focusin', (e) => {
    const t = e.target, tr = t.closest && t.closest('#rows tr[data-row]');
    rowFocus = !!tr && t === tr;
    if (tr) setCur(tr.dataset.row);
  });
  // a plain click on a row previews it while the preview is beside the table; otherwise v4b opens the drawer
  tbody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-row]');
    if (!tr) return;
    setCur(tr.dataset.row);
    if (!previewShown() || e.target.closest('.c-sel, .c-act, button, a, input, label')) return;
    const s = getSelection();
    if (s && String(s).trim()) return;
    e.stopPropagation();
    tr.focus({ preventScroll: true });
  }, true);
  tbody.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tr[data-row]');
    if (!tr || !previewShown() || e.target.closest('.c-sel, .c-act, button, a, input, label') || !L.orderDetail) return;
    const s = getSelection(); if (s) s.removeAllRanges();
    L.orderDetail(tr.dataset.row);
  });
  // the focused row: ↑↓ Home End move, Enter / Space open the drawer
  tbody.addEventListener('keydown', (e) => {
    const tr = e.target;
    if (!tr.matches || !tr.matches('tr[data-row]')) return;
    const rs = rows(), i = rs.indexOf(tr);
    let to = null;
    if (e.key === 'ArrowDown') to = rs[Math.min(i + 1, rs.length - 1)];
    else if (e.key === 'ArrowUp') to = rs[Math.max(i - 1, 0)];
    else if (e.key === 'Home') to = rs[0];
    else if (e.key === 'End') to = rs[rs.length - 1];
    else if ((e.key === 'Enter' || e.key === ' ') && L.orderDetail) { e.preventDefault(); L.orderDetail(tr.dataset.row); return; }
    else return;
    e.preventDefault();
    if (to) { to.focus(); to.scrollIntoView({ block: 'nearest' }); }
  });
  sync();

  /* =====================================================================
     7. 客户 multi-select
     ===================================================================== */
  const tbar = sec.querySelector('.tbar'), search = tbar && tbar.querySelector('.field');
  if (!tbar) return;
  const cs = h('div', 'v4c-cs'), ctl = h('div', 'v4c-cs__ctl'), ic = h('span', 'v4c-cs__ic'), chips = h('ul', 'v4c-cs__chips');
  const inp = h('input'), tail = h('span', 'v4c-cs__tail'), spin = h('span', 'spin'), clr = h('button', 'v4c-cs__clear'), chev = h('span', 'v4c-cs__chev');
  const menu = h('div', 'v4c-cs__menu'), live = h('span', 'v4c-sr');
  ic.append(icon('users')); ic.setAttribute('aria-hidden', 'true');
  chips.setAttribute('aria-label', '已选客户');
  Object.assign(inp, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: '按客户筛选' });
  inp.setAttribute('role', 'combobox');
  inp.setAttribute('aria-label', '按客户筛选订单');
  inp.setAttribute('aria-autocomplete', 'list');
  inp.setAttribute('aria-expanded', 'false');
  inp.setAttribute('aria-controls', 'v4cCustList');
  spin.hidden = true; spin.setAttribute('aria-hidden', 'true');
  clr.type = 'button'; clr.hidden = true; clr.append(icon('x'));
  clr.setAttribute('aria-label', '清除全部客户'); clr.dataset.tip = '清除全部';
  chev.append(icon('chev')); chev.setAttribute('aria-hidden', 'true');
  menu.id = 'v4cCustList';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-multiselectable', 'true');
  menu.setAttribute('aria-label', '客户');
  live.setAttribute('aria-live', 'polite');
  tail.append(spin, clr, chev);
  ctl.append(ic, chips, inp, tail);
  cs.append(ctl, live);
  if (search) search.after(cs); else tbar.prepend(cs);
  document.body.append(menu);

  const SEL = []; // { label, kw, el }
  let open = false, loaded = false, loading = false, opts = [], act = -1, token = 0, loadT = 0;

  function customers() {
    const m = new Map();
    L.orders().forEach((o) => m.set(o.cust, (m.get(o.cust) || 0) + 1));
    return [...m].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'zh-CN'));
  }
  function applyFilter() {
    const names = new Set(SEL.filter((s) => !s.kw).map((s) => s.label));
    const kws = SEL.filter((s) => s.kw).map((s) => s.label.toLowerCase());
    L.rowFilter = SEL.length ? (o) => names.has(o.cust) || kws.some((k) => o.cust.toLowerCase().includes(k)) : null;
    if (L.refilter) L.refilter(); else if (L.rerender) L.rerender({ kind: 'filter' });
  }
  function syncCtl() {
    clr.hidden = !SEL.length;
    inp.placeholder = SEL.length ? '' : '按客户筛选';
    cs.classList.toggle('has-val', !!SEL.length);
    if (open) placeMenu();
  }

  // chips: enter scale .96 → 1 (200ms), removal collapses width (130ms ≈ 0.65 ×)
  function chipFor(s) {
    const li = h('li', 'v4c-chip' + (s.kw ? ' v4c-chip--kw' : '')), t = h('span', 'v4c-chip__t', s.kw ? `含「${s.label}」` : s.label.replace(/有限公司$/, ''));
    li.title = s.kw ? `客户名包含「${s.label}」` : s.label;
    const x = h('button', 'v4c-chip__x');
    x.type = 'button'; x.append(icon('x'));
    x.setAttribute('aria-label', `移除 ${s.kw ? '关键词 ' + s.label : s.label}`);
    x.addEventListener('click', (e) => { e.stopPropagation(); remove(s); inp.focus({ preventScroll: true }); });
    li.append(t, x);
    s.el = li;
    return li;
  }
  function add(s) {
    SEL.push(s);
    const el = chipFor(s);
    chips.append(el);
    el.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }],
      { duration: reduced() ? 100 : 200, easing: EASE_OUT });
    syncCtl(); applyFilter();
    live.textContent = `已添加${s.kw ? '关键词' : '客户'} ${s.label}，共 ${SEL.length} 个筛选`;
  }
  function collapseChip(el) {
    el.classList.add('is-leaving');
    el.inert = true;
    const a = reduced()
      ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' })
      : el.animate([{ width: el.offsetWidth + 'px', opacity: 1, marginRight: '0px' },
        { width: '0px', opacity: 0, paddingLeft: '0px', borderWidth: '0px', marginRight: '-4px' }], { duration: 130, easing: IN_OUT, fill: 'forwards' });
    const done = () => { el.remove(); if (open) placeMenu(); };
    a.finished.then(done, done);
  }
  function remove(s, quiet) {
    const i = SEL.indexOf(s);
    if (i < 0) return;
    SEL.splice(i, 1);
    collapseChip(s.el);
    if (quiet) return;
    syncCtl(); applyFilter();
    if (open) request();
    live.textContent = `已移除 ${s.label}` + (SEL.length ? `，剩余 ${SEL.length} 个筛选` : '，显示全部客户');
  }
  function clearAll() {
    if (!SEL.length) return;
    [...SEL].forEach((s) => remove(s, true));
    syncCtl(); applyFilter();
    if (open) request();
    live.textContent = '已清除客户筛选';
  }

  /* ---------- menu ---------- */
  function placeMenu() {
    menu.style.width = ctl.offsetWidth + 'px';
    L.place(ctl, menu, 'bottom', 'start', 4); // collision-aware flip; sets the transform-origin
  }
  function status(text, busy) {
    const d = h('div', 'v4c-cs__status');
    d.setAttribute('role', 'presentation');
    if (busy) { const sp = h('span', 'spin'); sp.setAttribute('aria-hidden', 'true'); d.append(sp); }
    d.append(h('span', null, text));
    return d;
  }
  function highlight(name, q) {
    const t = h('span', 'v4c-opt__t'), i = q ? name.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (i < 0) { t.textContent = name; return t; }
    t.append(document.createTextNode(name.slice(0, i)), h('mark', null, name.slice(i, i + q.length)), document.createTextNode(name.slice(i + q.length)));
    return t;
  }
  function drawMenu() {
    const q = inp.value.trim();
    spin.hidden = !loading;
    menu.setAttribute('aria-busy', String(loading));
    opts = []; act = -1;
    inp.removeAttribute('aria-activedescendant');
    if (loading) { menu.replaceChildren(status(q ? '正在搜索…' : '正在加载客户…', true)); return; }
    const taken = new Set(SEL.filter((s) => !s.kw).map((s) => s.label));
    const s = q.toLowerCase();
    opts = customers().filter((c) => !taken.has(c.name) && (!s || c.name.toLowerCase().includes(s))).map((c) => ({ type: 'cust', name: c.name, n: c.n }));
    if (!opts.length && q && !SEL.some((x) => x.kw && x.label === q)) opts.push({ type: 'new', name: q });
    const kids = opts.map((o, i) => {
      const el = h('div', 'v4c-opt' + (o.type === 'new' ? ' v4c-opt--new' : ''));
      el.id = 'v4cOpt' + i; el.dataset.i = i;
      el.setAttribute('role', 'option'); el.setAttribute('aria-selected', 'false');
      if (o.type === 'new') {
        const pi = h('span', 'v4c-opt__ic'); pi.append(icon('plus'));
        el.append(pi, h('span', 'v4c-opt__t', `创建「${o.name}」`), h('small', null, '按关键词筛选'));
      } else el.append(highlight(o.name, q), h('span', 'n', `${o.n} 笔`));
      return el;
    });
    if (!kids.length) kids.push(status(q ? `已在筛选「${q}」` : '已选择全部客户'));
    menu.replaceChildren(...kids);
    setActive(opts.length ? 0 : -1);
    live.textContent = opts.length && opts[0].type === 'new' ? `没有匹配的客户，按 Enter 创建「${q}」` : `${opts.length} 个客户可选`;
  }
  function setActive(i) {
    act = i;
    $$('.v4c-opt', menu).forEach((el) => { if (+el.dataset.i === i) el.dataset.active = ''; else delete el.dataset.active; });
    const el = i > -1 ? $('#v4cOpt' + i, menu) : null;
    if (el) { inp.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
    else inp.removeAttribute('aria-activedescendant');
  }
  // async feel: the first load and every search wait 300ms behind a spinner; stale answers are dropped
  function request() {
    const my = ++token;
    clearTimeout(loadT);
    if (loaded && !inp.value.trim()) { loading = false; drawMenu(); return; }
    loading = true; drawMenu();
    loadT = setTimeout(() => {
      if (my !== token || !open) return;
      loaded = true; loading = false; drawMenu(); placeMenu();
    }, 300);
  }
  function openMenu() {
    if (open) return;
    open = true;
    cs.classList.add('is-open');
    inp.setAttribute('aria-expanded', 'true');
    request(); placeMenu();
    menu.classList.add('is-open');
  }
  function closeMenu() {
    if (!open) return;
    open = false; token++; clearTimeout(loadT); loading = false;
    spin.hidden = true;
    cs.classList.remove('is-open');
    inp.setAttribute('aria-expanded', 'false');
    inp.removeAttribute('aria-activedescendant');
    menu.classList.remove('is-open');
  }
  function choose(i) {
    const o = opts[i];
    if (!o) return;
    add({ label: o.name, kw: o.type === 'new' });
    inp.value = '';
    request();
  }

  ctl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button !== 0) return;
    if (e.target !== inp) e.preventDefault();
    inp.focus({ preventScroll: true });
    open ? closeMenu() : openMenu();
  });
  clr.addEventListener('click', (e) => { e.stopPropagation(); clearAll(); inp.focus({ preventScroll: true }); });
  inp.addEventListener('input', () => { if (!open) openMenu(); else request(); });
  inp.addEventListener('keydown', (e) => {
    const n = opts.length;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!open) { openMenu(); return; }
        if (n) setActive(((act < 0 ? (e.key === 'ArrowDown' ? -1 : 0) : act) + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
        return;
      case 'Enter':
        if (!open) return;
        e.preventDefault();
        if (!loading && act > -1) choose(act);
        return;
      case 'Escape':
        if (open) { e.preventDefault(); e.stopPropagation(); closeMenu(); }
        else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; }
        return;
      case 'Backspace':
        if (!inp.value && SEL.length) { e.preventDefault(); remove(SEL[SEL.length - 1]); }
        return;
      case 'Tab':
        closeMenu();
    }
  });
  menu.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus in the input
  menu.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.v4c-opt');
    if (el && +el.dataset.i !== act && e.pointerType === 'mouse') setActive(+el.dataset.i);
  });
  menu.addEventListener('click', (e) => {
    const el = e.target.closest('.v4c-opt');
    if (!el) return;
    choose(+el.dataset.i);
    inp.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', (e) => { if (open && !cs.contains(e.target) && !menu.contains(e.target)) closeMenu(); }, true);
  cs.addEventListener('focusout', (e) => { if (open && !cs.contains(e.relatedTarget) && !menu.contains(e.relatedTarget)) closeMenu(); });
  addEventListener('resize', () => { if (open) placeMenu(); });
  addEventListener('scroll', (e) => { if (open && e.target !== menu) placeMenu(); }, { passive: true, capture: true });

  L.custFilter = { add: (name) => { if (!SEL.some((s) => !s.kw && s.label === name)) add({ label: name, kw: false }); }, clear: clearAll };
})();
