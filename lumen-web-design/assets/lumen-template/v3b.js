/* Lumen v3 — phase 2 (SPEC_V3.md): 6 Data Awakening (extends motion-v2's first load via Lumen.awaken),
   4 click-to-expand 转化率 detail, 8 3D hover + Y-flip with back faces, 9 spatial expansion of 今日任务.
   The 今日任务 card and its expansion both read the board's one list of tasks. Loaded after v3a.js. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L || !L.v3) return;
  const { $, $$, RM } = L;
  const V = L.v3;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const EASE_OUT = tok('--ease-out', 'cubic-bezier(.23,1,.32,1)');
  const reduced = () => RM.matches;
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const fmt = new Intl.NumberFormat('zh-CN');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ov = V.ov || $('#ov');
  const mods = V.mods || $$('#ov > .mod');

  /* ================= 6. Data Awakening ================= */
  // module order (hero, KPIs, then charts) with shrinking gaps; called from motion-v2's firstLoad
  const DEL = [0, 60, 100, 130, 150, 165, 175, 180];
  L.awaken = ({ play, base = 60 }) => {
    if (reduced()) return;
    mods.forEach((m, i) => {
      const d = base + (DEL[i] != null ? DEL[i] : 180);
      const p = m.dataset.flip != null ? 1000 : 900;
      play(m, 'enter', [{ opacity: 0, transform: `perspective(${p}px) translateY(12px)` }, { opacity: 1, transform: `perspective(${p}px) translateY(0)` }], { duration: 500, delay: d, easing: EASE_OUT, fill: 'backwards' });
      // KPI count-up from 0 (900ms ease-out) on the number-flow columns: the leading digit rolls up from 0,
      // the lower digits take one extra turn, so the figure reads as counting
      const fig = m.querySelector('[data-k]');
      if (fig) {
        $$('.nf__col', fig).forEach((col, j) => {
          const t = col._t != null ? col._t : 10;
          const from = j === 0 ? 10 : 0;
          play(col, 'roll', [{ transform: `translateY(${(-from * 1.2).toFixed(2)}em)` }, { transform: `translateY(${(-t * 1.2).toFixed(2)}em)` }], { duration: 900, delay: d, easing: EASE_OUT, fill: 'backwards' });
        });
        const delta = m.querySelector('.kpi__delta');
        if (delta) play(delta, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: d + 500, easing: EASE_OUT, fill: 'backwards' });
      }
      const spark = m.querySelector('.kpi__spark path');
      if (spark) play(spark, 'draw', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, delay: d + 60, easing: EASE_OUT, fill: 'backwards' });
      // trend: line draws left → right, then the area fades in, then the end dot
      const line = m.querySelector('.trend__line');
      if (line) {
        play(line, 'draw', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1000, delay: d + 80, easing: EASE_OUT, fill: 'backwards' });
        play(m.querySelector('.trend__area'), 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: d + 700, easing: EASE_OUT, fill: 'backwards' });
        play(m.querySelector('.trend__dot'), 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: d + 1000, easing: EASE_OUT, fill: 'backwards' });
      }
      // bars grow from their baseline, 40ms apart
      $$('.bars i', m).forEach((b, j) => play(b, 'grow', [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 600, delay: d + 80 + j * 40, easing: EASE_OUT, fill: 'backwards' }));
      $$('.uptime span', m).forEach((b, j) => play(b, 'grow', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 500, delay: d + 80 + j * 12, easing: EASE_OUT, fill: 'backwards' }));
      const tb = m.querySelector('.tbar3');
      if (tb) play(tb, 'grow', [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, delay: d + 80, easing: EASE_OUT, fill: 'backwards' });
    });
  };

  /* ================= 8. back faces + 3D hover & flip ================= */
  const WEEK = [168, 175, 182, 171, 190, 196, 202];      // 06-12 … 06-18, sums to 1,284 (7-day KPI)
  const WD = ['四', '五', '六', '日', '一', '二', '三'];
  const wk = $('#ordWeek');
  if (wk) {
    const max = Math.max(...WEEK);
    wk.replaceChildren(...WEEK.map((v, i) => {
      const li = el('li');
      li.setAttribute('aria-label', `06-${12 + i} 周${WD[i]} ${fmt.format(v)} 单`);
      const b = el('b', 'mono', String(v)), bar = el('i'), s = el('span', null, WD[i]);
      bar.style.setProperty('--v', (v / max).toFixed(3));
      b.setAttribute('aria-hidden', 'true'); s.setAttribute('aria-hidden', 'true'); bar.setAttribute('aria-hidden', 'true');
      if (i === WEEK.length - 1) li.className = 'is-today';
      li.append(b, bar, s); return li;
    }));
  }
  const HOURS = [320, 210, 150, 110, 95, 120, 260, 610, 980, 1240, 1380, 1420, 1350, 1290, 1310, 1360, 1400, 1460, 1580, 1720, 1890, 1960, 1530, 820];
  const hr = $('#usersHour');
  if (hr) {
    const W = 240, H = 80, hi = Math.max(...HOURS);
    const pts = HOURS.map((v, i) => `${i ? 'L' : 'M'}${((i / 23) * W).toFixed(1)} ${(H - 4 - (v / hi) * (H - 8)).toFixed(1)}`).join('');
    hr.querySelector('.hr__line').setAttribute('d', pts);
    hr.querySelector('.hr__area').setAttribute('d', `${pts}L${W} ${H}L0 ${H}Z`);
  }

  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const FLIP_MS = 600;
  const FLIP_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 0 1 9.6-3.7M13.5 8a5.5 5.5 0 0 1-9.6 3.7"/><path d="M12.5 1.8v2.8H9.7M3.5 14.2v-2.8h2.8"/></svg>';
  // spring, with its overshoot halved so a 180° turn settles a few degrees past rather than twenty
  const flipEase = (t) => { const k = V.spring(t); return k > 1 ? 1 + (k - 1) * 0.5 : k; };
  $$('#ov > .mod[data-flip]').forEach((m) => {
    const front = m.querySelector('.mod__front'), back = m.querySelector('.mod__back');
    if (!front || !back) return;
    const name = m.getAttribute('aria-label');
    const btn = L.svgEl(`<button class="mod__flip" type="button" aria-pressed="false">${FLIP_ICON}</button>`);
    btn.setAttribute('aria-label', `翻到背面：${name}详情`);
    m.append(btn);
    const st = { a: 0, from: 0, to: 0, t0: 0, raf: 0, back: false };
    const faces = (b) => {
      if (b === st.back && m.classList.contains('is-ready')) return;
      st.back = b; m.classList.add('is-ready');
      m.classList.toggle('is-back', b);
      front.toggleAttribute('inert', b); front.setAttribute('aria-hidden', String(b));
      back.toggleAttribute('inert', !b); back.setAttribute('aria-hidden', String(!b));
    };
    const render = () => {
      const b = st.a > 90;
      faces(b);
      m.style.setProperty('--fy', (b ? st.a - 180 : st.a).toFixed(2));
      m.style.setProperty('--fs', Math.abs(Math.cos((st.a * Math.PI) / 180)).toFixed(3));
    };
    const step = (now) => {
      const e = clamp01((now - st.t0) / FLIP_MS);
      st.a = st.from + (st.to - st.from) * flipEase(e);
      render();
      if (e < 1) { st.raf = requestAnimationFrame(step); return; }
      st.raf = 0; st.a = st.to; render();
      m.classList.remove('is-flipping');
      m.style.removeProperty('--fs');
    };
    const onBack = () => {
      // the back's chart draws as it turns into view
      if (reduced()) return;
      $$('.wk i', back).forEach((b, j) => b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 500, delay: 180 + j * 40, easing: EASE_OUT, fill: 'backwards' }));
      const ln = back.querySelector('.hr__line');
      if (ln) {
        ln.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 800, delay: 200, easing: EASE_OUT, fill: 'backwards' });
        back.querySelector('.hr__area').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 700, easing: EASE_OUT, fill: 'backwards' });
      }
      $$('.svc li', back).forEach((li, j) => li.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 220 + j * 30, easing: EASE_OUT, fill: 'backwards' }));
    };
    function flip(toBack) {
      if (ov.classList.contains('is-stacked')) return;
      st.to = toBack ? 180 : 0;
      btn.setAttribute('aria-pressed', String(toBack));
      btn.setAttribute('aria-label', toBack ? `翻回正面：${name}` : `翻到背面：${name}详情`);
      if (toBack) onBack();
      if (reduced()) {
        cancelAnimationFrame(st.raf); st.raf = 0; st.a = st.to; render();
        m.querySelector('.mod__inner').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'linear' });
        return;
      }
      st.from = st.a; st.t0 = performance.now();          // interruptible: turn from the current angle
      m.classList.add('is-flipping');
      if (!st.raf) st.raf = requestAnimationFrame(step);
    }
    faces(false);
    btn.addEventListener('click', (e) => { e.stopPropagation(); flip(st.to === 0); });
    m.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, [data-drag]') || m.classList.contains('is-dragged')) return;
      if (getSelection && String(getSelection())) return;
      flip(st.to === 0);
    });
    m.classList.add('is-flippable');
    m._flip = flip;
  });
  // a lifted card under hover, only where hover is real
  const hoverSync = () => ov && ov.classList.toggle('can-lift', canHover.matches);
  hoverSync(); canHover.addEventListener('change', hoverSync);

  /* ================= shared in-place expansion (FLIP from a source rect) ================= */
  let active = null;
  function expander(o) {
    const wrap = o.wrap, panel = $('.xp__panel', wrap), scrim = $('.xp__scrim', wrap), body = $('.xp__body', wrap);
    let open = false, anims = [], lastFocus = null;
    const kill = () => { anims.forEach((a) => a.cancel()); anims = []; };
    const run = (n, kf, opt) => { if (!n) return null; const a = n.animate(kf, opt); anims.push(a); return a; };
    const fromXf = (S, F) => `translate(${(S.left - F.left).toFixed(1)}px, ${(S.top - F.top).toFixed(1)}px) scale(${(S.width / F.width).toFixed(4)}, ${(S.height / F.height).toFixed(4)})`;
    const focusables = () => $$('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])', panel).filter((x) => x.offsetParent);
    function show() {
      if (open) return;
      if (active && active !== api) active.hide(true);
      open = true; active = api;
      if (!lastFocus || wrap.hidden) lastFocus = document.activeElement;
      const was = !wrap.hidden, cur = was ? getComputedStyle(panel).transform : 'none';
      kill();
      if (o.build) o.build();
      wrap.hidden = false;
      document.body.classList.add('is-xp');
      o.ctl.setAttribute('aria-expanded', 'true');
      o.hideSrc(true); if (o.onOpen) o.onOpen();
      const S = o.src.getBoundingClientRect(), F = panel.getBoundingClientRect();
      if (reduced()) run(wrap, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'linear' });
      else {
        const start = was && cur !== 'none' ? cur : fromXf(S, F);
        run(panel, [{ transform: start, opacity: was ? 1 : 0 }, { opacity: 1, offset: 0.18 }, { transform: 'none', opacity: 1 }], { duration: o.dur, easing: EASE_OUT });
        run(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: o.dur, easing: EASE_OUT });
        o.layers().forEach(([n, delay]) => run(n, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay, easing: EASE_OUT, fill: 'backwards' }));
        if (o.extra) o.extra(run);
      }
      const f = $('[data-xclose].icon-btn', panel) || focusables()[0];
      if (f) f.focus({ preventScroll: true });
    }
    function hide(instant) {
      if (!open) return;
      open = false; if (active === api) active = null;
      const cur = getComputedStyle(panel).transform;
      kill();
      o.ctl.setAttribute('aria-expanded', 'false');
      if (o.onClose) o.onClose();                         // the rest of the grid restores at the same time
      const finish = () => {
        if (open) return;
        kill(); wrap.hidden = true;
        if (!active) document.body.classList.remove('is-xp');
        o.hideSrc(false);
        const back = lastFocus && lastFocus.isConnected && lastFocus !== document.body ? lastFocus : o.src;
        lastFocus = null;
        if (!instant && back && back.focus) back.focus({ preventScroll: true });
      };
      if (instant) { finish(); return; }
      const S = o.src.getBoundingClientRect(), F = panel.getBoundingClientRect();
      let last;
      if (reduced()) last = run(wrap, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'linear', fill: 'forwards' });
      else {
        run(body, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'linear', fill: 'forwards' });
        run(scrim, [{ opacity: 1 }, { opacity: 0 }], { duration: o.closeDur, easing: EASE_OUT, fill: 'forwards' });
        last = run(panel, [{ transform: cur, opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: fromXf(S, F), opacity: 0 }], { duration: o.closeDur, easing: EASE_OUT, fill: 'forwards' });
      }
      last.finished.then(finish, () => {});
    }
    $$('[data-xclose]', wrap).forEach((b) => b.addEventListener('click', () => hide()));
    const api = { show, hide, wrap, panel, isOpen: () => open, focusables };
    return api;
  }
  // Esc closes, Tab stays inside the open panel
  document.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); active.hide(); return; }
    if (e.key === 'Tab') {
      const f = active.focusables();
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (!active.panel.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
      else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }, true);

  /* ================= 4. 转化率 查看详情: expands from the button ================= */
  const more = $('#convMore'), convXp = $('#convXp');
  if (more && convXp) {
    more.setAttribute('aria-controls', 'convXp'); more.setAttribute('aria-expanded', 'false');
    const xp = expander({
      wrap: convXp, src: more, ctl: more, dur: 360, closeDur: 260,
      hideSrc: (h) => more.classList.toggle('is-src', h),
      layers: () => [[$('.xp__body', convXp), 120]],
      extra: () => $$('.fun i', convXp).forEach((b, j) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 500, delay: 200 + j * 60, easing: EASE_OUT, fill: 'backwards' })),
    });
    more.addEventListener('click', (e) => { e.stopPropagation(); xp.show(); });
    V.openConv = xp.show;
  }

  /* ================= 今日任务: one list, read from the board ================= */
  const board = $('#boardCols');
  const STATES = ['待办', '进行中', '完成'];
  const readTasks = () => $$('.col', board).flatMap((c) => $$('.col__list > .task', c).map((t) => {
    const who = t.querySelector('.who');
    return {
      s: c.dataset.col,
      title: (t.querySelector('.task__t') || {}).textContent || '',
      tag: (t.querySelector('.tag') || {}).textContent || '',
      due: (t.querySelector('.task__m .mono') || {}).textContent || '',
      who: who ? who.textContent : '', whoName: who ? who.getAttribute('aria-label') || who.textContent : '',
    };
  }));
  const tasksMod = $('#ov > .mod[data-mod="tasks"]'), openBtn = $('#tasksOpen');
  function syncTasks() {
    if (!board) return;
    const l = readTasks(), n = { 待办: 0, 进行中: 0, 完成: 0 };
    l.forEach((t) => { if (n[t.s] != null) n[t.s]++; });
    const set = (id, v) => { const x = $('#' + id); if (x && x.textContent !== String(v)) x.textContent = v; };
    set('tkAll', l.length); set('tkDoing', n.进行中); set('tkTodo', n.待办); set('tkDoing2', n.进行中); set('tkDone', n.完成);
    const bar = $('#tkBar');
    if (bar) STATES.forEach((s, i) => { if (bar.children[i]) bar.children[i].style.flex = String(n[s]); });
    if (openBtn) openBtn.setAttribute('aria-label', `展开今日任务：${l.length} 项，待办 ${n.待办}，进行中 ${n.进行中}，完成 ${n.完成}`);
    const meta = $('#taskXpMeta');
    if (meta) meta.textContent = `06-18 · ${l.length} 项 · ${n.进行中} 进行中`;
  }
  if (board) {
    syncTasks();
    new MutationObserver(syncTasks).observe(board, { childList: true, subtree: true });
  }

  /* ================= 9. spatial expansion of 今日任务 ================= */
  const taskXp = $('#taskXp'), txList = $('#taskXpList');
  if (tasksMod && openBtn && taskXp && txList) {
    openBtn.setAttribute('aria-controls', 'taskXp'); openBtn.setAttribute('aria-expanded', 'false');
    const build = () => {
      syncTasks();
      txList.replaceChildren(...readTasks().map((t) => {
        const li = el('li', 'tx__card');
        const top = el('p', 'tx__top');
        const pill = el('span', 'tx__st', t.s); pill.dataset.s = t.s;
        top.append(pill, el('span', 'mono tx__due', t.due));
        const title = el('p', 'tx__t', t.title);
        const foot = el('p', 'tx__m');
        if (t.tag) foot.append(el('span', 'tag', t.tag));
        const w = el('span', 'who', t.who); w.setAttribute('aria-label', t.whoName); w.title = t.whoName;
        foot.append(w);
        li.append(top, title, foot);
        return li;
      }));
    };
    const xp = expander({
      wrap: taskXp, src: tasksMod, ctl: openBtn, dur: 450, closeDur: 380, build,
      hideSrc: (h) => tasksMod.classList.toggle('is-source', h),
      onOpen: () => ov.classList.add('is-receding'),
      onClose: () => ov.classList.remove('is-receding'),
      // layered: header, then the cards 30ms apart, then the footer actions
      layers: () => {
        const cards = $$('.tx__card', txList), out = [[$('.xp__head', taskXp), 140]];
        cards.forEach((c, i) => out.push([c, 200 + i * 30]));
        out.push([$('.xp__acts', taskXp), 200 + cards.length * 30 + 60]);
        return out;
      },
    });
    openBtn.addEventListener('click', (e) => { e.stopPropagation(); xp.show(); });
    $('#taskXpBoard').addEventListener('click', () => {
      xp.hide(true);
      L.go('board'); history.replaceState(null, '', '#board');
      const first = $('#boardCols .col[data-col="进行中"] .task') || $('#boardCols .task');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), reduced() ? 0 : 500);
    });
    V.openTasks = xp.show;
  }
})();
