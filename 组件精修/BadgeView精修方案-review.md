# BadgeView 精修方案

> **最新状态（2026-12-15）**：以精致化UI为主线，已交付官方真实构建的隔离CSS视觉候选（末节）。生产源码/README/示例/测试/功能JS/公开接口未改；0隐藏、旧分支等功能疑点暂停，不作为本轮主线。仅在既有方案首尾补结论与两张组合预览，无全局变更、无新窗口。

## 1. 范围、依据和源码快照

已读当前AGENTS、UI规范2.1/3/4/6/7/14/17/19.1/20、总入口最新调度、源码/JSDoc、README、示例/测试和人工注意。保留已确认的14px文字胶囊、8px圆点、10px短徽标文字角色，不套32px field或44px命中区。参考首件的克制比例和清楚层次，不复制shadcn主题、图标、DOM、尺寸或新功能。

- 组件：`uni_modules/uni-badge-view/components/uni-badge-view/uni-badge-view.uvue`，核对SHA256见本文末尾。公开props：text:string默认空、badgeClass默认空、alwaysWrapWithContent:false；externalClass仅badge-class；default slot；没有自有emit/method/disabled/loading/error/数值max接口。
- `inheritAttrs:false`，手动将$attrs绑定在可见容器或独立徽标根；text="0"且alwaysWrap=false时直出slot，根属性没有组件自有宿主承接，保留当前分工，不静默新增隐藏层。
- `hasDefaultSlot`只判断slot函数存在，不执行slot；不保证函数返回的实际节点非空。保留这个轻量判断，不能为识别空slot调用/遍历渲染结果。
- `.text:128–140`：背景red-light/#fa5151，min-width14、高/行高14、圆角7、10px白字、居中、nowrap，左右padding4被注释。`.dot:142–147`为8×8/r4、同红。没有hover、focus或动作动画，职责为提示，**不造交互态**。
- 有slot时`.position:150–155`绝对定位top/right0、z1、translate(50%,-50%)，中心落在包裹内容右上角；`.badge-wrap`仅align-self:flex-start，overflow:visible内联，依赖View既有定位/布局语义。父级裁切与溢出留白由使用者负责；独立徽标没有position类。

## 2. 问题分类与保留边界

|编号|分类/证据|当前事实与结论|
|---|---|---|
|BV-F01|**静态可达疑点，未运行复现**|模板首分支仅在text="0"且alwaysWrap=false时隐藏；无slot、text="0"、alwaysWrap=true会落入独立text分支而显示0。JSDoc说明alwaysWrap只在“有slot”时生效，README说0隐藏。实施前真实编译组件必须证明该组合，再最小收敛隐藏条件，不把推演记作修复通过。|
|BV-F02|**待核对的宿主行为，不认定Bug**|独立Text在Web flex父级可能被stretch；已有示例专门传align-self-start，另有button-badge inline-block。必须分别测默认standalone/行内Button/模拟Button，分清宿主默认、调用者布局与徽标最小宽职责，不能用示例类掩盖默认问题。|
|BV-V01|**视觉选择**|多字默认没有水平留白，99+/HOT可能贴圆角；源码无法证明实际裁字。建议加有盒模型约束的4px内距，真实字形/大小对照后review。|
|BV-K01|**已记录未验**|人工注意保留Android嵌套Button显示问题；没有本轮真机证据，不核销，也不直接引入包装View。|
|BV-C01|**可计算的颜色缺口**|白字/#fa5151约3.30:1（按实际sRGB值计算），不足普通小字4.5目标；red-light在uni-spec dark未单独覆盖。本G0不造新危险色/主题变量或宣称全色彩达标，保留现有角色。|

旧台账中badge-style移除、flatten和$attrs修复已在当前代码，不重做、不恢复旧样式prop。组件不自动截断为99+，0仅字符串精确语义；不把"00"、"0 "或负数自动归零，不将number输入当已声明支持。

## 3. 逐项当前→建议目标

以下均是可审建议，**不是已合入改动**。实施前需确认BV-V02的自然宽变化；G0全局CSS新增/修改/删除均0。

|编号|当前→建议目标|准确落点/用途|公开行为与限制|
|---|---|---|---|
|BV-V01|文字高14/line14/字号10/r7 → 保留14/14/10/r7，显式常规400|`.text`|短数字有专用小尺寸；不换字体，不用通用14/20正文把徽标放大。单字仍目标外盒最小14。|
|BV-V02|padding0 → 左右各4px、上下0，min外宽14，宽随文字自然增长|`.text`增加padding-left/right与盒模型约束|优先CSS box-sizing:border-box使14px为外宽；单字约14、双字/99+按实际字宽+8增长，不按字符数JS计算、不硬设22/28px。App盒模型/Text支持为实施门槛；若外宽变成14+8或被忽略，停下比较公开支持的等效CSS，不用测量/内联补偿。显式外部padding/min-width仍可覆盖。|
|BV-V03|dot8×8/r4 → 原样保留|`.dot`|dot无额外padding/文字；不扩大成field，不为装饰提示造44px透明命中层。|
|BV-V04|red-light实底+白字 → 保留既有red-light与白字角色，字重400|`.text/.dot`|外部badge-class颜色继续生效；不换新色值假装解决对比，BV-C01单列。图形/短提示和业务主色按钮有不同语义。|
|BV-V05|slot右上角translate50%/-50%、z1 → 保留|`.position/.badge-wrap`|不默认改偏移、加白色外圈或抬高层级；没有必要边框/阴影。徽标变宽后右侧预留空间随真实宽度变化，由父级负责。|
|BV-V06|独立根布局由宿主决定 → **候选**独立徽标用最小自然宽，避免无意stretch|独立Text/View分支现有类，可能新增一个内部独立态class|仅BV-F02实际复现后采用；先测align-self:flex-start的纵/横向父级影响，不把align-self强行施加到有slot角标。改变独立徽标参与flex规则需单列review，不能说纯字体调参。|
|BV-V07|长文字nowrap、无上限 → 保留nowrap/自然宽、无自动99+或省略|`.text`|只承诺短提示适用。极长业务文案可能超窄屏，由使用者缩短/定制；不擅加max-width/ellipsis破坏全文。多语言短字样以实际输入验证。|
|BV-V08|无hover/focus/disabled/error → 保留无这些内置状态|模板/样式不新增|badge不是按钮。事件由外层或attrs使用者负责，父容器禁用不等于本组件提供禁用API；不把红色提示说成校验error。|

## 4. 最小逻辑与定制职责

- **BV-F01候选**：仅真实复现后调整模板隐藏分支：text="0"始终不产生徽标；有slot且alwaysWrap=true保留原wrap；无slot的alwaysWrap不创造可见0。优先修改现有条件，不改hasDefaultSlot、props或引入watch。正常非零/空dot路径保持。隐藏路径节点因纠错少1个独立Text，其余树不变；不能一边说纠错又声称所有组合节点完全相同。
- `badge-class`仍只落在徽标Text/dot View，定制前景、背景、尺寸、位置、边框、圆角。**不能挪到wrap**，不能父子同时复制class，不能添加颜色/size/style prop。Text与dot View类型不同，README“本质是text”静态不准确，但是否更正文案需保持最小。
- `$attrs`仍随现有独立根/wrap分发；有slot时原容器相对位置/overflow职责保留。对`text="0"`直出slot分支不承诺新增attrs宿主，若用户希望此时attrs也有落点属于新职责，另行确认。
- `flatten`：现有文字/dot视觉节点已有flatten，保留；wrap是定位与承载任意slot的宿主，不为拍平牺牲定位/attrs。slot使用者节点不擅自flatten/包裹/重排。若要明确position:relative，只能在实际相对定位失败后评估，不把SDK默认差异凭空当bug。

## 5. 逐文件新增/修改/删除清单

|文件|后续拟变更|JS/CSS/节点成本|
|---|---|---|
|`uni_modules/uni-badge-view/components/uni-badge-view/uni-badge-view.uvue`|BV-V01/V02局部Text排版；F01按证据收敛条件；F02/V06仅门槛满足后采纳|默认目标0新增/替换节点；F01仅该边界删除错误可见Text。纯视觉0新增JS/watch/监听/测量/异步；条件计算O(1)，hasDefaultSlot原computed保持。|
|`pages/uni-ui/badge-view/badge-view.uvue`|在现有分段补默认独立/角标的1/8/10/99+/HOT及0×wrap×slot边界；补带边框/大字号/尺寸/位置外部类和事件输出；保留Button与模拟Button对照|仅示例必要节点与少量状态；原自定义颜色/原生Button保留，不用inline/deep/important修组件默认，不动公共排版。|
|`pages/uni-ui/badge-view/badge-view.test.js`|现有setData只证明绑定值：补真实可见节点/分支数量和定制属性/attrs事件；不以输入值等于期望当外观通过|低影响CSS不写实现镜像；F01建立同套修前失败/修后通过。|
|`tools/uni-badge-view/tests/…`（仅必要时新增）|真实SFC/Vue渲染分支和attrs/slot回归，不复制分支状态机；无设备时保留人工门槛|临时fixture不写真实App/pages/manifest；Node不能代替Text实际几何。|
|`uni_modules/uni-badge-view/人工测试注意.md`|更新14/8实际结果、Button/暗色/窄屏/定制边界|不把静态检查称原生通过。|
|`uni_modules/uni-badge-view/readme.md`|**预计仅2处必要更正**：Text/dot职责表述；F01成立时确认0/alwaysWrap交互的准确用法。不为padding/字重例行改文档|不加像素表、实现账或测试结果。原正确例子/裁切责任保持。|
|本专案、`组件精修/效果对比/BadgeView/*.png`|实施后更新结论/合图|本阶段无图；不生成截图README/重复报告，单图/测量JSON即用即删。|

不修改/新增package依赖、changelog版本、最低SDK、AGENTS、uni-spec/common、App/pages全局入口、主题或其他组件。没有删除公开接口或新增props/events/methods/slots/externalClass。

## 6. meaningful验收矩阵

|维度|必须实际验证的输入/状态|判据|
|---|---|---|
|分支语义|text为空/0/1/99+/HOT；无slot、单slot、双slot、存在但返回空的slot；alwaysWrap true/false动态往返|0无可见badge；有slot且wrap保留时方向/盒不变；文字/dot切换正确，不额外执行slot探测。|
|自然宽与字形|1/8/10/99+/NEW/HOT/中文短字、法文ÉTÉ、长连续字符串；字体缩放|14px最小外盒/14px高，4px目标内距不裁字；dot始终8。无slot在row/column/按钮/模拟按钮/窄目标10px中区分自然宽与调用者裁切。|
|attrs/事件|独立根与wrap上的id/class/style、click，以及slot内部Button点击；text0切换|对应原宿主落点与既有事件次数保持，无attribute警告；不把多次冒泡计作单一emit承诺。|
|定制|badge-class背景/字色/17px字体/20px尺寸/1px边框/9px圆角/偏移、显式padding0/6|定制在原徽标宿主生效，不双画、不丢box-sizing影响；是否超出14px由调用者决定。|
|环境|320/390/700/701/1024px，light/dark；页面/按钮深浅表面|父级预留按实宽；无默认限宽、无整页溢出；不自动为超长文案裁切。对比差异记录数值但不宣称G1已解决。|
|跨端|官方当前Web Vapor真实运行；Android/iOS/Harmony、微信/支付宝|旧最低SDK声明保持；App嵌套Button及flatten/绝对定位/盒模型需实机。无设备记未验，不用编译解析核销。|

键盘、禁用、loading/error、v-model、公开方法不适用：组件没有这些能力。slot Button仍由原生按钮及使用者负责键盘/禁用；不加tabindex抢焦点。

## 7. 实施顺序、截图、验收与决策

1. 用户review本方案后，冻结**实施开始时真实提交/工作区**（不是预设7f永远不变），独立fixture从before复制，after仅接本组修改。先复现F01/F02/字形事实，再做CSS及必要条件。
2. F01修前失败→修后通过；CSS用实际Text几何/像素核对，不能推断`min-width+padding`就是实际外宽。确认普通字形/定制/动态分支后再补原页面场景。
3. 截图候选：320窄屏独立/角标1/99+/HOT亮暗；390数字/dot/0和双slot动态；1024有slot/无slot及Button/模拟Button/外部类；统一同数据/尺寸/主题/状态，左before右after最终合并PNG。状态与事件另外断言，图不证明点击次数。
4. before/after默认无外部类及定制例子必须分别成立；官方构建/六平台预处理/真实Web/原生分栏报告。暗色若仅激活既有编译规则，应图内标明，不能称系统暗色。
5. **需review选择**：BV-V02加4px水平内距会使多字符胶囊变宽；BV-V06若复现stretch，明确是否改变独立根的flex参与规则。F01仅确认旧文档契约后的最小纠错；超长自动max、额外白边、颜色新token、隐藏attrs新宿主均不默认实施。G1/E1/A1仍未批准。

通过标准：专用14/8角色与定位/属性职责保持；多字有清楚留白且单字不被无意变22px；0隐藏边界有真实证据；外部类可覆盖；不增加视觉JS/测量/多余节点；未验不核销。无确定跨组代码依赖，共享色彩对比缺口交主调度后续G1单独安排。

## 8. 本阶段交付记录

已完成只读核对，源码未改、测试未写/未运行浏览器/设备，未制作假图。借鉴的是小组件的精细比例、短字留白和定位稳定性；保留徽标的14px胶囊/8px点、危险提示色与使用者裁切责任，不把它做成菜单或field。旧故障仅按证据级别列出，没有凭台账核销。

本次组件SHA256：`68a3576e7e40b61e3211d5ed5014e4401fce5bf53bdfe540b7a7e27a4b2c442e`。仅新增本方案，准备交主调度汇总review，后续生产实施需新一轮明确分派。


## 9. UI优先：真实组合视觉候选（生产未改）

用户已纠偏：本轮主要目标是精致化UI，不以功能疑点或测试数量替代视觉完成度。已停止功能探查/修复；当前真实源码冻结到`/private/tmp/badge-fab-ui-20261215/frozen`，before保持原组件；after只改两组件局部CSS，完整模板/script setup与before逐字相同。生产组件、README、示例、测试、公开接口、功能JS、全局CSS与SDK均未写。

- **候选实际改动**：`.text`增加box-sizing:border-box、左右padding各4px、font-weight400；14px高/行高、min-width14、r7、10px字、现有红色与白字保持，dot8×8完全不变。没有改自然分支、定位、slot宿主或badge-class。独立/角标按钮同一组实际展示1/99+/HOT与定制NEW。
- **具体视觉收益**：原99+/HOT的底色几乎贴到字形边缘，像把文字压在一条窄红条里；候选的水平留白让多字成为完整的小胶囊，和正文/按钮之间的层次更清楚。1仍是轻量小圆点形数字，dot仍8px，不因多字留白一起膨胀。实际Web99+约17.13→25.13px、HOT20.56→28.56px，只用作解释观感来源；是否足够精致以合图为准。
- **仍未满意/边界**：14px角色对HOT这类全大写仍很紧凑，适合短提醒，不建议因此再把所有徽标放大；既有红底白字的小字对比缺口未处理。非常长文字/自动99+/0隐藏/空slot等功能疑点保持原账，不顺手扩修。

- **真实画面条件**：两套官方5.42 Web Vapor构建成功；同一组合页展示独立徽标、角标按钮、Fab正常/真实鼠标悬停/真实Tab焦点、32px绿色与56px蓝色定制。390×860与1024×660，各有亮暗组合；两边数据、外壳排版、状态一致。夹具不通过deep/important/inline掩盖默认，定制例子两边同类同样式。
- **主题边界**：明暗均为隔离编译产物激活/保留该主题既有规则，未改颜色值，不是系统主题或原生实测。浏览器系统为暗色，夹具自有标题/正文显式用现有uni-text，避免宿主默认白字落亮底；只影响两边相同的预览文案，不修改两组件或SDK。
- **成本与边界**：候选新增/删除/替换节点0、JS/监听/watch/测量增量0，定位/slot/根定制职责保持。只看组合比例、留白、阴影和状态观感，未重跑289或用测试数宣称精致；原生、系统主题、旧分支与功能疑点未核销。

最终仅两张真实合并PNG，图内标清左当前源、右隔离候选/生产未改，明暗规则预览：

- [390亮暗组合](方案预览/BadgeView-FabButton/01-390-组合亮暗-隔离CSS候选.png)
- [1024状态组合亮暗](方案预览/BadgeView-FabButton/02-1024-状态组合亮暗-隔离CSS候选.png)

本轮借鉴精细留白、常规图形笔画、克制投影与清楚状态；保留uni-ui品牌色、14/8徽标、44圆钮和业务形状，不照抄黑白主题或把组件做成field。预览标签5已关闭、viewport已reset，自己的56428–56431服务停止；临时单图/JSON合成核查后删除，源码/构建日志与候选patch保留`/private/tmp/badge-fab-ui-20261215`供review。未提交/暂存/推送，不需重复询问既有授权；候选尚未合入生产。
