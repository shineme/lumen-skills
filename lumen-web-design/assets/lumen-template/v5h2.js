/* v5h2 · 「订单是如何流转的」 — a Motion Canvas-style explainer.
 *
 * Tiny generator scene runner, in the spirit of Motion Canvas:
 *   - A scene is a generator function. Each `yield` means "this tick is done".
 *   - `yield* tween(dur, fn)` calls fn(eased 0..1) every tick for `dur` seconds.
 *   - `yield* waitFor(dur)` idles for `dur` seconds.
 *   - `yield* all(a, b, ...)` advances several generators side by side until all finish.
 * Time is a shared clock that the runner advances in fixed 1/60 s ticks, so the
 * scene is deterministic: seeking to t replays the generator from 0 up to t and
 * always lands on the same picture (that is how the scrubber and step buttons work).
 */
(function () {
  "use strict";
  var root = document.getElementById("flow");
  if (!root) return;
  var cv = document.getElementById("flowCv"), ctx = cv.getContext("2d");
  var bPlay = document.getElementById("flowPlay"), scrub = document.getElementById("flowScrub");
  var tOut = document.getElementById("flowTime"), status = document.getElementById("flowStatus");
  var stepBtns = Array.prototype.slice.call(root.querySelectorAll("[data-step]"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- runner primitives ---------- */
  var DT = 1 / 60, clock = { t: 0 };
  var ease = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  function* tween(dur, fn) {
    var s = clock.t;
    for (;;) {
      var p = Math.min(1, (clock.t - s) / dur);
      fn(ease(p));
      if (p >= 1) return;
      yield;
    }
  }
  function* waitFor(dur) { var s = clock.t; while (clock.t - s < dur - 1e-9) yield; }
  function* all() {
    var live = Array.prototype.slice.call(arguments);
    for (;;) {
      live = live.filter(function (g) { return !g.next().done; });
      if (!live.length) return;
      yield;
    }
  }

  /* ---------- scene state ---------- */
  var NAMES = ["下单", "支付", "风控", "仓库", "物流", "签收"];
  var DESC = [
    "下单：顾客提交订单，系统生成订单号",
    "支付：支付网关确认扣款",
    "风控：规则引擎评估这笔订单的风险",
    "退款：被风控拒绝的订单走分支，款项原路退回",
    "仓库：通过风控的订单拣货、打包、出库",
    "物流：承运商揽收，包裹在途",
    "签收：顾客签收，订单完成",
  ];
  var S, marks = [];
  function reset() { S = { u: 0, lit: [0, 0, 0, 0, 0, 0], br: 0, bt: 0, rf: 0, bA: 1, tok: 0 }; }
  function mark(i, edge) { (marks[i] = marks[i] || {})[edge] = clock.t; }

  function* hop(from) { // token travels one edge, then the next node lights up
    yield* tween(0.7, function (v) { S.u = from + v; });
    yield* tween(0.4, function (v) { S.lit[from + 1] = v; });
  }
  function* scene() {
    mark(0, "s");
    yield* all(tween(0.5, function (v) { S.lit[0] = v; }), tween(0.3, function (v) { S.tok = v; }));
    mark(0, "e"); mark(1, "s");
    yield* hop(0);
    mark(1, "e"); mark(2, "s");
    yield* hop(1);
    mark(2, "e"); mark(3, "s");
    yield* tween(0.5, function (v) { S.br = v; });            // branch line grows down to 退款
    yield* tween(0.6, function (v) { S.bt = v; });            // a rejected order slides along it
    yield* tween(0.4, function (v) { S.rf = v; });            // 退款 lights up
    mark(3, "e");
    yield* waitFor(0.3);
    yield* tween(0.4, function (v) { S.bA = 1 - 0.6 * v; });  // dim the branch, carry on
    mark(4, "s");
    yield* hop(2);
    mark(4, "e"); mark(5, "s");
    yield* hop(3);
    mark(5, "e"); mark(6, "s");
    yield* all(hop(4), tween(1.1, function (v) { S.tok = 1 - Math.max(0, v - 0.6) / 0.4; }));
    mark(6, "e");
  }

  /* ---------- runner ---------- */
  var gen, done, total = 0;
  function restart() { reset(); clock.t = 0; gen = scene(); done = !!gen.next().done; }
  function advanceTo(t) {
    while (!done && clock.t + DT <= t + 1e-9) { clock.t += DT; done = !!gen.next().done; }
  }
  function seek(t) { if (t < clock.t - 1e-9 || !gen) restart(); advanceTo(t); }
  restart(); advanceTo(1e9); total = clock.t; restart();

  /* ---------- colours (resolved from CSS vars, so dark mode just works) ---------- */
  var probe = document.createElement("span"), C = {};
  probe.style.display = "none"; root.appendChild(probe);
  function col(v) { probe.style.color = "var(" + v + ")"; return getComputedStyle(probe).color; }
  function readColors() {
    C = { fg: col("--text-primary"), on: col("--text-primary-on"), mute: col("--text-secondary"), bg: col("--fill-primary-on"),
      tint: col("--fill-tertiary"), line: col("--stroke-primary"), faint: col("--stroke-secondary"),
      green: col("--fill-system-green"), red: col("--fill-system-red"), orange: col("--fill-system-orange") };
  }

  /* ---------- drawing ---------- */
  var W = 0, H = 0;
  function size() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
  function node(x, y, r, lit, label, num, litCol, labelSide) {
    if (lit > 0 && lit < 1) { ctx.globalAlpha = 1 - lit; ctx.strokeStyle = litCol; ctx.lineWidth = 2; circle(x, y, r + 10 * lit); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; circle(x, y, r); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = lit; ctx.fillStyle = litCol; circle(x, y, r); ctx.fill();
    ctx.font = "500 12px Geist, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.globalAlpha = 1 - lit; ctx.fillStyle = C.mute; ctx.fillText(num, x, y + 0.5);
    ctx.globalAlpha = lit; ctx.fillStyle = litCol === C.fg ? C.on : "#fff"; ctx.fillText(num, x, y + 0.5);
    ctx.globalAlpha = 1; ctx.fillStyle = lit > 0.5 ? C.fg : C.mute; ctx.font = (lit > 0.5 ? "500 " : "400 ") + "13px Geist, system-ui, sans-serif";
    if (labelSide) { ctx.textAlign = "left"; ctx.fillText(label, x + r + 8, y); }
    else { ctx.textBaseline = "top"; ctx.fillText(label, x, y + r + 8); }
  }
  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var r = W < 440 ? 11 : 14, pad = r + 22, y = H * 0.36, gap = (W - pad * 2) / 5;
    var xs = NAMES.map(function (_, i) { return pad + i * gap; });
    var by = H * 0.8, bx = xs[2];
    var xAt = function (u) { var i = Math.min(4, Math.floor(u)); return xs[i] + (u - i) * gap; };

    // main track, then progress
    ctx.lineCap = "round"; ctx.strokeStyle = C.faint; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xs[0], y); ctx.lineTo(xs[5], y); ctx.stroke();
    if (S.u > 0) { ctx.strokeStyle = C.fg; ctx.beginPath(); ctx.moveTo(xs[0], y); ctx.lineTo(xAt(S.u), y); ctx.stroke(); }

    // branch 风控 → 退款
    if (S.br > 0) {
      ctx.globalAlpha = S.bA; ctx.setLineDash([4, 5]); ctx.strokeStyle = C.red; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx, y + r); ctx.lineTo(bx, y + r + (by - y - 2 * r) * S.br); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.mute; ctx.font = "400 12px Geist, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.globalAlpha = S.bA * S.br; ctx.fillText("拒绝", bx - 10, (y + by) / 2 + 6);
      ctx.globalAlpha = 1;
    }
    NAMES.forEach(function (n, i) { node(xs[i], y, r, S.lit[i], n, String(i + 1), i === 5 ? C.green : C.fg, false); });
    if (S.br > 0.98) { ctx.globalAlpha = S.bA; node(bx, by, r, S.rf, "退款", "↩", C.red, true); ctx.globalAlpha = 1; }

    // branch token (a rejected order)
    if (S.bt > 0 && S.bt < 1) { ctx.fillStyle = C.red; circle(bx, y + r + (by - y - 2 * r) * S.bt, 5); ctx.fill(); }
    // main token
    if (S.tok > 0) {
      var tx = xAt(S.u);
      ctx.globalAlpha = S.tok * 0.25; ctx.fillStyle = C.orange; circle(tx, y, 11); ctx.fill();
      ctx.globalAlpha = S.tok; circle(tx, y, 6); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  /* ---------- UI ---------- */
  var playing = false, stopAt = null, last = 0, raf = 0, curStage = -1, visible = true, resumeOnShow = false;
  function stageAt(t) {
    var s = 0;
    for (var i = 0; i < marks.length; i++) if (t >= marks[i].s - 1e-6) s = i;
    return s;
  }
  function ui() {
    var t = clock.t;
    scrub.value = Math.round((t / total) * 1000);
    scrub.setAttribute("aria-valuetext", t.toFixed(1) + " 秒，" + DESC[stageAt(t)]);
    tOut.textContent = t.toFixed(1) + "s / " + total.toFixed(1) + "s";
    bPlay.textContent = playing ? "暂停" : done ? "重播" : "播放";
    var s = t > 0 ? stageAt(t) : -1;
    if (s !== curStage) {
      curStage = s;
      stepBtns.forEach(function (b, i) { if (i === s) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
      status.textContent = s < 0 ? "按播放，或点一个环节逐步查看。" : DESC[s];
    }
  }
  function render() { draw(); ui(); }
  function tick(now) {
    raf = 0;
    if (!playing) return;
    var target = clock.t + Math.min(0.1, (now - last) / 1000);
    last = now;
    if (stopAt != null && target >= stopAt) { advanceTo(stopAt); setPlay(false); }
    else { advanceTo(target); if (done) setPlay(false); }
    render();
    if (playing) raf = requestAnimationFrame(tick);
  }
  function setPlay(on) {
    playing = on && !reduce.matches;
    if (!playing) stopAt = null;
    if (playing && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    ui();
  }

  bPlay.addEventListener("click", function () {
    if (playing) return setPlay(false);
    stopAt = null;
    if (done) seek(0);
    setPlay(true);
  });
  scrub.addEventListener("input", function () { setPlay(false); seek((+scrub.value / 1000) * total); render(); });
  stepBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var m = marks[+b.dataset.step];
      if (reduce.matches) { setPlay(false); seek(m.e); render(); return; }
      setPlay(false); seek(m.s); render(); setPlay(true); stopAt = m.e;
    });
  });

  function applyReduce() {
    bPlay.hidden = reduce.matches;
    if (reduce.matches) { setPlay(false); seek(total); render(); }
  }
  if (reduce.addEventListener) reduce.addEventListener("change", applyReduce);

  // pause offscreen; autoplay once the first time it scrolls into view
  var seen = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible && playing) { var s = stopAt; setPlay(false); resumeOnShow = s == null ? true : s; }
      else if (visible) {
        if (resumeOnShow) { var at = resumeOnShow; resumeOnShow = false; setPlay(true); if (at !== true) stopAt = at; }
        else if (!seen && !reduce.matches && clock.t === 0) setPlay(true);
        seen = true;
      }
    }, { threshold: 0.35 }).observe(cv);
  }

  // sharp at DPR, redraw on resize and on theme change
  function refresh() { size(); readColors(); draw(); }
  if ("ResizeObserver" in window) new ResizeObserver(refresh).observe(cv); else window.addEventListener("resize", refresh);
  new MutationObserver(function () { readColors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
  new MutationObserver(function () { readColors(); draw(); }).observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { readColors(); draw(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  refresh();
  applyReduce();
  render();
})();
