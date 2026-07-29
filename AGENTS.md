# PokerMind 项目约束

所有回复、文档与面向用户的界面文案使用简体中文。

## 前台设计规范（强制）

修改 `client/` 前必须阅读 `docs/FRONTEND_DESIGN_SYSTEM.md`，并遵守以下规则：

1. 颜色、圆角、阴影、层级和动效必须优先使用 `client/src/styles/global.scss` 中的设计令牌。
2. 禁止 `transition-all`、无限动画、`scale(0)` 和 `ease-in`。
3. 界面动画最长 300ms；常规反馈使用 140–240ms 和 `var(--ease-out)`。
4. 高频操作不得添加位移或入场动画；按钮按压反馈统一为 `scale(.98)`。
5. hover 视觉增强仅用于支持精确指针的设备，写在 `@media (hover: hover) and (pointer: fine)` 内。
6. 新增界面必须支持 `prefers-reduced-motion`，不得覆盖全局降级规则。
7. 图标使用 `lucide-vue-next`，不得使用未对齐的 Emoji 充当功能图标；扑克牌花色和品牌装饰除外。
8. 普通界面禁止随意新增十六进制颜色；扑克花色、牌桌材质、数据可视化和用户自定义标签色除外。

完成前台改动后必须运行：

```bash
npm run check:design
npm run build:client
```
