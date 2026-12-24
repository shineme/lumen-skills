# 视觉令牌

## 颜色（中性色阶 + 单一强调色）
```css
:root{ /* light，默认 */
  --bg:#FAFAFA; --surface:#FFFFFF; --subtle:#F4F4F5;
  --line:#E8E8EA; --line-strong:#D4D4D8;
  --ink:#0A0A0A; --ink-2:#52525B; --ink-3:#A1A1AA;
  --accent:#2F6BFF; --success:#16A34A; --success-text:#15803D;
  --danger:#DC2626; --warning:#CA8A04;
}
[data-mode="dark"]{
  --bg:#0A0A0A; --surface:#111111; --subtle:#18181B;
  --line:#222224; --line-strong:#2E2E32;
  --ink:#EDEDED; --ink-2:#A1A1AA; --ink-3:#63636B;
  --accent:#4C82FF; /* 状态色用 400 号更浅色阶 */
}
```
- 强调色只用于：焦点环、选中态、主按钮、图表中的一条系列。
- 换品牌色：只换 `--accent`，在 OKLCH 里保持亮度 L≈0.58（浅）/0.66（深），确保在 surface 上 ≥4.5:1（作文字）或 ≥3:1（作图形）。仍只用一个强调色。
- `--ink-3` 只用于占位与禁用，不做正文。

## 字体
- 西文 `Geist`（回退 Inter, system-ui）；中文 `PingFang SC, "Noto Sans SC"`；数字/ID/kbd 用 `Geist Mono` + `font-variant-numeric: tabular-nums`。
- 字号阶：12 / 13 / 14 / 16 / 20 / 28 / 40。正文 14/20。标题 600、`letter-spacing:-0.02em`。中文标题字距不收紧（-0.01em 以内）。
- 层级靠字号+字重+颜色（ink/ink-2/ink-3），不靠多种颜色。

## 形状与间距
- 圆角：6（控件）/ 10（面板、浮层）/ 14（卡片模块）。
- 边框 1px `--line`；分隔用留白和发丝线，不用重卡片套卡片。
- 4px 栅格；区块间距 32–48，卡片内边距 20–24。
- 触控目标：手机 ≥44px。

## 深浅切换
View Transitions 从点击点圆形揭开，500ms `cubic-bezier(.77,0,.175,1)`；不支持或 reduced-motion 时瞬切。
