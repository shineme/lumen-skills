/* Lumen v4 — phase B (SPEC_V4.md 4–5). Vanilla JS, loaded after v4a.js; uses window.Lumen.
   4 Vaul drawer: Lumen.orderDetail(id) — 查看详情 in the row menu, or a click on an order row — opens a bottom
     sheet (≤760px, snap points 50% / 92%) or a right sheet. The page behind scales to .96 with rounded top
     corners and dims; drag to dismiss (velocity > 0.4px/ms or past 30%), rubber-band the wrong way.
   5 react-hot-toast: Lumen.hot(title, { desc, type }) and Lumen.hot.promise(p, msgs), a top-center pill.

   Which toast to use:
   - Lumen.hot (top-center pill, 2s, max 3): tiny confirmations of something that already happened and needs
     nothing more — 已复制订单号, 已复制链接, 已保存设置.
   - Lumen.toast (sonner, bottom-right, 4s): anything important or undoable — deletions and status changes
     with 撤销, uploads, exports, 2FA, errors that need reading. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, h, svgEl, money, toast } = L;
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const MOBILE = L.MOBILE || matchMedia('(max-width: 760px)');
  const reduced = () => RM.matches;
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ENTER = 400, EXIT = 260; // drawer: 400ms enter, 260ms exit (≈ 0.65 ×)

  /* =====================================================================
     5. hot toast
     ===================================================================== */
  const hostH = h('section', 'v4h'), listH = h('ol');
  hostH.setAttribute('aria-label', '提示');
  listH.setAttribute('aria-live', 'polite');
  listH.setAttribute('aria-relevant', 'additions text');
  hostH.append(listH);
  document.body.append(hostH);
  const HOTS = [], GAP = 8, MAXH = 3, HOT_IN = 380, HOT_OUT = 250;
  const HOT_IC = {
    success: '<svg viewBox="0 0 20 20" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="10" stroke="none"/><path d="m5.8 10.3 2.8 2.8 5.6-6"/></svg>',
    error: '<svg viewBox="0 0 20 20" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="10" stroke="none"/><path d="m7 7 6 6M13 7l-6 6"/></svg>',
  };
  let hotPaused = false;
  function hotPaint(t) {
    const ic = h('span', 'v4h__ic');
    ic.dataset.t = t.type; ic.setAttribute('aria-hidden', 'true');
    ic.append(t.type === 'loading' ? h('span', 'spin') : svgEl(HOT_IC[t.type] || HOT_IC.success));
    const kids = [ic, h('b', null, t.title)];
    if (t.desc) kids.push(h('span', /^[A-Z]{2}-|^https?:/.test(t.desc) ? 'v4h__d' : null, t.desc));
    t.pill.replaceChildren(...kids);
    t.li.setAttribute('role', t.type === 'error' ? 'alert' : 'status');
  }
  function hotLayout() {
    let y = 0;
    HOTS.forEach((t) => {
      if (t.gone) return;
      t.h = t.li.offsetHeight;
      t.li.style.setProperty('--y', y + 'px');
      y += t.h + GAP;
    });
  }
  function hotArm(t) {
    clearTimeout(t.timer); t.timer = 0;
    if (t.gone || t.dur === Infinity || hotPaused || document.hidden) return;
    t.started = Date.now();
    t.timer = setTimeout(() => hotDismiss(t), Math.max(t.left, 400));
  }
  function hotPause() { hotPaused = true; HOTS.forEach((t) => { if (t.timer) { clearTimeout(t.timer); t.timer = 0; t.left -= Date.now() - t.started; } }); }
  function hotResume() { hotPaused = false; HOTS.forEach(hotArm); }
  function hotDismiss(t) {
    if (t.gone) return;
    t.gone = true; clearTimeout(t.timer);
    HOTS.splice(HOTS.indexOf(t), 1);
    t.li.classList.add('is-gone');
    const p = t.pill, cs = getComputedStyle(p), from = { opacity: cs.opacity, transform: cs.transform === 'none' ? 'none' : cs.transform };
    p.getAnimations().forEach((a) => a.cancel());
    const a = reduced()
      ? p.animate([{ opacity: from.opacity }, { opacity: 0 }], { duration: 100, fill: 'forwards' })
      : p.animate([from, { opacity: 0, transform: 'translateY(-150%) scale(.6)' }], { duration: HOT_OUT, easing: 'cubic-bezier(.06,.71,.55,1)', fill: 'forwards' });
    a.finished.then(() => t.li.remove(), () => t.li.remove());
    hotLayout();
    if (!HOTS.length) hotPaused = false;
  }
  function hot(title, o = {}) {
    const t = { title, desc: o.desc, type: o.type || 'success' };
    t.dur = o.duration != null ? o.duration : t.type === 'loading' ? Infinity : 2000;
    t.left = t.dur;
    t.li = h('li', 'v4h__it'); t.pill = h('div', 'v4h__pill');
    t.li.append(t.pill);
    hotPaint(t);
    t.pill.addEventListener('pointerenter', hotPause);
    t.pill.addEventListener('pointerleave', hotResume);
    listH.prepend(t.li); HOTS.unshift(t);
    const live = HOTS.filter((x) => !x.gone);
    if (live.length > MAXH) live.slice(MAXH).forEach(hotDismiss);
    t.li.style.transition = 'none';
    hotLayout();
    void t.li.offsetHeight; t.li.style.transition = '';
    // enters from above with a slight overshoot (spring-like), never from scale(0)
    if (reduced()) t.pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 100 });
    else t.pill.animate([{ opacity: 0.5, transform: 'translateY(-200%) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: HOT_IN, easing: 'cubic-bezier(.18,1.25,.4,1)' });
    hotArm(t);
    return t;
  }
  function hotUpdate(t, o) {
    if (t.gone) return hot(o.title, o);
    Object.assign(t, o);
    t.dur = o.duration != null ? o.duration : 2000; t.left = t.dur;
    hotPaint(t); hotLayout(); hotArm(t);
    return t;
  }
  const norm = (x, v) => { x = typeof x === 'function' ? x(v) : x; return typeof x === 'string' ? { title: x } : x; };
  hot.promise = (p, m) => {
    const t = hot(m.loading, { type: 'loading' });
    p.then((v) => hotUpdate(t, { type: 'success', desc: undefined, ...norm(m.success, v) }), (e) => hotUpdate(t, { type: 'error', desc: undefined, ...norm(m.error, e) }));
    return p;
  };
  hot.dismiss = hotDismiss;
  document.addEventListener('visibilitychange', () => (document.hidden ? hotPause() : hotResume()));
  L.hot = hot;
  // v2's avatar-menu 通知偏好 is a tiny confirmation too
  if (L.RUN) L.RUN.notify = () => hot('已保存设置', { desc: '通知偏好：只接收订单与审批提醒' });

  function copyText(s) {
    const legacy = () => new Promise((res, rej) => {
      const ta = h('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;left:0;top:0';
      document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); ok ? res() : rej();
    });
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s).catch(legacy);
    return legacy();
  }

  /* =====================================================================
     4. order details (stable per order / per customer)
     ===================================================================== */
  const hash = (s) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619); return x >>> 0; };
  const rng = (s) => { let a = hash(s); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pickR = (R, a) => a[Math.floor(R() * a.length)];
  const p2 = (n) => String(n).padStart(2, '0');
  const NOW = new Date(2025, 5, 18, 14, 30).getTime();
  const stamp = (t) => { const d = new Date(t); return `${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const PAY = { 官网: '对公转账', 微信小程序: '微信支付', 天猫: '支付宝', 京东: '京东支付', 线下门店: 'POS 刷卡' };
  const CARRIER = [['顺丰速运', 'SF', 13], ['京东物流', 'JDVA', 11], ['中通快递', '78', 12]];
  const WH = ['上海嘉定仓', '广州白云仓', '成都双流仓', '武汉东西湖仓'];
  const WHY = ['尺码不符', '物流延迟', '商品与描述不符', '客户取消采购'];
  const CAT = [
    ['智能收银终端 L2', 2980], ['自助点单机 K1', 8600], ['电子价签 2.9 英寸 · 20 片', 1160], ['厨房打印机 P3', 1280],
    ['门店会员系统 · 年费', 4800], ['实施与培训服务 · 1 天', 1500], ['扫码枪 S1 无线版', 399], ['定制手提袋 · 500 只', 620],
  ];
  const SMALL = [['热敏小票纸 80mm · 50 卷', 268], ['商用咖啡豆 · 意式拼配 1kg', 168], ['标签色带 110mm · 10 卷', 236]];
  const CONTACT = ['王蕾', '陈思远', '刘佳怡', '赵一鸣', '孙晓', '周婧', '吴昊', '郑雅', '黄子涵', '何亮'];
  const ROADS = ['人民路', '中山路', '科技园路', '滨江大道', '解放路', '建设路', '长江路', '创业大道'];
  const cents = (v) => Math.round(v * 100) / 100;

  function items(o) {
    const R = rng('items' + o.id), lines = [];
    let rem = o.amt;
    const big = CAT.filter((c) => c[1] <= o.amt * 0.55).sort(() => R() - 0.5);
    const n = Math.min(big.length, o.amt > 20000 ? 2 : o.amt > 3000 ? 1 + (R() < 0.5 ? 1 : 0) : 1);
    big.slice(0, n).forEach(([name, unit]) => {
      const share = rem * (0.4 + R() * 0.25);
      if (unit > share) return;
      const qty = Math.floor(share / unit);
      lines.push({ name, unit, qty }); rem = cents(rem - unit * qty);
    });
    const [name, unit] = pickR(R, SMALL), qty = Math.max(1, Math.ceil(rem / unit));
    lines.push({ name, unit, qty });
    const sub = cents(lines.reduce((a, l) => a + l.unit * l.qty, 0));
    return { lines, sub, off: cents(sub - o.amt) };
  }
  function customer(o) {
    const R = rng('cust' + o.cust), city = o.cust.slice(0, 2);
    const mine = L.orders().filter((x) => x.cust === o.cust);
    return {
      contact: pickR(R, CONTACT),
      phone: `1${pickR(R, ['38', '39', '58', '86', '37'])}****${p2(Math.floor(R() * 100))}${p2(Math.floor(R() * 100))}`,
      addr: `${city}市${pickR(R, ROADS)} ${10 + Math.floor(R() * 980)} 号 ${1 + Math.floor(R() * 20)} 楼`,
      n: mine.length, sum: mine.reduce((a, x) => a + x.amt, 0),
    };
  }
  function timeline(o) {
    const R = rng('tl' + o.id);
    let t = new Date(o.date + 'T00:00').getTime() + (9 + R() * 9) * 36e5;
    if (t > NOW) t = NOW - (20 + R() * 240) * 6e4;
    const next = (min) => { const prev = t; t += min * 6e4; if (t > NOW) t = prev + Math.max(5 * 6e4, (NOW - prev) / 2); return t; };
    const pay = PAY[o.chan] || '支付宝';
    const [cn, pre, len] = pickR(R, CARRIER);
    let no = pre; while (no.length < pre.length + len) no += Math.floor(R() * 10);
    const wh = pickR(R, WH), why = pickR(R, WHY);
    const s = o.status, out = [];
    const add = (label, cls, time, desc) => out.push({ label, cls, time, desc });
    add('创建订单', '', stamp(t), `通过${o.chan}下单`);
    if (s === '待付款') {
      add('等待付款', 'is-now', '', '超过 24 小时未付款，订单将自动关闭');
      add('发货', 'is-todo', '', ''); add('签收', 'is-todo', '', '');
      return out;
    }
    add('付款成功', '', stamp(next(5 + R() * 80)), `${pay} · ${money(o.amt)}`);
    if (s === '已退款') {
      add('申请退款', '', stamp(next(60 * (20 + R() * 40))), `原因：${why}`);
      add('已退款', 'is-bad', stamp(next(60 * (4 + R() * 20))), `${money(o.amt)} 已退回原支付账户`);
      return out;
    }
    if (s === '处理中') {
      add('仓库备货', 'is-now', stamp(next(30 + R() * 120)), `${wh} · 预计 24 小时内发出`);
      add('签收', 'is-todo', '', '');
      return out;
    }
    add('已发货', s === '已发货' ? 'is-now' : '', stamp(next(60 * (10 + R() * 20))), `${cn} ${no} · ${wh}`);
    if (s === '已发货') add('签收', 'is-todo', '', '运输中，预计 1–2 天送达');
    else add('已签收', '', stamp(next(60 * (20 + R() * 40))), `签收人 ${customer(o).contact}`);
    return out;
  }

  /* =====================================================================
     4. Vaul drawer
     ===================================================================== */
  const IC = {
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>',
    link: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6.5 9.5a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.8.8"/><path d="M9.5 6.5a3 3 0 0 0-4.2 0L3.2 8.6a3 3 0 0 0 4.2 4.2l.8-.8"/></svg>',
    trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5h11M6.5 4.5V3h3v1.5M4 4.5l.7 8.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.6"/></svg>',
  };
  const btn = (cls, text, ic) => { const b = h('button', cls); b.type = 'button'; if (ic) b.append(svgEl(IC[ic])); if (text) b.append(h('span', null, text)); return b; };

  const wrap = h('div', 'v4d'), scrim = h('div', 'v4d__scrim'), panel = h('div', 'v4d__panel');
  wrap.id = 'orderSheet';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'v4dT'); panel.setAttribute('aria-describedby', 'v4dSum');
  panel.tabIndex = -1;
  const grip = btn('v4d__grip'); grip.setAttribute('aria-label', '调整详情高度'); grip.append(h('span', 'v4d__bar'));
  const head = h('header', 'v4d__head'), headTxt = h('div');
  const eyebrow = h('p', 'eyebrow'), title = h('h2'), sum = h('p', 'v4d__sum');
  title.id = 'v4dT'; sum.id = 'v4dSum';
  const xBtn = btn('icon-btn v4d__x', null, 'x'); xBtn.setAttribute('aria-label', '关闭订单详情');
  headTxt.append(eyebrow, title, sum); head.append(headTxt, xBtn);
  const acts = h('div', 'v4d__acts'), mark = h('div', 'v4d__mark');
  mark.setAttribute('role', 'group'); mark.setAttribute('aria-label', '标记为');
  const MARKS = ['已发货', '已完成', '已退款'];
  MARKS.forEach((s) => { const b = btn(''); const bd = h('span', 'badge', s); bd.dataset.s = s; b.append(bd); b.dataset.mark = s; mark.append(b); });
  const cpId = btn('btn', '复制订单号', 'copy'), cpLink = btn('btn', '复制链接', 'link'), del = btn('btn btn--danger', '删除', 'trash');
  acts.append(mark, cpId, cpLink, del);
  const body = h('div', 'v4d__body');
  panel.append(grip, head, acts, body);
  wrap.append(scrim, panel);
  document.body.append(wrap);

  const D = { open: false, id: null, mode: null, snap: 'half', ret: null, closing: 0 };
  const orderOf = (id) => L.orders().find((o) => o.id === id);
  const sec = (label, ...kids) => { const s = h('section', 'v4d__sec'), t = h('h3', null, label); s.append(t, ...kids); return s; };

  function paintStatus(o) {
    const bd = h('span', 'badge', o.status); bd.dataset.s = o.status;
    sum.replaceChildren(bd, h('span', 'v4d__amt', money(o.amt)), h('span', 'v4d__date', o.date));
    $$('button', mark).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === o.status)));
  }
  function tlList(o) {
    const ol = h('ol', 'v4d__tl');
    timeline(o).forEach((s) => {
      const li = h('li', s.cls || null), dot = h('span', 'v4d__dot');
      dot.setAttribute('aria-hidden', 'true');
      li.append(dot, h('b', null, s.label + (s.cls === 'is-now' ? '（当前）' : s.cls === 'is-todo' ? '（未开始）' : '')));
      const tm = h('time', null, s.time || '—'); li.append(tm);
      if (s.desc) li.append(h('p', null, s.desc));
      ol.append(li);
    });
    return ol;
  }
  function fill(o) {
    eyebrow.textContent = `订单详情 · ${o.chan}`;
    title.textContent = o.id;
    paintStatus(o);
    const it = items(o), ul = h('ul', 'v4d__items');
    it.lines.forEach((l) => {
      const li = h('li');
      li.append(h('span', null, l.name), h('span', 'mono', money(cents(l.unit * l.qty))), h('small', null, `${l.qty} × ${money(l.unit)}`));
      ul.append(li);
    });
    const tot = h('dl', 'v4d__tot');
    const row = (k, v) => { const d = h('div'); d.append(h('dt', null, k), h('dd', null, v)); tot.append(d); };
    row('商品小计', money(it.sub));
    if (it.off > 0) row('满减优惠', '−' + money(it.off));
    row('运费', '包邮');
    row('实付', money(o.amt));
    const c = customer(o), dl = h('dl', 'v4d__cust');
    [['公司', o.cust], ['联系人', c.contact], ['电话', c.phone], ['收货地址', c.addr], ['近 90 天', `${c.n} 笔订单 · ${money(c.sum)}`]]
      .forEach(([k, v]) => dl.append(h('dt', null, k), h('dd', k === '电话' ? 'mono' : null, v)));
    const all = btn('btn', '只看该客户的订单');
    all.addEventListener('click', () => {
      const q = $('#q');
      close();
      if (q) { q.value = o.cust; q.dispatchEvent(new Event('input', { bubbles: true })); }
      if (L.go) L.go('orders');
    });
    body.replaceChildren(sec('进度', tlList(o)), sec('商品', ul, tot), sec('客户', dl, all));
  }
  function refresh() {
    if (!D.open) return;
    const o = orderOf(D.id);
    if (!o) return close();
    const changed = sum.querySelector('.badge') && sum.querySelector('.badge').dataset.s !== o.status;
    paintStatus(o);
    const old = body.querySelector('.v4d__tl');
    if (old) {
      const nu = tlList(o);
      old.replaceWith(nu);
      if (changed) nu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? 100 : 200, easing: 'cubic-bezier(.23,1,.32,1)' });
    }
    if (changed) { const b = sum.querySelector('.badge'); b.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: reduced() ? 100 : 200, easing: 'cubic-bezier(.23,1,.32,1)' }); }
  }
  // a status change (row menu, this drawer, or its 撤销) re-renders the table through Lumen.rerender
  // v4c's quick-preview reuses the same order data and timeline
  L.orderData = { items, customer, timeline, tlList, copyText, orderOf };
  const rerender0 = L.rerender;
  if (rerender0) L.rerender = (k) => { rerender0(k); refresh(); };

  /* ---------- geometry ---------- */
  const H = () => panel.offsetHeight;
  const W = () => panel.offsetWidth + 8;
  const halfY = () => Math.max(0, H() - innerHeight * 0.5);
  const restPos = () => (D.mode === 'bottom' && D.snap === 'half' ? halfY() : 0);
  const closedPos = () => (D.mode === 'bottom' ? H() + 2 : W() + 8);
  function curPos() {
    const t = getComputedStyle(panel).transform;
    if (!t || t === 'none') return 0;
    const m = new DOMMatrixReadOnly(t);
    return D.mode === 'bottom' ? m.m42 : m.m41;
  }
  const setPos = (p) => { panel.style.transform = D.mode === 'bottom' ? `translate3d(0,${p}px,0)` : `translate3d(${p}px,0,0)`; };
  // how open the sheet reads (1 = resting open, 0 = closed): drives the scrim and the page behind while dragging
  function openness(p) {
    if (D.mode === 'bottom') { const lo = halfY(), c = closedPos(); return clamp((c - p) / Math.max(1, c - lo), 0, 1); }
    return clamp(1 - p / closedPos(), 0, 1);
  }
  const rb = (d) => 10 * Math.log1p(d / 10); // rubber-band past the most open state
  function setDur(ms) { root.style.setProperty('--v4d-d', ms + 'ms'); wrap.style.setProperty('--v4d-d', ms + 'ms'); }

  /* ---------- the page behind ---------- */
  let scaled = [];
  function bgOn() {
    const sbw = innerWidth - root.clientWidth;
    root.classList.add('v4b-lock', 'v4b-open');
    if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
    if (reduced()) return;
    scaled.forEach((el) => { el.classList.remove('v4b-sc'); el.style.transformOrigin = ''; });
    // mobile: the tab bar is fixed inside .layout, so scale .main instead of the whole layout
    scaled = [$('.top'), MOBILE.matches ? $('.main') : $('.layout')].filter(Boolean);
    scaled.forEach((el) => { const r = el.getBoundingClientRect(); el.style.transformOrigin = `${innerWidth / 2 - r.left}px ${-r.top}px`; });
    root.style.setProperty('--v4b-s', '1'); root.style.setProperty('--v4b-ty', '0px'); root.style.setProperty('--v4b-r', '0px');
    scaled.forEach((el) => el.classList.add('v4b-sc'));
    root.classList.add('v4b-bg');
    void document.body.offsetHeight;
  }
  function bgSet(f) {
    if (reduced() || !root.classList.contains('v4b-bg')) return;
    root.style.setProperty('--v4b-s', String(1 - 0.04 * f));
    root.style.setProperty('--v4b-ty', 14 * f + 'px');
    root.style.setProperty('--v4b-r', 12 * f + 'px');
  }
  function bgOff() {
    root.classList.remove('v4b-lock', 'v4b-open', 'v4b-bg', 'v4b-drag');
    document.body.style.paddingRight = '';
    scaled.forEach((el) => { el.classList.remove('v4b-sc'); el.style.transformOrigin = ''; });
    scaled = [];
    ['--v4b-s', '--v4b-ty', '--v4b-r'].forEach((v) => root.style.removeProperty(v));
  }
  const inertBg = (on) => ['.top', '.layout', '#dock'].forEach((s) => { const el = $(s); if (el) el.inert = on; });

  /* ---------- open / snap / close ---------- */
  function setMode() {
    const m = MOBILE.matches ? 'bottom' : 'side';
    if (m === D.mode) return false;
    D.mode = m;
    wrap.classList.toggle('v4d--bottom', m === 'bottom'); wrap.classList.toggle('v4d--side', m === 'side');
    return true;
  }
  function setSnap(s) {
    D.snap = s;
    wrap.classList.toggle('is-half', D.mode === 'bottom' && s === 'half');
    grip.setAttribute('aria-expanded', String(s === 'full'));
  }
  function jump(p) { wrap.classList.add('is-snap'); setPos(p); void panel.offsetWidth; wrap.classList.remove('is-snap'); }

  function open(id) {
    const o = orderOf(id);
    if (!o) return;
    if (L.hideTip) L.hideTip();
    const was = D.open || D.closing;
    if (!D.open) D.ret = document.activeElement;
    D.open = true; D.id = id; D.closing = 0;
    fill(o);
    body.scrollTop = 0;
    const modeChanged = setMode();
    setSnap('half');
    if (!was || modeChanged) jump(reduced() ? restPos() : closedPos());
    if (!was) bgOn();
    setDur(reduced() ? 100 : ENTER);
    wrap.classList.add('is-open');
    scrim.style.opacity = '';
    inertBg(true);
    setPos(restPos());
    bgSet(1);
    panel.focus({ preventScroll: true });
  }
  function settle(p, dur) {
    setDur(reduced() ? 100 : dur || ENTER);
    scrim.style.opacity = '';
    setPos(p); bgSet(1);
  }
  function close(how = {}) {
    if (!D.open) return;
    D.open = false;
    const token = (D.closing = Date.now());
    const dur = reduced() || how.instant ? (how.instant ? 0 : 100) : how.dur || EXIT;
    setDur(dur);
    wrap.classList.remove('is-open');
    scrim.style.opacity = '';
    if (!reduced()) setPos(closedPos());
    bgSet(0);
    inertBg(false);
    const ret = how.ret || (D.ret && D.ret.isConnected && D.ret !== document.body ? D.ret : null)
      || L.tbody.querySelector(`[data-rowmenu="${CSS.escape(D.id)}"]`) || $('#q');
    if (ret && ret.focus && how.focus !== false) ret.focus({ preventScroll: true });
    const done = () => { if (D.closing !== token || D.open) return; D.closing = 0; bgOff(); };
    if (!dur) return done();
    const onEnd = (e) => { if (e.target !== panel) return; panel.removeEventListener('transitionend', onEnd); done(); };
    panel.addEventListener('transitionend', onEnd);
    setTimeout(done, dur + 120); // safety net when no transition runs (e.g. a hidden tab)
  }
  L.orderDetail = (id) => open(id);
  L.closeOrderDetail = () => close();

  /* ---------- drag ---------- */
  let G = null, justDragged = false;
  const NODRAG = 'button:not(.v4d__grip), a, input, select, textarea, label';
  panel.addEventListener('pointerdown', (e) => {
    if (!D.open || e.button !== 0 || e.target.closest(NODRAG)) return;
    const onHandle = !!e.target.closest('.v4d__head, .v4d__grip');
    if (D.mode === 'side' && e.pointerType === 'mouse' && !onHandle) return; // mouse in the body selects text
    if (D.mode === 'bottom' && !onHandle && D.snap === 'full') return;       // the body scrolls at 92%
    G = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, base: curPos(), on: false, trail: [] };
  });
  function gMove(e) {
    if (!G || e.pointerId !== G.pid) return;
    const dx = e.clientX - G.x0, dy = e.clientY - G.y0, main = D.mode === 'bottom' ? dy : dx, cross = D.mode === 'bottom' ? dx : dy;
    if (!G.on) {
      if (Math.abs(main) < 4 && Math.abs(cross) < 4) return;
      if (Math.abs(cross) > Math.abs(main)) { G = null; return; }
      G.on = true;
      try { panel.setPointerCapture(G.pid); } catch (_) {}
      wrap.classList.add('is-drag'); root.classList.add('v4b-drag');
      G.base = curPos(); G.x0 = e.clientX; G.y0 = e.clientY;
      const sel = getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges();
      return;
    }
    e.preventDefault();
    let p = G.base + main;
    if (p < 0) p = -rb(-p);
    G.p = p;
    const now = performance.now();
    G.trail.push({ p, t: now });
    while (G.trail.length > 2 && now - G.trail[0].t > 100) G.trail.shift();
    setPos(p);
    const f = openness(p);
    scrim.style.opacity = String(f);
    bgSet(f);
  }
  function gEnd(e) {
    if (!G || e.pointerId !== G.pid) return;
    const g = G; G = null;
    if (!g.on) return;
    justDragged = true; requestAnimationFrame(() => requestAnimationFrame(() => (justDragged = false)));
    wrap.classList.remove('is-drag'); root.classList.remove('v4b-drag');
    if (e.type === 'pointercancel') return settle(restPos());
    const a = g.trail[0], b = g.trail[g.trail.length - 1];
    const v = a && b && b.t > a.t ? (b.p - a.p) / (b.t - a.t) : 0; // px/ms, + = toward dismiss
    const p = g.p != null ? g.p : g.base;
    const remain = (to) => Math.round(clamp(Math.abs(to - p) / Math.max(Math.abs(v), 0.8), 120, EXIT));
    if (D.mode === 'side') {
      if (v > 0.4 || p > closedPos() * 0.3) return close({ dur: remain(closedPos()) });
      return settle(0);
    }
    const hy = halfY(), halfH = innerHeight * 0.5;
    if (v > 0.4) {
      if (p < hy && D.snap === 'full') { setSnap('half'); return settle(hy); }
      return close({ dur: remain(closedPos()) });
    }
    if (v < -0.4) { setSnap('full'); return settle(0); }
    if (p > hy + halfH * 0.3) return close({ dur: remain(closedPos()) });
    const s = p < hy / 2 ? 'full' : 'half';
    setSnap(s); settle(s === 'full' ? 0 : hy);
  }
  addEventListener('pointermove', gMove, { passive: false });
  addEventListener('pointerup', gEnd);
  addEventListener('pointercancel', gEnd);

  /* ---------- controls ---------- */
  grip.addEventListener('click', () => {
    if (justDragged || D.mode !== 'bottom') return;
    const s = D.snap === 'half' ? 'full' : 'half';
    setSnap(s); settle(s === 'full' ? 0 : halfY());
  });
  grip.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const s = e.key === 'ArrowUp' ? 'full' : 'half';
    if (s !== D.snap) { setSnap(s); settle(s === 'full' ? 0 : halfY()); }
  });
  scrim.addEventListener('click', () => close());
  xBtn.addEventListener('click', () => close());
  mark.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mark]');
    if (!b || !D.open || b.getAttribute('aria-pressed') === 'true') return;
    if (L.markOrder) L.markOrder(D.id, b.dataset.mark); // sonner toast with 撤销 (important)
  });
  cpId.addEventListener('click', () => {
    const id = D.id;
    copyText(id).then(() => hot('已复制订单号', { desc: id }), () => toast('复制失败', { type: 'error', desc: '请手动选择订单号复制' }));
  });
  cpLink.addEventListener('click', () => {
    const url = location.href.split('#')[0] + '#order=' + encodeURIComponent(D.id);
    hot.promise(copyText(url), { loading: '正在复制链接…', success: { title: '已复制链接', desc: '打开链接会直接显示这笔订单' }, error: '复制失败，请稍后重试' });
  });
  del.addEventListener('click', () => {
    const id = D.id, rows = $$('[data-rowmenu]', L.tbody), i = rows.findIndex((r) => r.dataset.rowmenu === id);
    close({ focus: false });
    L.deleteRows([id]); // existing sonner toast with 撤销
    const next = $$('[data-rowmenu]', L.tbody);
    (next[i] || next[next.length - 1] || $('#q')).focus({ preventScroll: true });
  });

  // focus stays inside; Esc closes; ⌘K closes the sheet first so the palette is not hidden under it
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { close({ instant: true, focus: false }); return; }
    if (e.key !== 'Tab') return;
    const f = $$('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])', panel).filter((x) => x.offsetParent !== null || x === grip);
    const vis = f.filter((x) => getComputedStyle(x).display !== 'none');
    if (!vis.length) return;
    const first = vis[0], last = vis[vis.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown', (e) => {
    if (D.open && e.key === 'Escape' && !panel.contains(document.activeElement)) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);

  // a click on an order row opens it (not on its checkbox, its ⋯ menu, or while selecting text)
  L.tbody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-row]');
    if (!tr || e.target.closest('.c-sel, .c-act, button, a, input, label')) return;
    const sel = getSelection();
    if (sel && String(sel).trim()) return;
    open(tr.dataset.row);
  });

  // switching between phone and desktop while open: re-seat the sheet without animating
  function onResize() {
    if (!D.open) return;
    const changed = setMode();
    if (changed) { setSnap('half'); bgOn(); bgSet(1); }
    jump(restPos());
  }
  addEventListener('resize', onResize);
  if (MOBILE.addEventListener) MOBILE.addEventListener('change', onResize);

  // deep link from 复制链接: #order=LM-0612-4821
  function fromHash() {
    const m = /^#order=(.+)$/.exec(location.hash);
    if (!m) return;
    const id = decodeURIComponent(m[1]);
    if (orderOf(id)) { if (!D.open || D.id !== id) open(id); }
    else toast('没有找到这笔订单', { type: 'error', desc: `${id} 可能已被删除` });
  }
  addEventListener('hashchange', fromHash);
  if (/^#order=/.test(location.hash)) requestAnimationFrame(fromHash);
})();
