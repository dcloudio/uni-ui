# dev合并与精修视觉恢复

2026-12-16，主调度记录。当前分支`codex/ui-style-unification`，HEAD为用户本地提交`c8308b2`。本轮目标：保留已有精修视觉，仅撤回未经要求的功能；合入合理dev更新。不得整页替换回dev导致样式退步。

## 合并状态与备份

- 已执行fetch，合并目标固定为`16156d2f6a44461d00ad4770c1f53be56e44e5c5`；不是拿过时的本地dev分支作基准。
- 以`git merge --no-commit --no-ff`合入，唯一文本冲突已解决；当前MERGE_HEAD仍在，**没有自动提交或推送**。
- 合并前暂停原三个窗口，保存working/index patch、HEAD、dev目标及20项修改/材料逐字副本，再stash；解冲突后使用stash apply恢复。恢复当时20项hash全部一致，没有丢失页面视觉恢复或两处模板修复。
- 备份stash `f1262b3fe1eac16ad30a1329d2658fd713ae2b9d`保留，旧stash未动。额外备份在`/private/tmp/ui-style-recovery-20261216/pre-merge/`。stash是备份，不能在后续把它再次整体apply覆盖新成果。
- 合并带来的文件已在索引；本轮UI恢复及两个模板修复仍在工作区。最终提交前需一并review；不能只提交索引后误以为所有恢复已提交。

## dev提交合理性与影响

共同历史基点为`2fc9740`。精修分支此前手工吸收了部分同等修正，但没有完成Git ancestry合并，因此此次依然会遇到相同代码区域的三方合并。

| dev提交 | 原问题与修改 | 处理及对精修影响 |
| --- | --- | --- |
| `73e27cd` | 浅色Modal/Sheet遮罩由rgba黑0.3改0.55；移除暗色重复0.55，改为继承 | 合入作者规范值。**全局视觉变化**：浅色弹层背后的页面更暗，暗色实际值保持0.55。没有改面板前景、字号、范围色或行为。保留我们的删除红和uni-link删除决定。 |
| `2682fd7`（wangzhitong） | Badge鸿蒙插槽遮住角标；去掉不合适的flatten/z-index处理 | 合理的渲染修正。c8308b2已按dev同步相关模板，本次自动合并后没有重新加回精修旧节点/z-index；示例绿色实体保留。原生鸿蒙本轮未重测。 |
| `f21be6e`、`07d63dd`（jibinbin） | 补充组件蒸汽/支付宝等兼容声明 | 合入package元信息；JSON语义核对版本号、engines和依赖值均未改变，不是引入新运行功能。RefreshBox同时拆分了搜索关键词，详见末节复审补充。支付宝并非全部标为支持：RefreshBox声明为x。声明更新本身不等于本轮做了平台运行验收。 |
| `5a43527`（jibinbin） | Collapse示例旋转箭头尖被裁，增加右侧4px留白、撤示例overflow放开 | 合理的局部留白修正，c8308b2已包含。保留，不恢复旧示例裁切或靠全局overflow放开掩盖。 |
| `3bab51d`（jibinbin） | Collapse鼠标点击出现键盘焦点框，将:focus改为:focus-visible | 修正目的与用户要求一致；发生唯一文本冲突，解决方式见下一节。保留精修inset，避免重新使用outline。 |
| `2a30505`、`16156d2`（anne-xml） | Web安全区通常0导致返回按钮贴顶；先加10px，再统一为与左边相同12px | 合入最新12px：Web margin-top=安全区+12px，左侧已有安全区+12px；APP继续安全区top，MP继续status-bar。只影响Web返回按钮位置，不增加节点/事件或改返回动作。不得用示例负margin抵消修复。 |

## 唯一文本冲突：Collapse焦点CSS

文件：`uni_modules/uni-collapse-x/components/uni-collapse-item/uni-collapse-item.uvue`，原冲突位于title焦点规则。

- 合并基点：`:focus`和硬编码蓝色outline。
- dev：改为`:focus-visible`，仍保留outline/outline-offset。
- 精修：`:focus-visible`、过滤disabled、不透明2px inset box-shadow，并保留中性hover。

双方改动同一原始区域，三方合并无法自动选择。保留精修整段实现，因为它同时兑现dev的“鼠标不显示焦点框”和用户明确的“实线内阴影不被overflow裁剪”；不采用dev剩余的outline，也不恢复鼠标focus填色。合并后该组件与c8308b2逐字一致，证明没有覆盖已完成的精修或组合键修正。没有新增运行逻辑。

`uni-spec.css`虽无文本冲突，其遮罩改动仍作了上述语义/视觉复核；自动合并成功不能代替影响分析。

## 纠正上轮样式回退

之前恢复dev整页，把已经做好的按钮、短文案、间距与外部类展示也退掉，偏离了美化目标。本轮以`6e1121d`作为精修视觉参照、以当前脚本和原有操作作为功能基准，逐项恢复仍存在的场景；不整文件拷回。

边界：

- 当前页面script逐字保持；事件/方法参数、v-model、业务条件及控件实例顺序保持。可改现有文案、class/style和真实排版容器。
- 不恢复纯间距demo-section、重复page padding、页面私有uni-h4/info/log公共规则；全屏/安全区、真实卡片、网格和定位宿主保留。
- IndexBar/RefreshBox的组件整体回退是用户明确要求，仍保留，不因“恢复UI”把其组件旧修改重新加回。
- DataPicker长候选/长路径专门示例是精修时新补、dev原版没有，用户已明确不要加回；本轮不恢复它们。
- 折叠文本大按钮原本就是dev测试动作。现在恢复短文案和紧凑可换行排列，保留同一组原动作，不增删功能或方法。
- DataPickerView撤focus/blur状态赋值、ComboBox只透传class/style的两个已验证修复保留，不被页面UI恢复覆盖。

原三个窗口均已完成并冻结写入；没有新开窗口。以下为最终交接状态。

## 本轮精确改动范围

相对用户已提交的c8308b2，共52个已跟踪文件有增量，另有本说明、专项复审和2张合并对比图。不要把来自dev的package排版差异误判为本轮重写组件。

| 来源 | 文件范围 | 内容与边界 |
| --- | --- | --- |
| dev合并 | `uni-spec.css`、BackarrowCircle运行组件、17个package.json | 遮罩、Web返回按钮位置、兼容声明及RefreshBox搜索关键词；package部分较大diff来自上游格式调整，版本/依赖/engines语义未变。 |
| 上轮授权的残余功能回退 | ComboBox、DataPickerView运行模板 | 分别只保留class/style转发、移除focus/blur对导航状态的赋值；详见专项复审。 |
| 本轮视觉恢复 | 下列31个示例页 | script逐字保持c8308b2；不是把6e1121d的整页或旧功能复制回来。 |

31个示例页均位于`pages/uni-ui/`：

```text
backarrow-circle/backarrow-circle.uvue
badge-view/badge-view.uvue
calendar-picker/calendar-picker.uvue
calendar-view/calendar-view.uvue
card-group/card-group.uvue
combobox/combobox.uvue
combox/combox.uvue
data-checkbox/data-checkbox.uvue
data-picker/data-picker-view.uvue
data-picker/data-picker.uvue
drag-cell/drag-cell.uvue
easyinput/easyinput.uvue
expandable-text/expandable-text.uvue
file-picker/file-picker.uvue
forms/controls.uvue
forms/forms.uvue
forms/styles.uvue
forms/third-party-control.uvue
forms/valibot.uvue
forms/validation.uvue
icons/icons.uvue
nav-bar/nav-bar.uvue
number-box/number-box.uvue
rate/rate.uvue
refresh-box/refresh-box.uvue
tab-bar/tab-content-api.uvue
tab-bar/tab-content1.uvue
tab-bar/tab-content2.uvue
tab-bar/tab-content3.uvue
tab-bar/tab-content4.uvue
time-format/time-format.uvue
```

没有修改common/uni.css、App.uvue、pages.json、README、AGENTS、测试源码或新增依赖。组件的全局样式增量只有前述dev遮罩规则：浅色两个变量0.3→0.55，删除暗色相同值的重复声明。没有新增全局变量/选择器；此前已确认的删除红变量和uni-link删除结果保留。

节点核对：运行组件本次没有新增节点。示例页仅ExpandableText增加2个真正用于按钮横排/换行的view；旧Combox、DataPicker两页及Tab内容API页移除了多余布局层。以包含所有条件编译分支的源模板计，view净减少12个、说明text净减少7个；button/input数量与原操作绑定均保持。不是新增组件功能或纯留空容器。

ExpandableText原单行示例的`wrefth:100px`改为`width:100px`，因此现在能按原本意图展示100px折叠；这是示例尺寸纠正，未改组件算法。自定义正文由固定绿改为次级文本色，定制trigger仍保持作者蓝色效果；组件默认颜色未改。

## 验证结果与测试链路

- 官方HBuilderX 5.42工具链，修前c8308b2与最终工作区的隔离Web Vapor构建均通过。最终构建取样的176个源文件hash与当前工作区全部一致。
- 现有14个测试文件共128项通过；35个相关SFC（34个实际改动文件及用于复核合并冲突的Collapse）按Web、Android、iOS、Harmony、微信、支付宝6种预处理检查，无新增模板/TS/App CSS诊断。DataPickerView原有CSS导入的原生原始解析诊断与当时dev相同，没有冒充原生运行通过。
- 31个示例页×6平台：script逐字一致；事件、v-model、条件、循环、插槽绑定及控件数量顺序一致。页面class/style、文案和布局节点允许上述明确变动。
- 本机Web真实交互：ExpandableText展开/收起、缩短文字/重置正常；DataPicker单列选择上海回显并触发既有事件；CalendarPicker范围18日到29日跨行保持连续浅蓝，首尾小圆角，31日可见；鼠标弹出没有取消灰色焦点块；BackarrowCircle实际Web上边距12px；FormItem窄/宽屏卡片仍可见，1024px视口无横向溢出；Badge绿色实体可见。
- DataPicker的云示例在CLI隔离宿主中产生“需HBuilderX关联服务空间”的既有日志，修前修后均有。本轮未将其算作云请求通过或新Bug，不修改云逻辑。
- `git diff --check`通过，冲突文件列表为空；Collapse运行文件保持c8308b2逐字一致，BackarrowCircle、IndexBar、RefreshBox运行文件与最新dev逐字一致。无自动提交或推送。

建议人工复测链路如下，`#/`后均为正式pages路径：

| 页面 | 操作 | 期望 |
| --- | --- | --- |
| `pages/uni-ui/expandable-text/expandable-text` | 四个动态内容/尺寸按钮、三个公开方法按钮；缩短后重置；窄屏/暗色 | 动作与原版一致，按钮紧凑可换行，正文/trigger可读；不再整列大按钮。 |
| `pages/uni-ui/data-picker/data-picker`及`data-picker-view` | 单列与多级选择、禁用、现有自定义外观；Tab后方向键；按Ctrl/Alt/Shift组合键 | 触发器可见、原值/路径事件正常；导航起点对齐dev，组合键不被内部消费；没有新增长候选专门组。 |
| `pages/uni-ui/combobox/combobox` | 选择二年级、禁用三年级、bare与input插槽；输入北京后Enter | 回显与筛选保持，bare透明无边框；根class/style生效，不额外触发未声明监听。 |
| `pages/uni-ui/calendar-picker/calendar-picker`及`calendar-view/calendar-view` | 单选/范围、确认/取消、上下文字；窄屏sheet/宽屏dropdown；鼠标与Tab | 连续范围与首尾视觉正确，确认结果清楚；鼠标无默认焦点块，键盘焦点为实线内阴影；浅色遮罩更深是dev规范变化。 |
| `pages/uni-ui/forms/form-item`、`forms/controls`及`card-group/card-group` | 窄宽屏查看卡片/标签，填值切换 | 真实分组卡片仍保留，表单操作不变，没有整页重复padding。 |
| `pages/uni-ui/backarrow-circle/backarrow-circle` | Web顶部/左侧位置、原事件示例 | Web安全区外均保留12px；返回/点击事件仍是原实现。 |
| `pages/uni-ui/badge-view/badge-view`、`number-box/number-box`、`easyinput/easyinput`、`rate/rate` | 实体绿色块，步进/输入/密码按钮；分别鼠标与Tab | 实体示例清楚；值与事件不变，鼠标操作不产生键盘焦点蓝框。 |
| `pages/uni-ui/drag-cell/drag-cell`、`index-bar/index-bar`、`refresh-box/refresh-box` | 对照dev拖动/索引/下拉原操作，重点补PC拖动与真机 | Drag脚本/事件仍为dev，删除红保留；IndexBar/RefreshBox组件不恢复之前被明确要求撤回的修改。此处不能用静态检查代替实际操作。 |

仍需设备/原工程验收：App/小程序实际渲染、鸿蒙Badge插槽、完整PC长按拖动链路、uniCloud成功/失败、系统主题切换。本轮没有性能基准测试；未新增业务监听/状态机制或优化性能的宣称。测试通过范围仅限上述记录，不代表所有平台全部功能已验。

## 视觉对比材料

仅新增2张合并PNG，左为修前c8308b2、右为最终样式恢复后，均为真实440×960 Web页面；上下分别亮/暗。暗色通过隔离产物激活既有dark规则，不代表系统主题或原生设备验收。单图合成核查后删除，测量JSON不放进对比目录。

- [折叠文本：按钮与文案恢复](效果对比/整改20261216/05-折叠文本-样式恢复前后-亮暗.png)
- [DataPicker：示例布局与暗色恢复](效果对比/整改20261216/06-DataPicker-样式恢复前后-亮暗.png)

本轮实施、冲突处理和Web核查已完成。Git仍处于已解冲突、未提交的merge状态；备份stash继续保留。后续由用户review和本地提交，不应重新apply备份stash或整页回dev覆盖本轮样式。

## 本次重新复审：结论与范围

本节回应用户再次要求逐项review、梳理影响并提供Git中文描述。复审期间未修改生产代码、测试源码、索引或合并状态，仅补正本说明。

比较对象为`c8308b2 → 当前完整工作区`，包含已暂存的dev合并和未暂存的UI恢复。52个已跟踪文件为31个示例SFC、3个运行组件SFC、17个package和1个全局CSS；另有2份临时review说明与2张合并PNG，共56项交付材料。不是52个运行组件都被重写。

**结论：本次增量没有发现新的阻断提交代码问题。** 不能据此声称整个精修分支与dev没有任何JS/接口差异；累计差异仍以[专项复审](功能逻辑对齐dev-复审.md)的UI测量/样式接口披露为准。真实设备、云服务和PC完整长按拖动的未验范围也没有因静态复审而自动通过。

### 必须明确的版本边界与说明补正

1. 当前`MERGE_HEAD`仍为`16156d2`，HEAD仍为`c8308b2`，冲突列表为空。复审读取到本地`origin/dev`已前进到`261a2bc`，新增XHY的“让iPhone Duo返回按钮随系统栏定位 #34294”。该提交涉及14个文件，含新的定位逻辑、页面配置、测试与文档，**不在本次待提交合并中**。本轮review没有擅自叠加这项新功能修正，Git描述必须写“合并至16156d2”，不能写“已包含全部最新dev”。
2. 17个package按JSON值逐项比较，共28项元信息变化，限定于vapor、Collapse darkmode、支付宝兼容字段和RefreshBox关键词。RefreshBox的`"uni-app x"`变为`"uni-app"`与`"x"`两个关键词；这会影响插件搜索元信息，不影响组件运行，来自dev原提交，本次保留。此前只概括为兼容声明不够完整，现予以补充。版本、engines、模块依赖和包依赖均未改。
3. 上一节“35个变更SFC”表述已更正为“35个相关SFC”：实际改动34个，Collapse只是冲突保留验证，不产生相对HEAD的源码diff。

### 样式恢复内容与影响

| 范围 | 文件数 | 改了什么 | 会影响什么 |
| --- | ---: | --- | --- |
| Forms示例/三方控件 | 6 | 输入区32px、8px内边距、边框与主题色；按钮换行；代码换行、标签选中描边、简化说明 | 仅这些示例的密度/可读性；校验schema、注册、提交、清空和事件未改。 |
| EasyInput / NumberBox / DataCheckbox示例 | 3 | 自定义外观改统一色系；EI插槽边距、窄字段；NB中性底色；Checkbox撤额外inline标签间距、收敛字号 | 只影响既有定制示例的外观；输入、数值步进、选择限额及禁用数据未改。 |
| CalendarPicker / CalendarView示例 | 2 | 定制紫色改蓝色、标题/箭头/日期尺寸、范围浅蓝、灰色确认区分隔、操作按钮间距 | 外部类定制示例变化，不是重写日期算法；默认组件CSS仍保持已确认整改。 |
| ComboBox / 旧Combox示例 | 2 | 定制颜色、暗色适配和按钮短文案；旧Combox移除私有页边距与标题/日志规则 | 正式示例布局恢复；筛选、选中值及公开方法调用未改。 |
| DataPicker两页 | 2 | 复用uni-h4/info/log，移除intro/事件卡片层；内嵌面板300→240px；补现有value/placeholder外部类展示 | 嵌入面板可视高度缩小、按既有宿主滚动；事件日志内容保留，数据和云查询参数未改；没有长候选专门新组。 |
| ExpandableText示例 | 1 | 大按钮改紧凑两组、短文案、正文主题色；width拼写纠正 | 原方法不变；100px单行示例现在会实际折叠，属于尺寸纠正可观察到的展示变化。 |
| BackarrowCircle / NavBar示例 | 2 | 沉浸布局、Web默认留白、标题背景/暗色、自定义输入区 | 示例定位和色彩变化；导航返回及点击处理不变；保留全宽/安全区宿主。 |
| Badge / DragCell / FilePicker / Rate示例 | 4 | 输入/自定义背景/文字主题色、文件页公共标题与按钮换行 | Badge原绿色实体保留；Drag只改展示色与文字，未改拖动状态/手柄/事件；文件上传和评分处理器未改。 |
| RefreshBox / TimeFormat示例 | 2 | 自定义刷新区域改主题色；时间输入32px、结果文本可换行 | 下拉刷新原操作、时间格式化与定时逻辑未改；RefreshBox运行组件仍保留明确要求的整体回退。 |
| Tab内容子页 | 5 | 撤装饰卡片、公共标题/日志、内容左对齐与边距 | 改变内容排版；切Tab、角标、首页滚回顶部事件保持。 |
| Icons / CardGroup示例 | 2 | 图标四列百分比布局、取消Switch缩放；CardGroup撤重复页边距 | 图标名称与字库不动；卡片背景/圆角分组仍保留。 |

### 运行组件、全局、节点与性能

- **运行组件仅3处有diff，script均未改。** BackarrowCircle只改分平台margin-top；DataPickerView删2个写导航状态的focus/blur事件；ComboBox手动透传限定为class/style。后两项是有实际行为影响的回退，不能包装成“纯CSS”：原额外导航起点和调用方未声明监听触发被撤掉，已按dev三版交互验证。
- ComboBox不再手动转发其他未声明原生属性/监听，是相对c8308b2的兼容差异；声明的props/emits不变。调用方class/style继续生效。本轮没有新增公开prop、事件、方法、样式类API。
- 全局只改uni-spec.css的两个遮罩变量及暗色重复声明，所有使用它们的亮色Sheet/Modal背景更暗；当前库直接消费Sheet遮罩的为CalendarPicker/DataPicker及对应自定义示例。没有添加新全局变量；common/uni.css、README与项目配置均不改。
- 官方Web构建产物已确认页面样式带各自data-v作用域，包括新增的demo-button与特殊page规则，不会因同名类把其他页面按钮统一改成同一尺寸。页面私有page只保留NavBar/BackarrowCircle等全宽特殊布局及真实卡片背景；没有重新加入重复uni-h4/info/log规则。
- 运行组件无新增节点。原始示例模板仅新增ExpandableText的2个按钮排版view，同时其它页删除多余结构，净减12个view和7个说明text。没有新增按钮/输入控件实例、Tab入口、默认焦点或业务处理器。
- 没有新增watch、ResizeObserver、滚动监听、定时器、数据循环或请求；不会因本次增量引入额外的持续测量/请求负担。ComboBox每次渲染创建一个class/style小对象，是明确限定转发范围的常量开销，不需为它另做缓存机制。没有进行性能基准测试，不声称性能提升。
- 必要CSS主要承担主题可读性、真实排版与尺寸恢复。重复暗色规则中同一变量的fallback不同，用于缺少变量时的主题退化；不应无条件合并掉。可见的package整段缩进及极少空白行调整属于diff噪声，没有运行影响，不再为清理噪声扩改上游文件。

### 本次复审新增的证据

- 重新读取全部52个已跟踪文件的diff，并逐值比较17个package，补出前述关键词元信息。
- 全部34个改动SFC的script与c8308b2逐字一致。
- 补充逐控件属性对照：31页×6个平台预处理，共2,257个控件实例，数量/顺序保持；业务props、事件、v-model及调用参数没有变化。属性变化仅为class/style、external class和导航示例标题文案，不只停留在“事件字符串排序相同”。
- 检查Web编译CSS的页面作用域，排除本轮新增同名demo-button规则全局串色/串尺寸的疑点。
- 176个构建源文件hash与前次已验快照全部一致，因此沿用现有修前/修后构建、128项测试和6平台静态结果；本次没有为未变源码重复执行全套测试。当前额外核对记录仅存`/private/tmp/ui-style-recovery-20261216/re-review-*`，不把JSON放入效果对比目录。

### 建议Git中文描述

```text
fix(uni-ui): 恢复精修示例样式并收敛越界交互改动

- 合并 dev 至 16156d2，同步返回按钮 Web 安全区外 12px 留白、
  浅色弹层遮罩 0.55 及组件兼容元信息，保留精修焦点内阴影
- 恢复 31 个示例页的主题色、字号、输入尺寸、紧凑按钮与排版，
  保留原脚本、数据、事件绑定及业务参数
- 移除 DataPickerView 额外 focus/blur 状态赋值，恢复 dev 导航起点
- 将 ComboBox 手动属性透传限定为 class/style，撤回额外原生监听转发
- 清理重复页边距、私有标题/日志样式与多余装饰层，
  保留真实卡片、Badge 绿色实体及原 IndexBar/RefreshBox 组件回退结果
- 恢复折叠文本紧凑操作区及 100px 单行展示，保留原有测试动作
- 补充 dev 合并分析、影响清单及两张亮暗合并对比图

验证：修前/修后 Web Vapor 构建通过，现有 128 项测试通过；
6 平台静态检查及示例控件属性对照通过。
本次合并不包含后续 261a2bc 的 iPhone Duo 定位修正；
原生设备、云服务与完整 PC 长按拖动链路尚未验收。
```

当前dev合并已暂存，UI恢复及两个模板回退仍未暂存，2份说明与2张合图未跟踪。只提交现有索引会遗漏本轮恢复；用户提交时应review完整范围。此说明仅交接Git状态，不自动stage、commit或push。
