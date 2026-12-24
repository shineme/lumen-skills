# Lumen v5 — 8 motion engines (2026-12-24)

dnd-kit and sonner are already in (v2b/v2). This round adds the other six. Keep all v2–v4 behaviour intact and obey MOTION.md (frequency gate: big motion only for rare moments; transform/opacity/clip-path; interruptible; reduced-motion → ≤120ms opacity, no smooth scroll, no scrub, no autoplay).

Libraries: the REAL libraries are already vendored locally in vendor/ (gsap.min.js, ScrollTrigger.min.js, SplitText.min.js, Flip.min.js, anime.umd.min.js, lenis.min.js, lenis.css). Load them with relative paths (vendor/...), NOT from a CDN. Original sources for reference where they run in a static page, each with an `onerror`/existence guard that falls back to a minimal vanilla path so the page never breaks:
- GSAP 3 core + ScrollTrigger + SplitText + Flip: https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js, .../ScrollTrigger.min.js, .../SplitText.min.js, .../Flip.min.js
- anime.js v4: https://cdn.jsdelivr.net/npm/animejs@4/lib/anime.umd.min.js (global `anime`)
- Lenis: https://cdn.jsdelivr.net/npm/lenis@1.3/dist/lenis.min.js (+ lenis.css)
Remotion, Magic UI and Motion Canvas need React/build tooling, so recreate their signature ideas in vanilla JS (frame-based composition; component recipes; generator-driven scene tweens). Say so in a code comment.

New sidebar entry 「年度回顾」 (section id recap) holds the scroll story; other pieces go where they fit.

## Phase F — Lenis + GSAP (v5f)
1. Lenis smooth scroll for the whole page: lerp .1, wheel only (touch native), synced to GSAP ticker and ScrollTrigger.update. Sidebar/dock/⌘K anchor jumps use lenis.scrollTo with 1.0s ease-in-out-expo; scrolling stops (lenis.stop) while any dialog, drawer, ⌘K or spatial expansion is open, resumes after. Nested scroll areas (tables, drawer, TOC, command list) get data-lenis-prevent. Disabled under reduced motion.
2. GSAP 「2026 年度回顾」 scroll story section (rare moment → allowed to be expressive, still restrained):
   - Headline 「这一年，Lumen 帮团队处理了 128,406 笔订单」 split by SplitText into characters/words, masked line reveal (yPercent 100→0, stagger .02, ease expo.out) when it enters.
   - Pinned panel (pin ~250% viewport height, scrub 0.6) with 4 chapters crossfading: 营收 ¥1,284 万 (+38%), 新客户 3,912, 平均履约 1.8 天, 满意度 4.8/5. The big number counts with scroll progress; a thin progress rail on the left fills; chapter titles slide with clip-path.
   - A GSAP Flip moment: a grid of 12 small month tiles that re-layouts into a ranked bar list when the chapter changes to 营收 (Flip.from, 0.7s, ease power3.inOut, stagger .02).
   - Mobile ≤760px: no pin; chapters stack and each reveals once on enter.
   All figures are mock and must be labelled 演示数据 in small text.

## Phase G — anime.js + Magic UI (v5g)
3. anime.js:
   - 系统状态 card: a 12×6 dot grid of uptime cells; clicking any cell fires a grid stagger ripple from that cell (anime stagger with grid + from, scale 1→.6→1 and opacity, 700ms total), then the cell's detail shows. Rare action only.
   - 今日任务: when a task is dropped into 完成, a tiny celebratory burst of 8 particles + an SVG check stroke draw (anime timeline, ≤600ms). No confetti rain.
   - SVG line drawing of the Lumen wordmark/logo in the top bar on first load only (createDrawable, 900ms).
4. Magic UI recipes (restrained versions; no rainbow, no neon):
   - Animated Beam: in 设置 › 通用 add 「集成」 card: Lumen logo in the centre, 5 integration nodes (企业微信, 飞书, Stripe, Shopify, 钉钉) connected by curved SVG paths with a soft accent gradient pulse travelling along each path (staggered, 3s loop, paused offscreen).
   - Marquee: under the overview header, a slow logo/customer-name marquee (40s loop, mask fade at edges, pauses on hover, reduced-motion → static).
   - Animated List: in 近期活动, a live feed where new events (新订单, 退款, 评论) appear at the top with spring height-in and scale .96→1 every 4s, max 5 items, pauses on hover/hidden tab.
   - Shimmer on the single primary 新建订单 button only (subtle sweep every 6s).
   - Number Ticker is already covered by number-flow — skip.

## Phase H — Remotion + Motion Canvas concepts (v5h)
5. Remotion-style 「本周战报」 video in 文件 section: a 16:9 player rendering a composition purely as a function of frame (30fps, 240 frames = 8s) onto a canvas/DOM layer: intro title → KPI cards spring in (Remotion spring(): damping 12, mass .5) → revenue line draws → outro logo. Controls: play/pause, scrubber with frame counter 「frame 96 / 240」, loop toggle, playback rate 0.5×/1×/2×, keyboard Space / ←→ (1 frame) / J K L. Deterministic: scrubbing to any frame renders the same image. Button 「导出 GIF/MP4」 shows a hot-toast saying export needs a Remotion render server (honest).
6. Motion Canvas-style explainer 「订单是如何流转的」 in 更新日志 or 订单 section: a canvas scene driven by a generator timeline (yield* tween(...)) showing nodes 下单 → 支付 → 风控 → 仓库 → 物流 → 签收, with a token travelling along, nodes lighting up, a branch to 退款 at 风控. Play/replay button, step-through buttons per stage, timeline scrubber. Sharp at devicePixelRatio, re-renders on resize, pauses offscreen.
