## 1.1.0（2026-10-13）
- 调整 单行/多行改用布尔属性 `multiline`，不再使用 `type="textarea"`
- 调整 密码改用布尔属性 `password`，不再使用 `type="password"`；`type` 仅透传给原生单行输入
- 调整 布尔属性默认值统一为 `false`（`clearable`、`passwordIcon` 由 `true` 改为 `false`）
- 调整 移除 `inputBorder` 属性，默认始终显示边框，使用组件 `class` 覆盖
- 调整 移除 `prefixIcon`、`suffixIcon` 及其样式类与 `iconClick` 事件
- 调整 `actionIconClass` 重命名为 `iconClass`，统一作用于清空和密码显隐图标
- 新增 `errorClass` external class，用于自定义错误态边框和占位文字颜色
- 新增 导出 Props 类型，便于二次封装时合并复用
- 优化 精简内部实现，简化 change/blur 去重逻辑

## 1.0.0（2026-10-12）
- 新增 uni-app x 和蒸汽模式支持
- 使用组合式 API 重写输入、清空、密码显隐、图标和多行输入逻辑
- 使用 external classes 自定义输入框、占位文字及图标样式
