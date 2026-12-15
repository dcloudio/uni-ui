# Collapse遗留复核与精修方案

基线：`7f01007`，2026-12-15。本批只复核H02公开is_open状态与示例；未确认故障不改生产逻辑，不随台账重画样式或变更公开接口。

## 当前职责与具体范围

Collapse提供手风琴子项注册/联动；Item的is_open是公开展开状态，box_is_open负责内容显示。openCollapse遵循disabled/手风琴并按需发change；openOrClose仅直接改变内容显示，不同步公开展开状态或发change，当前JSDoc及示例已有这一明确约定。

旧台账担心“父组件读is_open拿到Ref对象”；当前正式示例没有实际读取此值，因此不能据旧记录判现页故障。通过真实组件ref和DOM输出的独立fixture验证初始、openCollapse、openOrClose、禁用/手风琴及布尔类型；同时静态比对公开API和生产示例，不给产品加用于测试的新API。

| 区域 | 当前 → 目标 | 修改条件 |
| --- | --- | --- |
| 公开is_open | Ref形式defineExpose → 验证父组件实际读取类型与值 | 若自动解包正确，核销对应Web疑点，生产0改动；原生未验单列 |
| 方法语义 | openCollapse与openOrClose有意不同 → 保护现有JSDoc契约 | 不为让显示值“一样”重写方法、不增加事件、不改变手风琴 |
| 视觉 | 既有标题/内容/箭头、主题、间距、焦点和external class → 本批保持 | 没有新视觉实施范围；未来精修先提供具体逐选择器方案 |
| 示例 | 当前方法按钮和事件日志 → 核实对应真实行为 | 只有已复现误导或缺口才最小更正；不添冗余状态节点 |

## 成本、验证与交付

当前计划生产JS/CSS/节点/API/全局/依赖增量均0。复现成立才补最小逐文件修复和失败回归，不能将独立测试fixture的节点算作组件新增。独立fixture引用真实模块，由官方5.42 Web Vapor构建；读取展示在DOM里的公开值，不通过浏览器隐藏内部状态。必要时用官方CLI在已连接Android上直达同类正式页，挂载与公开Ref语义分开记录。

纯复核没有before/after实现，不伪造对比图；视觉完全不变不重复截图。结果写入本专案与统一问题台账，README无需例行修改。所有临时单图/JSON用后清理，用户自行提交。

## 本批结果

H02的Web疑点核销，生产修改为0。官方5.42 Web Vapor加载冻结7f01007真实组件，fixture用父组件ref把公开is_open值及typeof输出到DOM：初始false/boolean；openCollapse(true)为true且change1次，重复打开不多发；关闭为false且累计change2次。openOrClose(true)只让内容显示，公开值仍false、change仍2，符合原有明确契约；disabled后openCollapse被阻止。console无error/warn。当前正式页并未读取is_open，不能把历史“展示错误”当现有页面故障。

无生产JS/CSS/节点/API/示例/README/依赖或全局修改，不生成没有实现差异的假前后图。独立fixture的DOM状态不加入产品。本轮未单独证明所有手风琴组合；App/MP公开Ref读取和完整交互仍列V03，Web自动解包结论不外推原生。2026-12-15官方CLI无连接设备，未声称本轮原生运行通过。
