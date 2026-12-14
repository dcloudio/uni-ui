## 未发布
- 触发箭头调整为16px常规字重与次级文字色，保留32px/5px/8px表单基础。
- 日历内容留白8px、双月间距16px，双月排布按实际净宽决定，移除默认中线。
- 下拉定位和内容限高使用实际渲染尺寸；保留280px/560px独立宽度及520px高度上限。
- dropdown使用120ms透明度过渡，补充关闭期间交互阻断、测量取消、外部焦点关闭与安全区处理。
- 保留confirm暂存、确定/取消、标题及预览语义；公开接口与最低SDK不变。

## 1.0.1 (2026-11-27)
- 新增 `result-text-class`、`placeholder-class`、`arrow-class`、`range-separator-class` 外部样式类
- 触发区外部样式类 `input-class` 重命名为 `field-class`，不兼容旧名称
- 新增 `return-type` 属性，支持 `string`（默认）与 `timestamp`，传入值同时支持 `YYYY-MM-DD` 字符串和毫秒时间戳
- 新增 `range-separator` 属性，未设置时按语言自动适配范围分隔文字

## 1.0.0 (2026-11-26)
- 发布
