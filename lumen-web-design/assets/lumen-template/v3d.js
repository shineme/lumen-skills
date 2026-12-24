/* Lumen v3 — phase 3d: 聚合 — the overview modules gather into a 3D stack at the grid centre, and spread back.
   Sets .is-stacked (read by v3a / v3b / v3c to block flip, detail and drag) and data-stacked. Loaded after v3c.js. */
(() => {
  'use strict';
  const ov = document.getElementById('ov');
  const btn = document.getElementById('aggBtn');
  if (!ov || !btn) return;
  const root = document.documentElement;
  const tok = (n, f) => getComputedStyle(root).getPropertyValue(n).trim() || f;
  const SPRING = tok('--spring', 'cubic-bezier(.34,1.56,.64,1)');
  const MOVE = 'cubic-bezier(.77,0,.175,1)';
  const RM = (window.Lumen && window.Lumen.RM) || matchMedia('(prefers-reduced-motion: reduce)');
  const mods = () => [...ov.children].filter((c) => c.classList.contains('mod'));

  let on = false, anims = [], fade = null, gen = 0;

  // stop whatever is running; return each module's current transform so a reversal starts where it is
  function halt() {
    const now = new Map(mods().map((m) => [m, getComputedStyle(m).transform]));
    anims.forEach((a) => a.cancel()); anims = [];
    if (fade) { fade.cancel(); fade = null; }
    return now;
  }
  const lock = (v) => mods().forEach((m, i, a) => {
    m.style.zIndex = v ? String(a.length - i) : '';
    [...m.children].forEach((c) => { c.inert = v; });
  });
  function clear() {
    ov.classList.remove('is-stacked'); ov.removeAttribute('data-stacked');
    lock(false);
  }
  function setLabel() {
    btn.textContent = on ? '展开' : '聚合';
    btn.setAttribute('aria-pressed', String(on));
  }

  function targets() {
    const g = ov.getBoundingClientRect(), cx = g.left + g.width / 2, cy = g.top + g.height / 2;
    return mods().map((m, i) => {
      const r = m.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      return { m, i, d: Math.hypot(dx, dy),
        t: `translate(${dx}px, ${dy}px) translateY(${-i * 6}px) translateZ(${-i * 18}px) rotateX(8deg) scale(.55)` };
    });
  }

  function stack() {
    const from = halt();
    on = true; setLabel();
    ov.classList.add('is-stacked'); ov.setAttribute('data-stacked', '');
    lock(true);
    const ts = targets();                                   // rects recorded after cancel: the untransformed layout
    if (RM.matches) {
      ts.forEach(({ m, t }) => anims.push(m.animate([{ transform: t }, { transform: t }], { duration: 1, fill: 'forwards' })));
      fade = ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      return;
    }
    const order = [...ts].sort((a, b) => b.d - a.d);        // outermost first
    order.forEach(({ m, t }, k) => {
      const f = from.get(m);
      anims.push(m.animate([{ transform: f && f !== 'none' ? f : 'none' }, { transform: t }],
        { duration: 600, delay: k * 25, easing: MOVE, fill: 'forwards' }));
    });
  }

  function spread() {
    const from = halt();
    on = false; setLabel();
    const my = ++gen;
    if (RM.matches) {
      clear();
      fade = ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      return;
    }
    const order = targets().sort((a, b) => a.d - b.d);      // innermost first (distances from layout, transforms cancelled)
    const run = order.map(({ m }, k) => {
      const f = from.get(m) || 'none';
      const a = m.animate([{ transform: f }, { transform: 'none' }], { duration: 600, delay: k * 25, easing: SPRING, fill: 'forwards' });
      anims.push(a);
      return a.finished;
    });
    Promise.all(run).then(() => {
      if (my !== gen || on) return;
      anims.forEach((a) => a.cancel()); anims = [];
      clear();
    }, () => {});
  }

  const toggle = () => (on ? spread() : stack());
  btn.addEventListener('click', toggle);
  // the stack itself expands on click
  ov.addEventListener('click', (e) => {
    if (!on) return;
    e.stopPropagation(); e.preventDefault();
    spread();
  }, true);
  // keyboard on a stacked module: Escape / Enter / Space spread it
  ov.addEventListener('keydown', (e) => {
    if (!on) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); spread(); }
  }, true);
})();
