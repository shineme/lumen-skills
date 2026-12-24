/* v5h1 · 本周战报: Remotion-style deterministic frame player. render(frame) is pure. 演示数据 */
(function () {
  var root = document.getElementById("rv");
  if (!root) return;
  var cv = document.getElementById("rvCanvas"), ctx = cv.getContext("2d");
  var $ = function (id) { return document.getElementById(id); };
  var bPlay = $("rvPlay"), scrub = $("rvScrub"), count = $("rvCount"), bLoop = $("rvLoop"), bRate = $("rvRate");
  var FPS = 30, N = 240, W = 1280, H = 720;
  var KPI = [["本周营收", "¥128.4万", "+12.6%"], ["订单数", "3,912", "+8.1%"], ["客单价", "¥328", "+4.2%"], ["退款率", "1.8%", "−0.3pt"]];
  var REV = [14.2, 16.8, 15.1, 19.6, 18.3, 21.7, 22.7], DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

  // Remotion spring(): stiffness 100, damping 12, mass .5, closed form (underdamped)
  function spring(f) {
    if (f <= 0) return 0;
    var k = 100, c = 12, m = 0.5, w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), wd = w0 * Math.sqrt(1 - z * z), t = f / FPS;
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  }
  function ip(f, a, b) { return Math.min(1, Math.max(0, (f - a) / (b - a))); }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }
  function tok(cs, n, fb) { return (cs.getPropertyValue(n) || "").trim() || fb; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  var SANS = "Geist, system-ui, sans-serif", MONO = '"Geist Mono", ui-monospace, monospace';

  function render(f) {
    var cs = getComputedStyle(document.documentElement);
    var bg = tok(cs, "--fill-primary-on", "#fff"), ink = tok(cs, "--text-primary", "#111"), ink2 = tok(cs, "--text-secondary", "#666"),
      card = tok(cs, "--fill-tertiary", "#f2f2f2"), line = tok(cs, "--stroke-primary", "#ddd"), good = tok(cs, "--fill-system-green", "#2a2");
    var s = cv.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    var out = ip(f, 205, 222);
    // intro title: centred, then rises to the top
    var a = ease(ip(f, 0, 18)), up = ease(ip(f, 34, 52));
    ctx.globalAlpha = a * (1 - out); ctx.fillStyle = ink; ctx.textAlign = up > 0 ? "left" : "center";
    var tx = 640 + (72 - 640) * up, ty = 380 - (1 - a) * 24 + (96 - 380) * up;
    ctx.textAlign = "left";
    ctx.font = "600 " + (72 - 32 * up) + "px " + SANS;
    var tw = ctx.measureText("本周战报").width;
    ctx.fillText("本周战报", tx - tw / 2 * (1 - up), ty);
    ctx.font = "400 22px " + SANS; ctx.fillStyle = ink2;
    var sub = "6月9日 – 6月15日 · 演示数据", sw = ctx.measureText(sub).width;
    ctx.fillText(sub, tx - sw / 2 * (1 - up), ty + 44 - 6 * up);
    // KPI cards spring in, staggered 6 frames
    var cw = 263, gap = 24, cy = 150;
    for (var i = 0; i < 4; i++) {
      var p = spring(f - 50 - i * 6);
      if (p <= 0) continue;
      var x = 72 + i * (cw + gap), y = cy + (1 - p) * 80;
      ctx.globalAlpha = Math.min(1, Math.max(0, p)) * (1 - out);
      ctx.fillStyle = card; rr(x, y, cw, 140, 20); ctx.fill();
      ctx.fillStyle = ink2; ctx.font = "500 20px " + SANS; ctx.fillText(KPI[i][0], x + 24, y + 40);
      ctx.fillStyle = ink; ctx.font = "600 40px " + SANS; ctx.fillText(KPI[i][1], x + 24, y + 92);
      ctx.fillStyle = good; ctx.font = "400 18px " + MONO; ctx.fillText(KPI[i][2], x + 24, y + 122);
    }
    // revenue line draws
    var d = ease(ip(f, 100, 190));
    if (f >= 92) {
      var gx = 72, gy = 340, gw = 1136, gh = 300, mn = 12, mx = 24;
      ctx.globalAlpha = ip(f, 92, 104) * (1 - out);
      ctx.fillStyle = ink2; ctx.font = "500 20px " + SANS; ctx.fillText("每日营收（万元）", gx, gy + 18);
      ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
      var pts = REV.map(function (v, j) { return [gx + 20 + j * (gw - 40) / 6, gy + gh - ((v - mn) / (mx - mn)) * (gh - 50)]; });
      ctx.font = "400 18px " + SANS; ctx.textAlign = "center";
      DAYS.forEach(function (t, j) { ctx.fillText(t, pts[j][0], gy + gh + 30); });
      var seg = d * 6, k = Math.floor(seg);
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var j = 1; j <= k; j++) ctx.lineTo(pts[j][0], pts[j][1]);
      var hx = pts[0][0], hy = pts[0][1];
      if (k < 6) { var r = seg - k; hx = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * r; hy = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * r; ctx.lineTo(hx, hy); }
      else { hx = pts[6][0]; hy = pts[6][1]; }
      ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
      if (d >= 1) { ctx.font = "500 20px " + MONO; ctx.textAlign = "right"; ctx.fillText("22.7", hx - 4, hy - 20); }
      ctx.textAlign = "left";
    }
    // outro mark
    var o = spring(f - 214);
    if (o > 0) {
      ctx.globalAlpha = Math.min(1, o);
      ctx.save(); ctx.translate(640, 330); ctx.scale(0.6 + 0.4 * o, 0.6 + 0.4 * o);
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, 0, 56, 0, 7); ctx.fill();
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(-14, -14, 20, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.font = "600 44px " + SANS; ctx.fillText("Lumen", 640, 450);
      ctx.fillStyle = ink2; ctx.font = "400 20px " + SANS; ctx.fillText("下周见 · 演示数据", 640, 488); ctx.textAlign = "left";
    }
    ctx.globalAlpha = 1;
  }

  var frame = 0, pos = 0, playing = false, dir = 1, loop = true, rates = [0.5, 1, 2], ri = 1, last = 0, raf = 0, visible = true;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function show(f) {
    frame = Math.max(0, Math.min(N - 1, Math.round(f))); pos = frame;
    scrub.value = frame; count.textContent = "frame " + (frame + 1) + " / " + N; render(frame);
  }
  function tick(t) {
    raf = 0;
    if (!playing || !visible) return;
    var dt = last ? (t - last) / 1000 : 0; last = t;
    pos += dir * rates[ri] * FPS * Math.min(dt, 0.1);
    if (pos >= N || pos < 0) {
      if (loop) pos = (pos + N) % N; else { pos = dir > 0 ? N - 1 : 0; setPlay(false); }
    }
    var p = pos; show(Math.floor(p)); pos = p;
    raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf && playing && visible) { last = 0; raf = requestAnimationFrame(tick); } }
  function setPlay(on, d) {
    playing = on; if (d) dir = d;
    if (on && dir > 0 && frame >= N - 1 && !loop) pos = 0;
    bPlay.textContent = on ? "❚❚" : "▶"; bPlay.setAttribute("aria-label", on ? "暂停" : "播放");
    on ? run() : (cancelAnimationFrame(raf), raf = 0);
  }
  function step(n) { setPlay(false); show(frame + n); }

  bPlay.onclick = function () { setPlay(!playing, 1); };
  scrub.oninput = function () { setPlay(false); show(+scrub.value); };
  bLoop.onclick = function () { loop = !loop; bLoop.setAttribute("aria-pressed", loop); };
  bRate.onclick = function () { ri = (ri + 1) % 3; bRate.textContent = rates[ri] + "×"; };
  $("rvExport").onclick = function () {
    var L = window.Lumen || {}, msg = "导出 GIF/MP4 需要 Remotion 渲染服务器，此预览只在浏览器内播放";
    if (typeof L.hot === "function") L.hot(msg); else if (typeof L.toast === "function") L.toast(msg);
  };
  root.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key, onRange = e.target === scrub, onBtn = e.target.tagName === "BUTTON";
    if (k === " " && !onBtn) { e.preventDefault(); setPlay(!playing, 1); }
    else if ((k === "ArrowLeft" || k === "ArrowRight") && !onRange) { e.preventDefault(); step(k === "ArrowLeft" ? -1 : 1); }
    else if (k === "j" || k === "J") setPlay(true, -1);
    else if (k === "k" || k === "K") setPlay(false);
    else if (k === "l" || k === "L") setPlay(true, 1);
  });

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(cv.clientWidth * dpr);
    if (w && cv.width !== w) { cv.width = w; cv.height = Math.round(w * 9 / 16); }
    render(frame);
  }
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(cv); else addEventListener("resize", size);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? run() : (cancelAnimationFrame(raf), raf = 0); }).observe(root);
  new MutationObserver(function () { render(frame); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { render(frame); });
  if (document.fonts) document.fonts.ready.then(function () { render(frame); });
  size(); show(reduce ? N - 1 : 0);
})();
