# NumberBox 精修方案 · Review

> 当前阶段3：用户2026-12-15已正式授权按本方案默认G0及NB-C1有条件路线实施，基线`3fb5465`；先隔离验证，全部门槛成立才合入，原生宿主保持。下文68ca5b0为昨晚调查记录，相关组件源码与3fb5465无差异，不将旧记录当当前完成结论。
> 原窗口2独占NumberBox/EasyInput归属；不创建新窗口/子代理，不切分支/暂存/提交/推送，无需重复申请实验许可。CalendarPicker阶段2已完成清理后进入本阶段。
> G0：全局CSS新增/修改/删除均0；不新增依赖、私有主题变量、样式props，不提高SDK。默认26px紧凑尺寸是明确例外，不能统一增高32px来掩盖B01。默认焦点沿用primary-focus 2px内轮廓；B01推荐NB-C1有条件修复，用户可在本次方案review中一次批准隔离验证及达标后合入，无需重复申请实验许可。Web+1节点和外部类职责迁移须明确知悉；G1/E1/A1未批准。

## 1. 当前源码事实、默认值与职责

| 文件 | 当前事实与定位 |
| --- | --- |
| `uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue` | 模板1–42行：根View、减按钮View、真实input、加按钮View，3个flatten图形线段；Props/withDefaults在79/235行，算法从321行起，样式从481行起。 |
| `uni_modules/uni-number-box-x/readme.md` | 正确描述步进/输入/范围/小数/禁用与3类外部样式；不因视觉细调重写。 |
| `pages/uni-ui/number-box/number-box.uvue` | 默认、min/max、整数/小数step、disabled、32px定制、80px输入与配色示例。32px示例明确分别传btn-class/input-class，不是用户漏设输入高度。 |
| `pages/uni-ui/number-box/number-box.test.js` | 现测试修改page.data再读page.data及截图；未断言真实输入值、步进事件或样式，不能证明这些能力已通过。 |
| `bug.md` B01、`剩余问题-review.md`第1节 | 定制宿主问题本轮按68ca5b0重新实测确认；旧候选实验不是当前代码修复。 |

### 1.1 公开契约（全部保留）

| 类别 | 当前值/职责 |
| --- | --- |
| props | `value=1`、`modelValue=1`、`min=0`、`max=100`、`step=1`、`disabled=false`；`btnClass/inputClass/iconClass=''`，共9项。样式类类型均为`string.ClassString`。 |
| externalClasses | `btn-class`→两侧按钮View，定制命中区/背景/外形；`input-class`→真实input宿主，定制宽高、字号、文字/背景等；`icon-class`→三条图形线段，图形色由background-color表达。 |
| events | `update:modelValue(number)`、`change(number)`、`focus(UniInputFocusEvent)`、`blur(UniInputBlurEvent)`。无公开方法，无slots，不新增readonly/error/loading/size接口。 |
| SDK | 现JSDoc最低Android Vapor5.21、iOS Vapor5.11、Harmony Vapor5.07、微信5.07、支付宝5.31、Web5.07；保留旧版本颜色/圆角条件编译。 |

初始化`initValue()`先取value，modelValue不等于默认1时优先modelValue；后续watch读取`modelValue ?? value`。这是现有兼容行为，可能有边界，**本方案不顺手改优先级或去掉value**。单独value后续变化也不保证绕过默认modelValue watcher；需测试记录，不能在视觉修复里改绑定语义。

`getDecimalScale/formatValue`按step小数位整数缩放/格式化；按钮超越相应min/max直接返回，反向从越界值进入时有裁剪；接受一次步进发update再change各一次。blur先发原生blur，再解析、裁剪/格式化并发update/change；空/非法值恢复props.value且不发change，即使未改值的有效blur目前也发change。显示格式化与事件传出的原number不能擅自重定义。

Web按钮保留Chrome133响应兼容的`pointerdown`，键盘Enter/Space各调用原处理器；其他平台click。input保留原生v-model、focus/blur，step<1用digit，其余number。不能把真实input替换为View，不能把布局修改变成输入格式器重构。

### 1.2 当前默认视觉与状态

| 选择器/区域 | 当前值 |
| --- | --- |
| `.uni-numbox` | 横排、align-self:flex-start；Web user-select:none。没有外field边框/阴影，不是通用32px field。 |
| `.uni-numbox__btn` | 26×26，水平垂直居中，`--uni-noborder-click-fill`（light #e9e9e9 / dark #343434）；左右外侧5px圆角，内侧直角。 |
| `.uni-numbox__input` | 宽40、高26、左右margin2、字14居中、border0；同一无边框操作填充、主文字色。默认整组96×26。 |
| `.uni-numbox__icon-line` | 10×1，absolute；加号第二条旋转90deg，主文字色作背景；3条均flatten。 |
| disabled | 整体disabled或值在边界，按钮图形用disabled-text；整体禁用输入也变disabled-text。按钮tabindex -1，无整体opacity。边界时另一侧可继续操作、输入仍可编辑。 |
| Web反馈 | 可用按钮hover用inset shadow叠`--uni-hover-bg`；没有独立active样式；按钮/输入focus-visible用2px透明蓝、offset2，输入宿主是否可匹配真实焦点需实测。 |

无label、placeholder、帮助、错误、弹层或菜单选择态，相关“统一field”规则不适用；长数值输入、边界不可用、按下与键盘焦点是本组件实际职责。

## 2. B01复现与问题分级

### NB-B01 已复现：当前Web Vapor定制输入区不生效

2026-12-14隔离工程`/private/tmp/input-number-plan-68ca5b0`复制68ca5b0真实组件/正式示例，HBuilderX-Dev官方5.42 Web Vapor构建成功。CUA独立IAB，1024×800，当前媒体dark=true，未使用raw CDP。先核对正式示例，再用独立同条件探针读取尺寸，不按props推断几何。

| 场景 | 实际Web读数 | 判定 |
| --- | --- | --- |
| 默认26px | 减26×26、input宿主/原生40×26、加26×26；整组96×26 | 默认紧凑布局正常，不能借修B01改高。 |
| 正式32px定制 | 两按钮32×32，input宿主/原生仍40×26；隔离同内容探针整组108×32，输入与按钮顶对齐、底差6px | 真实尺寸定制失败，不是只加align-items:center便修好。居中26px只能遮错位，仍不是要求的32px输入。 |
| 正式80px输入 | input宿主/原生宽40，整组仍96×26 | 声明width80未命中，不应缩按钮或调根宽代替。 |
| 正式蓝色输入 | native仍`rgb(209,209,209)`；页面`.blue-input`声明主色 | 独立不同色足以确认颜色定制失败，不用相同uni-text证明。 |
| CSS/DOM | `.uni-number-box-big-input[data-v-9e8110eb]{height:32px}`、`.custom-input[data-v-9e8110eb]{width:80px}`真实存在；宿主class含对应类，但只有组件`data-v-134f50b9`，缺页面scope | 规则无法匹配当前Input宿主。ClassString保留了类名；不能把作用域失败猜成默认26覆盖一切。 |

两按钮View及图形定制与Input通道分开核对；当前证据成立于Web Vapor该SDK和样例。它与EasyInput的表现相似，但分别复现后才归为相同的“宿主缺页面scope现象”，未证明所有SDK/原生实现或内部owner链同因。不用B06 scroll-view→View修复代替本组件真实input。

### 静态疑点（不直接列为已坏）

- 清空/非法输入时computed按钮禁用，但处理器只guard整体disabled，内部还会回退min；pointerdown与blur先后可能影响事件次数。需要实际焦点和事件序列，不能凭源码把重复提交定为Bug。
- step/min/max动态变化、科学计数法step、同传value/modelValue初始化与watch差异，是既有数值模型边界；本轮只测已公开支持的用法，不顺手扩支持范围或重写算法。
- 现input宿主`:focus-visible`能否反映内部native焦点尚未实测；只声明CSS存在不能判通过。

### 纯视觉选择

默认26/40/2、5px外圆角、10×1线段保留。焦点向内收敛与补充按下层次是待review视觉细节；默认焦点色沿用已确认首件/G0的primary-focus，实色强化单列可选。没有证据要求整体圆角重画、增高或加外围框。

## 3. 编号完整清单：当前 → 建议目标

| 编号/性质 | 当前 → 建议目标 | 文件/处理器、影响 |
| --- | --- | --- |
| NB01 默认比例 | 按钮26、输入40×26、缝2、整组96×26 → 保留 | 组件`.uni-numbox`/`.uni-numbox__btn`/`.uni-numbox__input`；不变成通用field32，不添加label或内外额外8px。默认结构不动。 |
| NB02 图形与表面 | 10×1加减线、主文字图形、无边框操作面、外圆角5 → 保留 | `.uni-numbox__icon-line`/`.uni-numbox__icon-line--vertical`/`.uni-numbox__minus`/`.uni-numbox__plus`；保留flatten及iconClass背景色职责，不换字体/uni-icon字形，不增加图标节点。 |
| NB03 值与长数字 | 14px居中、40宽原生编辑 → 保留，测试长负数/小数可移动光标读取 | `.uni-numbox__input`；不新增长度截断/科学计数法格式化，不自动扩宽挤动邻项。80px等显式定制由B01解决；必要长输入由已有inputClass提供空间。 |
| NB04 Web hover/按下 | hover轻叠层，无active → hover保留`--uni-hover-bg`；active用现有`--uni-primary-focus`作inset叠层 | 仅可用按钮的`:hover/:active`，不改用户btnClass背景，不缩放/抖动，不新增JS按下状态。0节点/观察器。 |
| NB05 Web键盘焦点 | 2px primary-focus、offset2 → 默认保留2px `--uni-primary-focus`，仅改内轮廓offset -2；按钮仍focus-visible，输入宿主用focus-within反映真实native焦点 | `.uni-numbox__btn:not(.uni-numbox__btn--disabled):focus-visible`、`.uni-numbox__input:not(.uni-numbox__input--disabled):focus-within`；与内层native焦点的轮廓冲突需实测处理，不全局去outline。NB-C1达标后改为承载层focus-within，不用额外监听维护focused布尔；dark沿用对应primary-focus。 |
| NB06 边界/整体禁用 | 图形及值按disabled-text、按钮tab退出、整体无opacity → 保留；新hover/active/focus不得作用禁用按钮 | `minusDisabled/plusDisabled`及disabled类。边界按钮禁用与input可编辑的差别保留；无新“只读灰”状态。 |
| NB07 B01定制尺寸 | 声明32px输入仍26、80px仍40 → 声明尺寸真实应用编辑区域 | 修复前后测量btn/input宿主/native及整组，不以居中旧26、放大根或截图缩放核销。具体兼容路径见第4节。 |
| NB08 B01定制颜色/字体 | 蓝色/字号规则无法命中Input → 已有inputClass文字/表面/字号职责真实生效 | 独立不同色与15/18px探针，btnClass/iconClass不能回归；禁用优先级必须与当前组件语义一致。不能把inputClass只剩几何仍称完整修复。 |
| NB09 数值/事件 | 现整数缩放、blur校验、既有事件顺序 → 全保留 | `getDecimalScale/formatValue/initValue/onMinus/onPlus/onBlur/watch`不因CSS调整改写。补实际事件与值断言，不新增不请求的长按/滚轮/方向键加减。 |
| NB10 动态props/焦点 | 原computed与watch → 保留并验证value/modelValue/step/min/max/disabled、动态外部类 | 不把已存在兼容优先级“修正”为新行为；若复现超出B01的故障，单独提最小修复候选，不偷偷夹带。 |
| NB11 主题/窄屏 | 原light/dark token与低SDK fallback → 保留；新增状态同步两主题并保持26例外 | `@media`及uniVersion分支。390/320窄屏不强行拉成满宽field，不增加私有色或整体opacity；周边布局由使用者/FormItem负责。 |
| NB12 可用测试 | 仅改page.data/快照 → 增真实内部值、鼠标/键盘、事件次数、实际尺寸样式回归 | 保留现快照但不靠快照独证B01；几何用Web，调度用真实Vue，输入方法/原生触屏需相应平台。 |

借鉴shadcn的是紧凑比例、轻表面、状态层次与几何稳定：26px步进器仍是步进器，操作按下/焦点明确，数字稳定居中。保留uni-ui蓝、无边框操作面、加减线段、原生数字输入与小数/范围模型，不将它做成菜单或复制参考代码/尺寸。

**NB-V1可选视觉强化，不是默认G0共同规范：** 用户如选择更强焦点，可将NB05的轮廓色改为实色`--uni-primary-color`；未选择时沿用primary-focus 2px内轮廓。该强化不作为B01修复的必要条件，也不隐式改变其他组件的焦点语言。

## 4. B01有条件修复路线与备选

**推荐NB-C1：先在隔离fixture验证，满足下列样式、编辑与事件门槛后才合入。** 本次方案review可一次批准有条件路线（包括仅Web+1节点及input-class承载职责迁移），范围内验证和达标合入无需再次申请实验许可。验证不成立或用户明确不同意迁移时采用NB-C0，保留原宿主，B01仍未修复。本轮仍只改方案，不开始实验或业务实施。

| 候选 | 具体节点/JS/CSS方案与成本 | 取舍 |
| --- | --- | --- |
| NB-C1 仅Web新增值区承载View（推荐有条件路线） | 在原input位置增加1个View承接`input-class`与默认40×26/左右2px/字体颜色/背景/边框/padding；唯一真实input仍在其中，宽高填充内容盒、font/color/text-align继承，保留v-model、type、disabled、focus/blur。按钮和3条图形不动，非Web仍原input。 | **显著影响：仅Web+1节点/+1布局层，input-class从输入宿主迁到值区容器，纳入本次方案review。** 真实input不替换，不能视为100%原职责无损；宿主专有样式/伪类、padding/border/height继承、native焦点与事件target需要逐项核对并如实记录变化。禁止同一尺寸类同时给内外两层造成双padding/边框后仍称兼容。 |
| NB-C0 保留原宿主（明确备选） | NB-C1验证不成立或用户不同意职责迁移时，不迁移inputClass，保留现真实input；0新增节点/监听/测量。可用真实复现供SDK定位，不写私有scope补丁，也不提高最低SDK。 | **B01仍未修复，不核销、不宣称定制通过**；默认状态可独立精修。主调度决定是否对外反馈，不主动发消息。 |
| NB-C2 无节点重绑表达式 | 改数组为单一class、删ClassString或从input挪类到现根。 | 当前证据不支持：类名已经在Input上；给根会同时改变按钮/整组职责。**不推荐，不作为正式修复清单**。 |

NB-C1实施前门槛：默认26、定制32/80、不同字号/颜色/背景/边框/padding、动态class、disabled、点击与选区、真实输入/blur/步进/键盘及原有事件参数/顺序/次数均有真实Web前后断言；不需要观察器或读取computedStyle向内联复制。若必须新增测量/转发事件/复制输入状态才能满足门槛，停止该路线并回退NB-C0，不默认扩大实现范围。原生/真实软键盘等无法在隔离Web覆盖的项目继续标未验，不虚构完成。

候选不照搬DataPicker/ComboBox同位置滚动View替换：NumberBox必须保留真实输入，当前没有可直接替换的冗余scroll宿主，因此包装数明确+1，不称“原位替换0成本”。不能手写`data-v`、`^`或SDK私有owner链，也不能改示例deep/inline/important。公开API名称不新增/删除，但**承载职责迁移须在本次方案review中明确批准**；不因名称没变就跳过此项，也不在已批准路线内重复请求实验许可。

## 5. 逐文件增删改、行为与成本

| 后续文件 | 拟新增/修改/删除 | 必要性与边界 |
| --- | --- | --- |
| `uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue` | 默认视觉子集修改NB04/05的Web局部CSS和dark/低SDK fallback，不改默认尺寸/算法；B01按获批NB-C1路线达标后合入 | 默认视觉子集节点新增/删除/替换0、JS新增0；推荐NB-C1另计每实例仅Web+1View，内输入CSS继承与fill、默认尺寸移到承载层，非Web分支保持。watch/监听/测量/异步任务目标新增0；保留Web pointerdown/非Web click，额外JS目标为0。 |
| `pages/uni-ui/number-box/number-box.uvue` | 保留原32/80/配色实例，补动态disabled/step/min/max、事件可观察记录、长数值及外部类探针 | 只提供能验证公开能力的数据/日志；不调成32默认，不去掉失败示例、不全局搬定制类、不加装饰容器或限制整页宽。 |
| `pages/uni-ui/number-box/number-box.test.js` | 保留原用例，补NB12真实值/事件及动态断言 | 鼠标/键盘单次操作读取内部显示及事件数组，不能仅证明page.setData正常。 |
| `tools/uni-number-box/`（确有必要时新增） | 真实源码/SDK Vue调度回归及隔离Web断言入口；实施时才创建 | 不加运行依赖，不把watch置空；样式回归读真实DOM，不能按“step/props应为多少”假设元素尺寸。 |
| `uni_modules/uni-number-box-x/readme.md` | **默认预计不修改** | 默认视觉/测试/像素不影响用法。若选NB-C0且发布需要提示已证Web scoped限制，只补最短实际限制；若选NB-C1迁移inputClass职责须最小改“自定义样式”职责说明，不加入节点/调度/批次或验收过程。 |
| 本方案及`组件精修/效果对比/NumberBox/` | 实施后在本方案记录结果，只留合并PNG | 本轮只有方案没有after，不制造前后图；无截图README/新报告。 |

无组件文件删除，无公开Props/events/methods/slots新增删除；externalClasses名称及明确按钮/图形职责保持。任何数值逻辑修复须先独立复现、追加编号/旧行为影响/修前失败，再进入review，不借本次承载候选整体重构。

## 6. 有效验证矩阵

| 场景 | 实际验证 | 验收标准 |
| --- | --- | --- |
| 默认/有值/边界 | 初值1、0、min/max、区间外初值；真实输入字符串、按钮状态、绑定值 | 默认96×26，边界仅相应按钮不可用，另一按钮/输入保留能力。先记录现模型越界语义，不悄改。 |
| 整数/小数步进 | step1/5/0.1/0.01、负数范围、非整步长端点，真实鼠标/Enter/Space | 结果遵守当前缩放与越界规则；每次接受步进update→change各一次、参数number；被阻止的步进0次，不把连续小数字符串相加。 |
| 真实输入/blur | 编辑合法/空/非法/超min/max/多小数位，事件detail与绑定值 | blur原生对象及后续update/change次数/顺序保持；空/非法回退value现行为保留；当前未变值blur也提交，不以“去重优化”改变契约。 |
| pointerdown与blur竞态 | 聚焦编辑后点+/-、按住移动/触摸取消、边界/非法编辑时点击 | 用真实焦点顺序和事件数组复现；不能用直接调两个handler证明浏览器顺序。确定故障才另列最小候选，保留Chrome133兼容理由。 |
| disabled与动态 | 整体disabled、min/max导致单侧禁用；动态props和外部class；已聚焦时禁用 | 输入不可编辑、禁用按钮无update/change及hover/active/focus，tab跳过；启用后恢复。不把灰色外观当禁用逻辑证据。 |
| value/modelValue | 分别用、同时用、modelValue=1、动态赋值/父组件回写 | 按当前初始化/watch实际契约记录；读取内部input确认同步，不仅断言父数据。若另有模型Bug单列，不混修B01。 |
| B01几何 | 原32px例按钮/承载/真实input；80px例；26默认；外部边框/padding、字体15/18、动态切换 | 修前32/80真实失败；修后各声明尺寸作用实际值区及编辑器，整组相应正确增长；0.5px内测量容差。不能只把旧26居中后算通过。选择NB-C0时仍失败留限。 |
| B01颜色/外部类职责 | input不同色、背景/字体/对齐；btn尺寸/背景/radius；icon背景色，整体禁用优先级 | scoped规则实际匹配，native computed文字与声明一致，按钮/线段不回归；必须覆盖外部类全部既有职责，不能只验width。 |
| 焦点/文本 | Web Tab顺序、按钮Enter/Space、input鼠标与键盘焦点、长负数/小数、选区复制、移动光标到首尾 | 焦点轮廓清楚且不遮邻区，输入仍是真实可编辑器，文字符号不被固高裁掉，无新方向键/滚轮行为。 |
| 主题/窄屏/触摸 | light/dark、1024/390/320宽、触屏点按；App Android/iOS/Harmony、微信/支付宝及最低SDK条件分支 | 默认紧凑尺寸不因平台偷偷变32/44；无透明命中层阻邻项。暗色规则预览不等于系统主题切换；无真机则未验。 |
| FormItem联调 | 同行label、帮助/错误、disabled表单；可用宽不足放置整个步进器 | 外部布局由FormItem/使用者承担，本组件无label/error/readonly新状态；不重复加16外间距，不加整组field框。 |

逻辑回归用真实源码预处理及真实SDK Vue watch/nextTick，不以空watch或手抄函数替代组件。样式/几何必须官方Web构建+CUA实际DOM与交互；Node逻辑通过不能核销B01，静态编译不能核销原生键盘/触屏。现有数值算法不扩充“任意精度/科学计数法”新承诺，异常参数支持需求另行确认。

## 7. 顺序、依赖与截图交付

1. 用户review NB01–NB12，推荐一次批准NB-C1“隔离验证→达标合入”的有条件路线及已列职责迁移，不重复申请实验许可；用户不同意迁移时可明确选NB-C0。NB-V1实色焦点仅为可选强化，默认沿用primary-focus。本轮不实施。
2. 固定获批基线，先保存B01旧版真实失败和事件/输入基线；在隔离fixture验证NB-C1样式、编辑与事件门槛，全部成立后才引入Web分支，不把候选试验当完成。验证不成立回退NB-C0，B01仍未修复。
3. 实施G0局部状态CSS、补有效测试，完整重跑小数/范围/blur/禁用与动态。EasyInput同类问题可共享证据方法，不依赖其采用相同节点。FormItem只负责外部布局，无源码硬依赖。
4. 默认与定制均稳定后同条件采前后合并图，交主调度只读交叉review；最终用户自行提交。

建议三张最终合并PNG：①1024×800默认/整数小数/边界/disabled与32/80/蓝色定制；②1024×800鼠标hover/按下/键盘焦点，明暗按相同状态分组；③390×844及320×600窄屏长负数/小数、定制字号与FormItem同行场景。每张固定左“原版”/右“精修”，图内中文注明主题、视口、状态；同数据、同焦点和滚动位置，不用缩小控件遮错位。

合并图只能来自实际运行，同条件等待反馈稳定；若只有隔离dark规则，明确标“暗色规则预览”，不宣称系统主题或原生通过。保存在`组件精修/效果对比/NumberBox/*.png`，最终只保留合并PNG；临时单图/测量JSON合成核查后删除，无截图README或重复报告。异步/事件次数用断言，不用静态图代替。

验收标准：26px默认不变，视觉反馈清楚且几何稳定；数值模型及事件次数不变；若修B01，32/80/颜色/字号与全部样式职责、真实输入都通过修前失败/修后成功证据；若留限则不核销B01。节点、条件编译、JS/CSS成本与选定候选完全一致；G0全局0改动。

## 8. 本轮状态 / 用户review项

- 已做：读取68ca5b0源码/JSDoc/README/示例/测试及相关台账；官方Web Vapor构建成功，CUA独立复现B01的32/80/颜色和scope缺失；完成完整方案。未修改业务文件。
- 已清理：独立IAB标签关闭，viewport恢复，本窗口50371临时服务停止；未动他人标签/服务。
- 未验：NB-C1尚未实验，light/系统主题切换、原生与小程序、真实触屏/软键盘/IME均未据本次复现判通过；本轮没有after实现与新合并图。
- 待review：NB04/05默认反馈及primary-focus 2px内轮廓，实色NB-V1单列可选；B01推荐一次批准NB-C1隔离验证、达标合入及已列input-class职责迁移，不重复申请实验许可。验证不成立或用户不同意迁移时选NB-C0，B01仍未修；不能因沿用原名字忽略迁移。
- 其他窗口需求：无需对方改源码；与Forms只核对label/帮助/错误及外部项间距归属，不要求公开新上下文或固定label-width。
- 主调度文档复审收敛：默认焦点与已确认首件/G0共同状态一致；C1改为推荐有条件修复、C0为明确备选。本次仅更新方案，未扩大实验或修改业务。

## 9. 2026-12-15 阶段3实施进度（基线3fb5465）

- 已保存只读提交源码至`/private/tmp/input-number-refinement-3fb5465-20261215/source-3fb5465.tar`；before来自该提交，candidate仅在私有临时工程修改本模块。实际模块为`uni-number-box-x`，与68ca5b0逐字一致。
- NB-C1首轮实际Web：仅Web+1值区View、真实input保留，input-class承载到View后取得页面scope；默认40×26编辑器不变、32px声明实际编辑器32px、80px/15px生效、110×40含2px边框及4×6padding后的真实编辑器94×28、18px/主色/右对齐生效。旧版同条件均仍40×26/14px且未匹配调用页scope。未更改SDK或复制样式，未加测量/观察器。
- 真实鼠标输入/blur与Enter/Space加减、小数0.1步进的前后绑定值和事件字符串逐项一致：update/change各一次，原生focus/blur参数保留。原生number的selectionStart/End为null是浏览器原有能力，不声称已读取该类型选区；继续核对受支持的编辑与焦点。动态外部类80×26→110×40、字号15→18已生效。
- 候选发现禁用前景被调用页主色覆盖，已在隔离候选用Web内部禁用状态组合选择器保护既有disabled-text，不用important/内联；NB04按下轻背景及NB05 primary-focus 2px内轮廓一并待复验。当前尚未把候选写回仓库组件，门槛不成立仍回退C0。

### 9.1 NumberBox达标合入 / 继续EasyInput

- NB-C1已通过隔离Web门槛后合入：Web仅+1有职责的值区View、真实input唯一编辑器，input-class迁至该外观区域；非Web原input及绑定/事件保留，未替换原生宿主。字号/颜色/对齐由CSS继承，宽高填充容器内容盒；无样式读取复制、测量/RO/监听/异步队列新增，运行JS逻辑未改。必要JSDoc与README一句职责/类选择器注意已更正，不加入内部测试/像素表。
- 复验：两主题默认整组96×26，定制32px和80px/15px真实生效，110×40边框padding实例内编辑器94×28、18px主色右对齐。禁用组合selector保护内部disabled-text，light rgba(60,60,67,.3)/dark rgba(255,255,255,.4)，真实input.disabled=true、点击禁用按钮无事件；动态类80×26→110×40无需重挂输入。真实鼠标输入250失焦裁剪100，blur原参数250保留，update/change各一次；与原版完整鼠标/键盘/小数事件序列一致。
- NB04按下使用既有primary-focus轻背景；NB05保留primary-focus 2px且向内，输入焦点由外观区域focus-within承接，无新焦点状态JS。原number宿主不提供selectionStart/End，两版均如此，已用真实键盘输入/替换与聚焦验证，不虚构可读选区断言。中文IME/软键盘/原生触摸仍需实机，未作为本Web候选全平台通过声明。
- 新增`tools/uni-number-box/tests/state.test.cjs`，真实源码官方预处理+SDK Vue watch/nextTick，10/10保护通过：旧value/model优先级、动态模型、整数/小数、边界、禁用、键盘、focus/blur原参数及次数、非法/未改值blur语义；不是几何替身。B01修前失败/修后通过由实际Web尺寸/匹配CSS证明。官方before/candidate Web均构建成功，组件/完整示例六平台预处理与App CSS解析通过。uni-automator未连接，旧page.data快照测试不冒称已跑。
- 实际文件：组件uvue；README最小职责句；人工测试注意.md；新增工具state.test.cjs；本方案；[01 宽屏亮暗](效果对比/NumberBox/01-3fb5465-默认与定制-宽屏亮暗.png)、[02 窄屏亮暗](效果对比/NumberBox/02-3fb5465-默认与定制-窄屏亮暗.png)。生产示例原32/80/颜色实例保留，未搬外部类或重画页面。
- 公开名称/参数/事件顺序及数值模型不变，明确的职责差异为Web input-class作用外观区域，限定input标签/宿主伪类的选择器不再等价。App/MP无该节点；最低SDK/依赖/全局CSS不变。新增布局层有真实布局/内存成本，不称零成本；未做原生性能测量。
- 正在做：NumberBox收尾后继续更谨慎的EasyInput EI-C1，特别textarea autoHeight/placeholder/清除密码与焦点；当前不扩大数值算法或新API。后续统一after会再核对本组件正式源码，临时单图将合成核查后删除。

### 用户暂停恢复点（2026-12-15）

- 用户为更新软件明确要求暂停，已立即停止实施/测试/复审；未提交/推送。保留现有源码、测试、文档及2张已生成的NumberBox合并PNG，不继续新增生产改动。
- 已做：NB-C1达标后合入、README最小职责句与人工测试注意、新增10项真实源码回归通过；与EasyInput共22项通过；两组件正式源码+示例六平台静态检查、最终隔离before/candidate官方Web构建已通过。
- 未完：NumberBox两张合并图的最终视觉复查与临时单图清理、正式最终构建的浏览器收尾核对及主调度交叉review尚未完成，不将其写成全量验收。原生/IME/系统主题/性能仍未验。
- 恢复资料：`/private/tmp/input-number-refinement-3fb5465-20261215/`保留3fb5465源码tar、before/candidate工程、构建日志、publish.py及临时单图；服务原session11575/端口65405已停止，自己的IAB标签11已关闭，viewport已恢复。CalendarPicker阶段2此前已完成并清理，4张最终合并图保留。
- 仅在用户明确继续后，从两专案此暂停点恢复，不重新开始或回写旧68ca5b0。当前共享工作区含其他窗口修改，继续禁止切分支/重置/暂存/提交/推送。

### 恢复后交叉review：输入步进被旧blur覆盖

- 主调度转达Forms窗口确定复现：3fb5465与当前C1均有“聚焦输入7→pointerdown点加发8→blur携旧detail7发7”，覆盖用户步进，属于旧逻辑错误。现授权最小修复本组件正确性；不把它误称C1引入，也不再声称NumberBox最终脚本0变化。
- 拟新增有界的当前焦点/步进事务状态，在接受加减时保存当次输入快照，仅当该次失焦仍携该旧快照时保护已提交步进；新焦点、新输入、事务消费必须失效旧快照，正常blur/裁剪仍执行，原生blur对象/detail不改。最终以真实事件时序验证方案，不永久忽略blur。
- 逐文件增量：组件script最小处理器/状态；真实源码测试state.test.cjs追加修前失败回归；若需要，隔离页面追加真实pointerdown场景。无新props/emits/methods/节点，无数值算法改写，无setTimeout/测量/RO/依赖或全局CSS；每次输入/步进/blur只增加O(1)状态工作。无关视觉图不重拍。正在复现并建立失败用例。

### 9.2 恢复后最终收尾（2026-12-15）

- 已完成上述旧bug最小修复，仅Web：2个非响应标量记录当前焦点及首次已接受步进前的输入串；增加1个原生input监听用于取消旧快照。每次接受步进、输入、聚焦、失焦均为O(1)状态工作；blur先消费保护再原样发出事件，仅旧快照命中时不再次提交旧数值。无新增节点/计时器/观察器/测量、无数值算法更改；原生与小程序预处理后的输入模板及运行script与3fb5465一致。最终NumberBox脚本有此明确增量，9.1“运行逻辑未改”仅描述当时C1合入点。
- 实际Web修前两版（3fb5465与C1未修版）均为`focus:1 | update:8 | change:8 | blur:7 | update:7 | change:7`，结果7；正式修后为`focus:1 | update:8 | change:8 | blur:7`，结果8。随后重新输入7点减，结果6且只有一对update/change；继续输入250失焦，blur原detail250保留、裁剪100仍提交一次。按钮Enter/Space各步进一次，控制台无error/warn。
- 新增5项保护回归，NumberBox现15/15、EasyInput12/12，共27/27通过。覆盖加/减、一次消费、重新聚焦/输入、父级确认及外部回写、连续接受步进与拒绝步进；原生blur事件对象引用保持。装载器兼容旧版不存在的onInput，仅旧版缺省为空处理。按`NUMBER_BOX_REVIEW_SOURCE=.../before/uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue node --test --test-name-pattern='focused pointer step survives' tools/uni-number-box/tests/state.test.cjs`重跑，旧版准确失败在`实际7 !== 期望8`，不是ReferenceError；真实浏览器旧版证据独立成立。
- 正式最终源码官方Web构建成功；两组件与完整示例共4文件×6平台预处理、script/template、App CSS静态检查通过。以上不等于真机运行。`git diff --check`本组通过。
- 已逐张复查2张NumberBox最终亮暗/窄屏合并图，默认26、32/80/字号及长负小数差异清楚。图形由CSS绘制，未受EasyInput隔离字体路径问题影响；本次纯行为修复不重拍无关图。最终目录只保留01/02合并PNG。
- 最终实际变更：`uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue`（C1/CSS+上述Web逻辑）、`uni_modules/uni-number-box-x/readme.md`（仅外部类职责一句）、`uni_modules/uni-number-box-x/人工测试注意.md`、`tools/uni-number-box/tests/state.test.cjs`、本方案、效果对比NumberBox的01/02 PNG；生产示例无改动。
- 公开名称/参数、默认26px、精度/步长/min/max不变。Web input-class迁到+1外观View的职责变化继续显著保留；本次行为修正是禁止旧blur覆盖已提交步进，而非全面去重blur。普通blur既有提交/非法回退仍保留。
- 已完成本组收尾，可供主调度/原窗口只读复验；不主动发其他聊天消息。真实IME、软键盘、触摸/原生、小程序、系统主题切换及原生性能仍未验；dark仅隔离既有规则预览。临时单图/测量JSON已按合成核查后清理，自己的IAB标签关闭、viewport恢复，49998临时服务停止；before/candidate源码快照与构建日志保留，未提交/推送。
