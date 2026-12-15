# EasyInput 精修方案 · Review

> 当前阶段3：用户2026-12-15正式授权默认G0及EI-C1有条件路线实施，基线`3fb5465`；按NumberBox→EasyInput顺序，先隔离验证全部门槛再合入，原生宿主保持。68ca5b0为昨晚调查记录，相关组件源码与3fb5465无差异，不当作本轮已验。
> 授权范围：复用原窗口2，仅写EasyInput/NumberBox归属及两份既有专案/合并图；无公共CSS/接口/依赖变更，不创建窗口/子代理或Git提交，不重复申请隔离验证许可。CalendarPicker阶段2已收尾。
> G0：全局 CSS 新增/修改/删除均为0；不新增依赖、主题变量、样式属性或公开接口，不提高最低 SDK。G1/E1/A1 未批准。默认焦点沿用已确认primary-focus；B05推荐EI-C1有条件修复路线，用户可在本次方案review中一次批准隔离验证及达标后合入，无需重复申请实验许可；Web+1节点和外部类职责迁移须在本次review中明确知悉。

## 1. 当前事实与职责

| 文件 | 本轮核对位置与事实 |
| --- | --- |
| `uni_modules/uni-easyinput-x/components/uni-easyinput/uni-easyinput.uvue` | 模板1–118行：field根View、left槽、二选一的真实input/textarea、眼睛/清除操作、right槽。`defineOptions.externalClasses`、`showClearIcon/showEyeIcon`、`onInput/onBlur/onConfirm/onClear/onEyes`、三组watch、`focusInput/blurInput`均已核对；样式从612行起。 |
| 同目录 `types.uts` | 19项公开props，5项外部类均为`string.ClassString`；`inputClass`是`valueClass`兼容别名，不删除。 |
| `uni_modules/uni-easyinput-x/readme.md` | 已描述input/textarea、两个槽、清除/显隐、焦点方法及FormItem负责校验。不因精修例行重写。 |
| `pages/uni-ui/easyinput/easyinput.uvue` | 已有0/null、trim、键盘配置、方法、密码双操作、textarea/autoHeight、disabled、bare、插槽、定制类示例。`.custom-field`传给`value-class`，用法正确。 |
| `pages/uni-ui/easyinput/easyinput.test.js` | 已测值同步、Vue trim、清除/眼睛、清除后聚焦、旧blur不撤销清空、textarea/disabled、blur提交及快照；不是只有截图。尚缺B05真实样式断言及完整动态/IME矩阵。 |
| `bug.md` B05、`剩余问题-review.md`第6节 | 台账作为线索；本轮按当前基线独立复现后确认字号故障，未把B06结论直接套用。 |

### 1.1 公开能力与默认值（保持）

| 类别 | 当前契约，后续不得顺手改变 |
| --- | --- |
| 数据 | `modelValue`、`value`接受string/number/null；显式提供`modelValue`优先（包括null），否则兼容`value`；数字转字符串、null/缺省显示空串。输入不自行trim，交给Vue修饰符。 |
| 原生输入 | `name=''`、`type='text'`、`placeholder=''`、`disabled=false`、`maxlength=-1`、`focus=false`、`confirmType`单行为done；textarea缺省/空串/done转return；`cursorSpacing=0`、`adjustPosition=false`、`autoHeight=false`。 |
| 操作 | `clearable=false`、`passwordIcon=false`。清除仅非textarea、非禁用、有值时出现；眼睛仅password且开启、非禁用、有值时出现，两者可并存。隐藏眼睛时已显明的密码复位，并发`eyes(false)`。 |
| 外部类 | `fieldClass`→根field；`valueClass`与兼容`inputClass`→同一真实input/textarea宿主；`placeholderClass`→原生placeholder-class通道；`iconClass`→眼睛/清除操作根。均默认空。根`class/style`能力保留。 |
| 事件 | `update:modelValue(string)`、`input(string)`、`focus(原生事件)`、`blur(原生事件)`、`confirm(string)`、`change(string)`、`clear()`、`eyes(boolean)`、`keyboardheightchange(原生事件)`；名称、参数、顺序及去重边界不改。 |
| 方法/槽 | `focusInput()`、`blurInput()`；`left`、`right`两个无参数槽，无新增槽参数。 |
| 不存在的能力 | 没有readonly、errorMessage、error-state、prefixIcon、suffixIcon。只读和错误样式不伪造；前后内容继续由left/right槽提供。 |
| SDK | 现JSDoc最低Android Vapor5.21、iOS Vapor5.11、Harmony Vapor5.07、微信5.07、支付宝5.31、Web5.07，全部保持。 |

`onInput`每次真实输入发update/input；confirm与blur共享`emitChange`去重。clear先写空并发update/input/clear，保留`clearPendingBlur`防旧值回写。App保留`hold-keyboard`、触摸释放定时器及keyboardHidden分支；不为视觉调节替换事件或提前格式化组合输入。

FormItem拥有label、description和校验错误区域，当前default槽不提供错误状态。label到field及帮助/错误到field的间距由FormItem负责；EasyInput只处理field内部。默认toast仍由Forms决定，不新增第二份错误文案，也不自动感知父表单失败。

### 1.2 当前默认视觉

| 选择器/区域 | 当前值 |
| --- | --- |
| `.uni-field-default` | border-box；min-height32、圆角5、左右8；1px `--uni-border`；`--uni-field-fill`。Web仅border-color过渡0.2s。 |
| `.uni-easyinput--input` / `.uni-easyinput__input` | 外框固定32；真实输入高度32，有Android文字度量兼容注释；不能直接压到30。 |
| `.uni-easyinput__field` | 14px、`--uni-text`、flex:1、min-width:0，已有长内容收缩基础。 |
| `.uni-easyinput__textarea` / textarea根 | 输入80/min80，垂直margin6；外框align-start，当前Web实际总高94，不是单行32。 |
| `.uni-easyinput__icon` / `.uni-easyinput__eye` | 独立30×30区域，清除字形20、眼睛24，次级色，flex-shrink:0；有操作时field右padding0。 |
| Web焦点 | field focus-within边框为透明蓝`--uni-primary-focus`，并把所有操作图标变主色；操作focus-visible为2px透明蓝、offset1。暂无独立hover/pressed背景。 |
| disabled / bare | 禁用值用`--uni-disabled-text`，操作隐藏，不整体opacity；bare透明无边框，不出现field焦点装饰。 |
| left/right示例 | 槽内容自己设置左右8及分隔线，field另有8。它是示例内容留白选择，不应在组件额外再给槽包8px。 |

## 2. 故障、疑点与视觉选择分别登记

### EI-B05：已复现，Web Vapor scoped字号定制失效

2026-12-14从`68ca5b0`只读源码复制到`/private/tmp/input-number-plan-68ca5b0`，使用HBuilderX-Dev官方5.42工具链构建Web Vapor（`UNI_PROJECT_TYPE=hbuilder`、`UNI_APP_X=true`、`UNI_APP_X_VAPOR=true`）。CUA独立IAB，1024×800，当前浏览器媒体偏好dark=true；未更改系统主题或模拟CDP主题。

| 真实读取 | 结果与能证明的范围 |
| --- | --- |
| 原示例`.custom-field[data-v-7c8d1270]` | 编译产物中确有`font-size:15px`，不是示例传错属性。 |
| 实际输入宿主 | class=`uni-easyinput__field uni-easyinput__input custom-field`；仅有`data-v-5a649cdd`组件scope，缺页面规则所需scope；宿主和内层真实input均14px。 |
| 独立对比色探针 | 在隔离页面用外部类声明15px/主色，宿主/真实input仍14px和默认文字色。原正式示例color与默认同为uni-text，不能单凭正式示例的相同色证明颜色故障。 |
| 同一工程其他定制 | 根宽260/方角、图标定制可生效；说明故障并非整组件所有external class失效。 |

结论：当前Web的真实Input宿主未匹配调用页面scoped规则，字号失败成立；本轮未建立SDK内部owner链的完整因果，也未证明textarea/placeholder/非Web全部同错。ClassString已保留类名，不能宣称把数组改拼接、删别名或改类型即修好。B06滚动View替换不能用于真实input。

### 静态疑点（尚未判为Bug）

- `focusInput()`的nextTick执行前若disabled/卸载，或紧接`blurInput()`，可能存在时序边界；需真实Vue调度及实际焦点复现，未复现前不加入修复。
- 动态type、clearable、passwordIcon、disabled与旧blur/confirm组合需要补事件断言；已有防旧blur逻辑不得删除。
- 32px输入宿主在32px含边框field里略越出内容盒，已知Android理由存在。当前Web没有据此确认裁字或交互故障，不以盒模型数字直接重画输入高度。

### 纯视觉选择

整行聚焦令所有图标同时主色、操作缺少hover/按下反馈属于本方案视觉选择，不写成已复现功能错误。默认焦点沿用已确认首件及G0共同状态规则；实色焦点强化是可选视觉方案，不能因对比度目标自动变成默认。占位色与焦点色的可读性缺口见UI规范，G0不能私自改公共色或承诺全量达标。

## 3. 编号修改清单：当前 → 建议目标

以下为用户review后的拟实施清单；“保留并验收”同样给出边界，不重复改已有正确值。

| 编号/性质 | 当前 → 建议目标 | 文件/选择器与行为影响 |
| --- | --- | --- |
| EI01 默认比例 | 32/5/8、1px边框 → 保留；无外部项间距/阴影；单行不擅改Android32输入度量 | 组件`.uni-field-default`/`.uni-easyinput--input`/`.uni-easyinput__input`。基础尺寸不重画，零JS/节点。字体定制增高见EI-C1，不能默许fieldClass任意高度已自动带动内输入。 |
| EI02 文字层次 | 值14主文字、placeholder专用色、disabled专用色 → 保留；textarea仅Web明确20px正文行高，单行保留宿主自然居中 | `.uni-easyinput__field`/`.uni-easyinput__textarea`/placeholder/disabled。不全局锁line-height32；多行行高变化可能改变autoHeight，须实际逐行验证。 |
| EI03 操作比例 | 眼睛24、清除20、命中30、右pad0 → 全部保留；双操作相邻但命中不重叠，值区可收缩 | `.uni-easyinput__icon`/`.uni-easyinput__eye`/`.uni-easyinput--with-actions`。不加图标包装，不靠扩大透明层侵占输入或槽。 |
| EI04 Web输入焦点 | primary-focus的1px焦点边框+全部图标蓝 → 默认保留既有field焦点边框，操作常态仍次级色/用户定制色 | 仅Web，field `:not(.uni-bare):not(.uni-easyinput--disabled):focus-within`；删除“整行聚焦强制全部图标主色”的两组规则。默认不改成实色主色，也不额外叠加一层field轮廓。dark沿用对应primary-focus。 |
| EI05 Web操作反馈 | 无hover/按下，焦点透明蓝向外扩 → hover用`--uni-hover-bg`、按下用`--uni-primary-focus`作轻背景；4px操作背景圆角；focus-visible保留2px `--uni-primary-focus`，仅改内轮廓offset -2 | `.uni-easyinput__icon:hover`、`:active`、`:focus-visible`，仅Web。保留字形与iconClass前景；轮廓与背景不改变几何。不新增JS状态或计时器；无需装饰动画。 |
| EI06 密码/空值/禁用 | 值空或disabled使操作消失、密码复位 → 保留现有条件和事件语义；切换不改变field高度，允许值区按实际操作数量伸缩 | `showClearIcon/showEyeIcon`及watch只验收，不预先改逻辑。不常驻空白按钮，不新增loading/选中状态。 |
| EI07 多行 | 80px输入+上下6、外框94、autoHeight原生负责 → 保留最小几何，EI02行高只作用Web；槽仍顶部对齐 | `.uni-easyinput__textarea`/`.uni-easyinput--textarea`。长文本自然多行与宿主滚动，不把整个组件固定32；不为对齐引入测高/ResizeObserver。 |
| EI08 槽与长内容 | left/right直接插入，输入flex1/min0 → 保留；示例左槽padding改为`0 8px 0 0`、右槽`0 0 0 8px`，避免field边缘8被示例再次累计 | 仅示例`.slot-prefix/.slot-suffix`，保留两侧分隔线。组件不改用户槽DOM，不自行截断任意槽内容；超长槽由提供者排版，输入值仍可水平移动光标。 |
| EI09 bare与暗色 | bare无field边框/背景/聚焦装饰；dark按现有角色 → 保留；新增EI04/05规则须排除bare的field装饰，独立可操作图标仍有键盘焦点 | 不增加私有主题变量、不覆盖用户颜色；light/dark都采实际计算值，G1不足单列。 |
| EI10 公开接口与表单 | FormItem错误/label，EasyInput内部排版 → 保留；无readonly/error新增 | 组件types/props/events/slots/expose不变。联调只检标签/帮助不重复间距，无父表单上下文读取。 |
| EI11 B05功能修复目标 | 声明15px仍14 → 调用者scoped `value-class/input-class`字号、颜色应作用真实输入，并核对全部已声明职责 | 推荐第4节EI-C1先隔离验证、达到门槛后合入；外部类承载职责迁移纳入本次review，不把移走类本身作为核销证据。不能用示例deep/inline/important或删定制示例；本轮未宣称修好。 |
| EI12 回归补齐 | 已有模型/清除测试 → 增加真实调度、真实焦点/宿主样式与动态能力覆盖 | 测试只为公开行为及已证故障；不写“CSS字符串存在即成功”或为单个padding镜像实现的单测。 |

EI04/05使输入焦点和具体操作焦点各自清楚；没有选择态的输入不新增勾选或菜单背景。借鉴的是shadcn的比例、留白和状态秩序，保留uni-ui品牌蓝、uni-icon、密码/清除功能、原生输入及触屏键盘差异，不复制其主题、DOM或尺寸。

**EI-V1可选视觉强化，不是默认G0共同规范：** 用户如选择更强焦点，可另选field实色`--uni-primary-color`边框及2px内轮廓、操作实色主色内轮廓。未选择时执行EI04/05的既有field焦点和primary-focus 2px操作内轮廓；不将实色强化混入B05必要修复。

## 4. B05有条件修复路线与备选

**推荐EI-C1：先在隔离fixture验证，满足下列样式、编辑与事件门槛后才合入。** 本次方案review可一次批准这条有条件路线（包括仅Web+1节点及外部类承载职责迁移），之后在已列范围内验证、达标合入无需再次申请实验许可。若验证不成立或用户明确不同意迁移，采用EI-C0，保留原宿主并明确B05仍未修复；不无限期等待SDK作为默认推进方式。本轮仍只改方案，不开始实验或业务实施。

| 候选 | 具体路径、节点与成本 | 契约影响/取舍 |
| --- | --- | --- |
| EI-C1 Web专用视觉承载层（推荐有条件路线） | 仅Web在原输入位置加1个可伸缩View，真实input/textarea仍唯一编辑器。View承接`value-class/input-class`及字号/颜色/宽高/背景/边框/padding；内输入CSS继承文字、填充可用宽高。focus/name/value/placeholder/selection/IME/键盘/事件仍在真实宿主，不复制到View。非Web不变。 | **显著影响：仅Web+1节点/+1布局层、外部类从输入宿主迁至值区视觉容器，纳入本次方案review。** 不是无损挪class；先隔离证明字体/颜色继承、height/width、padding/border、disabled优先级、焦点与textarea autoHeight全通过。不保证`input:focus`式选择器、宿主专属样式或同一类同时放内外两层的几何等价，需如实记录职责变化。若为维持门槛需要测高/复制computedStyle/监听DOM，停止该候选并回退EI-C0，不默认扩大重构。 |
| EI-C0 保留原宿主（明确备选） | EI-C1验证不成立或用户不同意职责迁移时，保持现有input/textarea及external class位置；组件节点/JS新增0。可保留最小复现供SDK定位，由主调度决定是否提交；本窗口不改SDK、不发送线上消息。 | 全部公开职责不迁移，**B05仍未修复，不核销、不报告定制通过**。不能通过提高SDK最低版本把问题消掉；未来有公开兼容方案再复验。 |
| EI-C2 新上下文错误/readonly能力 | 无现成通路；需新增props/slot/context及相应文档、表单契约。 | **需另行确认，当前不推荐且不实施**。B05和G0不依赖它；不因“统一表单”隐式加入。 |

EI-C1实施前门槛：15/18px与独立不同色、宽高/背景/边框/padding、两类别名及动态class、disabled优先级全部有真实Web样式证据；真实input/textarea编辑、选区/光标、focus方法、清除/密码、原有事件参数/顺序/次数和旧blur保护不回归；textarea定高/autoHeight及placeholder通道独立通过。承载职责迁移须在模板/JSDoc/必要README文字中一致，不能为了命中颜色就声称原API全部职责无变化。`placeholder-class`不迁移到View。textarea不能简单height100%破坏autoHeight；该分支若无法无测量保留，则回退EI-C0，不交付“只修单行、暗改多行”的半兼容方案。不会手写scope属性、`^`、SDK私有owner链或调用非公开宿主协议。原生/真实软键盘等无法在隔离Web覆盖的项目继续标未验，不虚构完成。

## 5. 逐文件新增/修改/删除与成本

| 后续文件 | 建议变更 | JS/CSS必要性与旧行为 |
| --- | --- | --- |
| `uni_modules/uni-easyinput-x/components/uni-easyinput/uni-easyinput.uvue` | 默认视觉子集修改EI02/04/05的局部Web CSS，删除两处focus-within强制图标前景色规则；EI01/03/06/07/09边界保留；B05按获批EI-C1路线达标后合入 | 默认视觉子集模板新增/删除/替换节点0、JS新增0；推荐EI-C1另计每实例最多+1View/一层布局，仅Web，真实输入不替换，无额外输入监听。watch/测量/监听/异步任务目标新增0，不碰已有clear/keyboard定时器；+1节点成本不能称为0或用flatten抹去。 |
| 同目录`types.uts` | 默认视觉不改；EI-C1获批达标后最小更正外部类承载职责文案 | 19props及SDK不变，不加样式参数。 |
| `pages/uni-ui/easyinput/easyinput.uvue` | EI08调整示例槽内距；补可观察的动态type/操作/disabled、长中法文、textarea与外部类场景，延续已有日志结构 | 仅必要示例数据/控制，不靠根卡片/限宽装饰；260px仅保留现有“定制宽度”单个实例，页面仍全宽。不得把B05声明改成14px或移去全局。 |
| `pages/uni-ui/easyinput/easyinput.test.js` | 保留原测试并补EI12的事件/动态断言 | 不删除已提交防旧blur和焦点回归，不用page.data赋值本身代替内部值同步验证。 |
| `tools/uni-easyinput/`（确有必要时新增） | 真实源码处理器/SDK Vue setup回归和隔离Web样式断言入口；只在后续实施创建 | 使用现有工具链，无运行依赖。不把watch替换为空，不按props虚构DOM样式；B05必须实际Web修前失败/修后通过。 |
| `uni_modules/uni-easyinput-x/readme.md` | **默认预计不修改** | 默认视觉/测试/节点/尺寸不影响用法。若选EI-C0且发布时必须提示已证scoped定制限制，只在“自定义样式”补最短必要限制；若选EI-C1须最小写清经批准的职责变化。既有VDOM/important提示不能作为Vapor故障修复方法，不增实现章节。 |
| 本方案、`组件精修/效果对比/EasyInput/` | 实施时更新本方案结论、保存合并PNG | 本轮仅方案，无实现after，故不生成伪造前后图。目录后续只保留最终合并PNG。 |

无组件文件删除，无全局选择器/公共token增删改；不顺手清理相邻组件/示例公共类。静态焦点疑点只有复现后才追加最小JS修复项和失败用例，并先保持本方案可审。

## 6. 验证矩阵与判定

| 场景 | 必须读取/断言 | 通过标准 |
| --- | --- | --- |
| 空/有值/0/null、受控/兼容value、trim | 真实Vue更新后内输入值、绑定值及update/input/change记录 | 显示/同步遵守现有优先级；trim仅Vue负责，无重复事件。 |
| 输入/确认/blur | 组合输入不提前格式化；确认后blur、未变值blur、真实原生detail | 保留现有change去重，confirm字符串与blur原生参数正确；不能仅数总日志行数。 |
| 清除与焦点 | 聚焦清除/未聚焦清除/旧blur晚到/App收键盘再清除、鼠标与Enter/Space | 空值稳定；update/input/clear各一次；旧blur不恢复旧文；焦点/软键盘遵守原逻辑。App必须真机，mock只证明分支。 |
| 密码/动态props | 连续显隐、清空、disabled、type切换、passwordIcon/clearable开关；`focusInput/blurInput`与focus prop | eyes布尔参数及复位次数正确；禁用不能编辑/操作，动态无遗留按钮或漏焦点；疑点需修前失败后通过。 |
| 字号/外部类B05 | 原15px页面scoped规则与宿主匹配关系、真实input computed font；别名、两类同时、动态class；独立蓝色探针 | 15px/蓝色真实生效，field/icon/placeholder职责各自保持。选择EI-C0时此项仍失败并明确留限，不计修复通过。 |
| 文本/几何 | 默认320宽与260定制、窄屏可用宽、双图标、长中文/法文、15/18px字、浏览器放大、光标到首尾 | 默认32/5/8、30操作及24眼睛稳定；文字不盖按钮、不截光标。不能用真实input之外的Text截图冒充。 |
| textarea | 80px起步、换行/长文/autoHeight false/true、maxlength、confirmType、左右槽 | 可输入/选区/滚动和自然增高；不出现32锁高，不因CSS继承循环增高。EI-C1须单独全覆盖。 |
| 状态/主题/定制 | default/hover/active/keyboard focus/disabled/bare；两主题；用户图标颜色和边框 | 焦点不改几何，bare无field装饰；局部前景定制不被整行聚焦覆盖，禁用优先级有清楚定义。G1色差缺口保留。 |
| Forms联调 | 默认toast、undertext、description、长label、left/right槽 | 仅FormItem显示错误/帮助，label-field只一处间距，无自动错误边框联动或重复文案。只读联调，跨组修改由主调度安排。 |
| 平台/输入设备 | Web鼠标/Tab/Enter/Space、移动触摸；Android/iOS/Harmony、微信/支付宝；软键盘/IME/选择复制 | 条件编译非Web保持、最低SDK不变。原生/系统主题未接入即标未验；静态编译不等于触屏或IME通过。 |

验证层次：真实源码预处理与SDK Vue调度覆盖逻辑；官方Web构建+CUA读取实际宿主覆盖几何/样式和用户交互；原生/小程序另验。保留原测试，新增测试应能检出旧实现的具体故障，不将handler空替身或CSS关键字命中作为结果。

## 7. 实施顺序、截图与验收

1. 用户review EI01–EI12，推荐一次批准第4节EI-C1“隔离验证→达标合入”的有条件路线及已列职责迁移，不重复申请实验许可；用户不同意迁移时可明确选EI-C0。EI-V1实色焦点仅为可选强化，默认沿用已确认焦点语言。当前授权仍仅为方案。
2. 固定获批基线，保存B05修前实际Web失败和既有事件回归；先在隔离fixture验证EI-C1样式、编辑及事件门槛，达标后才写回组件。验证不成立回退EI-C0并保留B05未修状态，不靠调整示例掩盖。
3. 实施G0局部CSS/示例槽留白；核对默认视觉子集0节点/0JS、EI-C1仅Web+1节点/无新增测量监听及输入兼容，再与Forms方案核对职责。Forms标签间距无先后硬依赖；B05不依赖B06或NumberBox同时采用同一结构。
4. 完成自动回归及Web交互/几何后采图，原生未验单列。主调度统一review后用户自行提交。

后续截图固定左“原版”/右“精修”，同数据、主题、视口、输入值、焦点和滚动位置；实际运行、图内中文注明环境/状态。建议四张合并PNG：①1024×800单行空/有值/双操作/槽与B05定制；②1024×800焦点/hover/disabled/bare、明暗分组；③390×844长文/窄屏/密码键盘操作区；④390×600 textarea定高/autoHeight和FormItem帮助/错误联调。每组明暗同条件，过长内容分裁片拼成一张，不以缩图掩盖裁字。暗色若仅隔离编译规则预览，图内明确标注，不声称系统主题/原生已验。

验收：推荐G0项实际观感精细、状态与尺寸稳定；公开API/事件/原生输入行为不变；B05若修复有真实修前失败修后通过及全部外部类职责证据，若留限则台账不核销；全局CSS0改动。只保留`组件精修/效果对比/EasyInput/*.png`最终合并图，临时单图/测量JSON核查后删除，不新增截图README或重复报告。

## 8. 本轮状态 / 待选择

- 已做：核对68ca5b0源码/JSDoc/README/示例/测试及两处台账；官方Web Vapor构建成功；CUA真实复现B05；完成逐项方案，未写组件源码。独立测试标签已关闭、viewport已恢复，本窗口50371临时服务已停止。
- 已知未验：light实测、系统主题切换、App/小程序/真实软键盘/IME；EI-C1尚未实验，不能称其兼容通过；本轮没有实现after或新合并图。
- 用户review选择：EI04/05默认沿用既有field焦点及primary-focus 2px操作内轮廓，实色EI-V1单列可选；EI08示例槽留白；B05推荐一次批准EI-C1隔离验证、达标合入及已列职责迁移，不重复申请实验许可。验证不成立或用户不同意迁移时选EI-C0，B05仍未修。EI-C2错误/readonly扩展不进入推荐G0。
- 需其他组契约：Forms保持既有错误/帮助/label职责，不增加EasyInput槽参数，不重复内外留白；无需等待其他组件源码变更即可评审本方案。
- 主调度文档复审收敛：默认焦点与已确认首件/G0共同状态一致；C1改为推荐有条件修复、C0为明确备选。本次仅更新方案，未扩大实验或修改业务。

## 9. 2026-12-15 阶段3实施进度（基线3fb5465）

- 正式授权与隔离：源快照与NumberBox共享`/private/tmp/input-number-refinement-3fb5465-20261215/source-3fb5465.tar`；生产EasyInput尚未写，先在candidate验证EI-C1。Web最多+1值区View、原生input/textarea完整绑定保留，非Web原模板不变；script setup尚与3fb5465逐字一致。
- 首轮实际Web：15px主色已传到真实input/textarea；180×40边框2+padding4×6输入区内部编辑器164×28、18px主色；普通field32、定高textarea80/field94不变；禁用15px仍disabled-text、placeholder-class的原生通道仍为15px红色；两独立操作/left-right槽/bare保留。默认autoHeight短文80、12行260、再缩回80已实际验证。
- 专门发现并处理的C1门槛：autoHeight与显式值区height/边框/padding组合时，第一版外观层被调用页height压在80、真实textarea260导致外溢，未合入该失败版。候选已改为autoHeight状态组合类独立拥有自动高度（CSS height:auto优先），由原生textarea自然撑开，不新增测高/样式复制/观察器。继续复验组合及动态autoHeight、事件/焦点/密码，全部成立才合入；保留C0失败退路。

### 9.1 EI-C1达标合入与正式源码复验

- 最小CSS分支已通过：autoHeight+180px宽/18px/边框2/padding4×6的组合，12行真实textarea260、值区272、field286，无外溢；缩回短文时textarea80/值区92；关闭autoHeight恢复固定值区80、内容编辑区68。真实键入长中文/法文后，在宽974与宽164之间动态切换，textarea140→880、值区892，原生autoHeight自行重排，未新增测高/样式复制/观察器。autoHeight开启时自动高度优先，符合其内容驱动职责，不把外部height改造成固定裁切。
- input-class兼容别名与value-class同时传入，均在唯一值区承载View合并，180×40/18px及主色实际生效；placeholder-class仍走原生通道、15px红色不变。320px文档宽320，普通field32、眼睛字形24/命中30、禁用15px使用disabled-text，默认多行80/field94保持。
- 实际Web前后完整事件字符串相同：中文文本编辑/选区0–4、blur/change、未聚焦清除并回焦、眼睛click/Enter及密码清除均不新增提交；公开focusInput实际使原生input获焦，动态text↔textarea保持绑定与原有操作条件。普通文本填充不声称真实IME组合输入通过。
- 已在全部Web门槛和六平台静态检查成立后合入组件：仅Web+1值区View、非Web原input/textarea保留；运行script setup与3fb5465逐字一致，JS/监听/测量/定时器新增0。G0仅Web多行20px行高、去整行焦点强制图标蓝、独立hover/pressed与primary-focus 2px内轮廓，眼睛/清除尺寸不变；示例槽留白按既定分工调整，不替用户slot包新层。
- 必要文档只改types.uts外部类职责注释与README自定义样式原句：Web值区外观区域、其他平台原宿主，避免限定input标签/宿主伪类；auto-height由内容决定。新增人工测试注意只列需实机项目，不把批次/像素/内部测量过程写入README。
- 新增真实源码官方预处理+SDK Vue调度保护测试12/12；与NumberBox10项共22/22通过，覆盖零/null、原生参数、清空旧blur保护、confirm去重、密码复位、动态props、方法/键盘高度事件。B05失败→通过另由真实Web字号/颜色/矩形证明，不以Node逻辑通过冒充样式修复。继续正式源码隔离构建/合并图收尾。

### 用户暂停恢复点（2026-12-15）

- 用户为更新软件明确要求暂停，已立即停止实施/测试/复审；未提交/推送。现有EI-C1生产源码、types职责注释、README最小更正、槽示例留白、人工测试注意及12项回归均保留，不继续生产修改。
- 已做：候选Web几何/文字/placeholder/禁用/别名、真实输入选区/清除/密码/焦点及autoHeight组合/动态宽度门槛验证后合入；12/12源码回归、两组件共22/22通过；正式源码与完整示例六平台静态检查通过，最终before/candidate官方Web均构建成功并已发布本机隔离主题副本。
- 未完：最后一次正式源码构建后尚未重新打开浏览器完成最终复核；EasyInput亮暗/窄屏/多行最终合并PNG尚未生成，现有临时截图不作为最终交付。未完成的收尾与候选证据仍标未验，不因暂停强行算完成。真实IME/原生/系统主题与性能未验。
- 恢复资料：`/private/tmp/input-number-refinement-3fb5465-20261215/`保存原版源码tar、before/candidate工程、最终build.log、publish.py、check-final.cjs与临时截图；candidate已接入两组件正式归属文件，其他组件仍为3fb5465，避免混入并发代码。继续时先读取当前工作区/本节，再补真实最终对照与清理。
- 清理：本窗口IAB标签11已关闭，viewport已恢复，本机65405服务（session11575）已停止；未动其他窗口标签/服务。只等待用户稍后明确继续，不再实施或测试。

### 9.2 恢复后正式构建与最终合并图（2026-12-15）

- 已从暂停点继续，核对candidate接入的是当前正式归属源码，没有回写旧版。最终官方Web Vapor 5.42构建成功；12项真实源码/SDK Vue调度回归通过，与NumberBox修复后15项共27/27；两组件及完整示例4文件×6平台静态预处理、script/template和App CSS解析通过。原生/小程序输入模板与运行script同3fb5465，EasyInput运行script仍逐字未变。
- 正式Web复核：32px field/眼睛24px字形与30px操作区保留；15px主色、18px/180×40含边框2和padding4×6值区、input-class与value-class合并、placeholder15px/语义红和disabled前景均生效。真实input/textarea每例唯一；输入选区、清除回焦、密码显隐及事件与before一致。autoHeight外部height不固定裁剪：12行textarea260、值区272，缩回短文80/92，关闭autoHeight恢复固定值区80与编辑区68；前述动态宽度重排不依赖新增测量/观察器。
- 隔离预览字体问题如实收敛：before/candidate源码均已使用icons组件`../../static/uniicons.woff2`（App为ttf），字体与当前`uni_modules/uni-icons-x/static/`逐字一致；本次仍按要求从当前模块重新复制TTF/WOFF2到两份fixture，核对构建woff2与当前源文件一致。真正缺口是发布到`before-light/`等子路径时未重写CSS无引号`url(/assets/...)`，导致字体404；仅修隔离发布脚本路径，不改SDK/生产组件/字体。完整root项目不受此路径问题影响，旧缺字图不作为原组件设计证据。
- 修正资源后，01–04共4张EasyInput合并图全部重新采集before/after、两主题与宽窄屏，已逐张核对眼睛和清除真实可见；未沿用缺字旧图。固定左3fb5465/右当前源码、同数据/状态/视口，截图包含单行/空值/禁用/密码/定制、定高多行、autoHeight12行、外部边框padding、插槽与bare。暗色通过隔离产物激活既有规则，非系统主题或原生验收。
- 最终合并PNG：`效果对比/EasyInput/01-3fb5465-单行与定制-宽屏亮暗.png`（1024×800）、`02-3fb5465-单行与定制-窄屏亮暗.png`（390×844）、`03-3fb5465-多行与插槽-亮暗.png`（1024×1200）、`04-3fb5465-多行定制-窄屏亮暗.png`（390×1280）；多行图裁取同一页面坐标段，无UI重绘或颜色伪造。NumberBox纯CSS图形不受影响，已独立复查其2张图。
- 收敛主调度增量review：删除Web分支内永不成立的App hold-keyboard三行，非Web原绑定保留；官方预处理验证Web输出与删前一致，现有截图对应相同运行产物。README只将已误导的“聚焦全部图标变色”更正为Web输入边框及独立图标hover/按下/键盘焦点反馈，未扩写实现账或测试过程。
- 实际文件：`uni_modules/uni-easyinput-x/components/uni-easyinput/uni-easyinput.uvue`、同目录`types.uts`职责注释、模块`readme.md`最小职责/反馈句、模块`人工测试注意.md`、`pages/uni-ui/easyinput/easyinput.uvue`槽留白、`tools/uni-easyinput/tests/state.test.cjs`、本方案与4张合并PNG。无新公开API/错误/readonly能力，无全局CSS/依赖/最低SDK变化。
- 成本与边界：每例Web+1真实布局View承担外部类外观，编辑器仍原生；非Web无新增宿主。CSS负责继承与自然高度，运行JS/测量/RO/异步/定时器增量0；新增节点有布局/内存成本，不称零成本。Web value/input-class职责迁移与auto-height内容决定高度的必要说明已保留，不能用“名字不变”掩盖。
- 本组已稳定可供只读交叉review。自己的IAB标签关闭、viewport恢复、49998临时服务停止；临时单图与测量JSON合成核查后已清理，before/candidate源码及构建日志保留。未提交/推送。真实IME、软键盘、原生/小程序、系统主题切换和原生性能仍未验，不以静态检查/文本填充替代。
