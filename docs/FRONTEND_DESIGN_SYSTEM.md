# PokerMind 前台设计系统

本规范以 Emil Kowalski 的 Design Engineering 原则为基础：界面应克制、精确、响应迅速，动效必须解释状态变化，而不是装饰页面。

## 视觉基调

- 使用接近黑色的中性背景和轻微冷色层次，不使用大面积高饱和渐变。
- 层级主要通过半透明边框、轻微明度差和阴影建立，不依赖厚重描边或发光。
- 主强调色仅用于主要操作、选中态和当前状态；同一区域只保留一个视觉焦点。
- 扑克桌、扑克牌和花色可使用语义色，但外围产品界面仍必须使用设计令牌。

## 令牌

设计令牌定义在 `client/src/styles/global.scss`，Naive UI 的映射定义在
`client/src/styles/theme.ts`。禁止在组件内重新定义另一套基础颜色或阴影。

常用令牌：

| 用途 | 令牌 |
| --- | --- |
| 页面背景 | `--color-bg` |
| 卡片背景 | `--color-bg-card` |
| hover 背景 | `--color-bg-hover` |
| 主色 | `--color-primary` |
| 一级文字 | `--color-text-primary` |
| 二级文字 | `--color-text-secondary` |
| 弱化文字 | `--color-text-muted` |
| 默认边框 | `--color-border` |
| 强边框 | `--color-border-strong` |
| 卡片阴影 | `--shadow-card` |
| 浮层阴影 | `--shadow-overlay` |
| 常规缓动 | `--ease-out` |
| 抽屉缓动 | `--ease-drawer` |

## 动效

- 按钮、颜色和边框反馈：140ms。
- 小型内容出现、牌面翻开：180–240ms。
- 抽屉：最多 300ms，使用 `--ease-drawer`。
- 禁止无限呼吸灯、循环闪烁、弹跳式菜单和 `transition-all`。
- 元素进入时不得从 `scale(0)` 开始，最低使用 `.88–.95`。
- 优先只动画 `transform` 与 `opacity`。
- 键盘操作、高频编辑、拖拽跟手阶段不添加延迟动画。

## 交互与可访问性

- 可点击元素必须有 `:focus-visible`。
- hover 规则必须包在 `@media (hover: hover) and (pointer: fine)` 中。
- 触摸设备依靠按压、选中和焦点状态，不依赖 hover 才能发现功能。
- 全局 `prefers-reduced-motion` 规则不得删除或弱化。
- 功能图标统一使用 Lucide，尺寸通常为 16、18 或 20px。

## 组件准则

- 卡片：中性表面、1px 半透明边框、`--shadow-card`，hover 只轻微提高边界和背景明度。
- 按钮：主按钮使用主色；次按钮保持中性；按下统一缩放至 `.98`。
- 弹层：使用 `--surface-overlay` 与 `--shadow-overlay`，避免多重发光。
- 导航：图标占位宽度统一，文字首字严格对齐；移动端使用侧滑抽屉，不增加底部重复导航。
- 表单：标签始终可见，错误信息靠近字段，不使用 placeholder 替代标签。

## 自动检查

`npm run check:design` 会阻止以下内容进入构建：

- `transition-all` 或 `transition: all`
- 无限动画
- 超过 300ms 的 transition/animation
- `ease-in` 缓动
- `scale(0)` 入场
- 缺失关键设计令牌或 reduced-motion 规则

确有产品原因需要例外时，在对应行上一行添加：

```css
/* design-check-allow: 说明为什么必须例外 */
```

例外必须说明具体交互目的，不接受“设计需要”之类的泛化理由。
