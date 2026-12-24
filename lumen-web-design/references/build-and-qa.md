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
