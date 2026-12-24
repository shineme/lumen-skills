# 构建与交付清单

## 构建
- 先写规格（区块、交互、数据）再动手；大任务拆成小步，每步新增独立 css/js 文件，通过一个全局命名空间（如 `window.App`）互相调用。
- 每步完成后：语法检查（`node --check`）、在 jsdom 或真实浏览器里加载页面确认无报错、确认新文件已在 index.html 引用。
- 能用真实浏览器（Playwright/Chromium）就截图验收 1440 / 768 / 390；做不到要在交付说明里明确写出"未经真实浏览器验证"。

## 必查（每次交付前逐条）
- [ ] 样式表第一行 `[hidden]{display:none!important}`（否则带 display 的类会让 hidden 失效，透明全屏层吃掉所有点击）。
- [ ] 所有关闭态浮层、动画中不可见层：`visibility:hidden; pointer-events:none`。
- [ ] 点击一遍每个可交互元素，确认都有响应。
- [ ] 手机端重新编排：侧栏→底部 Tab、表格→堆叠行、看板→横向吸附滚动、命令面板→全宽底板；无横向溢出。
- [ ] 键盘可完成所有操作；焦点环可见（强调色 2px，offset 2px）。
- [ ] ARIA：dialog / listbox / grid / status / aria-live 到位。
- [ ] 对比度：正文 ≥4.5:1，玻璃上的文字按实际背景测。
- [ ] reduced-motion 分支逐项存在；循环动画离屏/隐藏标签页暂停。
- [ ] 演示数据在交付说明里标注为占位。
- [ ] 按 `award-ui-qa` 八维打分，有差距继续改。

## v4/v5 迭代中踩过的坑（必查）
- [ ] 页面若跑在沙盒 iframe（无 allow-same-origin），`localStorage` 会抛错：一律 try/catch 并回退到内存。
- [ ] 被 transform 缩放的容器（浮层 .96 入场、卡片倾斜）里的按钮，实测尺寸会小于设定值：手机端设 46–48px 而不是 44px。
- [ ] 局部组件的按钮样式要限定在组件作用域内（`#flow button`），否则全局 button 规则会覆盖，导致按钮只有 20px 高。
- [ ] 读屏专用文本用标准 sr-only：`position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap`，不要用 opacity:0。
- [ ] canvas 不要设 `min-height` + 固定宽高比，会在 375px 撑出横向滚动；宽度 100%，高度用 clamp。
- [ ] 次级文字在深色模式用 `--ink-2`，`--ink-3` 只能做占位/禁用（实测 3.17:1 不达标）。
- [ ] 多个手势叠在同一卡片上（倾斜、长按拖拽、图表划动）时，内层交互期间暂停外层。
- [ ] 大功能拆小步构建：一次只做 1–2 个组件，单次改动过大会撞构建上限导致零产出。
