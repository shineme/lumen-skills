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
