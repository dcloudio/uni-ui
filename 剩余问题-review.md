# 剩余问题 Review 与决策清单

> **2026-12-16 当前范围覆盖说明：** 用户要求撤回自行加入的非UI功能，功能对齐最新 `origin/dev=3bab51d`，保留其他分支最新修改。下文原“已修复”及测试数字为历史记录，不代表本轮保留。当前结论见[本轮回撤与样式修正](组件精修/本轮回撤与样式修正.md)及[本批测试清单](组件精修/本批手工测试清单.md)。
>
> 已回撤：B11 NumberBox blur保护、B07 DataCheckbox派生/动态状态处理、B08 DataPicker本地/云数据补丁、B09 DragCell新拖动状态链、B13/RF06 RefreshBox timer、H05 Forms新国际化/校验接口、CalendarView异步点击保护、F02 ExpandableText新增键盘入口。RefreshBox/IndexBar整组件按dev恢复；不再按旧台账继续修功能。B01/B05/B06外观承载及用户主动报告的B12 App挂载问题可保留；B04继续不加API。未验证平台/真实完整长按不核销。不新增自行发现Bug的修复任务。

- **更新日期：** 2026-12-15。
- **当前推进基线：** `7f01007`；`019da50`为早期台账基线，正文保留历史调查。
- **用途：** 逐组件确认问题，确定修复原则、优先级、兼容边界和验收方式。
- **统一台账：** [bug.md](bug.md) 第四节；本文件用于review，相关决定确认后再同步台账。

> 原台账24个编号包括确定故障、功能缺口、待确认疑点、已核销历史项和验证债务，不能理解成24个确定Bug。已撤回或未采用的候选不算完成。

> 本批分派与完成/待验/保留决定见[推进任务清单](组件精修/推进任务清单.md)。用户已要求继续推进既有问题，旧节中的“待填写”保留为历史，不能据此重复申请已列正确性修复许可；新增公开接口、支持策略及新的视觉改造仍按完整方案review处理。

## 阅读索引

| 编号 | 组件或范围 | 当前状态 | 主要问题 |
| --- | --- | --- | --- |
| B01、B11 | NumberBox | Web已修复；原生待验 | 外观层兼容及旧blur覆盖步进修复，Web input-class职责已明确 |
| B12 | CalendarPicker / DataPickerView | Android实际挂载修复已验 | 非Web错误全局监听改页面onResize；旋转/多端事件仍待专项实测 |
| B02 | RefreshBox | 已定位SDK缺能力，仍未修 | 官方文档/源码/真实事件一致；新手势宿主需单独review，RF06计时器已修，归B13独立验收 |
| B03、F02 | IndexBar | 暗色故障已复现；键盘入口未完成 | Android根class定制；Web键盘入口 |
| B04、H01 | CalendarView | 用户选择保持接口、暂留字色限制 | B04候选不实施；历史render告警；异步点击竞态已修复 |
| F01、B10 | CalendarPicker | Web布局/末行操作通过；原生待验 | 独立宽度、净宽排布、短屏滚动及SDK空指示器命中修复 |
| B05 | EasyInput | Web已修复；原生待验 | 值区外观层兼容、autoHeight与编辑保护、合并图及交叉复审完成 |
| B06 | ComboBox（现代） | Web已修复；原生待验 | 同职责Web滚动宿主兼容，定制2px边框真实生效 |
| H04 | Combox（旧兼容） | 规范与兼容策略待定 | 固定色、尺寸圆角、弹层层级及遮罩光标 |
| B07 | DataCheckbox | 逻辑/Web已修复；原生待验 | 动态派生、限额禁用及原生Space单次提交 |
| B08 | DataPicker | 本地逻辑/Web已修复；原生待验 | 字符串/异步数据路径回显；云回写回归已修复、真实云待验 |
| B09、H04 | DragCell | 已修状态/异步缺陷，完整真实长按待验 | 30项回归与手柄实际操作通过；slot/handle宿主有职责，保留 |
| H05 | Forms / FormItem | 多语/常用API及静态默认恢复已完成 | 五语/英文回退与显式文案保持；原生/系统语言待验 |
| H02 | Collapse | Web疑点核销，生产0改 | 实际父ref读取boolean；原生读取仍待验 |
| F02、F03 | ExpandableText | Web键盘已修；inline原限制保留 | 真实Tab/Enter/Space与repeat通过；非Web逐字保持 |
| V02 | TimeFormat | 样式例外待定 | 固定12px/#999的性能和可读性依据 |
| H07、V01、V03、V04、主线26 | 跨组件与公共 | 规则/验收范围待定 | 外部类双声明、旧SDK、公共清理、真机和测试 |
| H03、H06、H08 | 已处理或保留的历史项 | 见第17节 | 避免重复安排修复 |

## Review 填写方式

各组件末尾可直接填写决定，建议说明：

- **处理结论：** 修复 / 暂缓 / 保留例外 / 待复现 / 不再支持。
- **允许范围：** 默认或定制；CSS、模板、逻辑、API允许改哪些部分。
- **兼容要求：** 最低SDK、目标平台、是否接受平台专用兼容层。
- **验收要求：** 预期表现、必要操作和验收平台。

待用户确定原则后再安排实施。`uni-spec.css` 每次修改仍先讨论并同意。

## 1. NumberBox / B01 / 已复现 / Web Vapor

源码：[组件文件](uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue)。

- 示例用btn-class、input-class定制32px；实际两侧按钮32px，输入宿主、wrapper、原生input仍为26px，形成高度差；输入宽80px和颜色定制也未兑现。
- 默认26px的紧凑步进器本身正常，不应把默认值统一改32px当修复。
- 已确认页面自定义class虽到输入宿主，页面作用域规则没有正确匹配。恢复原单一inputClass也失败，不能归因第16批数组class。
- Web单独增加视觉承载view的候选只在artifact；几何案例通过，但焦点、禁用、输入/失焦/步进等未完成，未合入。
- 需要决定：是否允许为了Web原生input的样式承载增加局部容器；要求组件层兼容还是等待宿主/编译链修复；保留哪些旧版本/平台兼容边界。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

**2026-12-15更新（替代上述历史待实施状态）：** 已按[NumberBox方案](组件精修/NumberBox精修方案-review.md)有条件路线NB-C1达标合入。仅Web新增1个值区外观容器，input-class在Web定制该容器，其余平台仍原input。默认96×26，32px/80px、字号/颜色及边框padding已实际验证。另修B11旧故障：输入7后pointerdown步进8被blur7撤回；仅Web用2个非响应标量及1个input监听保护当次已接受步进，blur原对象保留，新输入/焦点重置，无测量/计时器。修前真实Web失败及数值断言成立，修后15项、独立Web加减/后续编辑/裁剪/键盘复验通过。原生/IME/系统主题与性能未验。

## 2. RefreshBox / B02 / 已复现 / Web Vapor

源码：[组件文件](uni_modules/uni-refresh-box/components/uni-refresh-box/uni-refresh-box.uvue)。

- 页面首次进入就显示刷新图标和下拉提示；真实下拉无法完成刷新。
- 同一SDK的旧源码与当前源码均有，不支持将它定为此次样式修改新引入。
- 本机5.42 Web Vapor ScrollView的refresher属性、事件、插槽消费链路缺失，刷新提示落入普通内容。
- 仅隐藏提示、改插槽或颜色不能补回刷新能力；当前没有采用这种掩盖方案。
- 需要决定：升级具备能力的SDK、组件内做Web兼容，或明确Web暂不支持。涉及手势/事件/状态复位，超出纯样式。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

本批追加独立修复B13/RF06：完成期重启刷新回到state2，清除旧完成timer，卸载不留timer；修前两项失败、修后本组8项通过，实际Web程序状态通过。CSS/模板/API不改；不因此核销B02，详见RefreshBox专案。

## 3. IndexBar / B03、F02 / Android暗色故障与Web键盘缺口

源码：[组件文件](uni_modules/uni-index-bar/components/uni-index-bar/uni-index-bar.uvue)。

- Android暗色下点击自定义样式，按钮已变“默认样式”、根节点已带custom-index，索引文字仍默认灰色，没有变预期#409cff。用户反馈浅色正常；真机明确对照集中在暗色。
- 两个气泡external class的样式读取变化正确，但气泡当时隐藏，不能宣称可见气泡已验收。
- 修改暗色fallback的Android候选真实失败，已完整撤回；根因没有确定，不能定为单纯CSS优先级或SDK故障。
- 独立缺口：索引本体没有有效键盘入口，相关keydown未启用；示例按钮能Tab不等于索引能键盘选择。
- 需要决定：暗色故障继续暂缓或单独查普通root class与typed external class传递；是否把本体键盘支持作为本轮必须实现范围。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

## 4. CalendarView / B04、H01 / 外部类覆盖、历史运行告警

源码：[组件文件](uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue)。

- 普通布局day-selected-class绑Text，能改选中日期字色；带附文/范围标签的cell布局绑父View，子Text.day-selected-text显式白色，父color不能按相同方式生效。
- 这是同一接口在两种布局中的覆盖差异；背景与日期字色不能混为一项。
- 通用inherit候选未采用：App CSS不支持该color值；Web/MP候选又会让显式range-label-class影响范围标签字色，产生额外变化。
- 需要决定：day-selected-class应覆盖背景、日期正文、上下附文中的哪些部分；范围开始/结束标签由range-label-class独立控制到什么程度；自定义与默认selected/disabled状态的优先级。
- H01历史警告：示例onExtrasMonthChange、extrasRangeText、onGoToMonth被报render未定义，但源码已定义。稳定运行未重现并定因，须区分HMR中间态，当前不能定组件逻辑错误。
- compact2的标签10px容器/14px文字是静态几何疑点；既有真实Web范围图清楚，未证实字形裁切，原生未验，不列为已确认裁切Bug。
- 范围淡蓝中段保留日期专用字面色是用户已经决定的例外；不再作为缺公共变量的问题。

**370bd2c后更新：** B04实际颜色/背景/边框已重新取证，保留已有类职责。可选`day-selected-text-class`只在独立fixture完成可审实验；用户明确选择“保持现有接口，暂留该限制”，因此候选不实施，不新增公开API，B04不核销。另已修复异步矩形等待期间切月/刷新/卸载的旧点击，以及同月倒序读数造成提交乱序；保留正常快速范围起止，23项回归通过。详见[本轮专案](组件精修/CalendarView精修方案-review.md#13-370bd2c后遗留修复本轮授权)。

**Review 决策：** 用户明确保持现有接口、暂留B04字色限制；新字色候选不实施。H01历史告警继续待复核。

## 5. CalendarPicker / F01 / Web布局通过，原生待验

源码：[组件文件](uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue)。

- 2026-12-11用户明确：日历dropdown允许独立于触发器宽度，替代此前日历field等宽目标。本轮试修单月280px、双月560px（原340/600px），继续按视口限宽；实际观感与跨端表现待验。
- 单/双月和紧凑模式有现存逻辑；现阶段尚未完成按弹层可用空间统一布局的目标。
- 已有上下翻转、限高、空间不足时内部滚动，不应描述为完全没有短屏处理。剩余是按约定目标核对/调整，而非凭静态代码判定短屏必坏。
- 当前wide布局>=700、Web锚定>700，两处700边界不同，是静态事实，实际影响尚未验证。
- 后续决策：单双月按窗口宽还是弹层可用宽决定；高度不足优先滚动、变紧凑还是变单月；相应布局计算脚本的修改范围。日历宽度按用户已明确的独立尺寸原则处理。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

本轮新增B10：用户截图中2027年1月31日需滚动后可见；日期区有效高度尚未读到，本轮未修复。后续核对六行网格、滚动容器、标题/预览占用及测量时机。日历独立宽度原则已经明确。

**2026-12-14更新（替代以上历史待处理状态）：** 已按实测净宽排双月、实测内容限高；原名义宽/实际宽相互覆盖导致的循环在Review中发现并修复。Web1024×800双月默认/confirm完整显示，1024×420滚到底可点击31日；SDK空swiper指示器遮挡用组件自有Web命中规则避开，未改SDK/全局CSS。1月25→31日预览正确，确认change一次。原截图高度裁切未在隔离原版重现，不把本次命中根因当作原截图唯一解释。原生/小程序字体、手势、安全区与性能继续未验，B04独立保留。详细证据见[本轮修复记录](组件精修/组件精修方案-review.md#11-review问题修复与复验)。

**370bd2c后补修：** 打开期间range切回false原本停在560px，现复用既有定位代次重算为280px；反向恢复560px，实测净宽仍独立决定双月排布。确认/非确认、厚边框、短屏、关闭/卸载与挂起测量回归通过，无额外节点、watch或全局CSS。

## 6. EasyInput / B05 / 已复现字号定制失效 / Web Vapor

源码：[组件文件](uni_modules/uni-easyinput-x/components/uni-easyinput/uni-easyinput.uvue)。

- 示例value-class=custom-field正确，声明15px，实际宿主和内层input均14px。
- 自定义class已到正确宿主，但宿主缺少页面CSS选择器所需scope属性，15px页面规则不匹配，组件14px规则匹配。
- 内层input的font:inherit实际生效，故不能称“只是原生input不继承字体”。260px宽度、方角和图标定制已生效。
- 当前示例文字色与默认同为uni-text，不能用相同结果独立证明颜色失效；旧不同色证据与当前字号证据分开。
- 需要决定：继续查ClassString/组件绑定/编译作用域责任，或接受组件局部兼容；目前没有足够证据直接归SDK。不能靠示例inline或deep伪装外部类已修。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

**2026-12-15更新（替代上述历史待实施状态）：** EI-C1已独立验证并合入，Web value-class与input-class改为定制同一个值区外观容器，真实input/textarea仍是唯一编辑器；placeholder-class原通道不迁移。15/18px、尺寸/色彩/边框padding、autoHeight随内容与宽度重排均已实际验证，12项源码保护及独立交叉复审通过。4张前后合并图已在修正隔离发布字体路径后全部重拍，完整工程原无该资源缺口。公开API名称及运行script不变，但外部类承载职责变化明确写在必要文档。真实IME/App/MP/系统主题未验。

## 7. ComboBox（现代组件）/ B06 / Web已修复，原生待验

源码：[组件文件](uni_modules/uni-combobox/components/uni-combobox/uni-combobox.uvue)。

- 示例dropdown-class=demo-dropdown声明2px，正确弹层实际四边仍1px。
- 通过标题、唯一可见popup与field/popup anchor对应关系确认实例；class已到scroll-view宿主，inline没有border。
- 页面带scope的2px规则不匹配，组件1px规则匹配。可以排除选错弹层、class没传、inline边框盖住，但组件/编译/宿主具体责任未定。
- 需要决定：与NumberBox/EasyInput一起调查外部类传递，或分别修最小兼容；是否允许变动模板/宿主结构。现有证据不能证明三者同一根因。

**370bd2c后更新（以上为旧复现记录）：** 实际确认reserved scroll-view根缺页面scope，已在同职责位置仅Web改用原生滚动View，未添加包装或私有scope补丁。原dropdown-class真实2px蓝边/172px，120项末项回显、方向键、筛选/空态、CSS anchor与数值回退通过；App/MP保持scroll-view。新增Web滚动处理只调整当前弹层scrollTop，不滚动背景页面。B06 Web核销，原生触控、IME与系统主题仍待验；B01/B05继续独立待办。

**Review 决策：** B06的Web最小宿主兼容已实施并验证；App/MP保留原行为，实际触控、IME与系统主题待验，不扩大为其他组件已修复。

## 8. Combox（旧兼容组件，非现代ComboBox）/ H04 / 规范与兼容策略

源码：[组件文件](uni_modules/uni-combox-x/components/uni-combox/uni-combox.uvue)。

- 默认field固定40px、r4、左右内容padding10px；标准表单角色为32px最小高度、r5、padding8px。尺寸差异存在，但40px单独不等于功能Bug。
- 仍有固定色：边框#d1d5db、结果字#1f2937、disabled#d5d5d5、placeholder#757575，以及独立暗色固定色；尚未全面映射uni-spec角色。
- 弹层r8、mask z999、options z1000，与普通dropdown的r6/z150职责不一致；定位、遮罩与兼容关系需要一起确认，不能只孤立改z。
- 全屏透明mask可点击关闭，未手型；是否让整屏出现手型属于交互规则决策。示例三个方法按钮pointer已补，不再重复安排。
- 需要决定：废弃兼容组件只维护功能还是同步现代样式；迁移只做颜色/边框还是连尺寸/层级一起做；遮罩是否遵守所有点击区手型规则。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

## 9. DataCheckbox / B07 / 动态属性疑点待复现

源码：[组件文件](uni_modules/uni-data-checkbox-x/components/uni-data-checkbox/uni-data-checkbox.uvue)。

- 早期源码审查指出mode、icon、disabled、min/max动态修改后，可能留下旧状态class。
- 静态disabled及初始演示通过，不能覆盖运行中切换；尚无完整前后值/类/视觉矩阵证明当前必现。
- 最小确认应在同一实例修改这些属性，观察视觉、实际类、是否可选以及值/数量约束是否同步。
- 需要决定：先只登记，或允许独立状态逻辑复现/修复；不作为已确认样式回归。

**Review 决策：** 待填写（优先级、允许修改范围、预期行为和验收平台）。

**2026-12-15更新（替代上述历史疑点状态）：** 已复现并修复mode/icon/disabled/min/max动态派生链路，保存源禁用并从当前selected重算，不清空source默认与无父回写选择。28项回归及实际Web状态/限额、Label Enter、原生Space每次update/change一次通过；四模式节点0增删，公开API及事件参数保持。default/tag内部8px纵向留白重新分配以与Forms首行对齐，组高不变；仅部分margin覆盖的旧定制可能叠加默认top，详见专案。App/MP、真实云与系统主题/性能边界仍保留。

## 10. DataPicker / B08 / 本地回显已修复，真实云和原生待验

源码：[组件文件](uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker.uvue)。

- 已登记本地数据源string初值与路径回显链路疑点；本轮未重新复现，不应说所有字符串初值都坏。
- 要分别确认首次已赋值、异步赋值、关闭重开后的完整路径；区分底层value正确与路径标题显示正确。
- 需要决定：是否纳入独立逻辑专题，以及本地数据/云数据/异步回显支持边界。样式中的整行候选、勾选标记和长路径横滚已处理，不与本项混淆。

**2026-12-14更新（替代以上历史待处理状态）：** 本地字符串值、值先于数据、异步换值、无效值、映射和重开完整路径已修复并取得Node/Web证据。Review发现新增model监听会清空云路径，现已拆分父Picker与子View职责，同值回写不重查，外部换值只解析一次路径，过期响应不覆盖新值；受控传输回归通过，真实云服务未验。长tab改为按栏宽限制摘要，保留横滚与活动项可见，候选false完整换行不变；每行勾列包装已删除。370bd2c后list-class背景宿主问题已独立修复：仅Web同位置可滚动View，保持类职责/默认高度/键盘/回顶；40项DataPicker回归通过。原生/小程序触摸与性能继续待验，未增加Picker的list-class透传接口。

**Review 决策：** 本地路径和Web列表定制已修复；真实云、原生/小程序手势与性能仍待实测，未增加公开透传接口。

## 11. DragCell / B09、H04 / 逻辑已修，完整真实长按待验

本批已修提前松手timer、阈值取消、捕获/取消回滚、过期测量、卸载/配置变更、同长度父更新及删除id维护。30项真实源码+SDK Vue回归修前4过26败、修后全过；Android/微信预处理28过2个Web-only跳过，不是真机。窗口2独立只读复审无阻塞，补充取消/回写/id保护通过。

实际Web手柄排序2/3/1/4、拖动删除，更新/变更各1次；320/390/1024与两主题外观未变。CUA快速drag未满足350ms静止长按，不能将其视为普通排序通过或确定算法故障。完整普通长按、物理触摸/滚动、原生/MP和性能仍待验；既有Web item禁pan限制如实说明。slot、handle定位和transform节点保留，不机械flatten。

详见[DragCell专案](组件精修/DragCell精修方案-review.md)。生产CSS/节点/API/全局增量0；此次JS承担现有正确性保护，不把B09所有平台核销。

## 12. Forms / FormItem / H05 / 多语和常用API示例已完成

真实整组件已复现英语/法语/拉丁语默认仍中文，现通过既有message入口提供简繁英法拉丁五语与未知英文回退，语言表变化使字段缓存失效。业务显式errorMessage、异步自定错误、Schema输出保持原文，旧规则算法与Valibot未改。工厂仅在同步构造期间设置语言表，finally恢复vendor原静态默认；规则实例保持捕获的本语表。私有非法字段分支仍沿vendor原默认，正常Forms路径不传未知字段。

正式validation页补setValue/setRules、keepItem/callback/指定names、modal/center/bind、FormItem六方法/行级规则/errorMessage=false/label slot。废弃value/model/submit与reset别名只做兼容测试，不新增一排旧接口按钮。新增国际化15/API4/静态默认恢复1项，共20项；Forms共32项以及完整Web六语言/动态规则/有效提交/正式示例操作通过，见[Forms专案第19节](组件精修/Forms精修方案-review.md)。原生App/MP、系统语言、软键盘和性能仍未验。

**Review边界：** 本批现有正确性/示例修复已授权；FM02共享标签默认仍未批准，不以本批名义加入。公开API/全局CSS/SDK无修改，README仅必要语言职责说明，包i18n元数据对应修正。

## 13. Collapse / H02 / Web疑点核销

冻结7f真实组件经父ref输出DOM，typeof is_open为boolean，初始false、正常开关/重复打开/disabled与change次数符合契约。openOrClose只改内容，不改is_open/change是既有说明，不改成新语义。正式示例没有读取is_open，旧“展示错误”不能直接当当前故障。

生产0修改，无假before/after。App/MP公开Ref读取和完整手风琴组合仍待验，见[Collapse专案](组件精修/Collapse精修方案-review.md)。

## 14. ExpandableText / F02、F03 / Web键盘已修，inline原限制保留

仅现有block trigger在Web补Tab、button/aria-expanded、Enter/Space、repeat保护与局部focus-visible。真实Tab、Enter、Space、按住650ms、change各一次且不滚页通过；6项真实源码/Vue回归修前4过2败、修后全过。五种非Web输出逐字不变；节点/API/全局0新增。

inline模板仍未实现，README本来已明确暂不支持；保留prop及限制，不解除注释冒充跨端实现。未来要实现，须另核对嵌套Text、截断/测量和App/MP策略。旧自动化选择器已改为现有正文/动态按钮区，正式页只加1个定位class；uni-automator runner未运行，不用Node回归冒称端到端通过。

详见[ExpandableText专案](组件精修/ExpandableText精修方案-review.md)及两张实际亮暗合并图。

## 15. TimeFormat / V02 / 完整方案待review，生产未改

已完成真实源码、三个隔离字号/颜色候选和背景读数；建议保留12px元数据密度，仅#999改为既有次级文字角色并删除未经量化的性能断言。浅白背景对比2.85:1→5.97:1；14px会影响窄行换行，作为另选路线。品牌蓝背景反例说明仍需调用方定前景。

200实例挂载/更新时间只是冒烟，不证明App透明文字性能。原生绘制/内存量化和系统主题未验，不能以性能注释永久豁免可读性，也不能以Web图断言零成本。完整逐文件方案和候选合图见[TimeFormat方案](组件精修/TimeFormat精修方案-review.md)，待视觉review后实施。

## 16. 跨组件与公共规则，单独决策

- H07：多个模块同时声明同名prop与externalClasses（例如ComboBox fieldClass/arrowClass、Rate starClass），是既有ClassString约定。是否统一API写法需要兼容策略，不是已经证明的重复声明Bug。B01/B05/B06作用域异常不等于已证明由双声明导致。
- H07：uni-ui-x模块为空占位，README承担整库说明；是否按单组件文档规范改写属于文档职责决策。
- 主线26：common/uni.css旧变量/规则只做过引用盘点；公共内部、page及隐式宿主选择器不能只凭外部0引用删除。是否清理、何时清理待定；不影响现有样式结果。uni-spec.css每次修改仍由用户决定。
- V01：现有<5.41/<5.36等兼容分支只是用5.42工具预处理过；实际旧SDK支持未证明。需明确最低SDK版本再决定兼容分支保留范围。
- V03：App/MP真实字体、软键盘、触摸/拖拽、安全区、系统选择器、云数据和组合页面未完整验收；按组件当前缺口选环境，不作为另一个确定Bug列表。
- V04：除ExpandableText外，Backarrow旧测试还查不存在的.event-result；截图快照和断言要独立更新。

## 17. 当前不再列为未修Bug的历史项

- H03 Backarrow旧私有变量接口：typed arrow-class已实现，旧变量已消失；剩余只是运行验收。
- H06 TabBar：content1局部样式与暗色已补；custom页面暗色底已补；blur是明确浅色玻璃对照；content5当前无引用。没有证据把这些统称“TabBar暗色未修”。
- H08 page简写无单位0导致编译崩溃：项目已用0px规避；剩余为上游最小复现/issue跟进，不是当前项目仍编译失败。
- Calendar范围中段淡蓝不新增公共变量：按用户决定保留日期专用样式。
- Icons四列与示例顶部描述统一已经处理，不再加入当前未修清单；新视觉反馈另行登记。

## Review 总决策

| 决策项 | 用户结论 |
| --- | --- |
| 优先修复的编号 | 待填写 |
| 继续暂缓的编号 | 待填写 |
| 允许改动层次（CSS / 模板 / 逻辑 / API） | 待填写 |
| 最低SDK和必验平台 | 待填写 |
| 允许保留的规范例外 | 待填写 |
| 废弃组件与兼容API的维护原则 | 待填写 |
| 公共样式清理是否继续 | 待填写 |

决定确认后，再按编号更新[统一台账](bug.md)并安排实施。


## 18. 本轮追加问题 / B12与样式反馈 / 2026-12-15

B12已修：CalendarPicker和DataPickerView在非Web调用App不支持的全局on/offWindowResize，改为页面onResize并保留原尺寸/异步保护。新增13项SDK Vue真实挂卸回归修前均失败于缺失API，修后完整225项通过；Android官方CLI直达两正式示例页，实际挂载无该异常。DataPicker仍未关联真实云；旋转、原生事件分发/移除、其他原生平台仍待专项实测。

两处本轮样式反馈亦已修：Forms卡片区域增加既有语义背景与左右12px留白；CalendarView信息端点28→5px、纯数字16px半圆保持。8张本轮当前失败状态前后合图与成本见[总入口第18节](组件精修/组件精修方案-review.md#18-2026-12-15-用户追加review日历圆角app报错与卡片分组)。无新节点、公开API或全局CSS，未重启B03或B04候选。


## 19. 下一队列方案与新增定向证据

用户已明确UI精致化为主线，非阻塞功能台账不再作为视觉推进前置。Rate、Link、BadgeView、FabButton四份完整方案已放`组件精修/`并分配给原窗口，正在制作隔离视觉候选，见[当前视觉分派](组件精修/推进任务清单.md)。本阶段生产0改动，不把新方案当已精修完成。

Rate只读模式忽略modelValue、越界初值方向键输出越界，以及Link小程序none回退未发README承诺error，已有实际源码处理器级证据，尚不等于Web/小程序实际运行结论；逐项最小候选在对应方案。Badge的0×wrap×slot、旧Fab事件与示例监听等仍按静态疑点处理，先复现再定因，不扩成无证据整改。视觉与支持策略按用户原约定review后实施。
