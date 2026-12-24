/* Lumen v5 — phase G (SPEC_V5.md 3–4). Vanilla JS, loaded last, after vendor/anime.umd.min.js (global `anime`, v4).
   3 anime.js: 系统状态 12×6 uptime grid with a grid-stagger ripple from the clicked cell (700ms, rare action only);
     a 完成 drop gets an 8-particle burst + check stroke draw on one anime timeline (≤600ms);
     the top-bar logo mark is line-drawn with svg.createDrawable on first load only (900ms, once per session).
   4 Magic UI recipes, recreated in vanilla JS because Magic UI is a React/Tailwind component kit:
     Animated Beam (设置 › 通用 › 集成), Marquee (under the overview header), Animated List (近期活动 live feed),
     Shimmer (新建订单 only). Number Ticker is skipped: number-flow already covers it.
   Guarded: without window.anime the ripple/burst/draw are skipped (the v2 check still runs) and the beam/feed fall back
   to WAAPI. Every loop pauses offscreen, in a hidden tab and under reduced motion. All feed events are mock (演示数据). */
(() => {
  const L = window.Lumen || (window.Lumen = {});
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const A = window.anime && typeof window.anime.animate === 'function' ? window.anime : null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => RM.matches;
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // the Lumen mark: an L stroke and a small ring of light
  const mark = () => {
    const s = sv('svg', { class: 'v5g-mark', viewBox: '0 0 20 20', 'aria-hidden': 'true', focusable: 'false' });
    s.append(sv('path', { d: 'M5 3.5v13h10.5' }), sv('circle', { cx: '13.25', cy: '7.25', r: '3.25' }));
    return s;
  };

  // run(on) whenever "visible, tab shown and motion allowed" changes
  function gate(target, run) {
    let seen = false, last = null;
    const sync = () => { const on = seen && !document.hidden && !reduced(); if (on !== last) { last = on; run(on); } };
    if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: '40px' }).observe(target);
    else seen = true;
    document.addEventListener('visibilitychange', sync);
    if (RM.addEventListener) RM.addEventListener('change', sync);
    sync();
    return sync;
  }

  /* ================= 3a. logo line draw (first load only) ================= */
  const logo = $('.top .logo');
  if (logo && !logo.querySelector('.v5g-mark')) {
    const m = mark();
    logo.classList.add('v5g-has-mark');
    logo.prepend(m);
    let first = true;
    try { first = !sessionStorage.getItem('lumen-v5g-logo'); sessionStorage.setItem('lumen-v5g-logo', '1'); } catch (_) {}
    if (first && A && A.svg && A.svg.createDrawable && !reduced()) {
      try {
        const d = A.svg.createDrawable($$('path, circle', m));
        A.animate(d, { draw: ['0 0', '0 1'], duration: 900, ease: 'inOut(3)', delay: A.stagger(160) });
      } catch (_) {}
    }
  }

  /* ================= 3b. 系统状态 grid ripple ================= */
  const up = $('#uptime');
  if (up) {
    // 72 cells × 10 h = the same 30 days (05-20 00:00 → 06-18 24:00); cell 49 holds the 06-09 degradation
    const COLS = 12, ROWS = 6, WARN = 49, T0 = Date.UTC(2025, 4, 20);
    const two = (n) => String(n).padStart(2, '0');
    const at = (h) => { const d = new Date(T0 + h * 3600e3); return { md: `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`, hm: `${two(d.getUTCHours())}:00` }; };
    const span = (i) => {
      const a = at(i * 10), b = at(i * 10 + 10);
      if (a.md === b.md) return `${a.md} ${a.hm}–${b.hm}`;
      return b.hm === '00:00' ? `${a.md} ${a.hm}–24:00` : `${a.md} ${a.hm}–${b.md} ${b.hm}`;
    };
    up.textContent = '';
    up.classList.add('v5g-grid');
    // the whole grid is one tap target / one tab stop (listbox + aria-activedescendant); a tap picks the cell under it
    up.setAttribute('role', 'listbox');
    up.tabIndex = 0;
    up.setAttribute('aria-label', '近 30 天可用率，每格 10 小时，6 月 9 日有 12 分钟降级。方向键切换，回车查看');
    const cells = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const b = el('span', 'v5g-cell' + (i === WARN ? ' is-warn' : ''));
      b.id = `v5gUp${i}`;
      b.dataset.i = i;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', 'false');
      b.setAttribute('aria-label', `${span(i)}，${i === WARN ? '订单服务降级 12 分钟' : '正常'}`);
      cells.push(b); up.append(b);
    }
    let cur = WARN;
    const focusCell = (n) => { cur = n; cells.forEach((x, j) => x.classList.toggle('is-cur', j === n)); up.setAttribute('aria-activedescendant', cells[n].id); };
    focusCell(WARN);
    const info = el('p', 'v5g-upd');
    info.setAttribute('aria-live', 'polite');
    info.textContent = '点按任一格查看该时段详情';
    up.after(info);
    const detail = (i) => {
      info.textContent = '';
      const b = el('b', '', span(i));
      info.append(b, document.createTextNode(i === WARN ? ' · 订单服务降级 12 分钟 · 可用率 99.83%' : ' · 全部服务正常 · 可用率 100%'));
    };
    let rip = null;
    const pick = (i) => {
      focusCell(i);
      cells.forEach((c, j) => c.setAttribute('aria-selected', String(j === i)));
      if (!A || reduced()) { detail(i); return; }
      if (rip) { rip.pause(); A.utils.set(cells, { scale: 1, opacity: 1 }); }
      info.style.opacity = '0';
      rip = A.animate(cells, {
        scale: [{ to: 0.6, duration: 200, ease: 'out(2)' }, { to: 1, duration: 280, ease: 'out(3)' }],
        opacity: [{ to: 0.4, duration: 200, ease: 'out(2)' }, { to: 1, duration: 280, ease: 'out(3)' }],
        delay: A.stagger(18, { grid: [COLS, ROWS], from: i }),
        onComplete: () => { rip = null; },
      });
      setTimeout(() => { detail(i); A.animate(info, { opacity: [0, 1], duration: 240, ease: 'out(2)' }); }, 360);
    };
    up.addEventListener('click', (e) => {
      e.stopPropagation(); // never flips the card
      const R = up.getBoundingClientRect();
      const c = Math.max(0, Math.min(COLS - 1, Math.floor(((e.clientX - R.left) / R.width) * COLS)));
      const r = Math.max(0, Math.min(ROWS - 1, Math.floor(((e.clientY - R.top) / R.height) * ROWS)));
      pick(r * COLS + c);
    });
    up.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(cur); return; }
      const i = cur, mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS, Home: -(i % COLS), End: COLS - 1 - (i % COLS) }[e.key];
      if (mv == null) return;
      e.preventDefault();
      focusCell(Math.max(0, Math.min(cells.length - 1, i + mv)));
    });
  }

  /* ================= 3c. 完成 drop: 8-particle burst + check draw ================= */
  if (A && A.createTimeline) {
    const prev = L.onTaskMoved;
    L.onTaskMoved = (t, from, to, settled) => {
      const ck = t.querySelector('.task__ck');
      if (!ck || to !== '完成' || from === '完成' || reduced()) { if (prev) prev(t, from, to, settled); return; }
      const circle = ck.querySelector('circle'), path = ck.querySelector('path');
      if (t._v5gTl) { t._v5gTl.pause(); t._v5gTl = null; }
      if (t._burst) { t._burst.remove(); t._burst = null; }
      circle.style.fillOpacity = '0'; path.style.strokeDashoffset = '1';
      const clean = () => { circle.style.removeProperty('fill-opacity'); path.style.removeProperty('stroke-dashoffset'); };
      (settled || Promise.resolve()).then(() => {
        if (!t.closest('.col[data-col="完成"]')) { clean(); return; }
        const b = el('span', 'v5g-burst'); b.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 8; i++) b.append(el('i'));
        t.append(b); t._burst = b;
        const dots = Array.from(b.children);
        const ang = (i) => (i * 45 - 90) * Math.PI / 180;
        const tl = A.createTimeline({ onComplete: () => { b.remove(); if (t._burst === b) t._burst = null; clean(); t._v5gTl = null; } });
        tl.add(circle, { fillOpacity: [0, 1], duration: 120, ease: 'out(2)' }, 0)
          .add(path, { strokeDashoffset: [1, 0], duration: 300, ease: 'out(3)' }, 80)
          .add(dots, {
            x: [0, (_, i) => Math.cos(ang(i)) * (i % 2 ? 11 : 15)],
            y: [0, (_, i) => Math.sin(ang(i)) * (i % 2 ? 11 : 15)],
            scale: [1, 0.4],
            opacity: [{ to: 1, duration: 60 }, { to: 0, duration: 220, ease: 'in(2)' }],
            duration: 280, ease: 'out(3)',
          }, 300);
        t._v5gTl = tl;
      });
    };
  }

  /* ================= 4a. Animated Beam: 设置 › 通用 › 集成 ================= */
  const pg = $('#panel-general');
  if (pg && !$('.v5g-int', pg)) {
    const box = el('div', 'v5g-int');
    const head = el('div', 'v5g-int__head');
    const txt = el('div', 'v4-row__txt');
    txt.append(el('p', 'v4-row__t', '集成'), el('p', 'v4-row__d', '订单、退款与消息通过 Lumen 在各平台间同步'));
    head.append(txt, el('span', 'v5g-int__n', '5 个已连接'));
    const stage = el('div', 'v5g-beam');
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', 'Lumen 连接企业微信、飞书、钉钉、Stripe 与 Shopify');
    const svg = sv('svg', { class: 'v5g-beam__svg', 'aria-hidden': 'true', focusable: 'false' });
    const defs = sv('defs', {});
    svg.append(defs);
    const colL = el('div', 'v5g-beam__col v5g-beam__col--l'), colR = el('div', 'v5g-beam__col v5g-beam__col--r');
    const node = (name, ic) => { const n = el('span', 'v5g-node'); n.append(el('span', 'v5g-node__i', ic), document.createTextNode(name)); return n; };
    const nodesL = [node('企业微信', '企'), node('飞书', '飞'), node('钉钉', '钉')];
    const nodesR = [node('Stripe', 'St'), node('Shopify', 'Sh')];
    colL.append(...nodesL); colR.append(...nodesR);
    const hub = el('div', 'v5g-hub'); hub.append(mark());
    stage.append(svg, colL, hub, colR);
    box.append(head, stage, el('p', 'v5g-int__foot', '光点表示最近一次同步的数据流向，示意动画。'));
    pg.append(box);

    const order = [nodesL[0], nodesR[0], nodesL[1], nodesR[1], nodesL[2]]; // stagger alternates sides
    const pulses = [];
    const beams = order.map((n, k) => {
      const g = sv('linearGradient', { id: `v5gBeam${k}`, gradientUnits: 'userSpaceOnUse' });
      g.append(sv('stop', { offset: '0', style: 'stop-color: var(--accent); stop-opacity: .15' }), sv('stop', { offset: '1', style: 'stop-color: var(--accent); stop-opacity: .9' }));
      defs.append(g);
      const base = sv('path', { class: 'v5g-beam__base' });
      const pulse = sv('path', { class: 'v5g-beam__pulse', pathLength: '1', stroke: `url(#v5gBeam${k})` });
      svg.append(base, pulse); pulses.push(pulse);
      return { n, g, base, pulse };
    });
    const layout = () => {
      const S = stage.getBoundingClientRect(); if (!S.width) return;
      svg.setAttribute('viewBox', `0 0 ${S.width.toFixed(1)} ${S.height.toFixed(1)}`);
      const H = hub.getBoundingClientRect(), cy = H.top + H.height / 2 - S.top;
      beams.forEach(({ n, g, base, pulse }) => {
        const R = n.getBoundingClientRect(), left = nodesL.includes(n);
        const sx = (left ? R.right : R.left) - S.left, sy = R.top + R.height / 2 - S.top;
        const ex = (left ? H.left : H.right) - S.left, mx = (sx + ex) / 2;
        const d = `M${sx.toFixed(1)} ${sy.toFixed(1)}C${mx.toFixed(1)} ${sy.toFixed(1)} ${mx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${cy.toFixed(1)}`;
        base.setAttribute('d', d); pulse.setAttribute('d', d);
        g.setAttribute('x1', sx.toFixed(1)); g.setAttribute('x2', ex.toFixed(1)); g.setAttribute('y1', '0'); g.setAttribute('y2', '0');
      });
    };
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(stage);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    // a short dash travels source → hub: 1.6s run + 1.4s rest = a 3s loop, 350ms apart
    let loop = null;
    const build = () => {
      if (A) return A.animate(pulses, { strokeDashoffset: [0.18, -1], duration: 1600, ease: 'inOut(2)', loop: true, loopDelay: 1400, delay: A.stagger(350), autoplay: false });
      const list = pulses.map((p, k) => p.animate([{ strokeDashoffset: 0.18 }, { strokeDashoffset: -1, offset: 0.533 }, { strokeDashoffset: -1 }], { duration: 3000, delay: k * 350, iterations: Infinity, easing: 'ease-in-out' }));
      list.forEach((a) => a.pause());
      return { play: () => list.forEach((a) => a.play()), pause: () => list.forEach((a) => a.pause()) };
    };
    gate(stage, (on) => {
      if (on) { layout(); if (!loop) loop = build(); loop.play(); }
      else if (loop) loop.pause();
    });
  }

  /* ================= 4b. Marquee under the overview header ================= */
  const ov = $('#ov');
  if (ov && !$('.v5g-mq')) {
    const NAMES = ['禾木文化', '杭州云栖', '拓界智能', '知行教育', '蜀锦餐饮', '澄湖供应链', '南岭贸易', '紫金医疗', '江城物流', '鹭岛咖啡', '海岸食品', '长安文旅', '甬港进出口', '太湖精密'];
    const mq = el('div', 'v5g-mq');
    mq.setAttribute('role', 'region');
    mq.setAttribute('aria-label', '合作客户');
    const view = el('div', 'v5g-mq__view'), track = el('div', 'v5g-mq__track');
    const set = (hide) => { const u = el('ul', 'v5g-mq__set'); if (hide) u.setAttribute('aria-hidden', 'true'); NAMES.forEach((n) => u.append(el('li', '', n))); return u; };
    track.append(set(false), set(true));
    view.append(track);
    mq.append(el('span', 'v5g-mq__lab', '合作客户'), view);
    ov.before(mq);
    gate(mq, (on) => mq.classList.toggle('is-paused', !on));
  }

  /* ================= 4c. Animated List: 近期活动 live feed ================= */
  const dots = $('#carDots');
  if (dots && !$('.v5g-feed')) {
    const ICON = {
      order: 'M3 4.5h10l-1 6.5H4zM5.5 4.5 6.5 2h3l1 2.5',
      refund: 'M6 3 3 6l3 3M3 6h6.5a3.5 3.5 0 0 1 0 7H7',
      review: 'M3 3.5h10v7H7l-3 2.5v-2.5H3z',
    };
    const KIND = { order: '新订单', refund: '退款', review: '评论' };
    const EVENTS = [
      ['order', '杭州云栖网络科技', '¥12,480.00 · 官网'],
      ['review', '厦门鹭岛咖啡', '“发货很快，包装完整” · 5 星'],
      ['order', '成都蜀锦餐饮管理', '¥3,268.00 · 小程序'],
      ['refund', '青岛海岸食品', '¥426.00 · 尺码不符'],
      ['order', '深圳拓界智能硬件', '¥28,900.00 · 天猫'],
      ['review', '北京知行教育咨询', '“开票流程清楚” · 4 星'],
      ['order', '武汉江城物流', '¥1,860.00 · 京东'],
      ['refund', '温州瓯江鞋业', '¥239.00 · 物流延迟'],
      ['order', '苏州澄湖供应链管理', '¥9,540.00 · 线下门店'],
      ['review', '福州闽江茶业', '“客服响应及时” · 5 星'],
      ['order', '南京紫金医疗器械', '¥46,200.00 · 官网'],
      ['order', '广州南岭国际贸易', '¥5,712.00 · 天猫'],
    ];
    let clock = 14 * 3600 + 30 * 60, idx = 0; // mock clock from 14:30:00, 06-18
    const two = (n) => String(n).padStart(2, '0');
    const hms = (s) => `${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    const item = () => {
      const [k, who, d] = EVENTS[idx % EVENTS.length]; idx++;
      clock += 6 + ((idx * 17) % 29);
      const li = el('li', `v5g-ev v5g-ev--${k}`), inner = el('div', 'v5g-ev__in');
      const ic = el('span', 'v5g-ev__i'), s = sv('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
      s.append(sv('path', { d: ICON[k] })); ic.append(s);
      const tx = el('div', 'v5g-ev__txt'); tx.append(el('p', 'v5g-ev__t', `${KIND[k]} · ${who}`), el('p', 'v5g-ev__d', d));
      const tm = el('time', 'v5g-ev__time mono', hms(clock)); tm.dateTime = `2025-06-18T${hms(clock)}+08:00`;
      inner.append(ic, tx, tm); li.append(inner);
      return li;
    };
    const feed = el('div', 'v5g-feed');
    const fh = el('div', 'v5g-feed__head'), ft = el('p', 'v5g-feed__t');
    ft.append(el('span', 'v5g-feed__live'), document.createTextNode('实时动态'), el('span', 'v5g-feed__demo', '演示数据 · 每 4 秒'));
    const btn = el('button', 'btn v5g-feed__btn', '暂停'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
    fh.append(ft, btn);
    const list = el('ul', 'v5g-feed__list'); list.setAttribute('aria-label', '实时动态，最新在上');
    const seed = []; for (let i = 0; i < 5; i++) seed.push(item());
    seed.reverse().forEach((li) => list.append(li));
    feed.append(fh, list);
    dots.after(feed);

    const MAX = 5;
    const spring = A && A.createSpring ? A.createSpring({ mass: 1, stiffness: 180, damping: 20 }) : null;
    const push = () => {
      const li = item();
      list.prepend(li);
      const h = li.offsetHeight;
      const old = Array.from(list.children).slice(MAX);
      if (reduced()) { old.forEach((o) => o.remove()); li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); return; }
      if (A) {
        const p = { height: [0, h], opacity: [0, 1], scale: [0.96, 1], onComplete: () => { li.style.removeProperty('height'); } };
        if (spring) p.ease = spring; else { p.ease = 'out(3)'; p.duration = 500; }
        A.animate(li, p);
        old.forEach((o) => { A.animate(o, { height: [o.offsetHeight, 0], opacity: [1, 0], duration: 320, ease: 'out(2)', onComplete: () => o.remove() }); });
      } else {
        li.animate([{ height: '0px', opacity: 0, transform: 'scale(.96)' }, { height: `${h}px`, opacity: 1, transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.34,1.3,.64,1)' });
        old.forEach((o) => { const a = o.animate([{ height: `${o.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }); a.onfinish = () => o.remove(); });
      }
    };
    let seen = false, hover = false, user = false, timer = 0;
    const running = () => seen && !hover && !user && !document.hidden && !reduced();
    const sync = () => {
      const on = running();
      feed.classList.toggle('is-paused', !on);
      if (on && !timer) timer = setInterval(() => { if (running()) push(); }, 4000);
      if (!on && timer) { clearInterval(timer); timer = 0; }
    };
    const label = () => {
      if (reduced()) { btn.textContent = '下一条'; btn.removeAttribute('aria-pressed'); return; }
      btn.textContent = user ? '继续' : '暂停'; btn.setAttribute('aria-pressed', String(user));
    };
    btn.addEventListener('click', () => {
      if (reduced()) { push(); return; } // reduced motion: no autoplay, a press adds the next event
      user = !user; label(); sync();
    });
    feed.addEventListener('pointerenter', () => { hover = true; sync(); });
    feed.addEventListener('pointerleave', () => { hover = false; sync(); });
    feed.addEventListener('focusin', () => { hover = true; sync(); });
    feed.addEventListener('focusout', (e) => { if (!feed.contains(e.relatedTarget)) { hover = false; sync(); } });
    if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }).observe(feed);
    else seen = true;
    document.addEventListener('visibilitychange', sync);
    if (RM.addEventListener) RM.addEventListener('change', () => { label(); sync(); });
    label();
    sync();
  }

  /* ================= 4d. Shimmer on 新建订单 ================= */
  const no = $('#newOrder');
  if (no) { no.classList.add('v5g-shimmer'); gate(no, (on) => no.classList.toggle('is-paused', !on)); }
})();
