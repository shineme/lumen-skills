# 动效法则（硬规则）

## 1. 频率闸门 —— 先决定"要不要动"
| 使用频率 | 处理 |
|---|---|
| 每天 100+ 次 / 键盘触发 | 不动画（⌘K 用快捷键打开时瞬开，鼠标点开才 180ms 淡入） |
| 每天几十次（hover、行 hover） | ≤150ms 或不动 |
| 偶发（弹窗、toast、排序、筛选） | 标准动效 |
| 稀有（首屏、完成、上传成功、开启 2FA） | 才允许惊喜 |

## 2. 属性与起点
- 只动 `transform` `opacity` `clip-path`。禁止 `transition: all`。
- 入场从 `scale(.96)` + `opacity:0`，永不从 `scale(0)`。

## 3. 曲线令牌（永不使用 ease-in）
```css
--ease-out: cubic-bezier(.23,1,.32,1);      /* 进出场 */
--ease-in-out: cubic-bezier(.77,0,.175,1);  /* 屏上移动 */
--ease-drawer: cubic-bezier(.32,.72,0,1);   /* 抽屉/底板 */
--spring: linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.104 26.9%, 1.096, 1.074 32.8%, 1.002 42.6%, 0.983 48.2%, 0.996 63.4%, 1.001 77.4%, 1); /* ≈bounce .2，用于落位/回弹 500ms */
```
toast 用 400ms `ease`。

## 4. 时长令牌
按压 140 · tooltip 125 · popover 180（退 120）· 弹窗 220（退 150）· 屏上移动 250 · toast 400 · 首屏揭示 500 · 3D 翻转 600。**出场 = 入场 × 0.65。**

## 5. 编排
- 一个容器只一次入场：父级动了，子级就不再 stagger。
- stagger 非均匀递减：0 / 60 / 100 / 130 / 150ms；产品 UI 整组 ≤300ms。
- 退场同时、更快、原路返回。
- popover/tooltip 从触发点一侧缩放（设 transform-origin）；弹窗从中心。
- 第一个 tooltip 400ms 延迟，之后相邻 tooltip 瞬开且无过渡。

## 6. 可打断
- 用户可能快速反复触发的用 CSS transition。
- 程序化序列用 WAAPI；重触发前 `anim.cancel()`，从当前计算值出发。
- 禁止 setTimeout 串联动画，用 `transitionend` / `animation.finished`。

## 7. 降级
- `prefers-reduced-motion: reduce`：全部塌缩为 ≤120ms 纯透明度，无位移、无 stagger、无循环动画（Beam、扫光关闭）。
- hover 类效果包在 `@media (hover:hover) and (pointer:fine)`。
- 离屏（IntersectionObserver）或标签页隐藏时暂停循环动画。

## 8. FLIP 工具（列表重排、展开、聚合都用它）
```js
function flip(els, mutate, {duration=250, easing='cubic-bezier(.77,0,.175,1)'}={}){
  const first = new Map(els.map(el => [el, el.getBoundingClientRect()]));
  mutate();
  els.forEach(el => {
    const a = first.get(el), b = el.getBoundingClientRect();
    const dx = a.left-b.left, dy = a.top-b.top;
    if (!dx && !dy) return;
    el.getAnimations().forEach(x => x.cancel());
    el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}], {duration, easing});
  });
}
```
