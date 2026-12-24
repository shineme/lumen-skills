---
name: lumen-web-design
description: 默认网页/前端设计系统（Lumen）。在构建或改版任何网站、落地页、仪表盘、后台、Web 应用 UI 时使用：给出视觉令牌、拟物磨砂材质、动效法则、38 个可复用交互配方（20 个工艺组件 + 8 个动效引擎 + 标志性效果，含可运行参考代码）、组件/动效库选型和交付质检清单。目标是 Awwwards 级、无"AI 味"的界面。
---

# Lumen 网页设计系统

一套克制的工匠派（Vercel / Linear / Emil Kowalski）视觉，叠加安静的拟物磨砂材质、柔光和有目的的动效。所有前端任务默认使用；用户另有品牌规范时，只替换令牌，保留方法。

## 何时读哪个文件（按需加载，不要一次全读）
| 任务 | 读 |
|---|---|
| 定颜色、字体、间距、圆角、深浅色 | `references/tokens.md` |
| 卡片、玻璃、阴影、按压、光 | `references/materials.md` |
| 任何动画/过渡 | `references/motion.md`（硬规则，必读） |
| 要做任何组件或交互（toast、命令面板、菜单、抽屉、分栏、表单、表格、图表、拖拽、日历、轮播、3D、液态胶囊、滚动叙事、视频…） | `references/interactions.md`，再看 `assets/lumen-template/` 对应实现 |
| 决定用哪个库（React 栈 vs 静态页） | `references/motion-libraries.md` |
| 写完准备交付 | `references/build-and-qa.md` + `../award-ui-qa/SKILL.md` |

## 六条不可违反的原则
1. **去 AI 味**：质感来自细节（曲线、堆叠、焦点态、键盘、空态/错态），不来自装饰。禁止紫/靛→粉渐变、彩色光斑背景、渐变文字、霓虹发光、emoji 图标、"彩色方块里放图标"的便当格套壳。
2. **拟物与光要物理且安静**：磨砂玻璃 + 2% 颗粒 + 1px 内高光 + 分层软阴影；光只用柔白或低透明度强调色。
3. **一屏一焦点**：单一强调色，面积 ≤10%，每屏一个实心主按钮。
4. **先静后动**：静态版先成立，再叠动效；每个动效都说得出目的（反馈/空间/状态/防跳变/惊喜）。
5. **效果必须接真实逻辑**：选日期要筛表格、删除要能撤销、命令面板每条命令都能执行。
6. **可达性是底线**：键盘全通、ARIA、对比度 ≥4.5:1、`prefers-reduced-motion` 分支、手机端重新编排而非缩小。

## 工作流程
1. 读需求 → 列出页面区块与需要的交互（从 `interactions.md` 选，不要发明新特效来堆量；标志性效果与动效引擎每页 3–5 个足够）。
2. 先写令牌（CSS 变量）和 `[hidden]{display:none!important}` 作为样式表第一行。
3. 布局 + 静态组件 → 截图自检。
4. 逐个加交互，每加一个跑一次：控制台无报错、点击都有效、reduced-motion 正常。
5. 按 `build-and-qa.md` 清单 + `award-ui-qa` 八维循环打分，有差距就改，直到无差距。

## 参考实现
`assets/lumen-template/index.html` 是一个完整的中文 SaaS 仪表盘（原生 JS；第三方动效库在 vendor/ 本地加载；仅外链 Google Fonts）。文件分工：
- `v2.css` `v2.js` `v2b.css` `v2b.js`：令牌、布局、10 个基础组件
- `motion-v2.css` `motion-v2.js` `motion-v2b.js`：动效令牌与编排
- `v3.css` `v3a.js`：材质、液态胶囊、聚光倾斜、Border Beam、Dock、光波
- `v3b.js`：数据唤醒、原位展开、3D 翻转、空间展开
- `v3c.*`：模块自由拖拽；`v3d.*`：一键聚合
- `v4a`：Radix 菜单/标签/折叠 + Headless 开关/列表；`v4b`：Vaul 抽屉 + hot pill；`v4c`：分栏 + 多选；`v4d`：图表交互 + 卡片堆；`v4e`：校验表单 + Markdown
- `v5f`：Lenis + GSAP 年度回顾；`v5g`：anime.js + Magic UI；`v5h1`：Remotion 式播放器；`v5h2`：Motion Canvas 式流程动画
- `vendor/`：GSAP 3.13（含 ScrollTrigger/SplitText/Flip）、anime.js v4、Lenis 1.3 本地副本
模块通过 `window.Lumen` 暴露 API 互相调用。复用时拷贝需要的函数，不要整包照搬业务数据（里面的数字都是演示占位）。

`references/history/` 是迭代过程中的原始规格，仅供追溯；与本文件冲突时以本文件和 references 为准（例如 DESIGN_V2 曾禁止玻璃/3D，v3 已有意以克制方式加回）。
