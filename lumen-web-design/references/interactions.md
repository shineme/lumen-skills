# 交互配方（21 个）

每条给出"手感参数"。实现见 `assets/lumen-template/`。标志性效果（11–21）每页挑 3–5 个，不要全上。

## 基础组件（vanilla 复刻各库手感）
1. **Toast（sonner）** 右下堆叠，第 i 个旧 toast `scale(1-0.05i)` 上移 14px；悬停整组展开成列表；滑动关闭（速度 >0.11px/ms 或超阈值），沿滑动方向离开；4s 自动关闭，悬停或标签页隐藏时暂停；类型 default/success/error/promise；删除类操作带「撤销」。 → `v2.js`
2. **命令面板（cmdk）** ⌘K/Ctrl+K；分组；模糊匹配并高亮命中字符（支持拼音/英文关键词）；↑↓ 选中高亮瞬移；高度随结果数 200ms 过渡；"没有结果"空态；每条命令真实可执行。 → `v2.js`
3. **验证码（input-otp）** 6 格 + 1 个隐藏真实 input；活动格假光标闪烁；粘贴填满；退格回退；成功绿色左→右 30ms 依次扫过；错误水平抖 3 次/300ms（不闪色）。 → `v2.js` / `motion-v2b.js`
4. **数字滚动（number-flow）** 逐位竖滚 + 上下 mask 渐隐；只动变化的位；按增/减方向滚；500ms ease-out；`aria-label` 放真实值。 → `v2.js`
5. **轮播（embla）** 指针拖拽带惯性与吸附；边缘橡皮筋；按钮/圆点/方向键；按离中心距离轻微淡出缩小。 → `v2b.js`
6. **看板拖拽（dnd-kit）** 抬起 scale 1.02 + 阴影 150ms；其他卡 FLIP 200ms 让位；松手 `--spring` 落位；键盘 Space 抬起/方向移动/Space 放下/Esc 取消，aria-live 播报；触屏短按后才开始拖。 → `v2b.js`
7. **日历（day-picker）** 周一开头；范围选择悬停预览；翻月按方向滑动 + 2px 模糊过渡；范围填充从起点 scaleX 扫开；方向键网格导航；选区联动表格与 KPI。 → `v2b.js`
8. **上传（dropzone）** 拖入时边框变强调色 + scale 1.01；类型/大小拒绝提示；线性进度 → 进度条淡出同时对勾描绘；列表行进出带让位。 → `v2b.js`
9. **数据表（TanStack）** 排序 FLIP 重排 + 箭头转 180°；筛选：离场行立即脱离布局淡出、其余 FLIP 补位；删除行高度塌陷兄弟同步上移；撤销回来带 1.2s 强调色淡底；批量栏抽屉曲线上滑；危险批量操作需长按 1.2s（clip-path 擦除进度，提前松手 200ms 弹回，短按给提示 toast）；勾选框先填充后描勾。 → `v2.js` / `motion-v2b.js`
10. **浮层（floating-ui）** flip/shift 防出界；箭头跟随；tooltip 组延迟。 → `v2b.js`

## 标志性效果
11. **液态玻璃胶囊**（侧栏、分段控件的选中底）：玻璃胶囊；切换时运动方向的前缘先走、后缘滞后 60ms，各自 spring；最大拉伸为目标宽 1.6 倍（水滴流过去的感觉）；450ms 收拢；可打断（始终从当前形状出发）；ResizeObserver/字体加载后重新吸附。 → `v3a.js capsule()`
12. **聚光 + 倾斜**：光标处 220px 柔光；靠近光标的 1px 边框局部提亮（径向 mask 边层）；lerp 平滑倾斜 ≤4°（perspective 900）；离开 400ms 复原；仅精细指针、非 reduced-motion。
13. **Border Beam**：只给一张重点卡。`@property --angle{syntax:"<angle>";inherits:false;initial-value:0deg}`；1px 边层用 `conic-gradient(from var(--angle), transparent 0, transparent calc(360deg - var(--span)), accent70% …, #fff 360deg)` + `mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)`；`--span` 按周长换算成约 80px 光段；6s linear 循环；离屏暂停。
14. **原位展开**：FLIP 从触发按钮矩形放大成居中详情 360ms，内容延后 120ms 淡入；关闭 260ms 原路收回；焦点锁定、Esc 关闭、焦点还给触发器。
15. **玻璃 Dock**：底部居中，只放图标；按光标水平距离余弦衰减放大 `s = 1 + (MAX-1)(1+cos(πd/R))/2`（MAX 1.5，R≈120px），邻居按增量左右让位，lerp 系数 0.22；悬停标签；≤760px 隐藏，改用底部 Tab；弹窗/批量栏打开时隐藏。 → `v3a.js`
16. **数据唤醒**（首屏一次）：模块按重要度入场（主卡→KPI→图表）；数字 0→值 900ms ease-out；折线左→右描绘 1000ms 后面积淡入；柱从基线长出，间隔 40ms；之后保持静止。 → `v3b.js`
17. **模块自由拖拽**：按住 180ms 抬起（scale 1.03 + 阴影 + 按速度倾斜 ≤3°）；跟随指针，按指针所在格计算落点，其余 FLIP 250ms 让位；支持跨列模块；刚交换的两块短时间内不换回（防抖动）；松手 spring 吸附；<4px 且未到时长的按压仍算点击；键盘 Space/方向/Esc。 → `v3c.js`
18. **3D 悬浮翻转**：悬停上浮 4px + 轻倾斜；点击绕 Y 轴 180° 600ms 弹性，背面放详细图表；90° 时阴影收缩；翻转中再点从当前角度回转。 → `v3b.js`
19. **空间展开**：卡片原位 FLIP 成大面板 450ms；周围模块 scale .96 + opacity .4；背景压暗 + 4px 模糊；内部逐层出现（标题→子卡一行 4 个 30ms stagger→底部操作）；原路收回。 → `v3b.js`
20. **一键聚合**：所有模块 FLIP 向中心缩到 .55，叠成 3D 堆（第 i 层 translateZ(-18i px) rotateX(8°) translateY(-6i px)，perspective 1200），外→内 25ms stagger 共 600ms；再点 spring 散开；堆叠期间禁用拖拽/翻转/展开并加 `inert`。 → `v3d.js`
21. **光波**：主卡每 7s 一道斜向柔光扫过；点击模块处圆环涟漪 scale .2→2.2、opacity .25→0、700ms。 → `v3a.js`

## v4 · 应用组件（10 个，2026-12-24 追加）
22. **下拉菜单（Radix DropdownMenu）** 行尾「⋯」：查看详情 / 复制 / 标记为 ▸ 子菜单 / 分隔 / 删除（危险色）。从触发点一侧 160ms scale .96→1 + 淡入，退 110ms；Enter/Space/↓ 打开，↑↓ 漫游焦点，→ 开子菜单 ← 关，首字母/拼音首字母 typeahead，Esc 关闭并还焦点；子菜单用"安全三角"容错斜向移动；flip/shift 防出界。状态变更时徽章旧值上滑出、新值滑入。 → `v4a.js`
23. **标签页 + 折叠面板（Radix Tabs / Accordion）** 下划线指示器 250ms ease-in-out 滑动，←→ 自动激活；折叠面板用 `grid-template-rows: 0fr→1fr` 250ms + 箭头旋转，一次只开一个。 → `v4a.js`
24. **开关 + 列表选择（Headless UI Switch / Listbox）** 拇指 200ms 滑动，按住时宽 +4px 拉伸；开关视觉 36×20、触控区 44×44；Listbox 选中打勾、键盘 + typeahead、`aria-activedescendant`。开关必须真改东西（例：紧凑模式行高 44→36）。 → `v4a.js`
25. **抽屉（Vaul）** 手机底部弹出（吸附 50% / 92%），桌面右侧；背景缩到 .96 + 上圆角 + 压暗（iOS sheet 感）；把手拖拽，速度 >0.4px/ms 或超 30% 关闭，反向拖动橡皮筋阻尼；桌面鼠标只能从头部拖（正文可选字）；400ms 抽屉曲线，退 260ms；焦点锁定、滚动锁定、⌘K 先关抽屉。 → `v4b.js`
26. **轻提示（react-hot-toast）** 顶部居中胶囊，仅用于小确认（已复制、已保存）；从上方 spring 落下，图标描绘（✓/✕/promise 转圈），2s 自动关，悬停暂停，最多 3 条。**规则：可撤销/重要事件用 sonner（右下），小确认用 hot pill（顶部）。** → `v4b.js`（`Lumen.hot`）
27. **可拖拽分栏（react-resizable-panels）** 1px 分隔线 + 8px 热区，悬停/拖动/聚焦变强调色；30%–75%，拖过下限 200ms 吸附收起，双击复位 60/40；`role=separator` + `aria-valuenow`，←→（Shift 大步）/Home/End/Enter；<960px 堆叠隐藏分隔线；尺寸存内存（沙盒 iframe 里 localStorage 会抛错，必须 try/catch 回退）。 → `v4c.js`
28. **多选下拉（React Select）** 搜索高亮命中、标签 chip（入场 .96→1）、300ms 模拟异步加载转圈、↑↓ Enter、Backspace 删最后一个、全部清除 ×、无匹配时「创建「xxx」」；和其他筛选叠加并走表格 FLIP 动画。 → `v4c.js`
29. **图表交互（Recharts）** 十字准线 + 活动点 + 提示框在数据点间滑行（transform 120ms）；图例 chip 切换系列，线淡出、Y 轴 300ms 平滑重缩放，不允许全部隐藏（最后一个抖一下）；图表可聚焦，←→/Home/End 逐点；悬停图表时暂停卡片倾斜/拖拽避免打架。环图：扇区从顶部扫开，悬停外移 4px，中心数字用数字滚动。 → `v4d.js`
30. **卡片堆轮播（Swiper cards effect）** 拖走顶卡（>30% 宽或快速甩动），下一张从后方 ±4°、.94→1 升起；循环；分页「2 / 6」；按钮 + ←→。与 embla 普通轮播分开使用。 → `v4d.js`
31. **表单校验（React Hook Form）** 模式 onTouched → onChange；金额失焦格式化 ¥12,800.00；错误信息 150ms 下滑；提交时所有错误字段抖一次（3×4px/300ms）并聚焦第一个；按钮转圈 → 打勾；成功后新行插到表格顶部带高亮；若被当前筛选隐藏，toast 提供「显示」清除筛选。 → `v4e.js`
32. **Markdown 渲染（React Markdown）** 标题/列表/行内代码/代码块（简单高亮 + 复制按钮走 hot pill）/表格/引用；正文 68ch、16/28；右侧粘性目录 + 滚动高亮；<960px 隐藏目录。 → `v4e.js`

## v5 · 动效引擎（8 个，2026-12-24 追加；dnd-kit、sonner 见 6、1）
33. **Lenis 平滑滚动** lerp .1，仅滚轮（触屏原生）；接 GSAP ticker 与 `ScrollTrigger.update`；锚点跳转 `lenis.scrollTo` 1.0s expo 缓动；弹窗/抽屉/⌘K/空间展开时 `lenis.stop()`，关闭后 `start()`；内部滚动区加 `data-lenis-prevent`；reduced-motion 关闭。 → `v5f.js`
34. **GSAP 滚动叙事** SplitText 拆字遮罩揭示（yPercent 100→0，stagger .02，expo.out）；钉住面板约 250vh、scrub .6，4 个章节交叉淡入，大数字随进度计数，左侧细进度轨填充，章节标题 clip-path 滑入；Flip：12 个月份块在进入「营收」章节时重排成排行条（0.7s power3.inOut，stagger .02）。页面背景可能被抽屉缩放时，用 CSS sticky + ScrollTrigger 读进度代替 `pin`。手机不钉住，逐章入场。只用于稀有的叙事区块。 → `v5f.js`
35. **anime.js** ① 网格涟漪：点格子后 `stagger(…, {grid, from})` 从该格扩散 scale 1→.6→1，约 700ms；整格作为一个触控目标按坐标取格。② 完成庆祝：拖入「完成」时 8 粒小粒子 + SVG 勾描绘，≤600ms，不撒彩带。③ Logo 线条描绘 900ms，每会话首次加载一次。 → `v5g.js`
36. **Magic UI 配方（克制版）** Animated Beam：中心节点 + 5 个集成节点，曲线上一道柔和强调色脉冲 3s 循环错峰；Marquee：40s 慢速滚动、边缘 mask 渐隐、悬停暂停；Animated List：每 4s 顶部弹入新事件、最多 5 条、悬停/聚焦暂停，提供「暂停/继续」按钮；Shimmer：只给唯一主按钮，每 6s 一次。全部离屏/隐藏标签/reduced-motion 暂停。不用彩虹、霓虹。 → `v5g.js`
37. **Remotion 思路（逐帧确定性视频）** `render(frame)` 纯函数，30fps × 240 帧；`spring({frame, fps, damping:12, mass:.5})` + `interpolate()`；控件：播放/暂停、拖动条 + 「frame N / 240」、循环、0.5×/1×/2×、Space、←→ 逐帧、J/K/L；每次绘制读 CSS 变量适配深色；导出需要 Remotion 渲染服务器（如实提示）。React 项目直接用 `remotion` + `@remotion/player`。 → `v5h1.js`
38. **Motion Canvas 思路（生成器驱动场景）** 小型运行器：`yield* tween(dur, fn)`、`waitFor`、`all`，固定 1/60s 步进，跳转时从头重放保证确定性；场景：节点流程 + 令牌沿线移动 + 节点点亮 + 分支；播放/重播、分阶段步进按钮、时间轴；DPR 清晰、resize 重绘、离屏暂停。 → `v5h2.js`
