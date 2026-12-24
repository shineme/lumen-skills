/* Lumen v4 — phase A (SPEC_V4.md 1–3). Vanilla JS, loaded last; uses window.Lumen (place, toast, flow…).
   1 Radix DropdownMenu on every order row (⋯): roving focus, typeahead (letters + 拼音首字母), submenu with a
     safe-triangle grace area, collision-aware via Lumen.place (flip/shift), real actions.
   2 Radix Tabs (automatic activation, sliding underline) + Accordion (single, collapsible) in 设置.
   3 Headless UI Switch + Listbox (aria-activedescendant, typeahead) in 设置 › 通用 / 通知. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, h, svgEl, place, money, toast } = L;
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => RM.matches;
  const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
  const root = document.documentElement;
  // tiny confirmations; phase B swaps this for the top-center hot-toast pill (Lumen.hot)
  const tiny = (title, desc) => (L.hot ? L.hot(title, { desc }) : toast(title, { type: 'success', desc }));

  const IC = {
    eye: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="2"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>',
    tag: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.5 2.5h5l6 6-5 5-6-6z"/><circle cx="5.5" cy="5.5" r="1" fill="currentColor" stroke="none"/></svg>',
    trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11M6.5 4.5V3h3v1.5M4 4.5l.7 8.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.6"/></svg>',
    chev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 4 4 4-4 4"/></svg>',
    check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>',
  };
  const icon = (k, cls) => { const s = svgEl(IC[k]); s.setAttribute('aria-hidden', 'true'); if (cls) s.classList.add(cls); return s; };

  /* ---------- shared: floating layers ---------- */
  // open: place (which also reads layout, committing the closed style), then add is-open in the same frame so the
  // 160ms transition runs from scale(.96)/0 and the layer is focusable at once. Keyboard-opened layers skip it.
  function showLayer(el, anchor, side, align, gap, instant) {
    el._on = true;
    el.classList.toggle('is-instant', !!instant || reduced());
    place(anchor, el, side, align, gap);
    el.classList.add('is-open');
  }
  function hideLayer(el, instant) {
    el._on = false;
    if (instant) el.classList.add('is-instant');
    else el.classList.remove('is-instant');
    el.classList.remove('is-open');
  }
  let layer = null; // the one open layer's closer: menu or listbox
  const closeOthers = (mine) => { if (layer && layer !== mine) layer(false); };

  // typeahead: Radix/Headless behaviour — buffer clears after 600ms; repeating one key cycles the matches;
  // each item matches by its label or its 拼音首字母 (data-py)
  function typeahead() {
    let buf = '', t = 0;
    return (items, key, cur) => {
      clearTimeout(t); t = setTimeout(() => (buf = ''), 600);
      buf += key.toLowerCase();
      const same = [...buf].every((c) => c === buf[0]), q = same ? buf[0] : buf;
      const i0 = items.indexOf(cur), start = same || buf.length === 1 ? i0 + 1 : Math.max(i0, 0);
      const order = [...items.slice(start), ...items.slice(0, start)];
      return order.find((it) => (it.dataset.label || '').toLowerCase().startsWith(q) || (it.dataset.py || '').startsWith(q)) || null;
    };
  }
  const isChar = (e) => e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;

  /* =====================================================================
     1. DropdownMenu on order rows
     ===================================================================== */
  const tbody = L.tbody;
  const menu = h('div', 'v4-pop v4m'), sub = h('div', 'v4-pop v4m v4m--sub');
  menu.id = 'rowMenu'; sub.id = 'rowMenuSub';
  [menu, sub].forEach((m) => { m.setAttribute('role', 'menu'); m.setAttribute('aria-orientation', 'vertical'); m.tabIndex = -1; });
  const head = h('p', 'v4m__label'); head.setAttribute('aria-hidden', 'true');
  function item(parent, o) {
    const b = h('button', 'v4m__it' + (o.danger ? ' v4m__it--danger' : ''));
    b.type = 'button'; b.tabIndex = -1; b.setAttribute('role', o.role || 'menuitem');
    b.dataset.k = o.k; b.dataset.label = o.label; b.dataset.py = o.py;
    if (o.ic) b.append(icon(o.ic));
    if (o.role === 'menuitemradio') { b.append(icon('check', 'v4m__ck')); const bd = h('span', 'badge', o.label); bd.dataset.s = o.label; b.append(bd); }
    else b.append(h('span', null, o.label));
    if (o.sub) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', sub.id); b.append(icon('chev', 'v4m__chev')); }
    parent.append(b); return b;
  }
  menu.append(head);
  item(menu, { k: 'view', label: '查看详情', py: 'ckxq', ic: 'eye' });
  item(menu, { k: 'copy', label: '复制订单号', py: 'fzddh', ic: 'copy' });
  const subTrg = item(menu, { k: 'mark', label: '标记为', py: 'bjw', ic: 'tag', sub: true });
  const sep = h('div', 'v4m__sep'); sep.setAttribute('role', 'separator'); menu.append(sep);
  item(menu, { k: 'del', label: '删除', py: 'sc', ic: 'trash', danger: true });
  [['已发货', 'yfh'], ['已完成', 'ywc'], ['已退款', 'ytk']].forEach(([s, py]) => item(sub, { k: 'mark', label: s, py, role: 'menuitemradio' }));
  sub.setAttribute('aria-label', '标记为');
  document.body.append(menu, sub);

  let M = null, subOpen = false, grace = null, graceT = 0;
  const its = (m) => $$('.v4m__it', m);
  const triggerFor = (id) => tbody.querySelector(`[data-rowmenu="${CSS.escape(id)}"]`);
  const orderOf = (id) => L.orders().find((o) => o.id === id);

  function openMenu(btn, how) {
    closeOthers(closeMenu);
    if (M) closeMenu(false, true);
    if (L.hideTip) L.hideTip();
    const o = orderOf(btn.dataset.rowmenu);
    if (!o) return;
    M = { id: o.id, trigger: btn };
    layer = closeMenu;
    head.textContent = o.id;
    menu.setAttribute('aria-label', `订单 ${o.id} 的操作`);
    its(sub).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.label === o.status)));
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-controls', menu.id);
    showLayer(menu, btn, 'bottom', 'end', 4, how !== 'pointer');
    const list = its(menu);
    if (how === 'first') list[0].focus({ preventScroll: true });
    else if (how === 'last') list[list.length - 1].focus({ preventScroll: true });
    else menu.focus({ preventScroll: true });
    document.addEventListener('pointermove', onMove);
  }
  function closeMenu(refocus = true, instant) {
    if (!M) return;
    const { id, trigger } = M;
    closeSub(false, instant);
    hideLayer(menu, instant);
    if (trigger.isConnected) trigger.setAttribute('aria-expanded', 'false');
    M = null; if (layer === closeMenu) layer = null;
    document.removeEventListener('pointermove', onMove);
    if (refocus) { const t = triggerFor(id); (t || $('#q')).focus({ preventScroll: true }); }
  }
  function placeSub() {
    place(subTrg, sub, 'right', 'start', 2);
    // line the first item up with the trigger (the list's 4px padding + 1px border)
    const top = parseFloat(sub.style.top) - 5;
    sub.style.top = Math.max(8, Math.min(top, innerHeight - sub.offsetHeight - 8)) + 'px';
  }
  function openSub(focusFirst) {
    if (!M) return;
    if (!subOpen) {
      subOpen = true;
      subTrg.setAttribute('aria-expanded', 'true'); subTrg.dataset.open = '';
      sub._on = true;
      sub.classList.toggle('is-instant', !!focusFirst || reduced());
      placeSub();
      sub.classList.add('is-open');
    }
    if (focusFirst) its(sub)[0].focus({ preventScroll: true });
  }
  function closeSub(focusTrg, instant) {
    grace = null; clearTimeout(graceT);
    if (!subOpen) return;
    subOpen = false;
    subTrg.setAttribute('aria-expanded', 'false'); delete subTrg.dataset.open;
    hideLayer(sub, instant);
    if (focusTrg) subTrg.focus({ preventScroll: true });
  }

  // safe triangle: leaving the sub-trigger toward the submenu keeps it open while the pointer stays inside the
  // polygon (exit point → the submenu's near and far edges) — diagonal moves over 复制订单号 / 删除 don't close it
  const inPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  subTrg.addEventListener('pointerleave', (e) => {
    if (!subOpen || e.pointerType !== 'mouse') return;
    const r = sub.getBoundingClientRect(), right = sub.dataset.side !== 'left';
    const near = right ? r.left : r.right, far = right ? r.right : r.left, x = e.clientX + (right ? -5 : 5);
    grace = [[x, e.clientY], [near, r.top], [far, r.top], [far, r.bottom], [near, r.bottom]];
    clearTimeout(graceT);
    graceT = setTimeout(() => { grace = null; if (subOpen && !sub.matches(':hover') && !subTrg.matches(':hover')) closeSub(false); }, 300);
  });
  function onMove(e) {
    if (!M || e.pointerType !== 'mouse') return;
    if (grace) {
      if (!sub.contains(e.target) && inPoly(e.clientX, e.clientY, grace)) return;
      grace = null; clearTimeout(graceT);
    }
    const it = e.target.closest && e.target.closest('.v4m__it');
    if (!it) return;
    if (menu.contains(it)) {
      if (it === subTrg) openSub(false);
      else if (subOpen) closeSub(false);
    }
    if (document.activeElement !== it) it.focus({ preventScroll: true });
  }
  menu.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !subOpen && menu.contains(document.activeElement)) menu.focus({ preventScroll: true }); });
  sub.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && subOpen) sub.focus({ preventScroll: true }); });

  const taMenu = typeahead();
  function menuKeys(e) {
    const m = e.currentTarget, list = its(m), cur = document.activeElement, i = list.indexOf(cur);
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); const n = list.length; list[i < 0 ? (k === 'ArrowDown' ? 0 : n - 1) : (i + (k === 'ArrowDown' ? 1 : -1) + n) % n].focus({ preventScroll: true }); }
    else if (k === 'Home' || k === 'End') { e.preventDefault(); list[k === 'Home' ? 0 : list.length - 1].focus({ preventScroll: true }); }
    else if (k === 'ArrowRight' && m === menu && cur === subTrg) { e.preventDefault(); openSub(true); }
    else if (k === 'ArrowLeft' && m === sub) { e.preventDefault(); closeSub(true); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
    else if (k === 'Tab') { e.preventDefault(); closeMenu(true); }
    else if (isChar(e)) { const hit = taMenu(list, k, cur); if (hit) { e.preventDefault(); hit.focus({ preventScroll: true }); if (m === menu && subOpen && hit !== subTrg) closeSub(false); } }
  }
  menu.addEventListener('keydown', menuKeys);
  sub.addEventListener('keydown', menuKeys);

  // trigger: click (pointer, or Enter/Space → detail 0) and ↓/↑
  tbody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rowmenu]');
    if (!b) return;
    if (M && M.trigger === b) closeMenu(true);
    else openMenu(b, e.detail === 0 ? 'first' : 'pointer');
  });
  tbody.addEventListener('keydown', (e) => {
    const b = e.target.closest && e.target.closest('[data-rowmenu]');
    if (!b || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    openMenu(b, e.key === 'ArrowDown' ? 'first' : 'last');
  });
  document.addEventListener('pointerdown', (e) => {
    if (!M) return;
    const t = e.target;
    if (menu.contains(t) || sub.contains(t) || (M.trigger.isConnected && M.trigger.contains(t))) return;
    closeMenu(false);
  }, true);
  function reposition() {
    if (!M) return;
    if (!M.trigger.isConnected) { const t = triggerFor(M.id); if (!t) return closeMenu(false, true); M.trigger = t; t.setAttribute('aria-expanded', 'true'); }
    place(M.trigger, menu, 'bottom', 'end', 4);
    if (subOpen) placeSub();
  }
  addEventListener('resize', reposition);
  addEventListener('scroll', reposition, { passive: true, capture: true });

  // actions
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('.v4m__it');
    if (!b || !M) return;
    if (b === subTrg) { subOpen && e.detail !== 0 ? null : openSub(e.detail === 0); return; }
    run(b.dataset.k);
  });
  sub.addEventListener('click', (e) => { const b = e.target.closest('.v4m__it'); if (b && M) mark(M.id, b.dataset.label, true); });

  function run(k) {
    const o = orderOf(M.id);
    if (!o) return closeMenu(false);
    if (k === 'view') {
      closeMenu(true);
      // phase B opens the Vaul sheet through Lumen.orderDetail; until then the details arrive as a toast
      if (L.orderDetail) L.orderDetail(o.id);
      else toast(`订单 ${o.id}`, { desc: `${o.cust} · ${money(o.amt)} · ${o.status} · ${o.date} · ${o.chan}` });
    } else if (k === 'copy') {
      closeMenu(true);
      copyText(o.id).then(() => tiny('已复制订单号', o.id), () => toast('复制失败', { type: 'error', desc: '请手动选择订单号复制' }));
    } else if (k === 'del') {
      const rows = $$('[data-rowmenu]', tbody), i = rows.findIndex((r) => r.dataset.rowmenu === o.id);
      closeMenu(false, true);
      L.deleteRows([o.id]); // existing undo toast (撤销)
      const next = $$('[data-rowmenu]', tbody);
      (next[i] || next[next.length - 1] || $('#q')).focus({ preventScroll: true });
    }
  }
  function copyText(s) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s);
    return new Promise((res, rej) => {
      const ta = h('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;left:0;top:0';
      document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); ok ? res() : rej();
    });
  }
  function mark(id, status, fromMenu) {
    const o = orderOf(id);
    if (!o) return;
    if (o.status === status) { if (fromMenu) closeMenu(true); return; }
    const old = o.status;
    o.status = status;
    L.rerender({ kind: 'filter' }); // a status filter may now hide the row: it leaves like any filtered row
    rollBadge(id, old, L.STATUSES.indexOf(status) >= L.STATUSES.indexOf(old) ? 1 : -1);
    if (fromMenu) closeMenu(true, true);
    toast(`订单 ${id} 已标记为${status}`, {
      desc: `${o.cust} · 原状态 ${old}`,
      action: { label: '撤销', onClick: () => mark(id, old, false) },
    });
  }
  // badge roll (number-flow feel): old status leaves upward, new one rolls in from below; exit = 0.65 × enter
  function rollBadge(id, old, dir) {
    const tr = tbody.querySelector(`tr[data-row="${CSS.escape(id)}"]`), b = tr && tr.querySelector('.badge');
    if (!b) return;
    if (reduced()) { b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); return; }
    const td = b.parentNode, g = h('span', 'badge v4-ghost', old);
    g.dataset.s = old; g.setAttribute('aria-hidden', 'true');
    td.classList.add('v4-roll');
    g.style.left = b.offsetLeft + 'px'; g.style.top = b.offsetTop + 'px';
    td.append(g);
    const y = 8 * dir;
    g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-y}px)` }], { duration: 130, easing: EASE_OUT, fill: 'forwards' })
      .finished.then(() => g.remove(), () => g.remove());
    b.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE_OUT, fill: 'backwards' });
  }
  L.markOrder = (id, status) => mark(id, status, false);

  /* =====================================================================
     2a. Tabs (automatic activation, underline follows ←→)
     ===================================================================== */
  const tabs = $$('.v4-tab'), tabInd = $('.v4-tabs__ind');
  function moveTabInd(t, instant) {
    if (!tabInd || !t) return;
    if (instant) tabInd.style.transition = 'none';
    tabInd.style.transform = `translateX(${t.offsetLeft}px) scaleX(${t.offsetWidth / 100})`;
    if (instant) { void tabInd.offsetWidth; tabInd.style.transition = ''; }
  }
  function selectTab(t, focus) {
    const was = tabs.find((x) => x.getAttribute('aria-selected') === 'true');
    tabs.forEach((x) => {
      const on = x === t, p = document.getElementById(x.getAttribute('aria-controls'));
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      p.hidden = !on;
    });
    if (focus) t.focus({ preventScroll: true });
    if (was === t) return;
    closeOthers(null);
    moveTabInd(t);
    const p = document.getElementById(t.getAttribute('aria-controls'));
    if (p.getAnimations) p.getAnimations().forEach((a) => a.cancel());
    p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? 100 : 150, easing: EASE_OUT });
  }
  tabs.forEach((t) => t.addEventListener('click', () => selectTab(t)));
  const tablist = $('.v4-tabs');
  if (tablist) tablist.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = tabs.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault(); selectTab(tabs[j], true);
  });
  const curTab = () => tabs.find((x) => x.getAttribute('aria-selected') === 'true');
  moveTabInd(curTab(), true);
  addEventListener('resize', () => moveTabInd(curTab(), true));
  if (document.fonts) document.fonts.ready.then(() => moveTabInd(curTab(), true));
  L.settingsTab = (name) => { const t = $('#tab-' + name); if (t) selectTab(t); };

  /* =====================================================================
     2b. Accordion (常见问题): single, collapsible; ↑↓ Home End between headers
     ===================================================================== */
  const accTrgs = $$('#faq .v4-acc__trg');
  function setAcc(t, open) {
    t.setAttribute('aria-expanded', String(open));
    const p = document.getElementById(t.getAttribute('aria-controls'));
    p.classList.toggle('is-open', open); p.inert = !open;
  }
  accTrgs.forEach((t) => t.addEventListener('click', () => {
    const open = t.getAttribute('aria-expanded') !== 'true';
    accTrgs.forEach((x) => { if (x !== t && x.getAttribute('aria-expanded') === 'true') setAcc(x, false); });
    setAcc(t, open);
  }));
  const faq = $('#faq');
  if (faq) faq.addEventListener('keydown', (e) => {
    const i = accTrgs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = accTrgs.length;
    const j = e.key === 'ArrowDown' ? (i + 1) % n : e.key === 'ArrowUp' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault(); accTrgs[j].focus();
  });

  /* =====================================================================
     3a. Switches
     ===================================================================== */
  const SW = {
    compact(on) {
      root.classList.toggle('v4-compact', on);
      const box = L.tbl.closest('.tablebox');
      // preventing a jarring change: the table settles in with a short fade instead of snapping
      if (box) box.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: reduced() ? 100 : 200, easing: EASE_OUT });
      tiny('已保存设置', on ? '紧凑模式已开启，订单行高 36px' : '紧凑模式已关闭，订单行高 44px');
    },
    mail(on) { tiny('已保存设置', on ? '邮件通知已开启 · linxia@lumen.cn' : '邮件通知已关闭'); },
    weekly(on) {
      const b = $('#lbSend'), row = $('#rowSend');
      b.disabled = !on; row.classList.toggle('is-off', !on);
      sendDesc();
      tiny('已保存设置', on ? '每周报告已恢复' : '每周报告已暂停');
    },
  };
  $$('.v4-sw').forEach((sw) => {
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      SW[sw.dataset.sw](on);
    });
    const lab = document.getElementById(sw.getAttribute('aria-labelledby'));
    if (lab) { lab.dataset.swLabel = ''; lab.addEventListener('click', () => { sw.click(); sw.focus({ preventScroll: true }); }); }
  });

  /* =====================================================================
     3b. Listbox (时区 / 语言 / 报告发送时间)
     ===================================================================== */
  const BASE = Date.UTC(2025, 5, 18, 6, 30); // 2025-06-18 14:30 北京时间
  const p2 = (n) => String(n).padStart(2, '0');
  const utc = (off) => `UTC${off < 0 ? '−' : '+'}${p2(Math.abs(off))}:00`;
  const SEND_NEXT = { mon9: '6 月 23 日 周一 09:00', mon18: '6 月 23 日 周一 18:00', fri17: '6 月 20 日 周五 17:00', sun20: '6 月 22 日 周日 20:00' };
  function sendDesc() {
    const on = $('[data-sw="weekly"]').getAttribute('aria-checked') === 'true';
    $('#lbSendD').textContent = on ? `下一份：${SEND_NEXT[LB.send.val]}` : '已暂停，打开「每周报告」后恢复';
  }
  const LB = {
    lang: {
      val: 'zh-CN',
      opts: [
        { v: 'zh-CN', l: '简体中文', py: 'jtzw' }, { v: 'zh-TW', l: '繁體中文', py: 'ftzw' },
        { v: 'en-US', l: 'English', py: 'english' }, { v: 'ja-JP', l: '日本語', py: 'rby' },
      ],
      btnText: (o) => o.l,
      on(o) {
        $('#langEg').textContent = new Intl.DateTimeFormat(o.v, { dateStyle: 'full', timeZone: 'Asia/Shanghai' }).format(BASE);
        tiny('已保存设置', `界面语言：${o.l}，下次登录生效`);
      },
    },
    tz: {
      val: 'Asia/Shanghai',
      opts: [
        { v: 'Asia/Shanghai', l: '上海', py: 'sh', off: 8 }, { v: 'Asia/Hong_Kong', l: '香港', py: 'xg', off: 8 },
        { v: 'Asia/Taipei', l: '台北', py: 'tb', off: 8 }, { v: 'Asia/Singapore', l: '新加坡', py: 'xjp', off: 8 },
        { v: 'Asia/Tokyo', l: '东京', py: 'dj', off: 9 }, { v: 'Australia/Sydney', l: '悉尼', py: 'xn', off: 10 },
        { v: 'Europe/Berlin', l: '柏林', py: 'bl', off: 2 }, { v: 'Europe/London', l: '伦敦', py: 'ld', off: 1 },
        { v: 'America/New_York', l: '纽约', py: 'ny', off: -4 }, { v: 'America/Los_Angeles', l: '洛杉矶', py: 'lsj', off: -7 },
      ],
      hint: (o) => utc(o.off),
      btnText: (o) => `(${utc(o.off)}) ${o.l}`,
      on(o) {
        const d = new Date(BASE + o.off * 3600e3);
        $('#tzEg').textContent = `${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
        tiny('已保存设置', `时区：${o.l}（${utc(o.off)}）`);
      },
    },
    send: {
      val: 'mon9',
      opts: [
        { v: 'mon9', l: '每周一 09:00', py: 'mzy' }, { v: 'mon18', l: '每周一 18:00', py: 'mzy' },
        { v: 'fri17', l: '每周五 17:00', py: 'mzw' }, { v: 'sun20', l: '每周日 20:00', py: 'mzr' },
      ],
      btnText: (o) => o.l,
      on(o) { sendDesc(); tiny('已保存设置', `每周报告改为${o.l.slice(1)}发送`); },
    },
  };
  let LBo = null; // { lb, active }
  const taList = typeahead();
  const opts = (list) => $$('.v4-opt', list);
  Object.entries(LB).forEach(([key, lb]) => {
    const btn = document.querySelector(`[data-lb="${key}"]`);
    if (!btn) return;
    const labId = btn.getAttribute('aria-labelledby').split(' ')[0];
    const list = h('ul', 'v4-pop v4-lbl');
    list.id = btn.getAttribute('aria-controls'); list.tabIndex = -1;
    list.setAttribute('role', 'listbox'); list.setAttribute('aria-labelledby', labId);
    lb.opts.forEach((o, i) => {
      const li = h('li', 'v4-opt');
      li.id = `${list.id}-${i}`; li.setAttribute('role', 'option');
      li.dataset.v = o.v; li.dataset.label = o.l; li.dataset.py = o.py;
      li.append(icon('check'), h('span', null, o.l));
      if (lb.hint) li.append(h('span', 'v4-opt__hint', lb.hint(o)));
      list.append(li);
    });
    document.body.append(list);
    Object.assign(lb, { btn, list });
    paintSel(lb);
    btn.addEventListener('click', (e) => (LBo && LBo.lb === lb ? closeLb(true) : openLb(lb, e.detail === 0)));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault(); openLb(lb, true, e.key === 'ArrowUp' ? 'last' : null);
    });
    list.addEventListener('keydown', lbKeys);
    list.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const li = e.target.closest('.v4-opt'); if (li) setActive(opts(list).indexOf(li), false); });
    list.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && LBo) setActive(-1, false); });
    list.addEventListener('click', (e) => { const li = e.target.closest('.v4-opt'); if (li) choose(opts(list).indexOf(li)); });
  });
  function paintSel(lb) {
    opts(lb.list).forEach((li) => li.setAttribute('aria-selected', String(li.dataset.v === lb.val)));
    const o = lb.opts.find((x) => x.v === lb.val);
    lb.btn.querySelector('.v4-lb__val').textContent = lb.btnText(o);
  }
  function setActive(i, scroll = true) {
    if (!LBo) return;
    const all = opts(LBo.lb.list);
    LBo.active = i;
    all.forEach((li, k) => (k === i ? (li.dataset.active = '') : delete li.dataset.active));
    if (i < 0) { LBo.lb.list.removeAttribute('aria-activedescendant'); return; }
    LBo.lb.list.setAttribute('aria-activedescendant', all[i].id);
    if (scroll) all[i].scrollIntoView({ block: 'nearest' });
  }
  function openLb(lb, byKey, where) {
    if (lb.btn.disabled) return;
    closeOthers(closeLb);
    if (LBo) closeLb(false, true);
    if (L.hideTip) L.hideTip();
    LBo = { lb, active: -1 }; layer = closeLb;
    lb.btn.setAttribute('aria-expanded', 'true');
    lb.list.style.minWidth = lb.btn.offsetWidth + 'px';
    showLayer(lb.list, lb.btn, 'bottom', 'start', 4, byKey);
    lb.list.focus({ preventScroll: true });
    const all = opts(lb.list), sel = all.findIndex((li) => li.dataset.v === lb.val);
    setActive(where === 'last' && sel < 0 ? all.length - 1 : Math.max(sel, 0));
  }
  function closeLb(refocus = true, instant) {
    if (!LBo) return;
    const { lb } = LBo;
    LBo = null; if (layer === closeLb) layer = null;
    lb.btn.setAttribute('aria-expanded', 'false');
    lb.list.removeAttribute('aria-activedescendant');
    hideLayer(lb.list, instant);
    if (refocus) lb.btn.focus({ preventScroll: true });
  }
  function choose(i) {
    if (!LBo || i < 0) return;
    const lb = LBo.lb, o = lb.opts[i], changed = o.v !== lb.val;
    lb.val = o.v; paintSel(lb);
    closeLb(true);
    if (changed) lb.on(o);
  }
  function lbKeys(e) {
    if (!LBo) return;
    const all = opts(LBo.lb.list), n = all.length, i = LBo.active, k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); setActive(i < 0 ? 0 : Math.min(i + 1, n - 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); setActive(i < 0 ? n - 1 : Math.max(i - 1, 0)); }
    else if (k === 'Home' || k === 'PageUp') { e.preventDefault(); setActive(0); }
    else if (k === 'End' || k === 'PageDown') { e.preventDefault(); setActive(n - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(i); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLb(true); }
    else if (k === 'Tab') { e.preventDefault(); closeLb(true); }
    else if (isChar(e)) { const hit = taList(all, k, all[i]); if (hit) { e.preventDefault(); setActive(all.indexOf(hit)); } }
  }
  document.addEventListener('pointerdown', (e) => {
    if (!LBo) return;
    if (LBo.lb.list.contains(e.target) || LBo.lb.btn.contains(e.target)) return;
    closeLb(false);
  }, true);
  const repoLb = () => { if (LBo) place(LBo.lb.btn, LBo.lb.list, 'bottom', 'start', 4); };
  addEventListener('resize', repoLb);
  addEventListener('scroll', repoLb, { passive: true, capture: true });

  /* ---------- 安全: 二次验证 opens the existing input-otp dialog ---------- */
  const otpBtn = $('#setOtp');
  if (otpBtn) {
    otpBtn.addEventListener('click', () => L.RUN.otp());
    // the OTP flow announces success with a sonner toast; mirror it on the row
    const TL = $('#toasts');
    if (TL && window.MutationObserver) new MutationObserver(() => {
      if (otpBtn.classList.contains('is-done') || !/二次验证已开启/.test(TL.textContent)) return;
      otpBtn.classList.add('is-done'); otpBtn.textContent = '已开启'; otpBtn.disabled = true;
      otpBtn.closest('.v4-row').querySelector('.v4-row__d').textContent = '已开启 · 登录新设备时需要输入 6 位验证码';
    }).observe(TL, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- 设置 reveals once on scroll, like the other below-fold sections (MOTION A) ---------- */
  const sec = $('#settings');
  if (sec && !reduced() && window.IntersectionObserver && sec.getBoundingClientRect().top > innerHeight) {
    sec.classList.add('m-wait');
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io.disconnect(); sec.classList.remove('m-wait');
      sec.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE_OUT, fill: 'backwards' });
      moveTabInd(curTab(), true);
    }), { rootMargin: '0px 0px -80px 0px' });
    io.observe(sec);
    addEventListener('beforeprint', () => sec.classList.remove('m-wait'));
  }
})();
