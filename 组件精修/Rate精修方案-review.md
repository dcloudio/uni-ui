# Rate 精修完整方案（仅方案）

> **最新主线：UI效果优先。** 用户纠偏后，本轮只交隔离视觉候选，暂停主动扩查/实施下文RT功能项。已用当前真实源冻结before，在`/private/tmp/rate-link-ui-20261215/after`仅修改组件CSS，官方Web实际运行合图见末尾；生产源/README/示例/测试/API/JS均未改。下方原“仅方案、未出图”描述为此前核对记录，以本条和末尾最新状态为准。24px属于供review的视觉候选，尚未成为生产默认。

> 核对基线：`7f01007`；实际仓库`uni-ui-x-release`，`codex/ui-style-unification`。当前Rate源码/README/示例/测试相对该提交无diff。用户本批只授权只读核对和方案准备，本文件不代表生产实施或新视觉默认已批准。只新增本方案，不改组件/README/页面/测试，不新开窗口/代理，不跑共享225、不生成before/after。
>
> G0：全局CSS新增0、修改0、删除0；不改uni-spec/common/AGENTS/App/pages/manifest、SDK/依赖。G1/E1/A1未批准。使用已确认精修的比例、层次、状态稳定方法，保留Unicode星形和评分语义，不把评分套成菜单或field。

## 1. 当前实现与公开边界

| 文件/位置 | 当前事实 |
| --- | --- |
| `uni_modules/uni-rate-x/components/uni-rate/uni-rate.uvue` template、`stars` | `full!=true`为1个flatten Text，仅亮星、整数、只读；目前只读`props.value`。full分支固定5颗底星+裁剪前景，没有5个独立星节点。 |
| 同文件`currentValue`、watch、`calculatedWidth` | full的modelValue优先value；外部赋值只更新内部值不发事件。显示裁剪钳在0..5，小数用前景宽度；不同平台有字间距计算分支。 |
| 同文件`updateRating/onTap/onKeydown` | 点击以横向比例四舍五入为整数，发`change(number)`再`update:modelValue(number)`。Web使用offsetX/offsetWidth；App同步rect；MP异步rect。Web四方向键按整数步进，readonly直接返回。 |
| 同文件CSS | 无固定字号/行高，随调用上下文；灰星`--uni-system-gray-3`，亮星`--uni-system-yellow`；交互有pointer，focus-visible为2px半透明primary-focus、offset2px。无默认边框/圆角/阴影/hover预评分。 |
| `uni_modules/uni-rate-x/readme.md` | 已说明两种模式、Unicode、两外部类和键盘；“可点击评分支持0.5等小数”与当前整数点击算法不符；“v-model或value”未限定高性能模式，但该模式实际忽略modelValue。 |
| `pages/uni-ui/rate/rate.uvue` | 有默认只读、full交互、plain、0/越界、小数展示、偏移100px、两个外部类/32px高性能定制。交互示例通过两层24px/spacing10定制，不等于默认组件尺寸。动态示例每2秒随机赋值并卸载清理。 |
| `pages/uni-ui/rate/rate.test.js` | 仅修改page.data验证页数据与整页快照；没有真实星形点击、键盘、事件次数、分数裁剪/外部类断言。没有Rate tools回归。 |

公开props共8项：value/modelValue（文档默认0、presence优先modelValue）、full/readonly/plain（未传按false）、starClass/starActiveClass（未传空）、letterSpacing（未传0）。保留`string.ClassString`及两externalClasses的既有双声明，不借H07改接口。没有disabled/loading/error、数量上限/步长/clearable、slot或公开methods，不新增这些能力。readonly是评分展示，不能套禁用前景；高性能模式本来始终只读。

## 2. 证据分级与最小功能修复

本方案仅作实际源码setup/处理器级定向核对：官方h5/MP预处理、SDK Vue computed/ref/watch与真实函数执行，没有复制算法。没有DOM/原生挂载、真实Web命中或真机证据，以下不得写成整组件跨端通过。

| 编号 | 分类、当前→建议目标 | 实施方向/约束 |
| --- | --- | --- |
| RT01 | **处理器级已复现**：仅modelValue=4、full未传，`currentValue=4`但`stars=''`；文档优先级失效。→高性能也按`modelValue ?? value ?? 0`取值，再保留0..5/四舍五入。 | 只改`stars`的只读分支取值，不改full本地交互/父不回写策略；modelValue=0必须覆盖value=4。不为了修只读展示改所有watch。 |
| RT02 | **处理器级已复现**：full,value=100按左键发99；value=-100按右键发-99。→有限越界初值先按显示值钳到0..5，再按原方向/四舍五入步进，结果始终0..5。 | 只改onKeydown局部基准，100左→4、-100右→1；保留合法值方向键、同值边界仍发原一对事件及顺序，不顺手去重/加入Home/End/半分点击。NaN/Infinity不属于0..5契约，拒绝还是归零须先单独测试和写清，不静默变成新承诺。 |
| RT03 | **文档已证不一致**：点击Math.round输出整数，只有传入小数可显示。→README明确“支持小数展示，点击/方向键按整数评分”。 | 不增加half/step等公开属性、不把文档一句话扩大成半星交互重构。随RT01纠正两模式model优先级说明。 |
| RT04 | **静态疑点，待实际命中**：Web offsetX可能相对事件target而非currentTarget；前景/底星、嵌套span、字间距/定制padding下原点是否一致未验。→实际点击同一横坐标结果一致。 | 先用原页100px偏移和不同命中层复现。失败才局部用clientX-currentTarget公开rect.left；可用一次同步rect替换现offsetWidth读，不加持续测量/私有宿主协议。不能仅因为“代码更统一”改掉。 |
| RT05 | **静态异步风险**：MP等rect等待后只在入口检查readonly。→若受控延迟证实readonly/full变化后仍提交，返回后复查当前状态，必要时用卸载标记拒绝失效提交。 | 先真实预处理setup+受控Promise失败回归；不一律latest-wins丢弃正常同配置连续点击，不引入队列/轮询。倒序响应的事件策略独立审，不以此顺手重构。 |

RT01/02/03列为优先最小正确性清单；RT04/05必须达到对应失败门槛才进入实现，未证实不列“已修”。本轮未运行这些未来回归或修改生产逻辑。

## 3. 默认视觉：逐项当前→目标

| 编号/职责 | 当前→建议目标 | 具体落点/公开定制保护 |
| --- | --- | --- |
| RV01 图形 | Unicode★/☆与两层裁剪→保留，不替换uni-icon/SVG/5个button。满/半/0/5切换的外框宽高稳定。 | `.stars-pos/.gray-stars/.active-color`；plain只改底星形状，前景仍实心；不加菜单外壳。 |
| RV02 字号/行高 | 未显式字号、自然行高→**推荐G0仍继承上下文，不硬塞field14/32或固定line-height**。同一默认实例两层computed字号/行高/字间距必须相同；14/20正文、16/24上下文、两类24/32px定制分别验。 | 不复制computedStyle或把同一外部类父子重复套。两外部类显式不同字号是业务配置，不能声称裁剪仍等价。默认24px的具体候选另见DV01，需review后选。 |
| RV03 灰星角色 | gray-3（light #c7c7cc、dark #606060）→建议`--uni-system-gray`（#8e8e93/#999999），提高未评分占位的可辨识度。 | `.gray-stars`及dark对应fallback；不是禁用色。star-class仍覆盖本层色/字形/字号，不改透明度掩盖。属于默认视觉选择，非功能bug。 |
| RV04 亮星/品牌 | system-yellow（#ffcc00/#ffd65a）→保留评分金色；默认不改蓝色。显式star-active-class主色示例继续生效。 | `.active-color`；选中不加粗/增border导致字宽变化。黄色对白底的必要图形对比仍需单独review，保留当前色不等于无障碍全通过；G1未批准，不私加深金变量。 |
| RV05 留白/命中 | 无额外padding、letterSpacing缺省0→保留该紧凑几何，显式0/10px和外部类letter-spacing均保留。 | 评分是内容宽组件，不设width100%或默认44px整块。Web目标按实际星区域≥24或适用间距例外检查；触屏44px目标不足时列DV01，不用透明覆盖层拦相邻控件。 |
| RV06 焦点 | 半透明2px/offset2→建议Web focus-visible用现有**不透明primary-color** 2px内轮廓offset -2、radius2px。 | `.rate-interactive:focus-visible`及dark；焦点与金色评分分开，几何0变化。内部轮廓是否压字、父overflow是否裁切须实际截图；不全局去outline。 |
| RV07 hover/active | pointer、无预评分→保留pointer；不新增hover临时评分/动画或按下数值预览，接受点击后由既有状态立即反馈。 | 不让hover改模型、字体或框宽；灰/亮层的尺寸不随focus/hover/selected改变。选前预览是新增能力，另确认。 |
| RV08 readonly | 无tab入口、不响应点击，保留评分色→保持；只读仍可读，不整体opacity/disabled-text。 | 原full readonly无tab，full=false始终纯文本。没有disabled/error/loading，不造相应示例或CSS。 |
| RV09 明暗/窄容器 | 两种当前变量色、五颗不换行→保持星串不可分行；完整五颗评分无法容纳时先报告尺寸/spacing配置，不压扁或裁掉末星。 | 默认/24px/32px+spacing10在320px及窄父容器实际验；示例100px偏移不是“自动缩小星星”的授权。 |

借鉴shadcn：通过图形/命中区分工、稳定几何、少量更清楚的中性色和焦点层次达成精细感；保留金色评分、Unicode字形、只读低成本模式和平台字间距差异。没有照搬黑白主题、具体尺寸/DOM或评分hover新功能。

## 4. 待选视觉/行为项（不默认实施）

| 项 | 具体候选与代价 | 推荐 |
| --- | --- | --- |
| DV01 默认24px图形 | 默认两层font-size24px、自然行高；仍1/3节点。不能固定24px行高裁掉32px外部类。若再扩大触摸高度，必须同时对齐底星与绝对前景、重验裁剪和垂直命中；不是简单给root min-height44。 | 先保留RV02继承，允许用户单独选择24px新默认；需要采当前实际字号/行盒与列表密度前后图。 |
| DV02 黄色必要对比 | 保留金色并明确限制；或另确认改用现有primary-color作默认评分（改变现有评分色语义）；深金新token属于G1。 | 本G0保留金色，不能暗加描边/私有色/阴影声称通过。 |
| DV03 无障碍语义 | 仅Web现root增加slider及aria-valuemin/max/now，无节点；业务名称通过既有根attrs提供，先确认实际透传。只读装饰前景避免重复读出需实际SR验。 | 可列0节点候选，不新增ariaLabel prop/固定中文标签；新键盘键/半星交互不混入。 |

## 5. 逐文件修改/新增/删除与成本账

| 文件 | 拟实施清单 | JS/CSS/节点与行为成本 |
| --- | --- | --- |
| `uni_modules/uni-rate-x/components/uni-rate/uni-rate.uvue` | RT01/02；RV03/06；其余视觉明确保持。RT04/05按失败门槛选入，DV项单独review。 | 主清单JS为取值/边界两处常数计算；CSS为灰星/焦点，模板0新增/删除。高性能1 Text，full Vapor 1 View+2 Text，旧App VDOM分支1 View+底Text+clip View+前Text原样。无每星监听/新测量节点/RO/timer；本来一次点击一处理器。 |
| `uni_modules/uni-rate-x/readme.md` | 预计必要最小更正：小数“展示”与整数“交互”，高性能model优先级修后与示例一致；若显式两层不同字号需一句职责提示。 | 只写实际用法/限制，不写节点、密度、测试过程。 |
| `pages/uni-ui/rate/rate.uvue` | 保留无类默认首例和所有已有功能；补高性能v-model/0覆盖、readonly动态、offset命中结果、事件计数/顺序的可观察状态。新增“只读不是禁用”说明即可，不造disabled prop。 | 复用现有uni-h4/info/log；不得只靠24px/spacing10示例掩盖默认。动态随机值场景保留能力，后续截图/测试可固定其初值/停止自动变化，不能污染静态对照。仅必要日志Text/测试定位class，节点按最终模板记录，不默认整页重排。 |
| `pages/uni-ui/rate/rate.test.js` | 由setPageData自证改为等待真实星层/交互区，真实点击与键盘/事件读数；整页快照用稳定值。保留现有数据分支。 | 不以page.setData成功当组件选中成功；uni-automator未连接时明确未跑。 |
| `tools/uni-rate/tests/state.test.cjs`（拟新增） | 官方预处理实际源码+SDK Vue，优先RT01/02修前失败，保留合法0..5、父回写/不回写、只读/程序赋值和顺序；MP Promise候选单独用真实handler。 | 不复制计算器、不置空watch；不伪造DOM几何。无项目依赖新增。 |
| `uni_modules/uni-rate-x/人工测试注意.md`（必要时新增）、本方案、未来效果图 | 字体/跨端小数裁剪/实际命中及未验平台清单；只留最终合并PNG。 | 不新建重复报告/截图README；模块无文件删除。 |

候选RT04若入选：每次Web点击一次当前root rect读，替换现offsetWidth读，是否触发布局需性能记录；RT05若入选：每次异步返回增加状态判断，可能1个卸载标志/钩子，不加持续轮询。不能称flatten/条件分支无成本。没有移除旧平台裁剪分支的授权。

## 6. 验证矩阵与实施门槛

| 场景 | 必须实际证明 |
| --- | --- |
| 默认/有值/空 | full=false/true × 未传/0/1/3.6/4.3/5，默认无额外class；只读整数与小数裁剪差异准确。 |
| 模型优先级 | value4+modelValue0、高性能model4、动态model/null/undefined；RT01修前失败/修后通过，正常props变更0事件。 |
| 越界/键盘 | 100/-100+四方向，RT02失败/通过；合法值舍入、边界同值/按住方向键的既有次数保持；其他键不处理。 |
| readonly/模式变化 | 鼠标、触摸、Tab/方向键不提交；full false→true→false、readonly变化期间MP受控rect、卸载，区分已证与候选。 |
| 真实命中 | 0/20/40/60/80/100%附近边界、页面100px偏移、滚动/父padding/文字前景/底层/空隙命中；对应值与change→update各一次，不只断言CSS。 |
| 小数/spacing | 0.2/0.5/1.3/4.3/4.8，spacing0/10及外部类spacing，Web/MP/Android/iOS/Harmony实际字体/裁剪对齐；无灰前景错位。 |
| 定制/长内容 | 两外部类独立颜色、24/32px、合法margin/padding/letter-spacing、plain，页面中英法说明长文；不新增评分文本API，长内容属于周围label。 |
| 明暗/窄宽 | 320/375/768，窄父容器/100px偏移；hover/focus/readonly/0分与正常几何一致；14/16上下文、系统大字无裁字。 |
| 跨端 | 六平台真实预处理/TS/模板/App CSS；Web实际鼠标/键盘；App/MP真实触摸与小数裁剪。parse不等于真机运行。 |

后续顺序：冻结实际获批提交→修前逻辑失败/真实默认截图→RT01/02/03及获选RV→定制/跨端门槛→必要候选RT04/05→事件/截图核对。每项通过后不扩大重跑共享225；与其他组无运行写依赖，外部类协议问题请主调度协调，不改公共CSS。

拟后续合图：①375×900默认两模式/0/4.3/plain/readonly亮暗；②320×900与768×900的外部类/偏移/焦点/长说明；③仅发生可见差异的model修复与候选尺寸。左右固定同基线/同数据/同主题/同状态，动画/随机值稳定再拍；事件竞态用断言。暗色隔离规则不称系统主题，最终仅合并PNG，单图/测量JSON删除。

## 7. 本次交付与不足

已读实际源码/JSDoc/README/示例/旧测试和UI规范，完成逐项/逐文件/行为/成本/验证及待选项。处理器级证实RT01/02，RT03属明确文案不一致；未新增生产源/测试/README或截图，未跑225。Rate当前没有disabled或半星点击能力，不因通用模板造状态。

尚缺真实默认几何/外部类/offset命中/MP迟到rect/原生字体证据，已放入具体门槛；字号、金色对比与触摸目标的取舍单列，不能凭本方案声称视觉或跨端验收完成。唯一写入本方案；共享checkout其余改动归原窗口，未重置/覆盖。

## 8. UI优先隔离候选与实际画面（最新）

当前→候选：默认随上下文的16px星形→两层24px、自然行高（DV01）；gray-3→既有system-gray（浅#8e8e93/暗#999999）；半透明外焦点→不透明品牌蓝2px内轮廓、2px圆角。保留金色、Unicode形状、原裁剪/spacing、两种模式、32px外部类显式字号和全部交互；没有RT功能修复、JS/模板/节点/测量/监听增加，生产与全局CSS变更均0。候选仅增加字号/颜色/轮廓绘制成本，未做原生性能承诺。

实际观感：默认评分更易辨认，灰亮层次和暗色空星更清楚；未靠改页面留白、放大标题或加卡片制造差异。同条件32px定制保留，只有灰色/焦点候选按其职责生效。**仍不满意**：灰星略重；金色对白底的弱对比未解决；24px新默认是否适合原有密集只读列表仍需review。不能把这次更大、更清楚等同于所有场景更精致。

证据为`方案预览/Rate-Link/01-390px亮暗-真实UI候选.png`与`02-1024px行内与焦点-真实UI候选.png`：官方5.42 Web Vapor、390×900明暗同状态全页及1024×900行内/Tab焦点1:1截取，左原版右候选。暗色仅在隔离编译产物激活既有dark规则，不改颜色值，不等于系统主题/原生通过。before源码SHA256 `b06072b7cf5e7619db3c6ca11fcfb3a4ef60e3fdb04d35fe59a61acc5bc870eb`，完整fixture在`/private/tmp/rate-link-ui-20261215`。

最小冒烟：真实鼠标中点选3、只读2.5保持；键盘右键3.6→5、左键→4，Tab焦点实际可见；只读32px与默认24px实际computed字号分别保持。未扩查RT、未跑共享289、未验App/MP/系统字体/触摸。临时单图已合成后删除，无测量JSON；本窗口IAB临时标签已关闭、viewport已reset，55778临时服务已停止。借鉴的是比例、灰亮秩序、焦点稳定，保留评分自身金色/裁剪/低成本模式差异。
