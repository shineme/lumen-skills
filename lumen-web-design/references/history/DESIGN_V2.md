# Lumen v2 — full redesign brief (replaces the previous visual language entirely)

User verdict on v1: "AI味太重". Root cause: glassmorphism + glow + gradients + bento + WebGL light + many stacked effects. v2 throws all of that away.

## Reference DNA
The user's references are the "craft" component libraries: sonner, cmdk, input-otp, number-flow, embla-carousel, dnd-kit, react-day-picker, react-dropzone, TanStack Table, floating-ui. Their shared aesthetic (Emil Kowalski / Paco Coursey / Vercel / Linear school): quiet surfaces, hairline borders, typography-led, motion that is small, fast, physical and interruptible. Polish comes from details (easing, stacking, focus states, keyboard support), never from decoration.

## Hard bans
No glass/backdrop-blur panels, no glow, no gradients (text or background), no coloured ambient blobs, no WebGL/canvas light, no 3D tilt/flip, no Border Beam, no bento of equal rounded cards with icons in coloured squares, no emoji, no purple. Remove light.js and LIGHT_SPEC usage from the page (leave files in folder, just do not load them).

## Visual language
- Neutral ramp (light default, dark supported via data-mode toggle; View Transition circle reveal kept only for this toggle):
  light: bg #FAFAFA, surface #FFFFFF, subtle #F4F4F5, line #E8E8EA, line-strong #D4D4D8, ink #0A0A0A, ink-2 #52525B, ink-3 #A1A1AA
  dark: bg #0A0A0A, surface #111111, subtle #18181B, line #222224, line-strong #2E2E32, ink #EDEDED, ink-2 #A1A1AA, ink-3 #63636B
- One accent, used rarely (focus ring, selected state, primary button, one chart series): #2F6BFF light / #4C82FF dark. Status: success #16A34A, danger #DC2626, warning #CA8A04 (dark: lighter 400 tints).
- Type: "Geist", fallback Inter, system-ui; PingFang SC for Chinese. Mono "Geist Mono"/ui-monospace for numbers, IDs, kbd. Scale 12/13/14/16/20/28/40; body 14/20; headings weight 600, tracking -0.02em; numbers tabular-nums.
- Radius 6 (controls) / 10 (panels). Borders 1px line. Shadow only for floating layers: 0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.08). 4px spacing grid, generous whitespace.
- Motion tokens: ease-out cubic-bezier(.23,1,.32,1); ease-in-out cubic-bezier(.77,0,.175,1); durations 120/200/300ms; enter from scale(.96)+opacity, never from scale(0); press = scale(.97); prefers-reduced-motion → opacity only.

## Layout (dashboard "Lumen", Chinese UI)
Top bar: logo wordmark "Lumen", breadcrumb, a search trigger button showing "搜索或跳转… ⌘K", mode toggle, avatar. Left: slim text sidebar (总览, 订单, 客户, 日程, 文件, 设置) with a sliding active indicator. Main content sections below, separated by whitespace and hairlines, not by heavy cards.

## The ten behaviours — implement in vanilla JS, faithful to each library's signature feel (no external JS libraries; Google Fonts allowed)
1. sonner — toasts bottom-right; stacked with the newest on top, older ones scaled (1 - 0.05*i) and offset up by ~14px, collapsed; hover the stack expands it into a list with gaps; each toast swipe-to-dismiss (drag right, release past threshold or velocity); auto-dismiss 4s paused on hover/when tab hidden; types default/success/error/promise (promise shows spinner → success). Triggered by real actions on the page (save, upload done, row deleted with 撤销 action button).
2. cmdk — ⌘K / Ctrl+K opens a centered command palette: input, grouped results (跳转 / 操作 / 最近订单), fuzzy filter with matched characters highlighted, ↑↓ selection with smooth highlight, Enter runs, Esc closes; height animates when result count changes; empty state "没有结果". Commands actually do things (navigate sections, toggle mode, open new-order dialog, fire a toast).
3. input-otp — in a "二次验证" dialog launched from 设置: 6 slots, one hidden real input, fake caret blinking in the active slot, paste fills all, backspace moves back, complete → verifying spinner → success toast; wrong code "000000" shakes and shows error.
4. number-flow — KPI row (营收, 订单, 转化率, 活跃用户) and table totals: digits roll vertically per place with mask fade, changed digits only, +/- delta with colour; values update every few seconds and on range switch (7天/30天/90天 segmented control).
5. embla-carousel — "近期活动" horizontal carousel of announcement/report cards: pointer drag with momentum and snap, rubber-band at edges, prev/next buttons, dot indicators, keyboard arrows, slides slightly fade/scale by distance from center (subtle).
6. dnd-kit — "今日任务" board with 3 columns (待办/进行中/完成); cards sortable within and across columns; drag lifts with shadow + scale 1.02, placeholder gap animates, others slide aside (FLIP), drop animates into place; keyboard drag (Space to lift, arrows to move, Space to drop) with live announcement for screen readers.
7. react-day-picker — "日程" section: month calendar, Chinese weekday headers, range selection (click start/end, hover previews range), today marker, prev/next month with a horizontal slide transition, keyboard grid navigation; selected range filters the orders table and updates KPIs.
8. react-dropzone — "文件" section: dashed drop area, drag-over state (border becomes accent, label "松开即可上传"), click to open picker, accept images/pdf ≤10MB with rejection messages, file list with fake progress bars, image thumbnails, remove button; done → toast.
9. TanStack Table — "订单" table (~40 realistic rows: 订单号 mono, 客户, 金额, 状态 badge, 日期, 渠道): column sorting with indicator, global filter input, status faceted filter dropdown, row selection with checkbox + bulk bar sliding up ("已选 3 项 · 导出 · 删除"), pagination, column visibility menu, sticky header, row hover; delete fires sonner toast with 撤销.
10. floating-ui — tooltips and popovers everywhere (icon buttons, truncated cells, avatar menu, filter dropdowns): positioned with flip/shift collision handling near viewport edges, arrow, 400ms open delay then instant for neighbours (group delay), origin-aware scale-in from the side it attaches.

## Quality
Every interactive element has hover/active/focus-visible states; full keyboard support; ARIA roles (dialog, listbox, grid, status for toasts). Mobile 390px: sidebar becomes bottom tab bar, table becomes stacked rows, board columns become horizontal scroll-snap, palette full-width sheet. No content placeholder text like "Lorem"; realistic Chinese business data.
