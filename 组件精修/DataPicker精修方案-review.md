# DataPicker / DataPickerView 完整精修方案

> 临时方案文档：本轮组件修改完成后，删除“组件精修”目录及其中全部方案；需长期保留的变更说明同步到对应模块正式文档或问题台账。
> 状态：用户已于2026-12-14授权按已确认ComboBox风格实施G0；DV01–DV07、DP01–DP07实现与本地Web验证已完成，交主调度最终review；真实uniCloud与原生运行保留未验。总入口：[组件精修方案](组件精修方案-review.md)；共同规则：[全局约定](全局样式变更方案-review.md)。历史首批基线 `2209b12`；本轮遗留收尾基线 `370bd2c`。

全库设计基准见 [UI设计规范](UI设计规范-review.md)。本文保留首批G0的具体范围；若另行批准G1色彩包，先同步本方案配色和焦点映射，再实施，不自动增加公共改动。

## 1. 目标与现状

目标是让级联选择兼顾路径层次、候选可读性与紧凑桌面菜单，手机保留44px候选命中高度。DataPickerView内嵌和DataPicker弹层使用同一视觉语言，不将级联能力改造成另一种组件。

当前DataPicker已支持field默认占满父容器、最小宽度收缩、路径省略/换行、Web >700px等宽dropdown、其他场景sheet与边缘定位。DataPickerView已经有层级横滚、整行候选、选中勾、禁用拦截和Web键盘。候选最小44px，padding12px/16px，每行0.5px分隔线；路径tab44px、主色底线。弹层加载图标已为24px。触发器预加载使用另一个未明确尺寸的默认loading。

## 2. 推荐比例与状态

| 区域 | Web鼠标 | 触屏/App/MP | 说明 |
| --- | --- | --- | --- |
| field | min32px、文字14px、padding8px、圆角5px | 同左 | 保留已有全宽与bare，不靠固定label宽度对齐 |
| 箭头 | 16px常规次级色、左间距8px | 同左 | 整个field可点击，箭头不新增独立事件 |
| 路径tab | min36px、横向padding16px | min44px、横向padding16px | 当前层级主色/2px底线；长路径继续横滚 |
| 候选 | min40px，padding上下10px/左右12px | min44px，padding上下12px/左右12px | 文字14px/20px行高；ellipsis=false允许自然增高 |
| 候选容器 | 四周4px内容留白 | 同左 | 加上行内12px后文字左边仍16px |
| 候选形状 | 4px圆角，无默认逐行分隔线 | 同左 | 活动态用轻背景；勾在固定16px列，距文字8px |
| 加载 | field16px，内容区24px | 同左 | 自定义loading插槽/类不被默认尺寸锁死 |

选中候选保留主色文字和右侧主色勾；hover/键盘活动才增加轻背景。禁用选中保留灰勾与灰字，取消活动反馈；不叠加全行opacity。层级tab与列表不是同一种状态，继续保留当前层级的底线，不把两者统一成同一个蓝色大块。

## 3. DataPickerView 逐项修改

| 编号 | 拟修改 | 理由与边界 |
| --- | --- | --- |
| DV01 | 调整tab和列表的鼠标/触屏密度 | 继承现有层级模型，不新增density属性 |
| DV02 | 列表内容留白4px、行圆角4px，删除默认逐行border-bottom三项声明及对应暗色默认边框规则 | 候选更轻；用户通过list-item-class设置的分隔线仍允许 |
| DV03 | 行内12px留白、固定勾列，未选项保留同等文字可用宽度 | 选中不会突然压缩长文字；保留16px全局视觉起线 |
| DV04 | 保留并核对现有键盘跳过禁用、tab左右切换和真实焦点同步 | 这是已有能力的回归，不能列为从零新增 |
| DV05 | 已加载且无错误且无候选时显示次级色空状态；loading/error不同时显示“暂无数据” | 拟新增状态UI，无新公开属性；五种既有语言提供默认文案 |
| DV06 | 加载层保留24px，错误文字统一14px/20px、16px内距，跟随宿主表面 | 不新增白色覆盖背景，不吞掉原始errMsg，不新建自动重试流程 |
| DV07 | 路径tab在切换层级、动态数据和最后一级新增后保持活动项可见 | 复用现有横滚，不添加固定label宽；最后一级末尾可滚到 |

普通空数据文案建议为“暂无数据”，其他语言使用对应翻译，不使用“无匹配项”，因为该组件不承担文本搜索。该空状态是本批新增可见内容，实施时同步国际化和测试；不新增空态slot/API。加载/错误期间原有交互阻断继续保留。

## 4. DataPicker 外壳逐项修改

| 编号 | 拟修改 | 理由与边界 |
| --- | --- | --- |
| DP01 | 箭头18px粗体→16px常规次级色；保留8px间隔、14px路径与次级分隔符 | 细化视觉，不改变split内容与路径数据 |
| DP02 | field预加载默认图标明确16px并居中于既有field区域 | 与内容区24px区分；保留picker-loading插槽，不改变值区尺寸 |
| DP03 | dropdown宽度继续等于触发器，间距4px、圆角6px、边框与现有阴影；Web增加120ms淡入淡出 | 不增加全局min/max-width，让宽表单控件由业务容器布局决定 |
| DP04 | 复核当前dropdown最小150px策略：短列表/空状态按实际内容贴合，内容上限沿用现有可用视口/半视口约束 | 删除强制无内容留白的高度下限；list与tab真实高度、4px内距需一起计入 |
| DP05 | sheet保留85%、44px标题栏、关闭、遮罩、安全区、拖动；候选用触屏密度 | 不把sheet缩成桌面菜单；不改变App/MP模式 |
| DP06 | B08字符串初值先建立最小复现；复现成立才修本地路径构建/更新，不改云查询协议 | 修复与视觉分开交付，避免掩盖回显问题 |
| DP07 | 检查title、关闭、焦点、外点和原有popup类在新内容高度下仍正确 | 不添加多余业务标题；Web已有显式popupTitle继续显示 |

DP04不得仅删除一个min-height后留下高度为0的flex列表。实现需给内容区可测量的自然高度/受限高度，少量数据贴合，多量数据仅列表滚动。可以增加有实际高度承载职责的局部容器；若需要改变宿主结构，先把具体候选与external class作用节点记录进实施说明，不暗中迁移类。

DataPickerView已有 `picker-view-loading` 插槽，DataPicker触发区有 `picker-loading` 插槽；本批不把它们当作同一插槽，也不声称DataPicker已经向外透传全部View插槽/外部类。只维护实际声明的接口，新增透传若有需要另行review。

## 5. 数据与接口兼容性

保留本地单层/树形、字符串/路径初值、异步赋值、field映射、uniCloud查询、分步加载、preload、禁用节点、ellipsis、节点点击和完成选择语义。B08复现至少覆盖：初始化前已有值、数据晚到、值晚到、换值、关闭重开、无效值；同时检查底层值与显示路径，不能只验证最终value。

不新增size/theme/width等样式属性；不删除旧input-class、cover-class等兼容接口；不改变change/nodeclick/popupopened/popupclosed参数与次数。不重写 `uni-data-picker.ts` 的云数据模型、并发和查询协议；定位发现复杂状态问题时单独列候选。

对外样式继续使用组件各自已有external class。选中/禁用的默认类和外部类优先级不擅自重排；无法生效的定制按宿主和平台记录，不在示例上用inline覆盖冒充修复。

## 6. 文件与全局影响

| 文件 | 拟改范围 |
| --- | --- |
| `uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue` | 空状态、勾列占位、层级可见性、已有交互回归 |
| 同目录 `uni-data-picker-view.css` | tab/候选密度、留白/圆角、删除默认行分隔线、空/错/加载态 |
| 同目录 `uni-data-picker.ts` | 仅空态所需的真实加载状态区分/国际化承载，及B08复现成立后的最小本地修复；每处逻辑变化单列 |
| `uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker.uvue`、`.css` | 箭头/field loading、内容高度、动效与生命周期 |
| 同目录 `uni-data-picker-position.ts` | 默认不改定位策略；若内容目标高度接入需要调整，独立给出差异及几何测试 |
| `pages/uni-ui/data-picker/data-picker.uvue`、`data-picker-view.uvue`、对应`.test.js` | 默认/级联/长内容/空错加载/初值/键盘与事件回归 |
| 模块 `readme.md`、`changelog.md`、`人工测试注意.md`；根目录台账 | 更新真实行为、B08结果与未验边界 |

全局CSS：修改0、新增0、删除0。新增的是组件空状态布局和翻译，不是全局类/变量/公共组件。

## 7. 验收清单

- DataPickerView内嵌、DataPicker等宽dropdown和sheet分别验证，不以一种容器代替全部。
- 0/1/多层、长路径、多候选、单行省略与完整换行、普通/禁用/选中禁用；选中前后勾列和文字宽度稳定，长路径末尾可见。
- 明暗、320/375/700/701/1024px，鼠标/键盘/触屏；页面无横向溢出，菜单少量候选不虚高，多量候选能滚到末项。
- 真正有uniCloud的测试环境复现慢加载、查询错误、再次loadData恢复；未配置云环境返回空数组仅算空状态验证，不算失败/恢复通过。
- B08各阶段同时记录value和完整路径；节点中途选择不误触完成，完成只触发一次，popup事件不因动效重复。
- Web上下翻转、左右边缘、CSS anchor/回退、嵌套滚动、开关中resize；App/MP检查sheet滚动、拖动关闭、安全区。
- 外部类、原有插槽、接口参数/方法与动态禁用保持，真实字体和原生触控单独记录。

## 8. Review 决策

| 项目 | 建议 | 用户结论 |
| --- | --- | --- |
| DV01–DV07 | 按本文实施，包括新增空状态与移除默认行线 | 已授权G0实施 / 2026-12-14 |
| DP01–DP07 | 按本文实施，保持非日历dropdown等宽 | 已授权G0实施 / 2026-12-14 |
| DP04 短内容贴合高度 | 连同自然高度测量一起修改 | 已授权G0实施 / 2026-12-14 |
| B08 | 先复现，成立后最小本地逻辑修复 | 已授权G0实施 / 2026-12-14 |

## 9. 实施进度（精修3）

> 阶段记录按时间保留；最终Review修复与运行结论见本文末尾及总入口第11节。

- 2026-12-14：已核对实际仓库、共享checkout与独占目录；未修改共享文件或其他窗口目录。已读共同规范、ComboBox实现与四张已确认合并图。
- 正在做：B08最小复现，局部默认样式、自然内容高度及开关生命周期实现；前后工程从只读2209b12快照隔离复制。
- 边界：G1/E1/A1未批准；云错误/恢复与原生触控需真实环境，未配置uniCloud不计成功。当前无跨窗口文件请求。

- 实现阶段：B08原逻辑3组最小用例均失败（字符串叶子值有值、完整路径为空）；修复后3组通过，含值先到/数据晚到/异步换值/无效值/路径数组/字段映射/重复加载。另6项定位几何测试通过。新增内部loaded区分未载入与已加载空态，未变更云查询选项或并发模型。
- Web实测：1024×800鼠标候选40px、tab36px、固定勾列16px、字段箭头16px；方向键跳过禁用项并将真实焦点移到可选B。短列表dropdown宽360px与field相同、间距4px、高206px，列表自然高度非零；官方Vapor前后构建成功。六平台预处理/模板/CSS解析通过（不等于原生运行）。
- DP04结构说明：保留list-class滚动宿主、list-item/text/check外部类原节点；增加局部list-content（4px留白）及check-space（固定16px勾列），View根只加内部popup类；仅Web dropdown将View和列表设为可收缩自然高度。loading与error/empty保留自然高度承载。无跨窗口文件请求。

- 视觉复核（用户补充已落实）：已读共同规范2.1及[shadcn Radix Combobox](https://ui.shadcn.com/docs/components/radix/combobox)。借鉴候选背景内缩、稳定图标列、克制分隔与独立选中/活动/焦点层次；本库用4px内容留白和行圆角、16px勾列/8px间距、14/20文字、16px常规次级箭头，保留品牌蓝与uni-icon。实际合并图核对了长中文、灰字灰勾、活动轻背景、透明度开关和短内容空态；field键盘焦点补充实线轮廓并保持bare无轮廓。
- 保留的组件差异：级联路径仍用主色下划线与横滚；鼠标40px候选区别于ComboBox32px，触屏/sheet44px；自然换行、多级数据、85%sheet和既有加载/云模型均保留。未搬入黑白主题、Radix结构或新功能。性能仅增加承担留白/勾列职责的局部布局容器，无额外依赖或逐帧内容测量。

- 最终验证：12/12 Node回归通过（6几何+6路径/加载状态契约/事件/五语言）；实际组件与两个实际示例的官方5.42 Web Vapor构建成功；六平台SFC/TS模板预处理及App CSS解析通过，均不等于原生运行。实际Web验证B08全部链路、叶子change/nodeclick各一次、禁用无事件、loadData两级路径不重复、路径tab左右真实焦点、Esc恢复field焦点、320/375/700/701/1024几何和长列表到底。页面Jest测试已补充但未运行自动化宿主。
- 真正定制核对：实际示例使用本地数据，tab-item-class字重700、list-item-text-class15px、list-item-check-class绿色rgb(52,199,89)、list-item-class白底均实测生效；**list-class背景定制在当前Web Vapor宿主计算仍为透明（示例指定secondary-bg，class存在，其他作用正常）**，不借inline/deep/!important掩盖。候选：SDK scroll-view样式穿透/作用域契约需独立核对；当前保留原宿主和接口，未扩展修复。
- 合并图最终7张：DataPicker目录01亮色下拉、02暗色下拉、03窄屏亮暗sheet、04长内容/路径；DataPickerView目录01亮暗状态、02窄屏亮暗、03窄屏路径/空态。固定左右原版/精修，含中文环境说明；动画稳定后拍摄，异常空白已重拍。仅合并PNG入库，单图与测量JSON核查后删除。
- 未解决/未验：真实uniCloud慢请求/错误/恢复及复杂并发模型；App/MP实际运行、旧SDK、系统主题切换、真实触摸拖动与安全区；Web不同浏览器CSS anchor/回退及软键盘环境仍需交叉实测。受控传输stub仅证明状态契约。未改全局CSS、公共规范、最低SDK、公开props/events/methods/slots/external class名称或其他窗口文件，无跨窗口修改请求。

- 收尾完成：已删除本窗口临时全部单图、截图测量JSON；对比目录只保留7张合并PNG。临时viewport已reset，仅停止本窗口随机端口服务，未触碰现有HBuilderX/5173/5174。git diff --check通过；组件props/emits/externalClasses声明与2209b12逐段对照一致，package/最低SDK未变。无提交/推送。

实际变更文件（14个文本文件，另7张合并PNG）：
- `uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker.uvue`、`uni-data-picker.css`
- `uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue`、`uni-data-picker-view.css`、`uni-data-picker.ts`
- `pages/uni-ui/data-picker/data-picker.uvue`、`data-picker-view.uvue`、`data-picker.test.js`、`data-picker-view.test.js`
- `tools/uni-data-picker/tests/state.test.cjs`（新增；现有position.test.mjs仅运行，未改）
- `uni_modules/uni-data-picker-x/readme.md`、`changelog.md`、`人工测试注意.md`
- 本文 `组件精修/DataPicker精修方案-review.md`

- 用户文档收敛：已读AGENTS.md新增README规则与UI规范19.1。README diff仅保留本地字符串/异步数据与无效值注意、两种loading插槽归属、未关联云可能返回空列表的最小更正；删除本轮新加尺寸/动画/生命周期/测试表述与混合章节。外部类宿主验证证据仅留专案/人工说明。组件源码和截图未因该文档收敛再变化。

### 2026-12-14 Review修复

- R01：拆分组合式内部picker／popup／独立view职责。正常选择先保存路径，同叶值的v-model回写不清空、不查询；外部换值由父实例解析云路径一次，再同步已打开的子View加载候选。配置变化和主动reload废弃旧请求写入；请求代次同时拦截过期成功、失败和卸载后回调，未更改JQL选项或网络传输实现。
- R04：关闭动画期间重开在nextTick移除inert后恢复弹层焦点；若随后再次关闭，不再偷回焦点。
- 长tab：短路径按内容宽度，单项上限为路径栏实测宽度65%且不超过200px；tab始终单行省略，完整文字继续保存在节点数据及候选区，ellipsis=false仍完整换行。路径内容保留真实横向滚动，活动项/容器resize后重新滚入。只测量路径栏；Web采用ResizeObserver，其他平台监听窗口resize，无逐候选或逐帧测量。触摸横滑及原生容器宽度变化仍需真实宿主回归。
- 删除每候选check-space包装层，改为常驻16px勾Text/空占位；旧SDK只对选中态绘制边框勾。相比上轮每行少一个view，未新增公共属性、全局CSS或token，README不改。
- 本轮20项Node回归通过（含4项云v-model/过期响应/父子请求次数、重开焦点与异步宽度竞态）；前三组云回归已先在修复前执行并失败。页面补充真实长tab尺寸及完整候选断言，尚未运行自动化宿主。云测试为受控传输契约，不代替真实uniCloud服务空间；Web构建、浏览器实际滚动/焦点及原生回归由主调度统一验证。

### 主调度最终构建与浏览器复验

- 最终组件及完整两个示例的官方5.42 Web Vapor构建成功，六平台SFC/TS/模板预处理和App CSS解析通过。20项DataPicker Node回归通过；原云回写最小复现当前路径[a]、查询1次，与HEAD一致。源码与构建隔离工程核对一致（只曾存在CRLF格式差异）。
- 实际Web：360px下拉的路径栏358px、超长tab200px、候选正文100px多行；375px sheet路径栏375px、tab200px、正文完整换行，body宽375无横溢。四级路径总宽约798px，末级完整显露，左方向键连续回首层、实际焦点正确，路径可达；连续收起/键盘重开后焦点进入面板。每行check-space数量0。精确关闭中重开分支另由可控调度测试覆盖，未用工具延迟推断时序。
- 新增两张最终合并图：[05桌面长tab亮暗修复](效果对比/DataPicker/05-长tab修复-桌面亮暗对比.png)、[06窄屏长tab亮暗修复](效果对比/DataPicker/06-长tab修复-窄屏亮暗对比.png)。左为评审前精修版、右为本次修复后；旧图保留首轮2209b12对照阶段。实际同数据同视口，dark仅激活原编译规则；未改色值、未缩放。合并图已检查，临时单图/测量JSON已删除。
- 无新增公开API、全局CSS或README改动；真实uniCloud、原生/小程序触摸、安全区、系统主题和性能继续未验；list-class背景宿主问题独立保留。

### 2026-12-14 第二轮Review修复 R2-01／02／03

- R2-01：popup继续监听配置与有效值的**同步失效**，立即清空旧候选、废弃旧请求并进入阻断态，随后等待父Picker解析当前路径；子实例不自行发起重复路径查询。父路径成功同步当前路径；失败同步原始error并退出loading；清空/重试/关闭重开均复用同一条状态同步链。旧列表响应、旧云树节点的空结果不能写回候选或误触完成事件。正常选择保存的同叶值回写仍不重载。
- R2-02：每次云请求前直接读取当前pageCurrent/pageSize，删除配置监听里重复维护分页的分支；子弹层和公开reload均使用最新skip/limit。
- R2-03：公开`loadData(Array)`的参数与undefined返回值保留。非空数组明确回显传入路径；空数组按当前有效值恢复：优先同值的已知路径，缺路径的云字符串值先恢复路径再加载候选，无效/清空值保留绑定值并展示当前候选。字段映射与本地路径数组沿用已有逻辑。
- **内部协议变化明确说明**：既有loadData新增可选的父同步状态参数（pending/error），只在inDataPicker=true且参数存在时识别，父调用点和函数上均标明internal。该参数用于区分父明确传入的空路径与公开空数组reload，以及同步等待/失败；不增加公开props/events/expose方法，不作为新用户用法。普通独立View即便收到第二参数也不会按内部状态处理。
- 本轮新增JS不增加模板节点、CSS、全局样式、依赖、观察器或常驻任务；复用requestVersion、loading/error和原有两个监听。配置/值同批修改可以多次失效，但只有最后有效的nextTick负责恢复路径，云路径查询一次；没有把本地树遍历提前到同步监听中。
- `transitions.test.cjs`直接执行实际父openPickerView/onDataLoaded/onpickerviewchange、公开View.loadData及真实组合式。12项覆盖集合/where/值切换、父失败/重试/清空、旧子请求/云树节点返回、分页、localdata/defaultProps/路径数组、映射、主动reload竞态、关闭重开、销毁及同值选择事件。修复前快照10项失败、2项保护项通过；修复后12项全部通过，DataPicker现有总计32项Node回归通过，diff-check通过。传输为受控stub，仍不代表真实uniCloud或原生运行完成。
- 上轮漏检原因：状态用例主要验证父路径成功后的最终状态与请求数，没有执行真实父同步方法和公开reload；因此遗漏了等待/失败阶段旧子候选仍可选、子分页不更新和公开空数组reload的不同语义。本轮改为跨父子状态转换及真实方法契约回归，保留负向失败证据，最终仍需其他评审者和主调度独立复核。

### 2026-12-14 条件路径栏观察修复

- 主调度真实Web复现：云单列初始无路径栏，切换本地树后出现路径栏，再把容器600px缩到160px，tab仍保留200px上限。原因是ResizeObserver只在初次mounted且已有pathView时创建/绑定。
- 最小修复：mounted创建唯一observer；post监听pathView节点身份，在出现、替换、移除时断开旧节点并绑定当前节点，同时废弃旧节点挂起测量。普通测量/数据变更不重建observer，卸载统一断开。测量Promise拒绝已捕获，后续ref或真实resize可恢复。无新增模板节点、CSS、依赖或云模型变化。
- 新增4项真实Vue/ref调度回归，覆盖条件出现/resize、替换/移除、稳定测量不重绑、旧读数失效、卸载、拒绝处理和恢复。修复前4项全部失败，修复后4项通过；DataPicker总计36项Node回归通过。负向快照及日志留在任务临时目录，浏览器真实尺寸复验由主调度执行。


## 10. 370bd2c之后：列表定制遗留收尾

- 授权：用户明确复用原窗口继续G0，独占DataPicker模块/pages/tools/本专案/效果图；不新建线程或子代理，不碰公共文件与其他窗口目录。基线`370bd2c`，开始时本目录无未提交源码，公共总入口已有主调度改动。
- 已读：当前AGENTS、UI规范、总入口13/13.6与本专案。父子pending/error同步、公开loadData(Array)reload语义、requestVersion及路径RO修复全部保留，不回写旧源码。
- 正在做：先复现独立View/Picker弹层list-class背景透明，定位实际scroll-view宿主/scoped规则/外部类传递；在证据后补逐文件最小候选，再实施。现有36项DataPicker回归为保护基线。README默认不改。

### 10.1 复现证据与可审候选（实施前）

- 当前基线36/36回归通过。官方5.42 Web Vapor、原完整View示例实测：`.demo-list`在`div[uni-scroll-view]`上，仅有组件scope`data-v-76d795c4`，缺页面scope`data-v-c4b736f8`；页面`.demo-list[data-v-c4b736f8]`不匹配，background计算透明。同行`.demo-list-item`及Text带页面scope、规则匹配。SDK编译将scroll-view作为reserved组件createComponent，行/字为直接DOM setClass；与SDK externalClasses owner链差异一致。未改SDK、拼^或data-v。
- 最小兼容候选：仅Web把**同一列表滚动宿主**由内置scroll-view改为原生可滚动View，仍是原listView/ref/list-view/listClass/@scroll位置和一个实际DOM节点；不将类复制到父/子、不增加包装、不改变内容/路径/勾节点。非Web保持scroll-view。Web内联只锁定组件负责的overflow-x/y（不是用户背景），CSS仍沿用既有flex/限高；onListScroll仅Web从原生currentTarget.scrollTop读取，其他平台仍UniScrollEvent.detail。保留getScrollTop与scrollTo(0,0)职责。新增公开API/变量/依赖0，运行节点增量0，额外watch/RO/计时器0。
- 该候选并非声称原生View拥有scroll-view全部能力：这里只依赖垂直滚动、原生scroll事件、scrollTo与DOM键盘可见性；scroll-view其他能力未公开承诺给本组件消费者。先在隔离after验证短/长/空/状态、路径横滚、键盘/滚动与真实尺寸，再据结果决定是否采用。Picker未声明list-class，不能以增加透传作为修复；会独立核实未知attr的实际归属与既有popup外部类职责。

- 主调度已读10.1并确认本轮授权内采用/验证该局部兼容。实际实现只改View `.uvue`：Web同位置替换内置scroll-view为原生滚动View，非Web预处理结构原样；模板节点新增0但底层元素类型不同。Web原生scroll读取currentTarget.scrollTop，非Web保留detail.scrollTop。局部CSS文件变更0；新增内联仅overflow-x:hidden/overflow-y:auto，锁定组件负责的滚动方向，不锁用户背景/边框/高度。公开接口和父子状态代码不改。
- 隔离候选实测：listClass同一列表宿主取得页面scope，secondary-bg计算rgb(242,242,247)；动态替换类后2px绿色边框生效且类只在滚动宿主出现一次。40项clientHeight192/scrollHeight1608，末项键盘滚动到scrollTop1416，公开getScrollTop相同。Picker的未知list-class停留root attr，内部列表无此类；既有popup-class仍可定制背景，未增加透传。

### 10.2 当前验证进度

- 已新增真实源码/官方预处理器与SDK Vue回归：Web原生scroll事件→公开getScrollTop、非Web原UniScrollEvent、nextTick后路径scrollTo回顶。修复前Web事件用例失败（无detail），保护项通过；修复后通过。原36项全部保留通过。样式故障本身以前后实际DOM/CSS匹配及计算色断言证明，不把Node模型当浏览器几何。
- 默认几何逐状态前后相等（1024px同夹具）：候选128、空60、等待60、错误8、长列表192、末级路径48px；独立View原完整示例高度202px前后相同，背景透明→rgb(242,242,247)。自定义滚动宿主140px+2px绿色边框修复后匹配；暗色已有变量分别为secondary-bg #222 / modal-secondary-bg #333。
- 弹层几何前后相同：1024×800 dropdown long400px、host318px、scrollHeight1608、末端键盘scrollTop1290；空态142px/host60px。375×800 sheet680px、host592px、scrollHeight1768、键盘到39项scrollTop1176，无页面横溢出。实际View滚到1806后切路径/选节点，scrollTo生效回0，50项与16px勾列保留。
- 待收尾：sheet滚动与拖动边界的真实处理器回归、合并图核查及临时图/JSON清理；实际触摸/真实云运行探测独立说明。

### 10.3 本组完成与交叉复审准备

- 最终40/40 DataPicker Node回归通过（原36+新增4）；新增handler用例按修复前失败→修复后通过留有临时日志，真实样式按浏览器scope匹配/计算色核实。实际完整示例和隔离夹具前后官方5.42 Web Vapor构建成功，六平台SFC/TS模板及App CSS静态解析通过；非Web宿主模板及事件语义保留。页面新增1项真实background断言，uni-automator未运行。
- 原生滚动事件实际getScrollTop、路径scrollTo回顶、候选键盘滚入通过；sheet body/title拖动边界采用真实源码处理器和SDK Vue refs验证：scrollTop120时body不拖动，回0后可拖动，title独立可拖动。物理触摸/惯性/安全区未验，不用合成逻辑冒充真机。
- 可读环境探测：仓库没有uniCloud空间关联目录；CLI示例提示须关联服务空间，未做线上云读写。已有adb端口可见，但设备列表查询受sandbox连接限制；simctl受CoreSimulator连接/权限限制，未得到可用设备运行证据。未核销原生/真实云债务。
- 本轮实际改动：`uni-data-picker-view.uvue`（同位置Web滚动宿主替换+事件适配）、`tools/uni-data-picker/tests/list-scroll.test.cjs`（新增4项）、`pages/uni-ui/data-picker/data-picker-view.test.js`（1项背景断言）、本专案和模块`人工测试注意.md`；另新增3张合并PNG（View04/05、Picker05）。CSS文件0修改，唯一新增布局样式是Web宿主内联overflow-x/y。README、数据模型、父Picker、最低SDK/依赖、公开接口声明、全局CSS均未改。
- 交付图：`DataPickerView/04-列表外部类-亮暗定制修复.png`、`05-列表外部类-状态修复对比.png`；`DataPicker/05-列表宿主-弹层亮暗回归.png`。只保留合并图。状态等待/错误由现有内部同步契约夹具驱动，图内明示；error-class仍在原错误节点，list-class只定制滚动区，不扩大到整面板。
- 本组稳定，可交主调度只读交叉复审。随后本窗口只读检查CalendarView的370bd2c→当前diff、点击/焦点/verify，不修改其文件。没有跨归属修改请求。


## 11. 只读交叉复审CalendarView（370bd2c→本轮当前）

- 按主调度要求只读核对全部生产diff、README必要更正、人工说明、新增click测试和专案；未修改CalendarView任何文件。生产模板/CSS/公开声明与370bd2c一致，B04新字色接口只在临时fixture，没有计入生产修复。README的3处职责/误导更正与当前宿主一致，没有恢复内部实现清单。
- 执行现有点击23项+焦点7项全通过；verify日期/范围原逻辑及168格合成坐标断言通过。另在`/private/tmp/cv-data-picker-cross-review.cjs`复用实际源码处理器、SDK Vue调度，补12个只读场景：单选/范围父回写与矩形正/倒序、两次pending点击后range/compact/weekStart/dayExtras/min/max失效、旧月双pending不阻塞新月、两个拒绝后新点击恢复，全部通过。没有把watch置空用于这些竞态验证，verify的轻量模型边界维持原说明。
- 确认：配置/生命周期代次与同月提交顺序分离；同月两次范围点击保留起点/终点且事件两次；父同值回写不替换月份对象/不误废弃同月后击；切月/跳月/picker/swiper/离开再回、配置/禁用、卸载/失败均使旧结果无法提交。旧月份Promise未返回时，新月份仍可提交。每点击只有原一次矩形读数，无新增轮询/重试/计时器/测量；原焦点/RO链路保留。
- 未发现可报告的确定新缺陷。边界：失效仅断开提交尾链，不取消底层矩形Promise；若同月首读永不完成，后续同月提交按顺序等待（没有新超时策略）。当前SDK Web无挂起证据，不能据此虚构bug；原生挂起、实际连续触摸与性能仍待对应环境。B04仍保留未修，不把fixture候选算新增公开API。
- 本窗口清理完成：临时单图/编译结果JSON删除，仅新增3张最终合并PNG；本窗口IAB临时标签已关闭、viewport reset、随机服务已停止，未动98225/HBuilderX/5173/5174。未暂存/提交/推送。可交主调度统一联调与最终review。

## 2026-12-15 DataPickerView同类App resize错误修复

- 用户授权与CP同批最小修复：当前view在非Web mounted/unmounted调用uni.on/offWindowResize，App不存在，支付宝也不能从ifndef WEB推定支持。改前源码及SHA256见CalendarPicker本轮记录，冻结目录`/private/tmp/cpdp-native-resize-20261215-before/`。
- 推荐改为setup注册受支持的页面onResize(syncPathWidth)，保留mounted首次读取、Web ResizeObserver及原pathDisposed/代次/失败保护。仅本view生命周期监听方式变更；无API/节点/CSS/测量次数策略/轮询新增，README不用改。
- 正在补官方非Web预处理+SDK Vue真实mounted/unmount回归：uni不提供不存在API，覆盖路径尺寸变化、卸载和未完成Promise拒绝写回。修前必须由实际mounted调用抛错失败；修后相关回归、六平台静态及官方Web构建，真机由主调度复核。
### 本轮稳定结果

- 已实施：仅移除mounted/unmounted中的uni.on/offWindowResize，非Web setup注册`onResize(syncPathWidth)`；首轮mounted测量、Web ResizeObserver、ref变化时重绑与pathDisposed/测量版本/失败处理保持。无模板/CSS/公开API/节点/全局/依赖增量，不新增定时器/测量策略/观察器；README不改。
- 新增`tools/uni-data-picker/tests/native-resize.test.mjs`6项：使用实际完整View setup与实际useDataPicker，经官方五种非Web平台预处理、SDK Vue真实mounted/unmounted/watch/nextTick执行，uni对象无不支持的resize API。修前源码准确失败在on/offWindowResize TypeError，修后平台挂卸、resize触发当前路径读数、卸载旧回调和迟到Promise不写回均通过。页面事件为测试宿主投递，保留卸载后旧回调验证原guard，不把测试宿主当原生自动解绑证据；实际平台分发/销毁仍由主调度设备确认。
- 现有`path-observer.test.cjs`仅把手写Web条件过滤替换为官方预处理器，修正混合CRLF条件指令漏识别造成的测试装载错误；原4个Web RO用例全部保留，未用no-op onResize掩盖漏过滤。与CP全部87项相关回归通过；两文件六平台静态检查与官方Web构建通过。Web预处理输出和改前源码忽略空白后完全一致，无新视觉差异图。
- 文件：本View、tools的native-resize新文件/path-observer预处理修正（复用CP native-fixture仅测试工具）、本专案与模块人工注意。证据与日志位于CP同批`/private/tmp/cpdp-native-resize-20261215-before/`及`...-after/`。本窗口未操作IDE/设备，未动其他模块/全局或提交/推送；实现稳定，可交主调度实际Android进入页面验证。


### 主调度Android实际挂载复验（2026-12-15）

官方HBuilderX CLI以pagePath直达正式DataPicker示例，16:27:42日志进入页面，编译/同步/启动及DataPickerView实际挂载无缺失resize API、TypeError或Vue mounted异常。日志`/private/tmp/data-picker-review-android-20261215.log`。页面仍有两条未关联uniCloud服务空间提示，未关联或修改真实云，不能核销真实云验收。临时CLI任务已停止，原界面调试恢复；旋转/多端原生生命周期事件仍待专项实测。
