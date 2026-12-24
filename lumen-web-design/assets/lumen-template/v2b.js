/* Lumen v2 — phase 2: embla carousel, dnd-kit board, day-picker calendar, dropzone, input-otp. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, h, svgEl, ICONS, RM, MOBILE, clamp, raf2, money, wait, toast, hideTip, openDialog, closeDialog, go, RUN, setDates } = L;

  /* =========================================================
     embla-carousel — 近期活动
     ========================================================= */
  (() => {
    const root = $('#car'), track = $('#carTrack'), dots = $('#carDots');
    const slides = $$('.slide', track);
    let snaps = [], pos = 0, target = 0, index = 0, limit = { min: 0, max: 0 };
    let raf = 0, vel = 0, pointer = null;

    function measure() {
      const vw = root.clientWidth, total = track.scrollWidth;
      limit = { min: Math.min(0, vw - total), max: 0 };
      snaps = slides.map((s) => clamp(-s.offsetLeft, limit.min, limit.max));
      // drop duplicate end snaps
      snaps = snaps.filter((v, i) => i === 0 || v !== snaps[i - 1]);
      buildDots();
      target = pos = clamp(snaps[Math.min(index, snaps.length - 1)] ?? 0, limit.min, limit.max);
      apply();
    }
    function buildDots() {
      if (dots.children.length === snaps.length) return;
      dots.replaceChildren(...snaps.map((_, i) => {
        const b = h('button');
        b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 组`);
        b.addEventListener('click', () => scrollTo(i, true));
        return b;
      }));
    }
    const nearest = (p) => snaps.reduce((a, v, i) => (Math.abs(v - p) < Math.abs(snaps[a] - p) ? i : a), 0);
    function apply() {
      track.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;
      const mid = -pos + root.clientWidth / 2;
      slides.forEach((s) => {
        const c = s.offsetLeft + s.offsetWidth / 2;
        const d = Math.min(1, Math.abs(c - mid) / (root.clientWidth || 1));
        s.style.opacity = RM.matches ? '' : (1 - d * 0.45).toFixed(3);
        s.style.transform = RM.matches ? '' : `scale(${(1 - d * 0.03).toFixed(4)})`;
      });
      const i = nearest(pos);
      if (i !== index || !dots.querySelector('[aria-current]')) {
        index = i;
        [...dots.children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      }
      $('#carPrev').disabled = pos >= limit.max - 0.5;
      $('#carNext').disabled = pos <= limit.min + 0.5;
    }
    function tick() {
      raf = 0;
      const d = target - pos;
      if (Math.abs(d) < 0.4) { pos = target; apply(); return; }
      pos += d * (RM.matches ? 1 : 0.16);
      apply();
      raf = requestAnimationFrame(tick);
    }
    function animate() { if (!raf) raf = requestAnimationFrame(tick); }
    function scrollTo(i, focus) {
      index = clamp(i, 0, snaps.length - 1);
      target = snaps[index];
      animate();
      if (focus) root.focus({ preventScroll: true });
    }
    const step = (d) => scrollTo(nearest(target) + d, false);

    root.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      cancelAnimationFrame(raf); raf = 0;
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, start: pos, t: Date.now(), moved: false, axis: null };
      vel = 0;
    });
    root.addEventListener('pointermove', (e) => {
      if (!pointer || e.pointerId !== pointer.id) return;
      const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
      if (!pointer.axis) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        pointer.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (pointer.axis === 'y') { pointer = null; return; }
        root.setPointerCapture(e.pointerId);
        root.classList.add('is-dragging');
      }
      pointer.moved = true;
      let p = pointer.start + dx;
      // rubber-band past the edges
      if (p > limit.max) p = limit.max + (p - limit.max) * 0.3;
      if (p < limit.min) p = limit.min + (p - limit.min) * 0.3;
      vel = p - pos;
      pos = p; target = p; apply();
      e.preventDefault();
    });
    const release = (e) => {
      if (!pointer || (e && e.pointerId !== pointer.id)) return;
      const moved = pointer.moved;
      pointer = null;
      root.classList.remove('is-dragging');
      if (!moved) return;
      const proj = pos + vel * 7; // momentum
      scrollTo(nearest(clamp(proj, limit.min, limit.max)), false);
    };
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);
    root.addEventListener('click', (e) => { if (root.classList.contains('is-dragging')) e.preventDefault(); });
    root.addEventListener('dragstart', (e) => e.preventDefault());
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); scrollTo(0); }
      else if (e.key === 'End') { e.preventDefault(); scrollTo(snaps.length - 1); }
    });
    $('#carPrev').addEventListener('click', () => step(-1));
    $('#carNext').addEventListener('click', () => step(1));
    addEventListener('resize', measure);
    measure();
    if (document.fonts) document.fonts.ready.then(measure);
  })();

  /* =========================================================
     dnd-kit — 今日任务 board
     ========================================================= */
  (() => {
    const board = $('#boardCols'), live = $('#dndLive'), cols = $$('.col', board);
    const listOf = (c) => $('.col__list', c);
    const name = (t) => $('.task__t', t).textContent;
    const colName = (t) => t.closest('.col').dataset.col;
    const posText = (t) => { const l = [...t.parentNode.children]; return `${colName(t)}第 ${l.indexOf(t) + 1} / ${l.length} 项`; };
    const say = (s) => { live.textContent = ''; setTimeout(() => (live.textContent = s), 30); };
    const counts = () => cols.forEach((c) => ($('.col__n', c).textContent = listOf(c).children.length));
    const EASE = 'cubic-bezier(.23,1,.32,1)';

    // FLIP: measure, mutate, play every displaced card back from where it was
    function flip(mutate, skip) {
      const all = $$('.task', board), first = new Map(all.map((t) => [t, t.getBoundingClientRect()]));
      mutate();
      all.forEach((t) => {
        if (t === skip) return;
        if (t._flip) { t._flip.cancel(); t._flip = null; }
        if (RM.matches) return;
        const a = first.get(t), b = t.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        const s = t.classList.contains('is-lifted') ? ' scale(1.02)' : '';
        // motion J: siblings FLIP 200ms ease-in-out
        t._flip = t.animate([{ transform: `translate(${dx}px,${dy}px)${s}` }, { transform: `translate(0,0)${s}` }], { duration: 200, easing: 'cubic-bezier(.77,0,.175,1)' });
        t._flip.onfinish = () => (t._flip = null);
      });
    }
    function finish(t, from, settled) {
      counts();
      if (L.onTaskMoved) L.onTaskMoved(t, from, colName(t), settled || Promise.resolve());
      const to = colName(t);
      if (to === '完成' && from !== '完成') {
        const all = $$('.task', board).length, done = listOf(cols[2]).children.length;
        toast(`已完成：${name(t)}`, { type: 'success', desc: `今日任务 ${done} / ${all} 已完成` });
      }
    }

    /* ---- pointer drag ---- */
    let drag = null;
    board.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('.task');
      if (!t || e.button || kb) return;
      const touch = e.pointerType === 'touch';
      drag = { t, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, active: false, touch, timer: 0 };
      // touch needs a short press so the columns still scroll sideways
      if (touch) drag.timer = setTimeout(() => { if (drag && !drag.active) { start(); if (navigator.vibrate) navigator.vibrate(8); } }, 220);
    });
    board.addEventListener('contextmenu', (e) => { if (e.target.closest('.task')) e.preventDefault(); });
    board.addEventListener('touchmove', (e) => { if (drag && drag.active) e.preventDefault(); }, { passive: false });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.active) {
        const d = Math.hypot(drag.x - drag.x0, drag.y - drag.y0);
        if (drag.touch) { if (d > 8) { clearTimeout(drag.timer); drag = null; } return; }
        if (d < 5) return;
        start();
      }
      follow(); over();
    });
    addEventListener('pointerup', (e) => end(e, false));
    addEventListener('pointercancel', (e) => end(e, true));

    function start() {
      const t = drag.t, r = t.getBoundingClientRect();
      hideTip();
      drag.active = true; drag.from = { list: t.parentNode, next: t.nextElementSibling, col: colName(t) };
      const g = t.cloneNode(true);
      g.className = 'task task-ghost'; g.removeAttribute('tabindex'); g.setAttribute('aria-hidden', 'true');
      Object.assign(g.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
      document.body.append(g); drag.g = g; drag.left = r.left; drag.top = r.top;
      if (!RM.matches) g.animate([{ transform: 'scale(1)', boxShadow: 'none' }, { transform: 'scale(1.02)' }], { duration: 150, easing: EASE });
      t.classList.add('is-placeholder');
      document.body.classList.add('is-dragging'); board.classList.add('is-dragging');
      say(`已拿起 ${name(t)}`);
      const loop = () => {
        if (!drag || !drag.active) return;
        const br = board.getBoundingClientRect(), E = 48;
        let sx = 0, sy = 0;
        if (board.scrollWidth > board.clientWidth) { if (drag.x < br.left + E) sx = -8; else if (drag.x > br.right - E) sx = 8; }
        if (drag.y < 72) sy = -10; else if (drag.y > innerHeight - 72) sy = 10;
        if (sx) board.scrollLeft += sx;
        if (sy) scrollBy(0, sy);
        if (sx || sy) over();
        drag.raf = requestAnimationFrame(loop);
      };
      drag.raf = requestAnimationFrame(loop);
    }
    const follow = () => { drag.g.style.transform = `translate(${drag.x - drag.x0}px,${drag.y - drag.y0}px) scale(1.02)`; };
    function over() {
      const { x, y, t } = drag;
      let col = null, best = Infinity;
      cols.forEach((c) => { const r = c.getBoundingClientRect(), d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; if (d < best) { best = d; col = c; } });
      cols.forEach((c) => c.classList.toggle('is-over', c === col));
      const list = listOf(col), lr = list.getBoundingClientRect();
      // layout positions (offsetTop ignores running FLIP transforms, so no jitter)
      const before = [...list.children].find((it) => it !== t && y < lr.top + it.offsetTop + it.offsetHeight / 2) || null;
      if (t.parentNode === list && (t.nextElementSibling === before || (before === null && !t.nextElementSibling))) return;
      flip(() => list.insertBefore(t, before), t);
    }
    function end(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      clearTimeout(drag.timer);
      const d = drag; drag = null;
      if (!d.active) return;
      cancelAnimationFrame(d.raf);
      if (cancel) flip(() => d.from.list.insertBefore(d.t, d.from.next), d.t);
      cols.forEach((c) => c.classList.remove('is-over'));
      document.body.classList.remove('is-dragging'); board.classList.remove('is-dragging');
      const r = d.t.getBoundingClientRect(), g = d.g;
      const done = () => { g.remove(); d.t.classList.remove('is-placeholder'); };
      let settled = Promise.resolve();
      if (RM.matches) done();
      else {
        // motion J: drop settles on --spring, 500ms
        const a = g.animate([{ transform: g.style.transform }, { transform: `translate(${r.left - d.left}px,${r.top - d.top}px) scale(1)`, boxShadow: '0 0 0 rgba(0,0,0,0)' }], { duration: 500, easing: L.SPRING || EASE, fill: 'forwards' });
        settled = a.finished.then(done, done);
      }
      say(cancel ? `已取消，${name(d.t)} 回到原位` : `已放下 ${name(d.t)}，位于${posText(d.t)}`);
      if (!cancel) finish(d.t, d.from.col, settled);
    }

    /* ---- keyboard drag: Space lift, arrows move, Space drop, Esc cancel ---- */
    let kb = null;
    const tasksIn = (c) => [...listOf(c).children];
    board.addEventListener('keydown', (e) => {
      const t = e.target.closest('.task');
      if (!t || drag) return;
      const k = e.key, ci = cols.indexOf(t.closest('.col')), idx = [...t.parentNode.children].indexOf(t);
      if (!kb) {
        if (k === ' ' || k === 'Enter') {
          e.preventDefault();
          kb = { t, list: t.parentNode, next: t.nextElementSibling, col: colName(t) };
          t.classList.add('is-lifted'); t.setAttribute('aria-pressed', 'true');
          say(`已拿起 ${name(t)}，位于${posText(t)}。方向键移动，空格放下，Esc 取消。`);
          return;
        }
        // roving focus between cards
        let n = null;
        if (k === 'ArrowDown') n = t.nextElementSibling;
        else if (k === 'ArrowUp') n = t.previousElementSibling;
        else if (k === 'ArrowRight' || k === 'ArrowLeft') { const c = cols[ci + (k === 'ArrowRight' ? 1 : -1)]; if (c) { const l = tasksIn(c); n = l[Math.min(idx, l.length - 1)]; } }
        if (/^Arrow/.test(k)) e.preventDefault();
        if (n) { n.focus(); n.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM.matches ? 'auto' : 'smooth' }); }
        return;
      }
      if (kb.t !== t) return;
      if (k === ' ' || k === 'Enter') { e.preventDefault(); drop(false); return; }
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); drop(true); return; }
      let list = null, before;
      if (k === 'ArrowUp' && t.previousElementSibling) { list = t.parentNode; before = t.previousElementSibling; }
      else if (k === 'ArrowDown' && t.nextElementSibling) { list = t.parentNode; before = t.nextElementSibling.nextElementSibling; }
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && cols[ci + (k === 'ArrowRight' ? 1 : -1)]) {
        const c = cols[ci + (k === 'ArrowRight' ? 1 : -1)], l = tasksIn(c);
        list = listOf(c); before = l[Math.min(idx, l.length)] || null;
      }
      if (/^Arrow/.test(k)) e.preventDefault();
      if (!list) return;
      kb.moving = true;
      flip(() => list.insertBefore(t, before));
      t.focus({ preventScroll: true }); kb.moving = false;
      t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM.matches ? 'auto' : 'smooth' });
      counts();
      say(`${name(t)} 移动到${posText(t)}`);
    });
    function drop(cancel) {
      const { t, list, next, col } = kb;
      kb = null;
      if (cancel) { flip(() => list.insertBefore(t, next)); t.focus({ preventScroll: true }); }
      t.classList.remove('is-lifted'); t.removeAttribute('aria-pressed');
      counts();
      say(cancel ? `已取消，${name(t)} 回到${posText(t)}` : `已放下 ${name(t)}，位于${posText(t)}`);
      if (!cancel) finish(t, col);
    }
    board.addEventListener('focusout', () => setTimeout(() => { if (kb && !kb.moving && document.activeElement !== kb.t) drop(false); }, 0));
    counts();
  })();

  /* =========================================================
     react-day-picker — 日程 (range → orders + KPIs)
     ========================================================= */
  (() => {
    const TODAY = '2025-06-18', EASE = 'cubic-bezier(.23,1,.32,1)';
    const view = $('#calView'), title = $('#calTitle');
    const WD = ['一', '二', '三', '四', '五', '六', '日'];
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const parse = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
    const md = (s) => `${+s.slice(5, 7)}月${+s.slice(8, 10)}日`;
    let month = parse('2025-06-01'), focusD = TODAY, from = null, to = null, hover = null, settle = 0;

    function build() {
      const t = h('table', 'cal__grid');
      t.setAttribute('role', 'grid'); t.setAttribute('aria-labelledby', 'calTitle');
      const hr = h('tr');
      WD.forEach((w) => { const th = h('th', null, w); th.scope = 'col'; th.setAttribute('aria-label', '星期' + w); hr.append(th); });
      const thead = h('thead'); thead.append(hr);
      const tb = h('tbody'), y = month.getFullYear(), m = month.getMonth();
      const lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      let tr = h('tr');
      for (let i = 0; i < lead; i++) tr.append(h('td'));
      for (let d = 1; d <= n; d++) {
        const s = iso(new Date(y, m, d)), td = h('td'), b = h('button', 'day', String(d));
        b.type = 'button'; b.dataset.d = s; b.tabIndex = -1;
        b.setAttribute('aria-label', `${m + 1}月${d}日 星期${WD[(lead + d - 1) % 7]}${s === TODAY ? '，今天' : ''}`);
        if (s === TODAY) { b.classList.add('is-today'); b.setAttribute('aria-current', 'date'); }
        if (s > TODAY) b.disabled = true;
        td.setAttribute('role', 'gridcell'); td.append(b); tr.append(td);
        if (tr.children.length === 7) { tb.append(tr); tr = h('tr'); }
      }
      if (tr.children.length) { while (tr.children.length < 7) tr.append(h('td')); tb.append(tr); }
      t.append(thead, tb);
      return t;
    }
    function paint() {
      const days = new Set(L.orders().map((o) => o.date));
      let a = from, b = to || (from && hover) || from;
      const preview = from && !to && hover && hover !== from;
      if (a && b < a) [a, b] = [b, a];
      const grid = view.querySelector('.cal__grid:not(.is-leaving)');
      if (!grid) return;
      $$('.day', grid).forEach((el) => {
        const d = el.dataset.d, inR = a && d >= a && d <= b;
        const real = d === from || (to && (d === a || d === b));
        el.classList.toggle('has-orders', days.has(d));
        el.classList.toggle('is-start', !!(real && d === a));
        el.classList.toggle('is-end', !!(real && d === b));
        el.classList.toggle('is-mid', !!(to && inR && d !== a && d !== b));
        const pv = !!(preview && inR && !real);
        el.classList.toggle('is-preview', pv);
        el.classList.toggle('is-pl', pv && d === a);
        el.classList.toggle('is-pr', pv && d === b);
        el.parentNode.setAttribute('aria-selected', String(!!(to && inR) || d === from));
        el.tabIndex = d === focusD ? 0 : -1;
      });
      if (!grid.querySelector('[tabindex="0"]')) { const f = grid.querySelector('.day:not(:disabled)'); if (f) f.tabIndex = 0; }
      $('#calNext').disabled = iso(month) >= TODAY.slice(0, 8) + '01';
    }
    function render(dir) {
      if (L.calSwap) {
        // motion I: direction-aware slide lives in motion-v2b.js
        const old = view.querySelector('.cal__grid:not(.is-leaving)'), g = build();
        title.textContent = `${month.getFullYear()} 年 ${month.getMonth() + 1} 月`;
        L.calSwap(view, old, g, dir);
        paint();
        return;
      }
      $$('.is-leaving', view).forEach((x) => x.remove());
      const old = view.firstElementChild, g = build();
      title.textContent = `${month.getFullYear()} 年 ${month.getMonth() + 1} 月`;
      if (!old || !dir || RM.matches) { view.replaceChildren(g); paint(); return; }
      const h0 = old.offsetHeight;
      old.classList.add('is-leaving');
      view.style.height = h0 + 'px';
      view.append(g); paint();
      const h1 = g.offsetHeight, o = { duration: 300, easing: EASE };
      requestAnimationFrame(() => (view.style.height = h1 + 'px'));
      clearTimeout(settle); settle = setTimeout(() => (view.style.height = ''), 320);
      old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 30}%)`, opacity: 0 }], o).onfinish = () => old.remove();
      g.animate([{ transform: `translateX(${dir * 30}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o);
    }
    function show(d, focus) {
      const m = parse(d.slice(0, 8) + '01'), dir = Math.sign(m - month);
      focusD = d;
      if (dir) { month = m; render(dir); } else paint();
      if (focus) { const b = view.querySelector(`.cal__grid:not(.is-leaving) [data-d="${d}"]`); if (b) b.focus({ preventScroll: true }); }
    }
    function side() {
      const has = from && to;
      $('#calRange').textContent = has ? (from === to ? md(from) : `${md(from)} – ${md(to)}`) : from ? `${md(from)} – 选择结束日期` : '未选择';
      if (has) {
        const r = L.orders().filter((o) => o.date >= from && o.date <= to);
        $('#calDays').textContent = Math.round((parse(to) - parse(from)) / 864e5) + 1 + ' 天';
        $('#calOrders').textContent = r.length + ' 条';
        $('#calSum').textContent = money(r.reduce((s, o) => s + o.amt, 0));
      } else ['#calDays', '#calOrders', '#calSum'].forEach((s) => ($(s).textContent = '–'));
      $('#calClear').disabled = !from;
      $('#calToOrders').disabled = !has;
    }
    function choose(d) {
      if (!from || to) { from = d; to = null; hover = null; }
      else { to = d; if (to < from) [from, to] = [to, from]; setDates(from, to); }
      focusD = d; paint(); side();
      if (to && L.onCalRange) L.onCalRange(view, from);
    }
    function setRangeTo(a, b) { from = a; to = b; hover = null; setDates(a, b); show(b); side(); if (L.onCalRange) L.onCalRange(view, a); }
    function clear() { from = to = hover = null; paint(); side(); }

    view.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (b) choose(b.dataset.d); });
    view.addEventListener('pointerover', (e) => { const b = e.target.closest('.day'); if (b && from && !to && hover !== b.dataset.d) { hover = b.dataset.d; paint(); } });
    view.addEventListener('pointerleave', () => { if (hover) { hover = null; paint(); } });
    view.addEventListener('focusin', (e) => { const b = e.target.closest('.day'); if (b) { focusD = b.dataset.d; if (from && !to) { hover = focusD; paint(); } } });
    view.addEventListener('keydown', (e) => {
      const b = e.target.closest('.day');
      if (!b) return;
      const d = b.dataset.d, dow = (parse(d).getDay() + 6) % 7;
      const shiftM = (n) => { const x = parse(d); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return iso(x); };
      const map = { ArrowLeft: () => add(d, -1), ArrowRight: () => add(d, 1), ArrowUp: () => add(d, -7), ArrowDown: () => add(d, 7), Home: () => add(d, -dow), End: () => add(d, 6 - dow), PageUp: () => shiftM(e.shiftKey ? -12 : -1), PageDown: () => shiftM(e.shiftKey ? 12 : 1) };
      if (!map[e.key]) return;
      e.preventDefault();
      let n = map[e.key]();
      if (n > TODAY) n = TODAY;
      if (from && !to) hover = n;
      show(n, true);
    });
    $('#calPrev').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); focusD = iso(month); render(-1); });
    $('#calNext').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); focusD = iso(month); render(1); });
    $('#calClear').addEventListener('click', () => { setDates(null); clear(); });
    $('#calToOrders').addEventListener('click', () => go('orders'));
    $$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.preset;
      if (p === '7') setRangeTo(add(TODAY, -6), TODAY);
      else if (p === 'month') setRangeTo(TODAY.slice(0, 8) + '01', TODAY);
      else setRangeTo('2025-05-01', '2025-05-31');
    }));
    L.onDatesCleared = clear;
    render(0); side();
  })();

  /* =========================================================
     react-dropzone — 文件
     ========================================================= */
  (() => {
    const dz = $('#dz'), input = $('#dzInput'), list = $('#fileList'), label = $('#dzLabel');
    const label0 = [...label.childNodes].map((n) => n.cloneNode(true));
    const MAX = 10 * 1024 * 1024;
    const okType = (type, name) => /^image\//.test(type) || type === 'application/pdf' || /\.pdf$/i.test(name || '');
    const size = (b) => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB');
    let depth = 0;

    function state(s) {
      dz.classList.toggle('is-accept', s === 'accept');
      dz.classList.toggle('is-reject', s === 'reject');
      if (s) label.textContent = s === 'accept' ? '松开即可上传' : '仅支持图片和 PDF';
      else label.replaceChildren(...label0.map((n) => n.cloneNode(true)));
    }
    const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    dz.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth++;
      const items = [...e.dataTransfer.items].filter((i) => i.kind === 'file');
      state(items.every((i) => !i.type || okType(i.type)) ? 'accept' : 'reject');
    });
    dz.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    dz.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) state(null); });
    dz.addEventListener('drop', (e) => { e.preventDefault(); depth = 0; state(null); addFiles(e.dataTransfer.files); });
    // a file dropped beside the zone must not navigate the page away
    addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    addEventListener('drop', (e) => { if (hasFiles(e)) e.preventDefault(); });
    dz.addEventListener('click', (e) => { if (e.target !== input) input.click(); });
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });

    function row(f, o = {}) {
      const li = h('li', 'file is-in'), th = h('div', 'file__th'), body = h('div'), nm = h('span', 'file__name', f.name);
      nm.dataset.tipTrunc = '';
      if (o.url) { const img = h('img'); img.alt = ''; img.src = o.url; th.append(img); }
      else th.textContent = /\.pdf$/i.test(f.name) ? 'PDF' : (f.name.split('.').pop() || '').slice(0, 4).toUpperCase();
      const meta = h('p', 'file__meta'), sz = h('span', null, size(f.size)), st = h('span', o.err ? null : 'file__st');
      meta.append(sz, st); body.append(nm, meta);
      const rm = h('button', 'icon-btn');
      rm.type = 'button'; rm.dataset.tip = '移除'; rm.setAttribute('aria-label', '移除 ' + f.name);
      rm.append(svgEl('<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7"/></svg>'));
      li.append(th, body, rm);
      li._st = st; li._url = o.url;
      if (o.err) { li.classList.add('is-error'); st.textContent = o.err; }
      else if (o.done) { li.classList.add('is-done'); st.textContent = o.done; st.className = 'file__done'; }
      else { const bar = h('div', 'file__bar'), i = h('i'); bar.append(i); body.append(bar); li._bar = i; }
      rm.addEventListener('click', () => remove(li));
      list.prepend(li);
      li.addEventListener('animationend', () => li.classList.remove('is-in'), { once: true });
      return li;
    }
    function remove(li) {
      hideTip();
      clearTimeout(li._t);
      if (li._batch && !li._finished) { li._finished = true; li._batch.left--; li._batch.cancelled++; checkBatch(li._batch); }
      const next = li.nextElementSibling || li.previousElementSibling;
      const gone = () => { li.remove(); if (li._url) URL.revokeObjectURL(li._url); (next ? next.querySelector('.icon-btn') : dz).focus({ preventScroll: true }); };
      if (L.fileRemove) return L.fileRemove(li, gone);
      if (RM.matches) return gone();
      li.style.height = li.offsetHeight + 'px';
      raf2(() => { li.style.height = '0px'; li.style.opacity = '0'; li.style.paddingTop = li.style.paddingBottom = '0px'; });
      setTimeout(gone, 220);
    }
    function checkBatch(b) {
      if (b.left || b.toasted) return;
      b.toasted = true;
      if (!b.ok.length) return;
      const names = b.ok.slice(0, 2).join('、') + (b.ok.length > 2 ? ` 等 ${b.ok.length} 个` : '');
      toast(`已上传 ${b.ok.length} 个文件`, { type: 'success', desc: names });
    }
    function upload(li, b, f) {
      let p = 0;
      const stepT = () => {
        p = Math.min(1, p + (0.06 + Math.random() * 0.16) * (f.size > 4e6 ? 0.6 : 1));
        li._bar.style.setProperty('--p', p.toFixed(3));
        li._st.textContent = p < 1 ? `上传中 ${Math.round(p * 100)}%` : '已上传';
        if (p < 1) { li._t = setTimeout(stepT, 160 + Math.random() * 220); return; }
        li._st.className = 'file__done'; li.classList.add('is-done');
        li._finished = true; b.left--; b.ok.push(f.name); checkBatch(b);
        if (L.onFileDone) L.onFileDone(li);
      };
      li._t = setTimeout(stepT, 200);
    }
    function addFiles(fl) {
      const files = [...(fl || [])];
      if (!files.length) return;
      const b = { left: 0, ok: [], cancelled: 0, toasted: false }, rej = [];
      files.forEach((f) => {
        let err = null;
        if (!okType(f.type, f.name)) err = '文件类型不支持，仅限图片和 PDF';
        else if (f.size > MAX) err = `超过 10 MB 上限（${size(f.size)}）`;
        if (err) { row(f, { err }); rej.push(f.name + '：' + err); return; }
        const url = /^image\//.test(f.type) ? URL.createObjectURL(f) : null;
        const li = row(f, { url });
        li._batch = b; b.left++;
        upload(li, b, f);
      });
      if (rej.length) toast(rej.length === 1 ? '1 个文件未添加' : `${rej.length} 个文件未添加`, { type: 'error', desc: rej[0] + (rej.length > 1 ? ` 等` : '') });
    }
    row({ name: '杭州云栖年度合同（续签）.pdf', size: 1153434 }, { done: '已上传 · 06-16' });
    row({ name: '5 月经营月报.pdf', size: 2516582 }, { done: '已上传 · 06-17' });
    $$('.file', list).forEach((li) => li.classList.remove('is-in'));
  })();

  /* =========================================================
     input-otp — 设置 → 二次验证
     ========================================================= */
  (() => {
    const ov = $('#otpDlg'), box = $('#otp'), inp = $('#otpIn'), slots = $$('.otp__s', box), err = $('#otpErr'), btn = $('#otpVerify');
    let busy = false, focused = false, run = 0;
    function paint() {
      const v = inp.value, act = focused && !busy ? Math.min(v.length, 5) : -1;
      slots.forEach((s, i) => {
        const ch = v[i] || '';
        if (s.textContent !== ch) {
          s.textContent = ch;
          if (ch && !RM.matches) { s.classList.remove('is-filled'); void s.offsetWidth; s.classList.add('is-filled'); }
        }
        s.classList.toggle('is-active', i === act);
        s.classList.toggle('is-caret', i === act && !ch);
      });
      btn.disabled = v.length !== 6 || busy;
    }
    const toEnd = () => { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (_) {} };
    function setVal(v, typed) {
      const was = inp.value.length;
      inp.value = v.replace(/\D/g, '').slice(0, 6);
      if (typed !== false) { box.classList.remove('is-error'); err.textContent = ''; }
      toEnd(); paint();
      if (inp.value.length === 6 && was < 6) verify();
    }
    inp.addEventListener('input', () => setVal(inp.value));
    inp.addEventListener('paste', (e) => { e.preventDefault(); setVal((e.clipboardData || window.clipboardData).getData('text')); });
    inp.addEventListener('focus', () => { focused = true; toEnd(); paint(); });
    inp.addEventListener('blur', () => { focused = false; paint(); });
    inp.addEventListener('pointerup', toEnd);
    inp.addEventListener('keydown', (e) => {
      if (/^Arrow(Left|Right)$|^Home$|^End$/.test(e.key)) { e.preventDefault(); return; }
      if (e.key === 'Enter' && inp.value.length === 6) { e.preventDefault(); verify(); }
    });
    function setBtn(loading) {
      btn.replaceChildren();
      if (loading) { const s = h('span', 'spin'); s.setAttribute('aria-hidden', 'true'); btn.append(s, '验证中…'); }
      else btn.textContent = '验证';
    }
    function verify() {
      if (busy || inp.value.length !== 6) return;
      busy = true; inp.readOnly = true; box.classList.add('is-busy'); setBtn(true); paint();
      const code = inp.value, id = ++run;
      wait(900).then(() => {
        if (id !== run || !ov.classList.contains('is-open')) return;
        busy = false; inp.readOnly = false; box.classList.remove('is-busy'); setBtn(false);
        if (code === '000000') {
          err.textContent = '验证码不正确，请重新输入';
          box.classList.add('is-error');
          if (L.otpError) L.otpError(box);
          else if (!RM.matches) { box.classList.remove('is-shake'); void box.offsetWidth; box.classList.add('is-shake'); }
          setVal('', false);
          inp.focus({ preventScroll: true });
          return;
        }
        const close = () => {
          if (id !== run || !ov.classList.contains('is-open')) return;
          closeDialog(ov);
          const item = $('[data-run="otp"]');
          if (item) item.textContent = '二次验证 · 已开启';
          toast('二次验证已开启', { type: 'success', desc: '登录新设备时需要输入验证器中的 6 位验证码' });
        };
        // motion L: slots turn success colour left→right, then the dialog closes
        if (L.otpSuccess) { busy = true; inp.readOnly = true; paint(); L.otpSuccess(box).then(close, close); }
        else close();
      });
    }
    box.addEventListener('animationend', () => box.classList.remove('is-shake'));
    btn.addEventListener('click', verify);
    ov.querySelector('[data-close]').addEventListener('click', () => { run++; closeDialog(ov); });
    RUN.otp = () => {
      run++; busy = false; inp.readOnly = false;
      if (L.otpReset) L.otpReset(box);
      box.classList.remove('is-busy', 'is-error', 'is-shake'); err.textContent = ''; setBtn(false);
      inp.value = ''; paint();
      openDialog(ov, inp);
    };
  })();
})();
