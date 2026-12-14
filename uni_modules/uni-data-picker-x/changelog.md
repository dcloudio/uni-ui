## 未发布
- 精修路径tab与候选密度、固定勾列、轻活动背景、禁用选中和五语言已加载空态；长文字自然换行，活动路径保持可见。
- DataPicker箭头16px次级色、触发区loading16px；等宽dropdown按内容贴合并保留视口限高，增加120ms透明度过渡与快速重开保护。
- 修复本地字符串初值、数据晚到及modelValue异步变化的完整路径回显；无效值不自动改写。
- 保留公开接口、旧external class及两种loading插槽职责；未修改全局变量或最低SDK。

## 1.0.5 (2026-12-03)
- 弹出窗口关闭按钮移至标题左侧，关闭图标在 uniVersion 5.36+ 使用 iconfont
- 新增 `title-class`、`close-class` external class，支持自定义弹层标题与关闭按钮样式
## 1.0.4 (2026-11-30)
- `readonly` 属性改为 `disabled`，不兼容旧属性；禁用时触发区不可交互、不再打开弹层，已选文字置灰
- 移除 `inputclick` 事件
## 1.0.3 (2026-11-11)
- `uni-data-picker-view` 列表容器 external class 由 `list-view-class` 重命名为 `list-class`，不兼容旧名称
## 1.0.2 (2026-11-09)
- 调整弹出层 class 命名，`cover-class` 重命名为 `mask-class`，同时保留对旧属性 `cover-class` 的兼容（`cover-class` 已废弃，建议改用 `mask-class`）
## 1.0.1 (2026-11-06)
- 大屏时使用横排
- 优化视觉效果，对齐 uni-ui-x 风格
## 1.0.0 (2026-10-30)
- 发布
