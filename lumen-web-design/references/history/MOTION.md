# Lumen v2 — Motion spec (synthesised from GitHub skills: emilkowalski/skills [emil-design-eng, animate, choreograph], HEI1491/frontend-animation-skill, greensock/gsap-skills principles)

## Laws
1. Frequency gate: 100+/day or keyboard-triggered → NO animation (⌘K opened by keyboard appears instantly; list navigation highlight instant). Tens/day (hover, row hover) → ≤150ms subtle or nothing. Occasional (dialogs, toasts, popovers, sort, filter) → standard. Rare (first load, success, completing a task, finishing upload, 2FA enabled) → the delight budget lives here.
2. Every animation names its purpose: feedback / spatial consistency / state indication / preventing a jarring change / delight (rare only).
3. Only transform, opacity, clip-path (height only for accordions). No `transition: all`. Never scale(0): enter from scale(.96)+opacity 0.
4. Transitions (interruptible) for anything triggerable twice a second; WAAPI for programmatic sequences; never setTimeout chains — use transitionend / animation.finished.
5. One entrance per container (never animate a parent AND stagger its children). Stagger non-uniform, shrinking gaps (0, 60, 100, 130, 150ms), group ≤300ms in product UI. Exits simultaneous, faster (×0.65), leave the way they came.
6. One visual focus per moment. Decoration fades only.
7. Popovers/tooltips scale from their trigger (`transform-origin` = side facing the trigger); modals stay centered.
8. Reduced motion: collapse to opacity-only ≤120ms, no movement, no stagger. Hover motion gated by `@media (hover:hover) and (pointer:fine)`.

## Tokens (CSS vars, replace any existing duplicates)
--ease-out: cubic-bezier(.23,1,.32,1)   (enter/exit)
--ease-in-out: cubic-bezier(.77,0,.175,1) (on-screen move/morph)
--ease-drawer: cubic-bezier(.32,.72,0,1)  (sheets, bulk bar)
--ease: ease (hover/colour; toasts 400ms ease like sonner)
--spring: linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.104 26.9%, 1.096, 1.074 32.8%, 1.002 42.6%, 0.983 48.2%, 0.996 63.4%, 1.001 77.4%, 1)  (≈ bounce .2, use 500ms; drag drops only)
--d-press 140ms; --d-tip 125ms; --d-pop 180ms; --d-dlg 220ms (exit 150ms); --d-move 250ms; --d-toast 400ms; --d-reveal 500ms (first view only)

## Choreography map
A. First load (rare → delight): timeline — topbar & sidebar static; page title (lead) fade+12px rise 0ms/500ms; KPI row 60ms: each KPI digit-rolls from 0 to value (number-flow, 700ms ease-out, decreasing gaps 0/50/90/120ms); KPI sparklines draw via stroke-dashoffset 800ms ease-out landing with the digits; the orders toolbar+table container fade 8px rise at 130ms as ONE unit (rows not staggered). Below-fold sections (activity, board, calendar, files) reveal once on scroll: section container fade + 12px rise 500ms ease-out via IntersectionObserver (rootMargin -80px), children not staggered. Skip all of it if reduced motion.
B. Press: every button/segment/chip `:active { transform: scale(.97) }` 140ms ease-out. Icon buttons .94.
C. Popovers/menus: 180ms ease-out from scale(.96)+opacity 0, origin at trigger side; exit 120ms. Tooltips 125ms; after one is open, neighbours open instantly with no transition (group delay already exists — also drop the transition).
D. Dialogs (new order, 2FA): overlay opacity 220ms; panel scale .96→1 + opacity, 220ms ease-out; exit 150ms. ⌘K: instant when opened by keyboard shortcut; 180ms scale(.97) fade only when opened by clicking the search button. Result list height animates 200ms ease-in-out; highlight moves instantly (keyboard).
E. Sidebar indicator & 7/30/90 segmented: indicator slides 250ms ease-in-out. Segmented label colour uses the clip-path duplicate-layer technique (active copy clipped to the indicator) so text colour changes exactly with the pill.
F. Range switch (7/30/90 or calendar range): KPIs digit-roll; charts/table body crossfade with blur(2px)+opacity .6 for 200ms to mask the swap.
G. Table: sort → FLIP row reorder 250ms ease-in-out (rows translateY from old position), sort chevron rotates 180°; filter → leaving rows taken out of layout immediately (position:absolute at current spot) and fade 150ms while remaining rows FLIP into place; delete → row collapses out (fade+translateX(-8px) 150ms, siblings FLIP up together); undo → row returns with fade + 8px from left 220ms and a 1.2s soft accent background flash fading out (state indication). Bulk bar enters translateY(100%)→0 300ms --ease-drawer, exits 200ms. Bulk 删除 becomes hold-to-delete: press and hold 1.2s, a danger overlay fills via clip-path inset(0 100% 0 0)→inset(0) linear; release early snaps back 200ms ease-out; complete → delete + toast with 撤销. Checkbox: square fills 120ms then checkmark draws (stroke-dashoffset) starting 80ms later.
H. Toasts: keep sonner behaviour; enter from translateY(100%) 400ms ease; swipe dismiss by velocity >0.11 px/ms OR distance; exit continues in swipe direction.
I. Calendar: month change slides 24px in the direction of travel (next = new enters from right) 250ms ease-in-out with blur(2px) mask mid-way, old exits simultaneously; range fill between start and end animates via scaleX from the start day 200ms ease-out.
J. Board: lift scale 1.02 + shadow 150ms; siblings FLIP 200ms ease-in-out; drop settles with --spring 500ms; moving a card into 完成 → card's checkbox draws a check, then (rare/delight) a tiny 6-dot burst in accent-free ink at the checkbox landing in the last 20% of the timeline, decoration only.
K. Dropzone: drag-over border to accent + scale 1.01 150ms; progress bars linear; on 100% the bar fades and a check icon draws (cause→effect, overlap 60ms); new file rows enter fade+8px 220ms, removed rows collapse with siblings closing the gap simultaneously.
L. OTP: digit entering a slot scale .96→1 120ms ease-out; caret blink 1s steps(2); success → slots turn success colour left→right 30ms apart then dialog closes; error → horizontal shake 3 cycles over 300ms (no flashing), slots tint danger then clear.
M. Theme/mode toggle: View Transition circle reveal 500ms ease-in-out from the toggle.
N. Number-flow everywhere numbers change: digits roll with mask-image fade, 500ms ease-out, only changed places, direction by sign.

## Verification
- Every new sequence must survive re-triggering mid-flight (cancel running WAAPI animations before starting new ones).
- `[hidden]{display:none!important}` stays; any animating layer that is invisible has pointer-events:none.
- Reduced-motion branch for every item above.
