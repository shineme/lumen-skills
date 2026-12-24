/* Lumen v5 — phase F (SPEC_V5.md 1–2). Vanilla JS, loaded last, after the vendored libraries
   (vendor/lenis.min.js, gsap.min.js, ScrollTrigger.min.js, SplitText.min.js, Flip.min.js).
   1 Lenis smooth scroll (wheel only, lerp .1) on the GSAP ticker, feeding ScrollTrigger.update. Anchor jumps
     (sidebar, dock, ⌘K, TOC, in-page links) go through Lumen.smoothTo → lenis.scrollTo, 1.0s ease-in-out-expo.
     Lenis stops while a dialog, ⌘K, the order drawer or a spatial expansion is open, and resumes after.
   2 「2026 年度回顾」 (#recap): SplitText masked headline, a sticky stage held for 250vh with four scrubbed
     chapters, and a Flip moment where 12 month tiles re-lay out as a ranked list on 营收.
     The stage is held with position: sticky (ScrollTrigger reads the progress) rather than a ScrollTrigger pin,
     so the drawer's background scale (a transform on .layout) can't knock a fixed pin out of place.
   Every library is guarded: no Lenis → native scroll; no GSAP/ScrollTrigger → IntersectionObserver reveals and
   stacked chapters. Reduced motion → no smooth scroll, no scrub, ≤120ms opacity. All figures are mock (演示数据). */
(() => {
  const L = window.Lumen || (window.Lumen = {});
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const G = window.gsap || null;
  const ST = G && window.ScrollTrigger ? window.ScrollTrigger : null;
  const SPLIT = G && window.SplitText ? window.SplitText : null;
  const FLIP = G && window.Flip ? window.Flip : null;
  if (G) { try { G.registerPlugin(...[ST, SPLIT, FLIP].filter(Boolean)); } catch (_) {} }

  /* ================= 1. Lenis ================= */
  // nested scroll areas keep their own native scrolling
  const NESTED = '.tablebox, .v4c-pane--r, .v4c-cs__menu, .v4-lbl, .v4e-toc, .cmd__body, #cmdList, .xp__panel, .v4d__body, #orderDlg .dlg, .v4e-cal';
  const NESTED_X = '.v4e-tbl, .v4e-code pre, .board';
  const markNested = () => {
    $$(NESTED).forEach((el) => el.setAttribute('data-lenis-prevent', ''));
    $$(NESTED_X).forEach((el) => el.setAttribute('data-lenis-prevent-horizontal', ''));
  };
  markNested();
  addEventListener('load', markNested);

  const expoInOut = (t) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2);
  let lenis = null, tick = null, pending = null, refreshT = 0;

  // anything modal on screen? (a closing overlay has already dropped .is-open, so jumps queued by ⌘K run at once)
  const blocked = () => !!(
    $('.overlay.is-open') || $('#orderSheet.is-open') ||
    document.body.classList.contains('is-xp') || root.classList.contains('v4b-lock')
  );
  const jump = (el) => lenis.scrollTo(el, { duration: 1, easing: expoInOut, force: true });
  function sync() {
    if (!lenis) return;
    if (blocked()) { if (!lenis.isStopped) lenis.stop(); return; }
    if (lenis.isStopped) {
      lenis.start();
      if (pending) { const el = pending; pending = null; jump(el); }
      queueRefresh();
    }
  }
  // used by v2.js go() and the changelog TOC; returns false when Lenis isn't running so they scroll natively
  L.smoothTo = (el) => {
    if (!lenis || !el) return false;
    if (lenis.isStopped) { pending = el; return true; } // runs as soon as the dialog / drawer closes
    jump(el);
    return true;
  };

  function lenisOn() {
    if (lenis || typeof window.Lenis !== 'function' || RM.matches) return;
    try {
      lenis = new window.Lenis({
        lerp: 0.1, smoothWheel: true, syncTouch: false, // wheel only; touch stays native
        allowNestedScroll: true, anchors: false, autoRaf: !G,
        prevent: (n) => !!(n.matches && n.matches(NESTED)),
      });
    } catch (_) { lenis = null; return; }
    if (G) { tick = (t) => lenis && lenis.raf(t * 1000); G.ticker.add(tick); G.ticker.lagSmoothing(0); }
    if (ST) lenis.on('scroll', ST.update);
    sync();
  }
  function lenisOff() {
    if (!lenis) return;
    if (tick) { G.ticker.remove(tick); G.ticker.lagSmoothing(500, 33); tick = null; }
    lenis.destroy(); lenis = null; pending = null;
  }
  lenisOn();
  RM.addEventListener('change', () => (RM.matches ? lenisOff() : lenisOn()));

  const mo = new MutationObserver(sync);
  [root, document.body, ...$$('.overlay'), $('#orderSheet')].filter(Boolean)
    .forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['class', 'hidden'] }));

  // plain in-page links (logo, any #id link nobody else handles) take the same eased jump
  document.addEventListener('click', (e) => {
    if (!lenis || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    let id = a.getAttribute('href').slice(1);
    try { id = decodeURIComponent(id); } catch (_) {}
    if (!id || id.includes('=')) return; // #order=… belongs to the drawer
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    if (L.go && el.matches('.main > .sec')) L.go(id); else L.smoothTo(el);
    history.replaceState(null, '', '#' + id);
  });

  function queueRefresh() {
    if (!ST) return;
    clearTimeout(refreshT);
    refreshT = setTimeout(() => { if (!blocked()) ST.refresh(); }, 200);
  }
  if (ST) {
    const main = $('#main');
    if (main && 'ResizeObserver' in window) new ResizeObserver(queueRefresh).observe(main);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRefresh);
    addEventListener('load', queueRefresh);
  }

  /* ================= 2. 年度回顾 ================= */
  const sec = $('#recap');
  if (!sec) return;
  const story = $('#recapStory', sec), stage = $('.v5f-stage', sec), hl = $('#recapHl', sec);
  const chs = $$('.v5f-ch', sec), fill = $('.v5f-rail__fill', sec), right = $('.v5f-right', sec);
  const list = $('#recapMonths', sec), tiles = $$('.v5f-tile', list), monthsT = $('.v5f-months__t', sec);
  const titles = chs.map((c) => $('.v5f-ch__t span', c));
  const T_GRID = '月度营收 · 万元', T_RANK = '月度营收排名 · 万元';

  // month bars and ranks (mock values, ¥ 万)
  const vals = tiles.map((t) => +t.dataset.v || 0), max = Math.max(...vals, 1);
  const rank = [];
  vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]).forEach((ti, r) => { rank[ti] = r + 1; });
  tiles.forEach((t, i) => {
    t.style.setProperty('--w', (vals[i] / max).toFixed(3));
    t.classList.toggle('is-top', rank[i] === 1);
    t.setAttribute('aria-label', `${t.querySelector('.v5f-tile__m').textContent} ${vals[i]} 万元，第 ${rank[i]} 名`);
  });
  const ranked = (on) => {
    list.classList.toggle('is-rank', on);
    tiles.forEach((t, i) => { t.style.order = on ? String(rank[i]) : ''; });
    if (monthsT) monthsT.textContent = on ? T_RANK : T_GRID;
  };

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const fmt = (v, dec) => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'));
  chs.forEach((c) => { c._num = $('.v5f-num', c); c._f = -1; });
  const setNum = (c, f) => {
    if (c._f === f) return;
    c._f = f;
    c._num.textContent = (c.dataset.pre || '') + fmt(+c.dataset.to * f, +c.dataset.dec || 0);
  };

  // IntersectionObserver reveal: the fallback without GSAP
  function ioReveal(els) {
    sec.classList.add('is-io');
    els.forEach((el) => el.classList.add('v5f-rv'));
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return () => {}; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    els.forEach((el) => io.observe(el));
    return () => { io.disconnect(); els.forEach((el) => el.classList.remove('v5f-rv', 'is-in')); };
  }

  if (!G || !ST) {
    ranked(true);
    ioReveal([hl, ...chs, right]);
    return;
  }

  /* headline: SplitText masked line reveal, once on enter */
  function setupHeadline(rm) {
    if (rm || !SPLIT) {
      G.from(hl, { autoAlpha: 0, duration: rm ? 0.12 : 0.6, ease: 'none', scrollTrigger: { trigger: hl, start: 'top 90%', once: true } });
      return null;
    }
    const split = SPLIT.create(hl, {
      type: 'lines,words,chars', mask: 'lines', linesClass: 'v5f-line', autoSplit: true,
      onSplit: (self) => G.from(self.chars, {
        yPercent: 100, stagger: 0.02, duration: 0.9, ease: 'expo.out',
        scrollTrigger: { trigger: hl, start: 'top 85%', once: true },
      }),
    });
    return () => split.revert();
  }

  /* desktop: the stage holds for 250vh; progress drives the rail, the chapter and its counting number */
  function setupPin() {
    sec.classList.add('is-pin');
    let cur = -2, flipTw = null;
    const setRank = (on, animate) => {
      if (list.classList.contains('is-rank') === on) return;
      if (!FLIP || !animate) { if (FLIP) FLIP.killFlipsOf(tiles, true); ranked(on); return; }
      const state = FLIP.getState(tiles); // captures a flip that's still running, so a reversal picks up mid-way
      FLIP.killFlipsOf(tiles, true);
      ranked(on);
      flipTw = FLIP.from(state, { duration: 0.7, ease: 'power3.inOut', stagger: 0.02 });
    };
    const setCh = (i) => {
      if (i === cur) return;
      const first = cur === -2, prevShown = Math.max(0, cur), shown = Math.max(0, i);
      cur = i;
      chs.forEach((c, k) => c.classList.toggle('is-on', k === shown));
      if (!first && prevShown !== shown) {
        G.fromTo(titles[shown], { clipPath: 'inset(0% 100% 0% 0%)', x: -16 },
          { clipPath: 'inset(0% 0% 0% 0%)', x: 0, duration: 0.6, ease: 'expo.out', overwrite: true });
      }
      setRank(i === 0, !first); // the Flip moment: entering 营收 ranks the months, leaving it restores the grid
    };
    const render = (p) => {
      fill.style.transform = `scaleY(${p.toFixed(4)})`;
      setCh(p <= 0.002 ? -1 : Math.min(3, Math.floor(p * 4)));
      chs.forEach((c, k) => setNum(c, clamp01((p - k * 0.25) / 0.15)));
    };
    const topOff = () => ($('.top') ? $('.top').offsetHeight : 56) + 24;
    const proxy = { p: 0 };
    G.fromTo(proxy, { p: 0 }, {
      p: 1, ease: 'none', onUpdate: () => render(proxy.p),
      scrollTrigger: {
        trigger: story, scrub: 0.6,
        start: () => `top ${topOff()}px`,
        end: () => `bottom ${topOff() + stage.offsetHeight}px`,
      },
    });
    render(0);
    return () => {
      if (flipTw) flipTw.kill();
      if (FLIP) FLIP.killFlipsOf(tiles, true);
      G.killTweensOf(titles);
      G.set(titles, { clearProps: 'clipPath,transform' });
      sec.classList.remove('is-pin');
      ranked(false);
      fill.style.transform = '';
      chs.forEach((c, k) => { c.classList.toggle('is-on', k === 0); setNum(c, 1); });
    };
  }

  /* ≤760px or reduced motion: no hold; chapters stack and each reveals once on enter */
  function setupStack(rm) {
    ranked(true);
    chs.forEach((c) => setNum(c, 1));
    [...chs, right].forEach((el) => G.from(el, rm
      ? { autoAlpha: 0, duration: 0.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }
      : { autoAlpha: 0, y: 16, duration: 0.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
    return () => ranked(false);
  }

  const mm = G.matchMedia();
  mm.add({ wide: '(min-width: 761px)', rm: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const { wide, rm } = ctx.conditions;
    const offs = [setupHeadline(rm), wide && !rm ? setupPin() : setupStack(rm)];
    return () => offs.forEach((f) => f && f());
  });
})();
