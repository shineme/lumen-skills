# Lumen Skills

- `lumen-web-design/` 默认网页设计系统（主 Skill）：令牌、拟物材质、动效法则、38 个交互配方、组件/动效库选型、完整参考实现
- `award-ui-qa/` 交付质检循环（八维对照获奖作品）

## 安装
- Claude Code：把两个文件夹放进 `~/.claude/skills/`（全局）或项目 `.claude/skills/`
- 其他支持 SKILL.md 的 agent（Codex、Cursor 等）：放到各自 skills 目录，或在 AGENTS.md 写"做前端时先读 skills/lumen-web-design/SKILL.md"

## 参考实现
`lumen-web-design/assets/lumen-template/index.html` 用浏览器直接打开即可（第三方库在 vendor/ 本地，仅外链 Google Fonts）。页面数据均为演示占位。

## 版本
- 2026-12-24 v1：v2 工艺组件 10 个 + 动效法则 + v3 材质与 11 个标志性效果
- 2026-12-24 v2：新增 v4 应用组件 10 个（Radix、Headless UI、Vaul、hot-toast、分栏、多选、图表、Swiper、表单、Markdown）与 v5 动效引擎 8 个（Lenis、GSAP、anime.js、Magic UI、Remotion、Motion Canvas）；新增库选型与 QA 坑点
