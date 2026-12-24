# 动效与组件库选型

先过 `motion.md` 的频率闸门，再选库。原则：能用 CSS transition/WAAPI 解决的不引库；需要库时用真库，不要手写半成品。

| 需求 | React 项目 | 无框架/静态页 |
|---|---|---|
| 通知 | sonner（重要/可撤销）+ react-hot-toast（小确认） | `Lumen.toast` / `Lumen.hot`（v2.js / v4b.js） |
| 命令面板 | cmdk | v2.js |
| 弹层/菜单/标签/折叠/对话框 | Radix Primitives 或 Headless UI（Tailwind 栈） | v4a.js + floating 定位 |
| 定位 | @floating-ui/react | v2b.js |
| 抽屉 | vaul | v4b.js |
| 分栏 | react-resizable-panels | v4c.js |
| 下拉多选 | react-select（或 Radix + cmdk 自组） | v4c.js |
| 表单 | react-hook-form + zod | v4e.js |
| 表格 | @tanstack/react-table（+ virtual） | v2.js |
| 拖拽 | @dnd-kit | v2b.js / v3c.js |
| 日历 | react-day-picker | v2b.js |
| 上传 | react-dropzone | v2b.js |
| 数字滚动 | @number-flow/react | v2.js |
| 轮播 | embla-carousel（常规）/ swiper（卡片堆、移动端特效） | v2b.js / v4d.js |
| 图表 | recharts | v4d.js（SVG） |
| Markdown | react-markdown + remark-gfm | v4e.js |
| 平滑滚动 | lenis（`lenis/react`） | vendor/lenis.min.js |
| 滚动叙事、拆字、Flip | gsap + @gsap/react（ScrollTrigger、SplitText、Flip 已免费） | vendor/gsap*.js |
| 时间线/网格 stagger/SVG 描绘 | animejs v4 | vendor/anime.umd.min.js |
| 营销型动效组件 | magicui（shadcn 方式拷贝，再按 tokens 去饱和） | v5g.js |
| 代码生成视频 | remotion | v5h1.js（仅预览） |
| 讲解型矢量动画 | motion-canvas | v5h2.js |

## 使用分寸
- 产品界面（仪表盘、后台）：GSAP 滚动叙事、Marquee、Beam、Shimmer 只放在稀有区块（年度回顾、集成页、空态、首屏），日常操作路径上不放。
- 营销/落地页：可以更多叙事动效，但每屏一个主动效。
- 同一页面只选一个平滑滚动方案；Lenis 开启时所有内部滚动容器加 `data-lenis-prevent`，所有弹层打开时 stop。
- 所有循环动效：IntersectionObserver 离屏暂停 + `visibilitychange` 暂停 + reduced-motion 关闭。
- 第三方库在静态页里放本地 vendor 目录，并做存在性判断与降级。
