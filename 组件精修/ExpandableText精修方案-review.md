# ExpandableText遗留修复与精修方案

基线：`7f01007`，2026-12-15。用户已要求继续推进现有问题；本批实施F02键盘缺口及V04旧测试漂移，F03 inline支持策略仅调查并给方案，不改公开支持范围。新的整体视觉改造不在本批自动实施。

## 现状、职责与目标

组件以原生Text/Web line-clamp控制正文，下一行Text为展开/收起动作。正文、动作各有既有external class；短文/空文隐藏动作；公开toggle/expand/collapse、change/update:expanded及小程序checkOverflow保持。当前没有expanded输入prop，不以发出update事件就擅自新增双向输入接口。

| 项目 | 当前 → 本批目标 | 文件与必要性 |
| --- | --- | --- |
| Web键盘 | 可点Text不能Tab/Enter/Space → 原Text可聚焦、按钮语义、展开状态可读，Enter/Space各切换一次且阻止Space滚页；长按重复keydown不连续折叠 | 组件既有trigger增加仅Web属性/keydown绑定及私有常数时间处理器；不改点击路径 |
| 焦点反馈 | 只有hover下划线 → 保留hover，键盘焦点增加既有primary-focus的2px向内轮廓，暗色沿语义色 | 仅组件Web局部CSS，不重设全局outline，不改变正文颜色、宽高、留白或点击范围 |
| inline | 模板正文/动作注释，README已明确暂不支持 → 保留接口及原支持范围，记录具体故障与可选路线 | 本批不解除注释冒充跨端实现、不删prop、不将新节点/测量默认带入；进一步实现须单独review |
| 自动化漂移 | 等待不存在根类、全页按钮断言4但实际7/MP8 → 使用既有正文类等待，在动态操作区内精确取4按钮 | 页面原button-row只增加测试定位类，不增加节点或产品按钮；更新旧测试作用域 |
| 原行为 | text/lines/宽度变化、初始化测量、方法幂等、五语言/自定文案 | 只保护不重写；真实源码与Vue调度回归、实际Web键盘/短长文/方法检查 |

## 视觉与全局边界

正文继承框架文字、既有字体/行高和调用者text-class；动作继续既有link角色与padding。没有新配色包、圆角布局重画、全局CSS/字体/token/SDK/依赖或最低版本修改。不新增公开props/events/methods/slots/externalClasses。

模板节点增删0，App/MP预处理后本次键盘改动为0；Web每个现有动作新增一个keydown监听及少量语义属性，无新watch/测量/observer/timer。既有测量节点、UniResizeObserver和尺寸变化行为保持，不把既有成本写为本批新增或零成本。

## 验证与交付

冻结before：`/private/tmp/interaction-tail-7f01007-20261215/before`。新增真实源码回归验证修前缺键盘处理、修后Enter/Space/重复/其他键及方法/语言；观察器、DOM测量只按其实际验证类型说明。官方Web before/after实际Tab、Enter/Space、焦点、change次数、短/空文、show-collapse、宽度/正文改变；亮暗/窄屏合图来自实际产物，临时单图/JSON用后清理。App/MP以静态检查与设备运行分别记录，未连接自动化runner不声称旧端到端用例已执行。

README只在原文对用法/支持范围有误导时最小更正，不写本批实现账。原inline“不支持”说明保留，不整篇重写历史属性表。未暂存、提交或推送。

## 本批结果与复审

F02 Web键盘入口及V04选择器漂移已修复。真实源码+SDK Vue的6项保护修前4过2败、修后6过；覆盖Enter/Space单次切换、repeat/其他键、方法幂等、正文/行数变更、空文案和语言。Node受控renderer不提供DOM几何，不将其称为浏览器测量或端到端测试。

官方5.42 Web Vapor前后构建成功。实际Tab修前跳过trigger、修后聚焦；角色button及aria-expanded正确，Enter/Space各触发一次change且Space不滚页，按住Space650ms只切换一次。show-collapse=false展开后隐藏、既有方法、短文/宽度变化、五语/未知英文回退和自定文案均核对。320/1024px、亮/既有dark规则无新增文档横向溢出；没有console error/warn。暗色隔离预览不等于系统主题切换。

窗口1只读交叉复审无阻塞：五种非Web预处理与7f01007逐字一致，处理器不产生新的内部冒泡切换路径。当前批次生产仅组件Web语义/键盘/局部焦点CSS，示例仅1个定位class，旧自动化2处定位修正；没有节点、全局CSS、API、SDK或依赖变化。旧uni-automator runner未连接执行。

仅保留两张合并图：[宽屏亮暗](效果对比/ExpandableText/01-7f01007-键盘焦点-宽屏亮暗.png)、[窄屏亮暗](效果对比/ExpandableText/02-7f01007-键盘焦点-窄屏亮暗.png)。截图、键盘及事件记录来自真实Web构建；单图用后删除。F03仍按README既有说明不支持inline，未实现、未删接口。App/MP实机、物理触摸、系统主题和原生性能未验；2026-12-15官方CLI当前无可用设备。
