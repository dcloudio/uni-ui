# CalendarPicker 完整精修方案

> 临时方案文档：本轮组件修改完成后，删除“组件精修”目录及其中全部方案；需长期保留的变更说明同步到对应模块正式文档或问题台账。
> 当前阶段2已完成：2026-12-15按合并dev后的`3fb5465`修复范围field分隔符距离、示例预览蓝线及中段#222，完成真实亮暗/窄屏联调与4张合并图，见末尾。历史2209b12/370bd2c记录仅供追溯，B10后续Web末行点击已补验，原生/系统主题仍未验。独占CalendarPicker，不改CalendarView/公共文件；EasyInput/NumberBox阶段3已获正式授权，随后按两份专案执行。
> 本轮最新：基线 `370bd2c`，用户已授权遗留修复；打开中range宽度修复及DataPicker只读交叉复审完成，详见文末。早期未修/待确认记录按历史保留；原生与系统主题仍未验。

全库设计基准见 [UI设计规范](UI设计规范-review.md)。本文保留首批G0的具体范围；若另行批准G1色彩包，先同步本方案配色和焦点映射，再实施，不自动增加公共改动。

## 1. 目标与现状

目标是让 field、日历内容与弹层像同一套组件：桌面紧凑、范围层次清楚、短屏可用、确认模式可靠。日历 dropdown 可独立于触发器宽度，这是用户已经明确的例外。

目前已存在 Web >700px dropdown、其他场景85%高 sheet、定位翻转和限高、双月、紧凑模式、确认暂存/取消、拖动关闭与外部类。单月280px、范围560px已提交。不能将这些写为本批从零实现。剩余重点是几何统一、内容完整和精细度。

现有标题栏只在 sheet、confirm、显式 title 或 title 插槽时出现；不应笼统称为“默认总有两层标题”。当前宽屏排布判断 `>=700`，Web锚定判断 `>700`，本批拟统一其职责。

## 2. 推荐外观与布局

| 区域 | 推荐方案 | 变化性质 |
| --- | --- | --- |
| field | 保留最小32px/圆角5px/padding8px，文字14px；箭头16px常规次级色、左间隔8px | 局部CSS，操作仍由整个field承接 |
| dropdown | 保留单月280px、范围560px、与field间距4px、圆角6px、边框1px、现有阴影 | 宽度本批不再次盲目缩小；受视口16px边距约束 |
| 内容 | 普通dropdown外内距8px；双月之间16px，中间默认竖分隔线移除 | 降低表格感；多月仍有明确的月份标题 |
| 标题/操作栏 | 无title且非confirm的dropdown不加业务标题；有title/slot/confirm继续显示44px操作栏 | 保留显式业务信息，不偷偷忽略传入title |
| 确认预览 | 保留现有44px最小高度、14px次级色；长内容允许实际高度增长 | 不移除公开预览类或改变确认模式 |
| sheet | 保留85%视口、顶部圆角16px、mask199/panel200、44px操作栏、安全区 | 日历本身按触屏密度；不把桌面小日期直接复制到手机 |

下拉内容使用 CalendarView 的紧凑密度；sheet 普通单选优先使用普通触屏密度。范围是否紧凑按真实内容可用空间和附文布局决定，不通过把范围标签挤到10px高来凑整屏。

## 3. 逐项修改清单

| 编号 | 拟修改 | 理由与影响 |
| --- | --- | --- |
| CP01 | 按共同规则调整箭头，保留宽度收缩、值省略、disabled与bare | 细化field而不改变表单基准 |
| CP02 | 给dropdown内容8px内距，双月间距16px；移除第二个月的默认竖边框 | 建立内容呼吸空间，需计入总宽高 |
| CP03 | 单独区分“Web是否锚定”与“可用内容宽是否容纳双月” | 699/700px仍sheet，701px起Web dropdown；双月横排依据内容宽，不复用窗口断点 |
| CP04 | 双月横排条件：有效内容宽至少 `2×280 + 16 = 576px`（触屏）或 `2×252 + 16 = 520px`（鼠标） | 560px鼠标dropdown可横排；容纳不下就双月上下排，仍保留两个月，不删第二个月 |
| CP05 | 高度计算改为实际渲染的头/尾、两个日历内容及padding/border；固定常量只作首次渲染兜底 | 修正密度和内容估算不同步，不能只改CSS而保留旧常量 |
| CP06 | 定位择向比较实际目标内容高度和上下可用空间；选空间足够的一侧，否则选择更大的一侧并只滚动内容区 | 避免拿统一520px阈值代替所有日历真实高度；保留520px现有dropdown高度上限 |
| CP07 | dropdown增120ms透明度进出，sheet保持250ms；焦点/外点关闭语义保留 | 过渡期间禁止二次提交，事件按完整生命周期触发 |
| CP08 | 回归并补齐默认展示、标题/confirm/范围/附文/短视口案例与文档 | 示例默认段去掉无必要title，另保留明确标题示例 |

CP04 的有效内容宽已扣除容器边框、外内距；252/280px是单月内容的推荐最小宽，不是新的公开属性。横排时两月等宽。普通页面内CalendarView仍可按容器使用，不继承此弹层阈值。

## 4. B10：第六行完整展示的解决路径

改动前以2026年12月/2027年1月、周日起始、普通范围和confirm范围分别采集：视口、上下空间、面板、标题、预览、scroll-view、月份网格实际高度、scrollHeight与scrollTop。先定位裁切发生在哪层，保留前后证据。

拟采用的规则：

1. `可用内容高 = 面板允许总高 - 实际标题高 - 实际预览高 - 边框与内容内距`。横排双月取两月最大内容高，上下排则相加并计入间距。
2. 当一侧空间足以容纳总内容时，展示全部六行；不能有残留的旧swiper高度或多余底部占位迫使31日滚动。
3. 当两侧都不足时，顶部操作/底部预览固定，日历内容滚动；最后一行可完整滚到，底部不再重复加安全区或空白占位。
4. 等待子日历尺寸稳定后重新测量；主题/容器resize、附文模式、单双月排布、标题/slot/预览高度变化后更新。测量请求有代次，过期结果不覆盖新位置，关闭/卸载后不写回。

如发现是SDK swiper/scroll-view宿主问题，提交最小复现和局部候选，不隐藏31日、不减少日期、不把宽度280px调整宣称为已修复。B10只有真实目标场景通过后才核销。

## 5. 交互、接口与兼容边界

- 普通单选、范围完成后即时提交和关闭；confirm模式先暂存，确定才提交，取消/Esc/外点关闭按现有规则还原。事件参数、更新次数和对外方法保持。
- Web Esc关闭、关闭后焦点返回、点击外部输入保留外部焦点；打开后焦点进入当前可操作日期或合适的面板入口，不能只聚焦不可操作容器就宣称支持键盘。
- 页面滚动、嵌套滚动、视口缩放和窗口resize保持锚定；CSS anchor与回退路径都验收。定位transform不参与淡入动画。
- sheet继续支持滚动与拖动关闭竞争、页面滚动锁、安全区。App/MP即使宽屏也保持sheet，不因可横排双月而改成dropdown。
- 新结构不得破坏 `pop-class/dropdown-class/bottom-sheet-class`、title插槽、取消/确认类、预览类及传递给CalendarView的所有外部类。内联仅保留不可由外部接管的几何职责。
- 不增删公开属性/事件/方法，不引入新的日历数据算法，不提高最低SDK。B04继承CalendarView的独立问题状态。

## 6. 文件与全局影响

| 文件 | 拟改范围 |
| --- | --- |
| `uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue` | 局部CSS、内容布局、实际测量、定位/生命周期、焦点和动效 |
| `uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue` | 仅按已批准的CalendarView方案执行依赖修改 |
| `pages/uni-ui/calendar-picker/calendar-picker.uvue`、`calendar-picker.test.js` | 默认示例、固定月份、标题/confirm/几何/事件回归 |
| `uni_modules/uni-calendar-picker/readme.md`、`changelog.md`、`人工测试注意.md` | 替换已过时的“宽度/双月留待后批”说明，记录真实新行为与人工覆盖 |
| `bug.md`、`剩余问题-review.md` | 据实际验收更新B10/F01，未验部分保留 |
| `AGENTS.md` | 只同步公共方案A01日历宽度例外 |

可为CP03–CP06提取组件内部的纯几何函数并增加对应测试，不抽出新的公共弹层组件。`uni-spec.css`、`common/uni.css` 修改0、新增0、删除0。

## 7. 验收清单

| 场景 | 必须达到的结果 |
| --- | --- |
| Web 699/700/701/767/768/1024px；打开时跨断点 | 模式、遮罩、滚动锁、密度与双月排布同步，无遗留transform |
| 单选/范围、空值/已有值、title/slot/confirm、附文/范围标签 | 文字不裁切，内容与当前年月匹配，选择与回显正确 |
| B10固定数据，足够高度 | 两个月全部六行直接可见，31日可点击，无无效底部留白 |
| 短视口、触发器靠边、上下都不足 | 面板不超可见视口，不遮住触发器；内容末行可滚到，操作栏可用 |
| 明暗、外部类、bare/disabled | 颜色角色正确，旧新类仍生效；禁用不打开、不显示交互态 |
| 连续开关/刚开即关/测量中关/关闭时禁用/卸载 | 无残留弹层、监听器、重复提交或焦点抢夺 |
| Android/iOS/Harmony、微信/支付宝 | sheet触摸、软键盘、滚动、滑动关闭和安全区分别实测记录 |

静态检查/构建通过仅说明代码可解析或编译，不能替代几何、原生字体和触摸验收。

## 8. Review 决策

| 项目 | 建议 | 用户结论 |
| --- | --- | --- |
| CP01–CP08 | 按本文实施 | 用户2026-12-14已授权G0 |
| 双月空间不足 | 改为上下两月，不减少月份 | 用户2026-12-14已授权G0 |
| 标题/confirm位置 | 保留现有公开语义，仅优化比例 | 用户2026-12-14已授权G0 |
| B10/F01 | 真实几何验收为本组件完成条件 | 已授权修复，运行几何待验 |

## 9. 本窗口执行记录

> 阶段记录按时间保留；主调度最终Review修复与复验见本文末尾及总入口第11节，早期“未验/阻碍”不是当前最终结论。

- 2026-12-14：已核对共享checkout，仅ComboBox/总方案有既存改动；只写CalendarPicker归属。只读2209b12快照用于原版工程，已读取CalendarView更新的尺寸契约。
- 正在做：先采集2026年12月/2027年1月周日起始的范围/confirm真实运行基线，再实施CP01–CP08。无需新增子组件公开测量接口，先测自有月份承载容器；原生/系统主题未验边界保留。

- 阶段进度：CP01–CP07外壳已改，内容8px/双月16px、独立宽度、实际内容/边框标题预览测量、代次取消、120ms dropdown/250ms sheet、关闭期间阻止提交、外点及focusin不抢焦点。六平台SFC/脚本/模板/CSS静态预处理与App CSS解析已通过第一轮；非真机通过。
- 当前环境阻碍：本线程CUA创建IAB返回“Browser is not available: iab”；open_in_codex打开本地预览返回queued（本线程未聚焦），因此真实运行截图/DOM几何尚未取得，不用静态结果核销B10。原版隔离工程和自动端口服务已准备：/private/tmp/calendar-picker-refinement-20261214/，端口50791。没有接管Chrome或其他窗口标签。继续完成实现、测试与文档，后续再尝试本线程IAB。

- 阶段进度：已补默认无标题示例与固定六行普通/confirm范围，更新readme/changelog/人工验收；新增3项纯几何和4项真实setup处理器的事务/关闭取消测试，7/7通过。覆盖confirm暂存取消回退、重复确定仅一次提交、范围端点payload、关闭期间禁止选择、关闭后的异步测量丢弃、卸载清理和刚开即关生命周期。测试为模拟调度器，不替代浏览器/原生运行。
- CP05补充：chrome使用实际popup减body高度，避免scroll子节点临时溢出body时少算header/footer导致残留裁切；使用自有容器ref，不依赖CalendarView内部选择器，无新增公开测量接口。

- 联调构建：已读取CalendarView最终执行记录，将其稳定模块复制到本窗口after fixture（未写其源码），原版仍仅2209b12。官方5.42 Web Vapor before/after均构建成功；完整CalendarPicker示例也纳入构建。临时预览服务更新为原版亮色57269/暗色57270、精修亮色57271/暗色57272（仅127.0.0.1）；先前50791已停止。
- 暗色副本仅在隔离编译产物激活既有dark媒体规则，不改色值，不等于系统主题验证。主调度可访问http://127.0.0.1:57269/和http://127.0.0.1:57271/；页面提供单选/范围/confirm/附文/title插槽，默认固定2026年12月与2027年1月、周日起始，供同条件B10读数/合并图采集。

### 首轮交付状态（截图补齐前）

- 已完成代码：CP01–CP08。field保留32/5/8，箭头16px常规次级色；dropdown280/560、4px间距、6px圆角、8px内容留白，双月16px无中线；Web>700锚定，其他85%sheet；按净宽与真实高度排布/择向/滚动。dropdown120ms淡入淡出，sheet250ms，关闭期间阻止重复提交，测量代次/计时器/监听清理，外点与focusin保留外部焦点，sheet焦点循环与滚动锁、安全区。
- 接口影响：与只读2209b12逐字比对公开Props、emits、slots、externalClasses和defineExpose均一致；confirm暂存、确定/取消与预览语义保留，不增依赖、不升最低SDK。只移除预览容器flatten以保留真实测量节点；不依赖子组件内部选择器。全局CSS和共享入口零修改。
- 实际变更文件（10个）：uni_modules/uni-calendar-picker/components/uni-calendar-picker/{uni-calendar-picker.uvue,uni-calendar-picker-layout.ts}；uni_modules/uni-calendar-picker/{readme.md,changelog.md,人工测试注意.md}；pages/uni-ui/calendar-picker/{calendar-picker.uvue,calendar-picker.test.js}；tools/uni-calendar-picker/tests/{layout.test.mjs,lifecycle.test.mjs}；本方案。
- 通过：7/7几何/真实setup事务断言；组件和示例的h5、Android、iOS、Harmony、微信、支付宝SFC/TS模板预处理和App CSS解析；官方5.42 Web Vapor原版/精修版（含稳定CalendarView）构建；API基线逐字核对；git diff --check、页面测试脚本语法检查。Node测试有模块类型/stripTypeScriptTypes实验提示，未为消除提示修改package配置。
- 未验：uni-automator连接运行、真实Web鼠标/键盘/焦点/scrollHeight/第六行读数、明暗/窄屏/短屏截图、系统主题、Android/iOS/Harmony/微信/支付宝触控/安全区；本线程IAB不可用，open_in_codex为queued。不能由预处理/模拟调度器推断这些通过。B10/F01保留待主调度实际采集核销；B04继承CalendarView独立未解状态。
- 合并图路径：无。没有伪造或产出替代组件截图，对比目录未新增单图/JSON/README或报告。临时测量JSON已删除。隔离工程与四个本机端口保留给主调度继续采集：before亮57269/暗57270，after亮57271/暗57272。窗口使用过的临时根服务50791已停止；未改动既有HBuilderX/5173/5174服务，未改变任何浏览器viewport。
- 主调度下一步：在可用IAB以同条件采集2026年12月/2027年1月普通范围与confirm（足够高/短屏），记录popup/header/footer/scroll/content和CalendarView grid/swiper读数与31日命中；再补单选/附文/title插槽、明暗/窄屏，最终仅保留左右合并PNG。已有运行页与完整示例均已构建，无需写其他模块或新增接口。

- 最终校核：after fixture已同步CalendarView收尾的唯一日期ID及零尺寸点击保护；两模块源码与共享当前文件SHA一致，before两模块与只读快照一致；最终官方Web Vapor构建无编译告警。保留四端口服务供主调度使用。


### 2026-12-14 补齐实际截图与视觉复核（更新此前截图阻碍状态）

- 本线程IAB现已可用；只使用本线程临时标签。before/after隔离工程用同一review页、同数据、显式week-start=0重新构建，原版组件始终来自2209b12。前后逐次核对实际innerWidth/innerHeight，等待挂载与动画稳定后采集；截图仅裁取展示区域，不缩放、改色或重画组件。已恢复viewport并关闭自建临时标签。
- 已交付5张，目录仅合并PNG：
  - [01 默认单选亮暗](效果对比/CalendarPicker/01-默认单选-亮暗对比.png)
  - [02 亮色多状态](效果对比/CalendarPicker/02-亮色-多状态对比.png)
  - [03 暗色多状态](效果对比/CalendarPicker/03-暗色-多状态对比.png)
  - [04 窄屏亮暗](效果对比/CalendarPicker/04-窄屏-亮暗对比.png)
  - [05 短屏与标题插槽](效果对比/CalendarPicker/05-短屏与标题插槽对比.png)
- 实际Web尺寸：1024×800普通范围，前/后popup=296/266px，scroll=294/264px、scrollHeight同高、scrollTop=0；confirm popup=384/355px，header=44/45px、preview=44px、scroll=294/264px。两版1月31日均直接完整显示，精修仍为560px范围宽，未用缩宽掩盖问题；当前场景不能声称原版重现裁切。
- 短屏1024×420：前/后popup均220.109px，scroll=130.109/129.109px，scrollHeight=294/264px，滚到底scrollTop=164/135；两个月31日均完整进入scroll可视区，header/footer位置保持不动。375×700：两版sheet595px即85%；前/后scroll=507/506px，scrollHeight=840/576px，末尾scrollTop=333/70，1月31日可滚到。窄屏是Web鼠标环境，并非触屏密度或原生验收。
- 已实测699/700px为sheet且有mask，701/767/768px为dropdown且无mask；打开中跨断点同步。confirm草稿与触发值分离、取消回退、确定提交一次并回焦点、外部input获得焦点且淡出后popup卸载，实际运行通过。
- B10/F01结论：显示完整与短屏滚动已取得Web证据；末行鼠标命中仍未通过，暂不核销。2027年1月31日处elementFromPoint命中SDK空`div.uni-swiper-indicator.uni-swiper-indicator_horizontal`，其实际高度40px、宽263px、pointer-events:auto；示例confirm第二月该层y=445.891–485.891，31日命中格y=453.891–485.891。点击31日后预览不变；中间日期可更新预览与提交。遮挡层属于CalendarView内部SDK swiper，本窗口未写其源码，也未用deep/important/示例覆盖绕过。
- 跨窗口请求：文件`uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue`。请主调度分派最小复现/SDK候选验证：显式indicator-dots=false是否消除空指标宿主；若仍残留，核对SDK无指示器时的宿主命中行为或受支持的局部修复。保持compact/API与末行高度，不用额外40px占位掩盖问题。需要实际31日点击通过后才能核销B10。
- 新参考落实：已读UI规范2.1、总方案2/9及用户指定的[shadcn参考](https://ui.shadcn.com/docs/components/radix/combobox)。借鉴紧凑而舒展的比例、有秩序留白、文字/图标层次与克制边界；本库采用16px轻箭头、8px外内距、16px月间留白、无默认中线、明确月份/星期/日期层次和120ms淡入淡出。实际图检查两月不拥挤、选中几何稳定、附文不被机械压成小日期格；保留品牌蓝、uni-icon、连续范围、首尾标签、confirm/预览、触屏sheet与compact接口，不迁入黑白主题/React/Radix结构或新功能。
- 暗色图只激活隔离产物既有dark规则，不改色值；系统暗色、Android/iOS/Harmony/微信/支付宝、触摸/安全区/性能继续未验。原生与颜色对比边界不由截图核销。临时单图和测量JSON合成核查后删除，无新增截图README或重复报告。

- README规则收敛：已读取最新AGENTS文档段、UI规范19.1及总入口。撤回本轮新增的排布阈值、留白/弹层尺寸、动画时长、测量与定时器说明；删除过时批次与98%高度历史句，只保留双月按空间排布、内容可滚动、下拉独立宽度等最小使用说明，并修正范围章节仍按窗口宽窄描述排布的旧句。原有正确示例与confirm/取消用法保留；内部验证与已知SDK问题继续留本方案及人工说明，不在README新增清理章节。

### 2026-12-14 Review R02修复与回归

- 问题：实测内容净宽决定横竖后，定位函数又用名义弹层宽度覆盖结果。外部厚边框或留白让净宽低于520px时，两处判断冲突，响应式watch反复调度测量并切换排布；13px边框的实际setup复现曾在700ms内测量20次。
- 修复：删除定位函数中重复的排布写入。仅打开/窗口resize首帧估算排布，挂载后统一按自有内容容器实测净宽决定横竖；定位只更新位置与可用高度。首帧估算复用既有280/560宽度常量，去掉open挂载前必然短路的一次量测请求，以及已由cp-popup覆盖的重复box-sizing声明；没有新增组件节点或全局样式。
- 保留并明确行为差异：dropdown继续120ms淡入淡出，sheet继续250ms；dropdown的popupclosed由原先立即卸载改为淡出结束后发出，closing期间open仍不重复打开。首次焦点进入可操作入口，双月按实际净宽排布；这些是已批准的精修行为，不回退到旧尺寸/动画。Props、slots、事件参数与公开方法未变。
- 新增`tools/uni-calendar-picker/tests/convergence.test.mjs`：抽取当前组件真实Web setup，使用已安装SDK的Vue ref/watch/nextTick与受控计时器，覆盖默认、13px外部边框、12px外部留白、鼠标519/520px、触屏575/576px。断言最终排布、至多3次内容测量、稳定后不再自调度及关闭无剩余计时器。可通过`UNI_HBUILDERX_PLUGINS`指定SDK插件目录，不新增项目依赖。
- 验证：现有7项与新增7项共14/14 Node测试通过；临时原复现脚本13px边框由20次变2次后稳定，默认仍1次。临时内存回注旧的名义宽度写入后，厚边框、留白、鼠标阈值以下3项回归测试均失败，证明测试能识别旧问题。页面测试脚本语法检查与本范围git diff --check通过。
- 六行页面测试不再只检查footer几何：滚动到末尾，在第二个月实际点击1月25日与第六行31日，断言预览草稿更新、确认前绑定值和change事件不变、点击确定后两端值与change内容正确。未通过直接调用选择处理器绕过点击。
- 边界：上述收敛测试使用模拟几何，不替代浏览器CSS布局、命中或原生性能验收；本次未启动浏览器、未运行uni-automator连接。B10的SDK指示器遮挡由主调度负责CalendarView联调，需实际点击31日通过后核销。README、其他组件、公共入口、全局CSS及Git提交均未操作。

### 2026-12-14 第二轮Review R2-05 / R2-06修复

- 先补失败用例：条件header首次挂载、confirm节点移除/重建、仅title插槽变化、close/取消/确定/Esc后外部获焦、首次nextTick前卸载等12项，修复前8项失败。输出仅留临时日志`/private/tmp/calendar-picker-r2-05-06-before.log`供主调度复核；没有用截图或JSON替代断言。
- R2-05：原ResizeObserver仅绑定打开时存在的节点。增加自有content/header/footer元素ref身份的post watcher，只在节点挂载、移除或替换时断开旧节点并观察当前节点。高度变化仍复用原observer的测量队列；每次测量、locale或普通样式更新不会全量重绑。由此支持打开后新增标题、confirm关闭再开启、动态title slot产生header、以及新header/footer后续CSS或插槽内容增高时更新chrome和scroll限高。未增加持续轮询或组件节点。
- R2-06：回焦请求改为可撤销状态。淡出期间外点或外部控件focusin会撤销；结束时还检查当前焦点属于弹层/文档兜底、恢复目标仍connected且组件未禁用。Web关闭面板设置inert，避免Tab进入正在隐去的内容。卸载清除回焦目标、可见/激活状态及原有计时器，首次挂载nextTick不再于卸载后重新激活或补发popupopened；正常关闭仍回到打开前焦点。
- 测试复用`web-fixture.mjs`：将R02已有真实SDK Vue响应式fixture扩展为受控DOM/ref/ResizeObserver与调度器，共享给convergence/dynamic测试。几何与观察通知为模拟数据；没有新增项目依赖。新增用例还覆盖旧节点通知不再读取、稳定测量不重绑、pending测量遇节点替换被丢弃、sheet外部焦点、断开目标、禁用、卸载淡出、重复open/close事件次数、range/locale/内容密度/跨断点resize后收敛。
- 验证：28/28 Node测试通过，含R02的厚边框/留白/阈值收敛；组件+示例h5、Android、iOS、Harmony、微信、支付宝预处理/TS模板和App CSS静态检查通过，页面测试语法与范围diff检查通过。修复前失败、修复后通过的日志保存在临时目录；主调度使用真实review工程继续确认动态400px预览区与关闭中外部焦点。
- 边界：未在本子任务启动浏览器、未连接uni-automator或原生设备。Native仍用既有有限补测与窗口resize，sheet的内容高度由flex自然分配；不能把Web observer断言当成原生动态布局验证。公共API、事件参数、已批准120ms/250ms动画、全局CSS、README及其他组件均未改动，也未提交。

### 主调度最终联调补充

- 已将最终CalendarView与本组件共同接入官方5.42 Web Vapor隔离构建，通过。真实Web1024×800点1月25→31日后预览为2027-01-25～2027-01-31，confirm前绑定值不变、confirm后change一次；1024×420候选区scrollTop135到底后31日可命中、预览正确，console无error/warn。B10的Web末行操作已补齐，原生/小程序仍未验。
- 13px dropdown外部边框实测生效，content宽534px、净宽518px，上下双月内容高528px且稳定，没有横竖反复。最初harness修复后700ms测量2次、默认1次；最终14项CP Node回归通过。
- 新页面日期点击在Web使用共享web-hit辅助：先断言elementFromPoint落在目标日期内部，再发送带坐标事件，避免SDK automator tap直接element.click绕过遮挡且无坐标。完整automator仍未运行；上述真实鼠标命中由浏览器工具另验。原有截图为首轮视觉比较，默认几何未因Review修复改变。

## 本轮遗留修复 · 基线370bd2c

- 用户已授权复用本窗口继续，已核对release仓库、codex/ui-style-unification分支、370bd2c及干净工作区；当前AGENTS、UI规范与总方案第13/13.6已读取，旧2209b12记录仅供历史。禁止写回旧代码，保留71项回归与已提交修复。
- 本轮职责：打开中range切换的宽度失效与重测，保留实测净宽、厚边框收敛、动态操作栏、确认草稿和焦点修复。先复现/追加逐文件最小候选与成本再实施；G0、接口/最低SDK、README边界不变。不创建窗口/代理，不写共享台账或其他窗口文件，不提交。

- 本轮复现：官方5.42 Web Vapor、1024×800，单选280→范围560可随内容变化间接重定位，但范围→单选后宽560不收窄；打开/关闭1/0、change0，实际DOM与style均560。真实setup测试fixture已改成从实际popupStyle解析宽度，不再由props.range假定；宽度真正变化才模拟RO通知，保留真实SDK Vue watch/nextTick。
- 最小候选（实施前）：仅组件现有range watcher在打开/打开中且非closing时废弃旧内容读数、清空高度缓存并请求锚定矩形重算，之后重测内容；不把名义宽度写回isWideLayout、不复用resize里估算布局。测试文件web-fixture.mjs/range-width.test.mjs核对双向、confirm、厚边框、短屏/resize/关闭竞态。公开行为仅修复打开中宽度跟随模式；无模板节点/CSS/API/新watch/计时器/依赖。测量仅range转换发生，复用现有定位代次和RO，不增加稳定期轮询。

- 本轮结果：在现有range watcher添加8行失效处理，取消旧content读数/缓存并复用openWide或repositionWide；无新节点/CSS/watch/定时器/API。修复前新版真实setup回归6项中4失败（含false/true双向、短屏、pending打开读数）、2保护项通过；修复后6全过，Picker现有28项保留后总34全过。fixture宽度读取实际popupStyle，按其真正变化通知RO，不能由props替换宽度；短屏模型也读取实际max-height。
- 实际Web：1024×800同一面板单选→范围→单选，370bd2c最终仍560px，修复后280px；过程中popupopened1/popupclosed0/change0。confirm与非confirm均双向更新；13px边框range名义560、实测净宽518，保持竖排并稳定，resize1024×420后单选280、body/scroll同为183px（非confirm）。保留草稿、焦点与动态ref回归。
- 结果边界：正常CSS anchor环境实际Web通过；关闭中与挂起测量切换由真实setup/SDK Vue调度断言覆盖。系统主题、App/MP触控与性能未验。README无需修改。合并图追加07（本轮前版370bd2c，区别于旧2209b12历史图）。

- 本轮合并图：[07 动态模式宽度修复](效果对比/CalendarPicker/07-动态模式宽度修复对比.png)。默认精修外观不再重画，只展示370bd2c遗留故障前后；临时单图合成检查后清理。

- 本轮收尾：合并PNG已逐张视觉检查及文件校验，只保留最终图，临时单图/测量JSON已清理；本线程创建的IAB标签已关闭、viewport已恢复。本轮临时预览服务在交付前关闭，不影响现有HBuilderX/5173/5174/98225。未暂存、提交、推送；README、全局CSS与公开API未改。


### 本轮只读交叉复审 · DataPicker（370bd2c→当前）

- 已读取本轮DataPicker完整diff和新增list-scroll.test.cjs（含未跟踪文件），未写其模块/pages/tools/专案。DataPicker40/40测试通过，保留原36项；Web原生scroll→getScrollTop、非Web.detail、nextTick后scrollTo(0,0)、sheet列表非顶不接管/顶端接管/标题独立拖动覆盖成立。
- 核对位置：View22行的新Web宿主仍在原listView/list-view/listClass位置、垂直overflow及scroll处理383–394；listClass只绑定一次，不迁入list-content/候选。路径栏仍原横向scroll-view；emitNodeClick405–409行下一tick scrollTo保留；getScrollTop462–464行返回同步记录值，父Picker829–836行继续读取同一接口。Picker本轮没有业务diff，body/header touch监听的事件树层级不变，Web scroll事件读取currentTarget.scrollTop与真实View兼容。
- 使用官方预处理器独立对比370bd2c与当前：Android/iOS/Harmony/微信/支付宝5个目标的模板（去注释/空白）及TypeScript AST完全一致。非Webscroll-view与UniScrollEvent.detail契约未变，未增加包装/计时器/watch/RO；样式文件未修改，原flex/min-height/scroll容器限高仍在同一节点。
- 当前未发现可确定复现的新问题；没有把同一根因当成自动通过，也没有为猜测改对方代码。实际列表颜色、几何、键盘末项、公开getScrollTop/scrollTo由该窗口已有Web证据及主调度统一浏览器继续核对；本轮独立复审的新增证据是源码/条件编译及真实处理器40项，不能扩称真机触摸/云服务通过。现有页面外部类断言仅验证非透明，不单独证明目标颜色正确，实际颜色证据仍需要浏览器计算值。

### 本轮实际文件汇总

- CalendarPicker：组件uni-calendar-picker.uvue；tools/tests/web-fixture.mjs及新增range-width.test.mjs；本专案；效果图07。
- ComboBox：组件uni-combobox.uvue；新增tools/tests/scroll.test.mjs；人工测试注意.md；ComboBox既有专案；效果图05。
- 共10个文件（含2张合并图），无页面/README/全局/依赖/公开接口改动。工作树包含其他窗口的并行改动，未操作其文件或Git状态。


## 2026-12-15 阶段2：今早review反馈（基线3fb5465）

- 授权与范围：继续复用本窗口，用户明确授权修复范围field的to分隔符距日期过远、范围示例预览底边蓝线；只写CalendarPicker归属，CalendarView范围样式由窗口1处理，当前不启动阶段3。源码快照已保存`/private/tmp/calendar-picker-review-3fb5465-20261215/source-3fb5465.tar`，before工程由该提交读取，避免混入并发更改。
- 已确认源码线索：范围两段日期均复用`.uni-value-default { flex:1 }`，会把field剩余空间分摊到日期盒；蓝线反馈为“自定义确认范围”的`.custom-preview { border-top-color:var(--uni-primary-color) }`，组件`.cp-footer`默认本为`--uni-separator`灰线。继续采真实Web矩形/匹配规则验证，不能只凭源码核销。
- 最小候选：范围日期增加内部状态类，默认自然宽+可收缩而不增长，范围外层仍填满field并保留箭头位置/省略；示例仅撤销custom-preview的主色边框覆盖，保留该公开类、背景/文字定制与组件外部类职责。JS/props/events/methods/slots、弹层测量/短屏/动态模式/焦点/关闭生命周期均不改；模板节点增删0，仅既有日期Text加类，CSS局部修改，无观察器/监听/测量/异步工作新增。
- 正在做：官方Web Vapor隔离before构建及实际重现，完成后再实施并同条件亮暗/窄屏合并图。README预计不需要修改。

- 补充授权：同一“自定义确认范围”示例的`.custom-range`原为`--uni-secondary-bg`，dark解析为#222，是独立于CalendarView默认dark .18的示例根因。保留range-class传递与该示例，将light改为rgba(0,122,255,.16)、dark改为rgba(64,156,255,.36)，与CalendarView窗口稳定后的示例颜色保持一致（默认dark为.3）。CalendarView默认连续形状/半圆和dark .3由窗口1完成，本窗口只读；稳定后再复制其稳定文件到隔离after联调，最终明确区分两组改动归属。
- 已复现/已实现：官方5.42 Web 1024×800范围首日期盒464.77px、to位置x493.77，默认flex为1 1 0%；custom-preview顶边light rgb(0,122,255)/dark rgb(64,156,255)，默认footer为rgb(231,231,232)。组件仅既有两个Text加内部cp-range-value类、flex改0 1 auto，范围容器min-width0；示例撤销蓝色顶边覆盖并调整中段透明蓝，JS/节点新增0。34/34原有Node回归、六平台SFC/脚本/模板及App CSS解析通过，after官方Web构建通过；继续真实Web复验/图像。

- 联调进度：只读CalendarView专案14.2–14.4已完成稳定交付，已将其稳定组件文件复制到隔离after；仓库CalendarView文件未写。after截图将注明“含CalendarView阶段2稳定样式”，默认连续/半圆/dark .3归窗口1，CalendarPicker示例浅蓝.16/暗蓝.36及预览灰线归本窗口。before仍来自3fb5465快照。

### 阶段2完成记录（2026-12-15）

- 实际变更：`uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue`（两个既有日期Text加cp-range-value、范围容器min-width0、日期flex从增长改自然宽可收缩）；`pages/uni-ui/calendar-picker/calendar-picker.uvue`（custom-preview不再覆盖默认灰线、custom-range浅蓝.16/暗蓝.36）；本方案；下列4张合并PNG。README/changelog/测试/公开接口/依赖/公共CSS未改，未切分支/暂存/提交/推送。
- JS新增/修改/删除0；节点新增/删除/替换0；仅两个现有Text加内部类。CSS决定已有flex布局，不新增测量/RO/watch/监听/异步工作；既有短屏、实测净宽、动态模式、焦点/关闭生命周期未重写。value-class/result-text-class仍落原日期Text，range-separator-class/preview-result-class/range-class职责和传递保留。示例不删类、不用deep/inline/important掩盖。
- 实际Web读数：1024px首日期由464.77px缩为73.17px，to的x从493.77变102.17，日期盒至分隔符仍4px；箭头与field边界不变。390px、320px的两个日期及15px主色value-class均无截断，320px range内宽246px，文档宽320px；6种场景field均32px。中/英/法及定制分隔符、禁用文字、空值均保留。完整示例真实单选17日后field回显2026-12-17并正常关闭；范围取消打开1/关闭1/change0。
- 默认与示例根因分开核对：默认footer实算light rgb(231,231,232)/dark rgb(56,56,59)原本就是灰线；custom-preview原主动改蓝，撤销后继承同一灰线，背景rgb(51,51,51)与主色预览字定制保留。custom-range原dark rgb(34,34,34)，现实算rgba(64,156,255,.36)，light为rgba(0,122,255,.16)。默认范围经窗口1稳定联调实算dark .3/light .12，连续/半圆属CalendarView改动，不将其归作本窗口代码。
- 双月/窄屏联调：1024×800弹层560宽，固定12月/1月、入住/离店与预览完整；390×740 sheet实际629px（85%），内容视口540px，footer底边740，主题切换不改这些几何。after仅在隔离工程读入窗口1稳定CalendarView，仓库该模块未写；截图标明联合样式。
- 验证通过：官方5.42 Web Vapor before/after均成功；34/34既有Node回归通过；组件+完整示例h5/Android/iOS/Harmony/微信/支付宝SFC/TS模板预处理及App CSS解析通过；本范围diff空白检查通过。Node模拟几何/静态解析不代替真机。
- 未验：本窗口未连接Android/iOS/Harmony/微信/支付宝设备、uni-automator、真实软键盘/系统主题或原生滚动性能。亮暗图仅隔离产物激活/停用既有dark规则，不改颜色值，不冒称系统主题。主调度重新运行Android已成功的信息不作为本窗口全部环境验收。
- 最终合并图（同数据/尺寸/主题/状态，左3fb5465右阶段2，单图/测量JSON已清理）：
  - [08 范围分隔符·宽屏亮暗](效果对比/CalendarPicker/08-3fb5465-范围分隔符-宽屏亮暗.png)
  - [09 范围分隔符·窄屏亮暗](效果对比/CalendarPicker/09-3fb5465-范围分隔符-窄屏亮暗.png)
  - [10 自定义范围与预览·宽屏亮暗](效果对比/CalendarPicker/10-3fb5465-自定义范围与预览-宽屏亮暗.png)
  - [11 自定义范围与预览·窄屏亮暗](效果对比/CalendarPicker/11-3fb5465-自定义范围与预览-窄屏亮暗.png)
- 已恢复IAB viewport并关闭自己的标签，50718本机临时服务关闭；未动其他窗口服务。阶段2本窗口交付完成，按主调度正式授权继续阶段3NumberBox→EasyInput，不扩大CalendarPicker修改。

## 2026-12-15 App页面resize挂载报错修复授权与证据

- 用户本轮明确授权修复App运行报错，不扩大视觉/API重构。当前CP非Web分支在mounted/unmounted调用App不存在的uni.on/offWindowResize；DataPickerView同类路径一并修复。失败源码冻结于`/private/tmp/cpdp-native-resize-20261215-before/`，两文件保持改前原字节。CP SHA256 `8bedcf87210ea9e389b9086542830073d0507590728ff9a0ac41c3c1ce2b981d`，DP `6cb851fd0df7c9ce8bd7148c0c93846c5762411f0f38bc2399c41502737e0e10`。
- 官方[窗口API](https://doc.dcloud.net.cn/uni-app-x/api/window.html)明确App无全局resize监听、应使用页面onResize；[页面生命周期](https://doc.dcloud.net.cn/uni-app-x/page.html)的onResize最低版本低于CP5.35/DP5.33现声明（支付宝5.31）。组合式组件可监听所在页面生命周期，不再用ifndef WEB推定uni API可用。
- 拟逐文件最小增量：CP仅将非Web的挂载/卸载全局监听改为setup的页面onResize，原onNativeWindowResize及打开/关闭/测量代次保护保留；DP对应替换路径宽度监听，保留mounted首读与pathDisposed/测量版本。CSS、节点、公开API/全局样式/依赖增量0，不增加timer轮询或typeof吞错。
- 必补真实回归：官方预处理非Web完整setup，用SDK Vue实际挂载/卸载与真实watch/nextTick；uni对象故意没有App不支持的API。原lifecycle测试跳过mounted并提供假API漏检，需消除该盲点；新增resize及关闭/卸载不写回/不遗留工作断言。正在建立修前失败，随后修后六平台静态与官方Web构建；不操作IDE/设备，Android实际进入页面由主调度验证。
### 本轮稳定结果

- 生产改动仅CP上列2行→1行`onResize(onNativeWindowResize)`，DP同类6行→3行；CP测量函数/关闭/卸载保护、DP首次mounted测量/代次/pathDisposed逻辑逐字保留。CSS/模板/节点/公开API/全局/依赖新增0，未加typeof吞错或timer轮询；由页面生命周期承接原每实例一个resize回调，不再申请不存在的全局监听。
- 修前失败已重新用最终测试装载冻结源码确认：13项失败，错误明确是实际mounted/unmounted执行时的`uni.onWindowResize is not a function`与`uni.offWindowResize is not a function`。日志`/private/tmp/cpdp-native-resize-20261215-before/failing-tests.log`；非setup缺依赖/ReferenceError，不再提供假uni API。
- 新增`native-fixture.mjs`用官方预处理完整setup及SDK Vue createRenderer/onMounted/onUnmounted/watch/nextTick，`native-resize.test.mjs`7项覆盖Android/iOS/Harmony/微信/支付宝的预处理挂载/卸载，以及实际处理器的resize重测、关闭中/后/卸载、过期Promise与定时器清理。旧lifecycle4项改用该fixture，原事务用例全部保留并通过。DP新增6项与对应Web路径测试预处理修正另见其方案。
- 平台边界写明：Node宿主只负责投递页面事件，矩形与时钟为显式受控输入，不宣称App原生渲染或框架页事件绑定已运行。特意在unmount后保留并投递旧回调，验证CP的isOpened/closing与既有代次保护、DP的pathDisposed足以拒绝后续工作；不通过替身自动删回调伪造清理成功。页面生命周期归属交由框架，不再有组件申请的uni全局监听需要off。App实际生命周期分发/页面销毁由主调度设备复核，本窗口未操作IDE/设备。
- CP+DP相关完整回归87/87通过（原74+新增13）；两源文件×六平台官方预处理/SFC script/template/App CSS解析通过（含已有外部CSS展开）。官方Web Vapor5.42隔离构建成功，日志`/private/tmp/cpdp-native-resize-20261215-after/build.log`；Web官方预处理输出与冻结修前源码忽略空白后完全相同，故不新增无差异截图或重拍既有图。
- 本轮文件清单：CP组件、DP View组件；CP tools的native-fixture/native-resize新文件与lifecycle.test替换装载器；DP tools的native-resize新文件与path-observer.test官方预处理器替换（避免手写条件过滤漏CRLF）；两既有专案和两模块人工注意。README未改。`git diff --check`已核对，无提交/推送，无临时浏览器标签/服务新增。实现已稳定，交主调度Android进入页面与旋转/退出验证。

### 2026-12-15 只读交叉复审：Forms卡片与CV信息布局圆角

- 结论：**本轮两项局部CSS补丁未发现阻塞问题**。按各自“本轮当前失败状态”冻结源码核对，而非把3fb5465至今的全部精修混算为本轮增量；未写对方源文件、未操作IDE/设备。此轮只追加本节复审记录。
- Forms：逐字对照`/private/tmp/forms-card-current-20261215/baseline-source.uvue`，`pages/uni-ui/forms/form-item.uvue:387`的`.card-block`仅增加padding-left/right各12px与既有`--uni-page-include-card-group-bg`背景。模板/script逐字相同；Forms/FormItem组件也与该失败快照相同。浅色衬底#f2f2f7与白卡拉开层次，暗色#191919与#222卡面保持差异；圆角卡/矩形组、分隔线、显式标签及真实input保留。已目视检查新图Forms07/08（320/768px亮暗）：卡片恢复、输入与分隔未裁切、下方无关选择器未被背景包住，没有横向溢出迹象。外部类与slot承载没有改动；本轮JS/节点/全局增量0，成本仅现有容器背景绘制与padding布局。
- CV：逐字对照`/private/tmp/cv-info-radius-20261215/frozen/uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue`，当前生产仅信息布局start两左角/end两右角/single简写共5处28px→5px；完整template/script与其余CSS逐字相同。纯数字16px规则、中段100%直角连接、默认亮暗蓝层、尺寸/行高/焦点规则均未变。没有新增模板条件、节点、JS、测量/监听/异步/全局变量，公开接口和条件编译不变。
- 已逐张目视检查CalendarView13–18六张新合并图：390附文/入住离店、320附文/首尾slot、1024信息块与纯数字、同日/单端/跨月、CP默认sheet及双月dropdown。信息端点5/0与中段连续，纯数字16半圆保留；亮暗、宽窄与CP默认表面无新断带或几何裁切，slot仍在原day-slot显示。外部类仍绑定原day-cell/文字/标签节点；五处圆角仍为原同名单类选择器，无内联/important或新优先级，调用方覆盖通道未迁移、未被封闭。
- 未结束单端：按用户本轮明确选择，保持既有rangePos=1的起点形状，**外侧5、内侧0**；只有同日rangePos=4才四角5。图16与源码一致。这是保留语义，不是新增阻塞bug；不建议实施旧专案15.3的一处模板分支候选，不扩大本轮CSS-only范围。
- 本只读结论依据实际生产diff、冻结快照及已生成真实Web合并图；不把对方Web图/静态日志当新完成的原生验收。暗色为隔离规则预览，App/MP圆角裁切、物理触摸、系统主题仍按原未验边界，由主调度实际设备复核。没有创建标签/服务、额外截图或测试报告。


### 主调度Android实际挂载复验（2026-12-15）

官方HBuilderX CLI在连接Redmi上以pagePath直达正式CalendarPicker示例，16:24:31日志进入页面，21实例挂载后无TypeError、Vue mounted警告或缺失resize API异常；编译/同步/启动成功。日志`/private/tmp/calendar-review-android-20261215.log`。随后停止该测试并继续DataPicker/FormItem页面，最后恢复同项目界面调试；无启动页面配置残留。最终全库工具225/225、完整Web构建与8组件公开声明对照通过。此处只核销实际挂载，旋转/原生resize分发与多端视觉仍未据此宣称通过。
