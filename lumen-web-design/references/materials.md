# 拟物材质与光

## 磨砂玻璃 `.mat-glass`（用于胶囊、Dock、浮层，不用于大面积内容卡）
```css
.mat-glass{
  background: color-mix(in srgb, var(--surface) 62%, transparent);
  backdrop-filter: blur(20px) saturate(1.5);
  border: 1px solid rgba(255,255,255,.5);            /* dark: .08 */
  box-shadow: inset 0 1px 0 rgba(255,255,255,.6),     /* dark: .06 */
    0 1px 1px rgba(0,0,0,.04), 0 4px 8px rgba(0,0,0,.04), 0 16px 32px rgba(0,0,0,.06);
}
.mat-glass::after{ /* 2% 单色颗粒 */
  content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none;
  opacity:.02; background-image:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence baseFrequency='.9' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}
```
## 卡片
surface 底 + 同款分层阴影 + 顶部 1px 内高光，圆角 14。
## 按压
`:active{ transform:scale(.97); box-shadow: inset 0 1px 2px rgba(0,0,0,.12); }` 140ms ease-out。
## 环境光
页面左上一团大半径径向白光（浅色 40% / 深色 3%），给玻璃可折射的东西；不使用彩色光斑。
## 光效分寸
- 聚光：白 14%（浅）/ 7%（深）。浅色模式白卡上本来就淡，可接受，不要加大到发光。
- 扫光：白 8% / 5%。
- 强调色光只出现在 Border Beam 一处。
