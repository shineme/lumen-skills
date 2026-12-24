/* Lumen v2 — motion, phase B (MOTION.md G, I, J, K, L). Loaded after motion-v2.js.
   Each component calls a hook on window.Lumen (tblSnap/tblAfter, holdDelete, calSwap/onCalRange,
   onTaskMoved, onFileDone/fileRemove, otpSuccess/otpError/otpReset); without this file they fall back
   to their plain behaviour. Every sequence goes through play(), which cancels the running animation for
   the same element + key before starting a new one, and every sequence has a reduced-motion branch. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, RM } = L;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const EASE_OUT = tok('--ease-out', 'cubic-bezier(.23,1,.32,1)');
  const IN_OUT = tok('--ease-in-out', 'cubic-bezier(.77,0,.175,1)');
  const SPRING_RAW = tok('--spring', '');
  const SPRING = SPRING_RAW && window.CSS && CSS.supports('transition-timing-function', SPRING_RAW) ? SPRING_RAW : 'cubic-bezier(.34,1.36,.64,1)';
  L.SPRING = SPRING;
  const reduced = () => RM.matches;

  function play(el, key, kf, o) {
    if (!el || !el.animate) return null;
    el._m = el._m || {};
    if (el._m[key]) el._m[key].cancel();
    let a;
    try { a = el.animate(kf, o); } catch (_) { return null; }
    el._m[key] = a;
    a.finished.then(() => { if (el._m && el._m[key] === a) delete el._m[key]; }, () => {});
    return a;
  }
  const stop = (el, key) => { if (el && el._m && el._m[key]) { el._m[key].cancel(); delete el._m[key]; } };
  const done = (a) => (a ? a.finished.then(() => true, () => false) : Promise.resolve(true));
  const svg = (s) => L.svgEl(s);

  /* ================= G. orders table ================= */
  const tbl = L.tbl, tbody = L.tbody, box = tbl.closest('.tablebox') || tbl.parentNode;
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  let ghosts = [];
  const pend = new Set(); // row checkboxes the reader just ticked (their row is re-rendered)
  const clearGhosts = () => { ghosts.forEach((g) => { stop(g, 'leave'); g.remove(); }); ghosts = []; };

  L.tblSnap = () => {
    const rows = new Map();
    for (const tr of tbody.children) {
      const id = tr.dataset.row;
      if (!id) continue;
      const cb = tr.querySelector('.check');
      rows.set(id, { tr, r: tr.getBoundingClientRect(), w: [...tr.cells].map((c) => c.getBoundingClientRect().width), ck: !!(cb && cb.checked) });
    }
    return { rows };
  };

  // filter / delete: the leaving row is lifted out of layout at once (an absolute ghost at its spot)
  function leave(o, del, bR) {
    const t = document.createElement('table'), tb = document.createElement('tbody'), tr = o.tr;
    t.className = tbl.className + ' m-ghost';
    t.setAttribute('aria-hidden', 'true'); t.inert = true;
    if (tr.getAnimations) tr.getAnimations().forEach((a) => a.cancel());
    [...tr.cells].forEach((c, i) => { c.style.width = o.w[i] + 'px'; });
    tb.append(tr); t.append(tb);
    Object.assign(t.style, {
      left: o.r.left - bR.left - box.clientLeft + box.scrollLeft + 'px',
      top: o.r.top - bR.top - box.clientTop + box.scrollTop + 'px',
      width: o.r.width + 'px',
    });
    box.append(t); ghosts.push(t);
    const kf = del ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-8px)' }] : [{ opacity: 1 }, { opacity: 0 }];
    const a = play(t, 'leave', kf, { duration: 150, easing: EASE_OUT, fill: 'forwards' });
    done(a).then((ok) => { if (ok) { t.remove(); ghosts = ghosts.filter((g) => g !== t); } });
  }
  // undo: the row comes back from the left, with a soft accent wash that fades over 1.2s
  function comeBack(tr) {
    const bg = getComputedStyle(tr).backgroundColor, soft = tok('--accent-soft', 'rgba(47,107,255,.1)');
    play(tr, 'enter', [{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT, fill: 'backwards' });
    play(tr, 'flash', [{ backgroundColor: soft }, { backgroundColor: bg }], { duration: 1200, easing: 'ease' });
  }

  L.tblAfter = (why, snap) => {
    const k = why && why.kind;
    const now = new Map();
    for (const tr of tbody.children) if (tr.dataset.row) now.set(tr.dataset.row, tr);
    // checkbox: rows that became checked draw their tick (CSS: fill, then draw 80ms later)
    now.forEach((tr, id) => {
      const cb = tr.querySelector('.check'), o = snap.rows.get(id);
      if (cb && cb.checked && (pend.has(id) || (o && !o.ck))) cb.classList.add('m-draw');
    });
    pend.clear();
    if (!k || k === 'page') return;
    clearGhosts();
    if (reduced()) {
      if (k === 'undo') why.ids.forEach((id) => { const tr = now.get(id); if (tr) play(tr, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); });
      return;
    }
    const dur = k === 'sort' || k === 'filter' ? 250 : 200, bR = box.getBoundingClientRect();
    // measure every survivor before the ghosts go in, then FLIP them from where they were
    const moves = [];
    snap.rows.forEach((o, id) => {
      const tr = now.get(id);
      if (!tr) return;
      const n = tr.getBoundingClientRect(), dx = o.r.left - n.left, dy = o.r.top - n.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) moves.push([tr, dx, dy]);
    });
    snap.rows.forEach((o, id) => { if (!now.has(id)) leave(o, k === 'delete', bR); });
    moves.forEach(([tr, dx, dy]) => play(tr, 'flip', [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: dur, easing: IN_OUT }));
    now.forEach((tr, id) => {
      if (snap.rows.has(id)) return;
      if (k === 'undo' && why.ids.includes(id)) comeBack(tr);
      else play(tr, 'enter', [{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: k === 'filter' ? 100 : 0, easing: EASE_OUT, fill: 'backwards' });
    });
  };
  tbody.addEventListener('change', (e) => { const id = e.target.dataset && e.target.dataset.id; if (id && e.target.checked) pend.add(id); }, true);
  // persistent checkboxes (select-all, status filter, columns) restart their draw on every tick
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches || !t.matches('.check') || !t.checked || tbody.contains(t)) return;
    t.classList.remove('m-draw'); void t.offsetWidth; t.classList.add('m-draw');
  }, true);

  /* G. bulk 删除: press and hold 1.2s; a danger layer wipes in, early release snaps back */
  (function holdToDelete() {
    const btn = $('#bulkDelete');
    if (!btn) return;
    const fill = document.createElement('span');
    fill.className = 'm-hold'; fill.setAttribute('aria-hidden', 'true'); fill.textContent = btn.textContent.trim();
    btn.append(fill); btn.classList.add('has-hold');
    btn.dataset.tip = '按住 1.2 秒删除'; btn.dataset.tipSide = 'top';
    btn.setAttribute('aria-label', '删除所选订单，按住 1.2 秒');
    L.holdDelete = true;
    let hold = null;
    const HID = 'inset(0 100% 0 0)', FULL = 'inset(0 0% 0 0)';
    function begin() {
      if (hold) return;
      L.hideTip();
      const a = reduced()
        ? play(fill, 'hold', [{ clipPath: FULL, opacity: 0 }, { clipPath: FULL, opacity: 1 }], { duration: 1200, easing: 'linear', fill: 'forwards' })
        : play(fill, 'hold', [{ clipPath: HID }, { clipPath: FULL }], { duration: 1200, easing: 'linear', fill: 'forwards' });
      hold = { t0: performance.now(), a };
      done(a).then((ok) => {
        if (!ok || !hold || hold.a !== a) return;
        hold = null;
        stop(fill, 'hold');
        L.deleteSelected();
      });
    }
    function release() {
      if (!hold) return;
      const h = hold; hold = null;
      const cs = getComputedStyle(fill), short = performance.now() - h.t0 < 300;
      if (reduced()) play(fill, 'hold', [{ clipPath: FULL, opacity: cs.opacity }, { clipPath: FULL, opacity: 0 }], { duration: 120, easing: EASE_OUT });
      else play(fill, 'hold', [{ clipPath: cs.clipPath }, { clipPath: HID }], { duration: 200, easing: EASE_OUT });
      if (short) L.toast('按住「删除」1.2 秒确认', { desc: '松开前不会删除任何订单' });
    }
    btn.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      begin();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, release));
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
    btn.addEventListener('blur', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  })();

  /* ================= I. calendar ================= */
  const stopAll = (el) => { if (el.getAnimations) el.getAnimations({ subtree: true }).forEach((a) => a.cancel()); };
  L.calSwap = (view, old, g, dir) => {
    $$('.cal__grid.is-leaving', view).forEach((x) => { stopAll(x); x.remove(); });
    if (!old || !dir) { view.style.height = ''; view.replaceChildren(g); return; }
    stopAll(old);
    if (reduced()) {
      view.style.height = ''; view.replaceChildren(g);
      play(g, 'slide', [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
      return;
    }
    const h0 = view.offsetHeight;
    old.classList.add('is-leaving'); old.setAttribute('aria-hidden', 'true');
    view.style.height = h0 + 'px';
    view.append(g);
    const h1 = g.offsetHeight, o = { duration: 250, easing: IN_OUT };
    if (h1 !== h0) requestAnimationFrame(() => { if (g.isConnected) view.style.height = h1 + 'px'; });
    // next month enters from the right (dir 1); both move together, blurred at the midpoint to mask the swap
    const out = play(old, 'slide', [{ transform: 'none', opacity: 1, filter: 'blur(0px)' }, { filter: 'blur(2px)', offset: 0.5 }, { transform: `translateX(${-dir * 24}px)`, opacity: 0, filter: 'blur(2px)' }], { ...o, fill: 'forwards' });
    const inn = play(g, 'slide', [{ transform: `translateX(${dir * 24}px)`, opacity: 0, filter: 'blur(2px)' }, { filter: 'blur(2px)', offset: 0.5 }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }], o);
    done(out).then((ok) => { if (ok) old.remove(); });
    done(inn).then((ok) => { if (ok && !g.classList.contains('is-leaving')) view.style.height = ''; });
  };
  // range fill: one ease-out sweep from the start day, 200ms, split across the in-range days
  const inv = (p) => 1 - Math.cbrt(1 - p); // inverse of an ease-out cubic
  L.onCalRange = (view) => {
    const grid = view.querySelector('.cal__grid:not(.is-leaving)');
    if (!grid) return;
    (grid._fill || []).forEach((a) => a.cancel());
    grid._fill = [];
    if (reduced() || view.querySelector('.cal__grid.is-leaving')) return;
    const days = $$('.day.is-mid, .day.is-end', grid).filter((d) => !d.classList.contains('is-start'));
    const n = days.length;
    days.forEach((d, i) => {
      const a0 = inv(i / n), a1 = inv((i + 1) / n), mid = d.classList.contains('is-mid');
      const p = mid ? 'transform' : 'opacity', off = mid ? 'scaleX(0)' : 0, on = mid ? 'scaleX(1)' : 1;
      const kf = [{ [p]: off, offset: 0 }, { [p]: off, offset: a0 }, { [p]: on, offset: a1 }, { [p]: on, offset: 1 }];
      try { grid._fill.push(d.animate(kf, mid ? { duration: 200, easing: 'linear', pseudoElement: '::before' } : { duration: 200, easing: 'linear' })); } catch (_) {}
    });
  };

  /* ================= J. board ================= */
  const CK = '<svg class="task__ck" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="m5 8.3 2.1 2.1 4-4.6" pathLength="1"/></svg>';
  $$('.task').forEach((t) => { if (!t.querySelector('.task__ck')) t.prepend(svg(CK)); });
  function burst(t, delay) {
    if (t._burst) t._burst.remove();
    const b = document.createElement('span');
    b.className = 'm-burst'; b.setAttribute('aria-hidden', 'true');
    t.append(b); t._burst = b;
    let last = null;
    // decoration fades only: six dots on a ring around the tick, in plain ink
    for (let i = 0; i < 6; i++) {
      const dot = document.createElement('i'), ang = (i * 60 - 90) * Math.PI / 180;
      dot.style.transform = `translate(${(Math.cos(ang) * 12).toFixed(1)}px,${(Math.sin(ang) * 12).toFixed(1)}px)`;
      b.append(dot);
      last = play(dot, 'burst', [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 320, delay, easing: 'ease', fill: 'backwards' });
    }
    done(last).then(() => { b.remove(); if (t._burst === b) t._burst = null; });
  }
  L.onTaskMoved = (t, from, to, settled) => {
    const ck = t.querySelector('.task__ck');
    if (!ck) return;
    const circle = ck.querySelector('circle'), path = ck.querySelector('path');
    if (to !== '完成' || from === '完成') { stop(circle, 'fill'); stop(path, 'draw'); stop(ck, 'fade'); if (t._burst) t._burst.remove(); return; }
    settled.then(() => {
      if (!t.closest('.col[data-col="完成"]')) return;
      if (reduced()) { play(ck, 'fade', [{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); return; }
      // 500ms timeline: circle fills 0–120, tick draws 80–400, burst in the last 20% (400+)
      play(circle, 'fill', [{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 120, easing: EASE_OUT });
      play(path, 'draw', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320, delay: 80, easing: EASE_OUT, fill: 'backwards' });
      burst(t, 400);
    });
  };

  /* ================= K. dropzone ================= */
  const FCK = '<svg class="file__ck" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 6.3 2.3 2.2 4.7-5" pathLength="1"/></svg>';
  $$('#fileList .file.is-done .file__done').forEach((s) => s.prepend(svg(FCK)));
  L.onFileDone = (li) => {
    const st = li._st;
    if (!st || st.querySelector('.file__ck')) return;
    const ic = svg(FCK);
    st.prepend(ic);
    if (reduced()) { play(ic, 'draw', [{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); return; }
    // the bar fades over 200ms (CSS); the tick starts drawing 60ms before it is gone
    play(ic.firstChild, 'draw', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: 140, easing: EASE_OUT, fill: 'backwards' });
  };
  L.fileRemove = (li, gone) => {
    if (li._rm) return;
    li._rm = true;
    li.style.pointerEvents = 'none';
    li.classList.remove('is-in');
    if (reduced()) { done(play(li, 'rm', [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })).then(gone); return; }
    const cs = getComputedStyle(li);
    // the row fades out early while its height closes, so the rows below move up in the same 220ms
    const a = play(li, 'rm', [
      { height: li.offsetHeight + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateX(-8px)', offset: 0.6 },
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, transform: 'translateX(-8px)' },
    ], { duration: 220, easing: IN_OUT, fill: 'forwards' });
    done(a).then(gone);
  };

  /* ================= L. OTP ================= */
  const slotsOf = (box) => $$('.otp__s', box);
  L.otpSuccess = (box) => {
    const ok = tok('--ok', '#16a34a'), okt = tok('--ok-text', '#15803d'), slots = slotsOf(box);
    let last = null;
    slots.forEach((s, i) => {
      last = reduced()
        ? play(s, 'ok', [{ borderColor: ok, color: okt }, { borderColor: ok, color: okt }], { duration: 120, endDelay: 240, fill: 'forwards' })
        : play(s, 'ok', [{ borderColor: ok, color: okt }], { duration: 150, delay: i * 30, endDelay: i === slots.length - 1 ? 260 : 0, easing: EASE_OUT, fill: 'forwards' });
    });
    return done(last);
  };
  L.otpError = (box) => {
    box.classList.remove('is-shake');
    if (reduced()) return;
    // three cycles in 300ms, settling smaller each time; the slots keep their danger tint until the next digit
    play(box, 'shake', [0, -6, 6, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)`, easing: 'ease-in-out' })), { duration: 300 });
  };
  L.otpReset = (box) => { stop(box, 'shake'); slotsOf(box).forEach((s) => stop(s, 'ok')); };
})();
