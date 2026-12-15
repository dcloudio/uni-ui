# FabButton 精修方案

> **最新状态（2026-12-15）**：以精致化UI为主线，已交付官方真实构建的隔离CSS视觉候选（末节）。生产源码/README/示例/测试/功能JS/公开接口未改；0隐藏、旧分支等功能疑点暂停，不作为本轮主线。仅在既有方案首尾补结论与两张组合预览，无全局变更、无新窗口。

## 1. 范围、依据与组件职责

已读AGENTS、UI规范2.1/3/4/6/7/15/16/17/19.1/20、当前总入口、实际JSDoc/README/示例/测试与bug历史。保留44px圆形基础、uni-icon白色加号和业务定位/拖动职责；不套field、dropdown或黑白菜单主题。全局CSS新增/修改/删除均0；G1/E1/A1仍未批准。

组件：`uni_modules/uni-fab-button/components/uni-fab-button/uni-fab-button.uvue`，SHA256=`5aaa76f964568738151768d2aeeaf2663aa2e27b0a6099202cb9c69d8636a07c`。只有一个公开组件，按编译版本分两种绘制：

|分支|实际结构/交互|公开定制与职责|
|---|---|---|
|uniVersion>=5.36|根Text `.uni-fab-text.fab`，uni-icon U+E650旋转45°；hover-class按下rotate45+scale.98、stay100。Web tabindex0/keydown；MP显式click emit，App/Web依根attrs监听click。|根class/style可调背景、尺寸、图形字号/字色、定位。无自有props/method/slot/disabled/loading/error。不得擅加独立图标externalClass或恢复旧plus-class。|
|uniVersion<5.36|根View `.fab`；Web/MP默认两伪元素画十字，传plus-class时1个实际View承载外部类+伪元素；App2个flatten View画两条线。|仅该分支有plusClass默认空及externalClasses ['plus-class']，职责为加号颜色/尺寸；根class/style仍调圆形表面/位置。旧接口不删、不迁到根。|

默认不设fixed/absolute/right/bottom/z-index，不承诺自动贴右下或处理安全区。44px按钮自带margin6，外盒占位约56px但以宿主实际布局验收。悬浮与拖动由使用者宿主承担，不能为全库规范把该定位/位移宿主flatten。现代绘制根本来只有一个交互节点，也不能把根Text当纯图标拍平。

## 2. 当前样式与问题分类

|编号|分类|准确源码事实、证据边界|
|---|---|---|
|FB-V01|视觉选择|`.fab:110–120`为44×44/r50%、primary背景、margin6；shadow `0 1px 5px 2px rgba(0,0,0,.3)`外扩偏重。尚无本轮真实before图，不把“偏重”写成功能Bug。|
|FB-V02|视觉选择|`.uni-fab-text:97–108`字号22、font-weight900、white、rotate45；App line-height44，其他端align-content:center/text-align:center。900可能引入合成粗体，不凭computed字重断言实际字形加粗。|
|FB-V03|样式/兼容候选|Web hover使用相对oklch，l+.05，无显式fallback；旧浏览器不支持该表达式时hover可能退回基底，不等于默认背景丢失。不能改SDK/提升浏览器最低要求。|
|FB-V04|视觉选择/已知颜色缺口|Web focus固定#2979ff/2px、offset2；普通主色light#007aff、dark#409cff。必要白色图形/主色对比约4.02/2.83，暗色不足3目标；G0保留白图形/品牌色，不虚称颜色全达标。|
|FB-F01|**静态疑点，未真实复现**|旧<5.36根View第19行无条件@click=handleClick，但script第78–83行只在MP定义handleClick/emit。旧Web/App预处理后处理器可能缺失，需真实构建/运行与根attrs事件核对再认定。>=5.36路径不能因此重写。|
|FB-F02|**示例静态疑点，非组件bug定论**|页面onPointerDown挂3个document监听；onPointerUp在moveable=false时提前return，changeMoveable只是翻转布尔，无卸载清理。拖动中关开/离页可能残留，需实际复现。不能为示例问题在组件内新增拖动API。|
|FB-K01|**兼容未验**|README记Harmony按下缩放需5.09；当前现代字形/旧条线、App line-height与flatten需要原生验收。保持最低版本声明，不能把当前SDK预处理旧分支当旧SDK运行。|

原页`moveFabBy`自动化只能证明页面方法在enabled时改位移，不能证明真实pointer/touch拖动成功。旧台账“键盘已补”在当前Web确有handler，但重复键、一次click、组合键和定制transform仍需真实验收；不据历史一次通过跳过。

## 3. 编号视觉清单：当前→建议目标

这些是供用户review的最终目标建议；未改变任何CSS。

|编号|当前→建议目标|落点/理由|定制与兼容边界|
|---|---|---|---|
|FB-V01|44px圆/r50%/margin6 → **保持44/50%/6**|`.fab`|44为圆形触屏操作角色，常态56px外占位不等于命中56；不把32px业务定制强改44，不偷偷增透明覆盖层。|
|FB-V02|现代22px/900 → **22px/400**，uni-icon、白色与rotate45保持|`.uni-fab-text`|目标常规清楚的加号笔画；不是换图标/字体。旧加号width40%、height2/r2原样，避免两分支粗细机械等同。若字体实际忽略400/900，要以图解释，不宣称一定变化。|
|FB-V03|阴影0 1 5 2/.3 → **0 2px 6px 0 var(--uni-popover-shadow)**，fallback light rgba(0,0,0,.12)/dark .28|`.fab`局部box-shadow及必要dark fallback|只复用现有浮起投影颜色角色，保持圆形，不迁入popover边框/DOM。无新fab私有变量；6px原margin目标能容纳新阴影主要范围，父overflow仍由使用者负责，不保证所有裁切父级。App阴影支持必须实测。|
|FB-V04|背景primary、白图形 → **保留** `--uni-primary-color`与white|`.fab/.uni-fab-text/.plus/伪元素`|不改黑白主题、不新增palette/字体，不把pressed token当hover色；默认暗色图形对比缺口单列G1，当前不承诺3:1全满足。根自定义green等仍保留。|
|FB-V05|所有Web hover变亮+.05 → **仅fine/hover媒体启用，先声明primary fallback，支持相对色时light l+.02/dark l-.02**|`.fab:hover`，两个媒体主题分别表达|减小跃变，旧浏览器可退化为基底+cursor；不新增JS hover、不用filter。新相对色派生仍需320/1024与明暗实际review。根自定义背景的hover仍由调用者同状态class负责，不能把模板class先后顺序当强制优先。|
|FB-V06|固定蓝外轮廓 → **实底主色按钮模式例外：2px page-bg内轮廓、offset -4px**|Web `.fab:focus-visible`用既有`--uni-page-bg`及light/dark fallback|普通未填充控件仍沿共同primary-focus语言，本方案仅蓝色实底圆钮内圈，保证焦点从同色表面分离。默认light白圈/dark深圈，不称所有组件同色。自定义背景需另验对比，允许`.custom:focus-visible`定制；不得靠外部默认样式遮盖组件焦点失效。|
|FB-V07|现代按下scale.98+rotate45/stay100 → **保持**；旧根目前无同类hover反馈 → 候选加仅scale.98的独立旧分支press类|原根hover-class；legacy类不能带rotate45|不影响44px布局，仅视觉transform；不与宿主拖动translate合并。旧分支是否补反馈随F01一起review，不能把45°套到旧十字变×。|
|FB-V08|无颜色transition → **仅background-color 100ms ease-out**，prefers-reduced-motion取消新增过渡|Web `.fab`及reduce媒体|不动画position/width/height，不用新增timer；按下仍及时响应。普通transform不加补间，避免拖动时追赶/与外部transform冲突；App/MP不默认追加CSS能力。|
|FB-V09|无disabled/error/loading/expanded → **保留不存在**|不新增props/状态节点|业务禁用/读屏名称由使用者现有事件/attrs/容器承担，不把圆形+解释成有展开菜单。需要内建disabled等属于新公开能力，另行确认。|

FB-V03/V05/V06及旧分支press反馈是本专案待review项，不能因G0可局部写CSS就自动实施。显式外部尺寸/位置/字色/阴影/transform覆盖仍按真实CSS层叠生效，不使用!important或内联锁视觉。

## 4. 定位、事件、定制及最小故障候选

### 4.1 定位/transform职责保持

- 根class/style控制圆形和图形。现代根已有rotate45的视觉基线；如果使用者直接重写根transform，会覆盖图形旋转/按下，不能把它宣传成与所有transform任意叠加。这是原有契约边界，不通过读computed再拼接新增JS。
- 示例`.move-fab`是fixed/right32/bottom48/z10的定位宿主；translate只写该宿主，内层Fab保留rotate/scale。宿主接收拖动事件/直接style写入，**不flatten、不删除、不移入组件**。拖动能力保持示例/使用者职责，不为修示例加入position props/拖动methods。
- 组件不自加全局层级、不盖过page-container/sheet/dialog；由调用者选择父级和z-index。安全区当前页面未显式处理，建议仅在固定示例宿主上增加已有安全区表达式的候选，并先核对平台/页面是否已扣过安全区；不能在组件与示例同时加，不能把bottom48强制改共享值。

### 4.2 F01最小候选（证据成立才实施）

对<5.36 Web/App预处理和真实入口验证若确认handleClick未定义：旧模板的@click条件限定到MP，Web/App继续由根继承用户监听，与现代分支同职责；MP继续显式emit原UniPointerEvent一次。候选只改变旧编译分支的一处绑定条件，不新增JS handler/包装，不同时保留根attrs+emit导致重复click。若实际编译器另有自动映射使该处有效，核销静态误报，不做无依据重写。最低SDK旧路径保留，plus-class仍原图形宿主。

### 4.3 F02示例清理候选（证据成立才实施）

仅在`pages/uni-ui/fab-button/fab-button.uvue`集中解绑document pointermove/up/cancel并endDrag；结束清理不以moveable为前置，动态关闭、pointercancel、卸载统一调用。必要记录本次pointerId防第二输入串扰，仍不加组件API/全局常驻监听。原拖动阈值5px、未动不拦正常点击、移动后避免click的既有行为均保护；不借此重新实现DragCell。

## 5. 逐文件计划与API/节点/性能账

|文件|后续拟新增/修改/删除|成本与行为|
|---|---|---|
|`uni_modules/uni-fab-button/components/uni-fab-button/uni-fab-button.uvue`|FB-V01–08局部CSS，F01成立才调整旧模板条件；旧press如采纳新增内部class/hover-class，不增加元素|现代根1个Text，旧Web/MP默认1个View+2伪元素、定制加1个图形View；旧App1+2flatten View均保持。新增/删除/替换实际节点目标0。纯视觉新增JS/watch/测量/observer/timer为0，原Web单keydown保持；无依赖/全局。|
|`pages/uni-ui/fab-button/fab-button.uvue`|在原默认/定制/可移动三段补点击次数可见输出，现代根class字色/阴影/32/56px与旧plus分支定制对照；F02仅证实后做清理|新增少量示例文字/状态不进入组件默认；fixed宿主保持。安全区是否补按实际页面核对，非本轮已决定值。没有每move查询矩形，保留仅启拖时绑定/结束解绑。|
|`pages/uni-ui/fab-button/fab-button.test.js`|保留原移动方法测试但准确命名为程序位移；补真实点击/Enter/Space次数、取消/关闭移动/卸载保护|不能用callMethod('moveFabBy')声称真实拖动通过。需自动化实际支持输入方法，否则列人工，不派发DOM假事件冒充触摸。|
|`tools/uni-fab-button/tests/…`（必要时新增）|官方预处理旧/新版本×平台分支，再用真实SFC/Vue执行事件/示例生命周期，F01/F02需修前失败修后通过|不同uniVersion只证明源码分支，不冒充5.07/5.35原SDK真机。纯CSS不写选择器/数值镜像测试。|
|`uni_modules/uni-fab-button/人工测试注意.md`（按需新增）|正式记录真实pointer/touch、App字体/按下、旧branch事件、阴影裁切、定位/安全区与未验|不写新报告替代本方案，不以CSS解析核销运行。|
|`uni_modules/uni-fab-button/readme.md`|**默认预计不改**：现有定位/宿主/根class与旧plus职责正确。若F01证明用法误导、或补必要Web读屏名称说明，才最小更正相关段|不把44/22/阴影数值/实施步骤/测试账加入README；原对外可用示例保持。|
|本方案与`组件精修/效果对比/FabButton/*.png`|实施后补结论和最终合图|本阶段不生成图；临时单图/JSON用后删，效果目录仅最终合并PNG。|

不修改uni-spec/common/AGENTS/App/pages全局配置/theme/SDK/依赖/package最低版本、其他模块/共享台账。没有新增/删除/迁移props、event名/参数、slot、method、externalClass。5.36前后的既有接口差异明确保留，不强行统一API。

## 6. 验证矩阵

|维度|场景|实际验收门槛|
|---|---|---|
|默认/定制几何|默认44+margin6、根定制32/56、背景green/字色/字号、shadow/margin/位置|圆形与图形居中；不把固定44 App line-height误当任意尺寸自适应，32px示例显式line-height保留。定制变化按本来职责生效，不强制覆盖。|
|普通/hover/press/focus|pointer fine、纯触屏、light/dark，键盘Tab/Enter/Space/blur及长按重复键|单次有效激活click一次、原事件对象/冒泡保持；按下/失焦几何不抖，focus清楚；不由hover触发业务。repeat是否沿用当前每keydown行为单独记录，不擅改成keyup或自动去重。|
|版本/节点|uniVersion5.21/5.35与5.36/5.42预处理；旧Web/MP有无plus-class、App条线|图形+不是×、无处理器缺失/重复事件；externalClass原宿主；伪元素不接收事件，原App子线flatten。旧源码分支模拟不等于旧SDK通过。|
|定位与拖动|普通流式、fixed右下、可滚页面；moveable true/false、5px前后、取消、拖动中关闭、卸载/重进|translate在外宿主，scale/rotate在按钮；点击前后正常，移动后不误click，结束document监听清理；普通fixed不跟随滚动。安全区/软键盘/横竖屏实际复核，不给所有平台同一未验数值。|
|边界/attrs|根id/class/style和click/keyboard事件，外部position/transform、隐藏恢复、厚边框、父overflow|原attrs跟随当前根；自定义transform可能覆盖图形/按下需准确记录；父级裁切不默认由组件修。组件无disabled/空列表/错误/加载模型，不虚构这些状态。|
|环境|320/390/700/701/1024px、亮暗、浏览器缩放/系统大字体|默认44圆形可操作，位置无越界；不把viewport断点当pointer类型。相对色不支持时有基底fallback，不能以新浏览器通过提高最低SDK。|
|跨端|当前官方Web Vapor；Android/iOS/Harmony、微信/支付宝；历史最低SDK可用时|真实触摸/字体uni-icon/阴影/hover-class、根click事件、嵌套fixed与flatten需实机；无设备如实未验。系统主题与隔离dark规则预览分开，App静态解析不算运行通过。|

读屏名称当前由使用者根attrs/平台能力负责，默认只有图形且无文本名称；若需组件自动提供国际化名称/role或disabled，需要独立语义方案/确认，不顺手加新prop、默认文案或tab顺序。

## 7. 实施顺序、截图与review决策

1. 先review本方案视觉选择与旧分支最小路线；实施开始再冻结当时before，after只接本组修改，不混共享并发结果。先复现F01/F02、确认定制/事件职责，再改CSS；无法复现则记录边界，不虚造产品Bug。
2. 保留当前默认/定制/固定拖动三个场景真实before。F01/F02真实源码修前失败→修后通过；键盘/点击/监听清理采用实际handler+真实Vue调度，不置空watch/假设几何。实际Web指针由CUA支持接口完成，不外连CDP或派发DOM假触摸。
3. 图候选：390亮暗默认44与32/56定制；320固定按钮/窄屏安全区；1024默认hover/press/focus和fixed滚动前后；旧5.36前可用环境的默认/plus定制与现代图形分开标注。同数据/状态/主题/viewport左右合并，左before右after，图内中文说明。动画稳定后保存，仅留最终PNG；图不证明事件次数/卸载性能。
4. 通过目标：44px业务形状与根/宿主transform分工稳定；常规uni-icon笔画、轻阴影/焦点达到实际观感；定制与旧plus类无迁移；事件一次、取消/卸载无残留；纯视觉0节点/JS增量；全局新增改删0；未验不核销。
5. **需要用户review的选择**：轻阴影几何FB-V03；hover派生方向/幅度与回退FB-V05；实底模式内焦点FB-V06；旧分支是否补按下反馈FB-V07。新增disabled/读屏默认名称/拖动API、G1颜色、默认安全区/定位/更高z-index均不默认实施。跨组无代码依赖；公共颜色缺口只能由主调度另行安排。

## 8. 本阶段状态与设计取舍

只读核对完成，本方案为可逐项review交付；生产、README、示例/测试均未改，本阶段未运行浏览器/设备、未新建临时服务/标签、未制作假before/after图。后续真实执行需新一轮明确分派，不把本次方案授权当实施。

借鉴克制阴影、清楚图形和分离的hover/press/focus方法；本库保留品牌蓝、白色uni-icon加号、44px圆形、旧十字和外部fixed/位移宿主。圆形浮动操作不变成菜单/field，宿主不机械flatten，视觉调整不用新增测量与监听支撑。


## 9. UI优先：真实组合视觉候选（生产未改）

用户已纠偏：本轮主要目标是精致化UI，不以功能疑点或测试数量替代视觉完成度。已停止功能探查/修复；当前真实源码冻结到`/private/tmp/badge-fab-ui-20261215/frozen`，before保持原组件；after只改两组件局部CSS，完整模板/script setup与before逐字相同。生产组件、README、示例、测试、公开接口、功能JS、全局CSS与SDK均未写。

- **候选实际改动**：现代uni-icon字重900→400，22px/白色/rotate45保持；shadow由0 1 5 2/.3减为0 2 6 0/现有popover-shadow。Web hover仅fine+hover，亮色l+.02/暗色l-.02并保留基底fallback；焦点改2px page-bg内圈、offset-4；背景过渡100ms/reduced-motion取消过渡。44px圆钮、margin6、按下既有scale、32/56定制尺寸和原定位宿主保持。
- **具体视觉收益**：原默认投影在亮色下像一圈浓灰边，候选去掉外扩后浮起感更轻；加号笔画从粗重变为清楚的常规线条，与14px徽标/正文组合时不再过度抢眼。键盘焦点收在圆钮内，保留正常、鼠标悬停、焦点三者差异，外形和邻项间距不跳动。暗色候选不靠加重黑色投影硬造层次。
- **仍未满意/边界**：暗色page-bg内圈虽清楚，近看仍略有双环感，是否再收细需要用户看实际画面选择；既有亮蓝/绿色实底上的白色小图形对比仍偏弱，本轮不造新颜色或改品牌。旧SDK处理器疑点/示例拖动生命周期暂停，未改功能JS；不把这些功能账作为本轮视觉交付门槛。

- **真实画面条件**：两套官方5.42 Web Vapor构建成功；同一组合页展示独立徽标、角标按钮、Fab正常/真实鼠标悬停/真实Tab焦点、32px绿色与56px蓝色定制。390×860与1024×660，各有亮暗组合；两边数据、外壳排版、状态一致。夹具不通过deep/important/inline掩盖默认，定制例子两边同类同样式。
- **主题边界**：明暗均为隔离编译产物激活/保留该主题既有规则，未改颜色值，不是系统主题或原生实测。浏览器系统为暗色，夹具自有标题/正文显式用现有uni-text，避免宿主默认白字落亮底；只影响两边相同的预览文案，不修改两组件或SDK。
- **成本与边界**：候选新增/删除/替换节点0、JS/监听/watch/测量增量0，定位/slot/根定制职责保持。只看组合比例、留白、阴影和状态观感，未重跑289或用测试数宣称精致；原生、系统主题、旧分支与功能疑点未核销。

最终仅两张真实合并PNG，图内标清左当前源、右隔离候选/生产未改，明暗规则预览：

- [390亮暗组合](方案预览/BadgeView-FabButton/01-390-组合亮暗-隔离CSS候选.png)
- [1024状态组合亮暗](方案预览/BadgeView-FabButton/02-1024-状态组合亮暗-隔离CSS候选.png)

本轮借鉴精细留白、常规图形笔画、克制投影与清楚状态；保留uni-ui品牌色、14/8徽标、44圆钮和业务形状，不照抄黑白主题或把组件做成field。预览标签5已关闭、viewport已reset，自己的56428–56431服务停止；临时单图/JSON合成核查后删除，源码/构建日志与候选patch保留`/private/tmp/badge-fab-ui-20261215`供review。未提交/暂存/推送，不需重复询问既有授权；候选尚未合入生产。
