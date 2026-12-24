/* Lumen v3 — phase 3c (SPEC_V3.md 7): Free Module Drag on the overview grid.
   Hold 180ms to pick a module, drag to reorder (FLIP 250ms), release springs it home (--spring 500ms).
   Keyboard: Space pick / drop, arrows move, Esc cancel. Loaded after v3b.js. */
(() => {
  'use strict';
  const ov = document.getElementById('ov');
  if (!ov) return;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const SPRING = tok('--spring', 'cubic-bezier(.34,1.56,.64,1)');
  const MOVE = tok('--ease-in-out', 'cubic-bezier(.77,0,.175,1)');
  const RM = (window.Lumen && window.Lumen.RM) || matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => RM.matches;
  const stacked = () => ov.classList.contains('is-stacked');
  const list = () => [...ov.children].filter((c) => c.classList.contains('mod'));
  const name = (m) => m.getAttribute('aria-label') || '模块';
  const pos = (m) => { const a = list(); return `位置 ${a.indexOf(m) + 1} / ${a.length}`; };

  const live = document.createElement('p');
  live.className = 'sr'; live.setAttribute('aria-live', 'assertive');
  document.body.append(live);
  const say = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };

  list().forEach((m) => { if (!m.hasAttribute('tabindex')) m.tabIndex = 0; m.setAttribute('aria-roledescription', '可拖动模块'); });

  const flipAnims = new WeakMap();
  // move m to index idx; FLIP every module whose box moved (m too when `self`)
  function place(m, idx, self) {
    const items = list(), from = items.indexOf(m);
    if (idx === from || idx < 0 || idx >= items.length) return false;
    const before = new Map(items.map((x) => [x, x.getBoundingClientRect()]));
    const ref = items[idx], focused = document.activeElement === m;
    if (d) d.moving = true;
    ov.insertBefore(m, idx > from ? ref.nextSibling : ref);
    if (focused) m.focus({ preventScroll: true });
    if (d) d.moving = false;
    if (reduced()) return true;
    items.forEach((x) => {
      if (x === m && !self) return;
      const old = flipAnims.get(x);
      if (old) old.cancel();
      const a = before.get(x), b = x.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      flipAnims.set(x, x.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 250, easing: MOVE }));
    });
    return true;
  }

  let pend = null, d = null, eatClick = false;

  function pick(m, kb, x, y) {
    const r = m.getBoundingClientRect();
    d = { m, kb, start: list().indexOf(m), ox: x - r.left, oy: y - r.top, tx: 0, ty: 0, last: null, moving: false };
    m.classList.add('is-drag'); ov.classList.add('is-dragging');
    say(`已拿起${name(m)}，${pos(m)}。${kb ? '方向键移动，空格放下，Esc 取消。' : ''}`);
  }

  function drop(cancel) {
    if (!d) return;
    const { m, tx, ty, start } = d;
    if (cancel) place(m, start, true);
    m.classList.remove('is-drag'); ov.classList.remove('is-dragging');
    m.style.translate = '';
    if (!reduced() && (tx || ty)) {
      m.animate([{ translate: `${tx}px ${ty}px`, scale: 1.03 }, { translate: '0 0', scale: 1 }], { duration: 500, easing: SPRING });
    }
    say(cancel ? `已取消，${name(m)}回到${pos(m)}` : `${name(m)}已放到${pos(m)}`);
    d = null;
  }

  // pointer: layout boxes (offset*) so running FLIPs don't feed back into the hit test
  function follow(x, y) {
    const m = d.m, P = m.offsetParent || ov, pr = P.getBoundingClientRect();
    const bx = pr.left + P.clientLeft, by = pr.top + P.clientTop;
    const px = x - bx, py = y - by;
    const hit = list().find((o) => o !== m && px >= o.offsetLeft && px < o.offsetLeft + o.offsetWidth && py >= o.offsetTop && py < o.offsetTop + o.offsetHeight);
    if (hit !== d.last) { d.last = null; if (hit && place(m, list().indexOf(hit), false)) d.last = hit; }
    d.tx = x - d.ox - (bx + m.offsetLeft); d.ty = y - d.oy - (by + m.offsetTop);
    if (!reduced()) m.style.translate = `${d.tx}px ${d.ty}px`;
  }

  ov.addEventListener('pointerdown', (e) => {
    const m = e.target.closest('#ov > .mod');
    if (!m || d || stacked() || m.classList.contains('is-busy') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = { m, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    p.timer = setTimeout(() => {
      if (pend !== p) return;
      pend = null;
      pick(m, false, p.x, p.y); d.id = p.id;
      try { m.setPointerCapture(p.id); } catch (_) {}
      follow(p.x, p.y);
    }, 180);
    pend = p;
  });
  window.addEventListener('pointermove', (e) => {
    if (pend && e.pointerId === pend.id) {
      pend.x = e.clientX; pend.y = e.clientY;
      if (Math.hypot(e.clientX - pend.x0, e.clientY - pend.y0) > 4) { clearTimeout(pend.timer); pend = null; }
      return;
    }
    if (d && !d.kb && e.pointerId === d.id) { e.preventDefault(); follow(e.clientX, e.clientY); }
  }, { passive: false });
  const end = (e) => {
    if (pend && e.pointerId === pend.id) { clearTimeout(pend.timer); pend = null; return; }   // short press: normal click
    if (d && !d.kb && e.pointerId === d.id) {
      drop(e.type === 'pointercancel');
      eatClick = true; setTimeout(() => { eatClick = false; }, 60);
    }
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  window.addEventListener('click', (e) => { if (eatClick) { e.stopPropagation(); e.preventDefault(); eatClick = false; } }, true);
  ov.addEventListener('touchmove', (e) => { if (d && !d.kb) e.preventDefault(); }, { passive: false });
  ov.addEventListener('contextmenu', (e) => { if (d || pend) e.preventDefault(); });

  // keyboard
  function rowTarget(m, dir) {
    const items = list(), cx = m.offsetLeft + m.offsetWidth / 2;
    const rows = items.filter((o) => (dir < 0 ? o.offsetTop < m.offsetTop - 1 : o.offsetTop > m.offsetTop + 1));
    if (!rows.length) return -1;
    const rowTop = dir < 0 ? Math.max(...rows.map((o) => o.offsetTop)) : Math.min(...rows.map((o) => o.offsetTop));
    let best = null, bd = Infinity;
    rows.filter((o) => Math.abs(o.offsetTop - rowTop) < 2).forEach((o) => {
      const dd = Math.abs(o.offsetLeft + o.offsetWidth / 2 - cx);
      if (dd < bd) { bd = dd; best = o; }
    });
    return items.indexOf(best);
  }
  ov.addEventListener('keydown', (e) => {
    const m = e.target;
    if (!(m instanceof Element) || !m.matches('#ov > .mod')) return;
    if (d && d.kb && d.m === m) {
      const i = list().indexOf(m);
      let to = null;
      if (e.key === ' ' || e.key === 'Enter') drop(false);
      else if (e.key === 'Escape') drop(true);
      else if (e.key === 'ArrowLeft') to = i - 1;
      else if (e.key === 'ArrowRight') to = i + 1;
      else if (e.key === 'ArrowUp') to = rowTarget(m, -1);
      else if (e.key === 'ArrowDown') to = rowTarget(m, 1);
      else return;
      e.preventDefault(); e.stopPropagation();
      if (to !== null && place(m, to, true)) say(`${name(m)}，${pos(m)}`);
      return;
    }
    if (e.key === ' ' && !d && !stacked()) { e.preventDefault(); e.stopPropagation(); pick(m, true, 0, 0); }
  });
  ov.addEventListener('focusout', (e) => { if (d && d.kb && e.target === d.m && !d.moving) drop(false); });
})();
