# Forms / FormItem 第二批精修完整方案

> **最新批次已冻结：基线7f01007的H05与常用API示例完成，新增20项测试、Forms合计32项通过，原225保护保留；交付与只读ExpandableText复审见第19.3–20节。** 下方3fb5465阶段为既有记录，不作为本批before。

> **当前阶段：2026-12-15已恢复并完成阶段3收尾，6张最终合并图及临时材料清理完成；DataCheckbox、EasyInput/NumberBox只读交叉复核完成。NumberBox已证编辑竞态由对方修复后，本窗口针对当前正式源码SHA追加只读复验通过（第16.1节），未写对方代码。** 当前源码基线`3fb5465`，实际仓库`uni-ui-x-release`。用户/主调度第16节授权FI局部视觉与布局bug、优先CSS控件列A、保留content-class宿主；A1不满足门槛才A2，最多+2层。FM02仅独立可测/成本候选，不改空label-width默认。下方68ca5b0方案与待选记录作为历史，不再据此重复询问整体实施许可。G0全局CSS新增0/修改0/删除0，G1/E1/A1未批准。不创建窗口/子代理，不暂存、提交或推送。

依据：当前AGENTS.md；[UI规范](UI设计规范-review.md)第2.1/11/19.1/20/22节；[总入口](组件精修方案-review.md)第14/15节。参考用户指定的[shadcn Combobox](https://ui.shadcn.com/docs/components/radix/combobox)的留白、文字层次与稳定状态方法，不移植其主题、DOM、代码、像素或额外功能。保留uni-ui品牌蓝、现有图标与跨端职责。已确认ComboBox/日历/DataPicker是完成度参照，Forms不套菜单外壳。

## 1. 结论、分类与边界

- **实测布局问题**：无显式宽度的超长左标签可以把控件列压到0；自然标签的undertext错误文字与控件起线不同；toast错误框令控件横移、变窄并增加项间高度；无标签也无说明时值区仍有8px左缩进。
- **视觉选择**：左标签目前继承字号，Web实测16px，与top的14/20px不一致；top/left、border/非border使用不同间距。建议明确14/20px标签、12/18px辅助信息、4px标签与控件间距、16px控件组盒外间距。DataCheckbox末行内部8px另计，可见选项净距可能为24px，不能把原生24px标记当作任意组盒高。
- **需review的布局语义变化**：`label-width=""`当前承诺“不设固定宽度”，并非整组自动宽。默认自动对齐应独立确认，不能写成纯CSS修复，也不能用示例统一写80px冒充完成。FM02列出候选及成本，显式宽度、位置、对齐始终保留。
- **自动列成本单独显著评审**：FM02的100个required项同时dirty时最多新增**300个临时测量节点**，还有异步读矩形/聚合/取消成本。当前建议先独立fixture验证可测性与10/50/100项性能，再决定采用；不能默认当普通G0 CSS收尾，也不为修错误起线强制启用FM02。
- **错误对齐优先轻路径（DC03-A）**：新增有职责的控件列，组织“原body（只含slot+content-class）+错误Text”，标签/箭头锚定首行32px区域，不随“控件+错误”总高居中。删除旧错误row/main/spacer，不异步量宽。至少+1外层View；严格保持任意显式控件高度时可能还需+1首行对齐层，节点账按两种结构分列。代价是旧整列居中改首行锚定、24/26px控件外围行高改变。**错误直接塞原body的方案排除**，不能扩大content-class职责。完整保留旧居中时才推荐DC03-B按需本行测量，FM02仍独立。
- **独立旧债**：旧validate.js默认中文、兼容方法/参数示例覆盖、完整原生/小程序校验验收，不随视觉精修重写或打包替换校验器。

编号`FMxx`属于uni-forms，`FIxx`属于uni-forms-item，`VXxx`为验证，`DCxx`为需要review的选择。“已复现”仅指第3节实际Web；静态疑点、建议、未验分别标明。

跨组职责：FormItem拥有标签、description、errorMessage和校验展示；标签至控件的外间距归FormItem，field内留白/图标操作区归EasyInput等控件。EasyInput没有readonly/errorMessage/error-state/prefixIcon/suffixIcon属性，前后内容是left/right插槽；不自动读取FormItem错误。FormItem default slot无错误参数，不增加两份错误文字。任何新context/slot/API错误联动单列DC04，不混入G0推荐。

## 2. 两个公开组件的源码事实与保护契约

### 2.1 uni-forms

源码：[uni-forms.uvue](../uni_modules/uni-forms-x/components/uni-forms/uni-forms.uvue)。模板仅1个根View+default slot，无样式块、externalClasses或可操作图形。它负责组织表单及继承配置，不是field，不添加32px高度、背景、圆角、hover或焦点环。

| 公开项 | 68ca5b0事实 / 本案约束 |
| --- | --- |
| 模型props | `value=null`、`modelValue=null`、`model=null`；当前取值优先级model→modelValue→value→内部兜底。废弃兼容项也保留，不调整优先级。 |
| 校验props | `rules=()=>({})`、`schema=null`、`errShowType='toast'`、`validateTrigger='submit'`。保留legacy rules与实验Standard Schema的组合、触发与异步结果语义。 |
| 布局props | `labelPosition='left'`、`labelWidth=''`、`labelAlign='left'`、`border=false`。不因屏宽暗改位置/宽度；border仍由Forms统一设置，FormItem没有border prop。 |
| events | `update:modelValue`、`validate`、兼容`submit`；保留参数及次数，布局更新不得发这些事件。 |
| methods | `setRules/setValue/validate/validateField/clearValidate/resetFields/reset/submit`共8项；保留Promise/callback、字段集合/keepItem等现有参数与返回。 |
| slots / 定制 | default slot无参数；class/style由当前根节点承接，无公开externalClass，不新增布局样式API。 |

`registerField/unregisterField`（754/773行）、`formContext`（795行起）、`provide`（814行）管理字段与校验；`getLabelWidth/Position/Align`只是读取props。**没有共享标签宽聚合或尺寸监听。** 字段注册会影响校验代次和初始值快照，不能为重测标签重新注册字段；模型deep watch也不应变成标签重测入口。

### 2.2 uni-forms-item

源码：[uni-forms-item.uvue](../uni_modules/uni-forms-x/components/uni-forms-item/uni-forms-item.uvue)。top与left有各自条件根，均承接`$attrs`；显式切位置可能替换slot宿主，本案不增加自动断点切换。

| 公开项 | 68ca5b0事实 / 本案约束 |
| --- | --- |
| 字段/内容props | `name=''`、`rules=null`、`required=false`、`label=''`、`description=''`、`showArrow=false`。required只画星号，规则必填由rules控制；description是标签下说明，不迁成placeholder或另一份校验错误。 |
| 布局props | `labelWidth=''`、`labelAlign=''`、`labelPosition=''`按项非空→Forms→兜底继承。number/数字字符串转px，其他CSS长度字符串传递，`0`保留，`auto`也接受。 |
| 校验props | `validateTrigger`不设置则继承；`errorMessage=''`字符串覆盖文字、`false`隐藏文字；隐藏文字不等于取消校验/错误状态。 |
| 7个externalClasses | `label-class`标签Text；`description-class`说明Text；`required-class`星号Text；`content-class`仅left控件列；`arrow-class`现有箭头图形；`error-message-class`错误Text；`error-class`仅toast失败时整项框。保留名称、落点和职责，不重复套父子、不迁到子控件。 |
| slots | default与label均无参数；label slot替代内置label与星号。不克隆slot，不增加default的error参数。 |
| methods / events | 暴露`setRules/setValue/onFieldChange/onFieldBlur/validate/clearValidate`共6项，无自身公开emits。不增加点击行、自动聚焦或输入事件。 |

关键处理器/结构：

- `message`合并显式覆盖/隐藏与localErrorMessage；`errorStateClass`（538行）仅在**toast+校验失败**画整项框。undertext文字、modal弹窗职责保持，默认toast不改。
- `toWidth/labelWidthValue/labelBlockStyle`（558–610行）决定宽度；`labelFillClass`在宽度非空时填满列。`leftErrorIndentClass`（623行）只有无标签/显式宽度时加8px，错误spacer也只在显式宽度时出现。
- left的description在标签列，整列与控件垂直居中；top的default slot直接在根下，没有content-class承载层。showArrow仅left，8px边框旋转图形、16×16占位、左距8px，**不是独立按钮**。
- 当前没有标签测量、RO或轮询。现有watch管理字段/模型/规则/校验，不顺手改注册、失焦、重置和校验并发。

最低SDK不变：Web/微信5.07、支付宝5.31；App Vapor Android5.21、iOS5.11、Harmony5.07。静态或Web结果不能代替这些环境运行。

## 3. before实际Web证据（不是修复后验收）

隔离目录`/private/tmp/forms-plan-68ca5b0`；生产Forms模块逐文件原样复制，用本机官方5.42 Web Vapor构建成功，未修改SDK。页面放真实uni-forms/item、32px原生input及切换/validate按钮；没有inline/deep/important或统一label-width来修默认布局。页边距16px。CUA独立IAB操作，通过真实`form.validate()`触发错误，再读取真实节点矩形与计算样式，没有置空watch或按props推算DOM。

| 场景 / viewport宽 | 当前实际结果 | 分类 / 对应建议 |
| --- | --- | --- |
| 自然标签 / 375px | 必填“姓名”列41.64、值区x65.64；“公司名称”列64、值区x88；法文`Identification professionnelle`列204.17、值区x228.17。left实算字号16px。 | 不同自然宽是当前行为，整组自动对齐属DC01；字号统一属FI01视觉选择。 |
| 超长30字中文 / 320px | 标签列480px、值区宽0、x504；文档scrollWidth仍320，值区被挤出，而非全页横向滚动。 | **已复现**，FI02防挤压与多行。 |
| 无标签、无说明 / 375px | 值区x24，根x16，仍有8px margin-left。 | **已复现默认几何**，FI03移除不存在标签的间隙。 |
| 自然标签+undertext / 320px | 姓名值区x65.64/错误x16；公司值区x88/错误x16。 | **已复现**，FI04使错误跟对应值区起线。 |
| toast真实校验前后 / 375px | 姓名值区x65.64→74.64、宽293.36→275.36；公司x88→97、宽271→253；根高48→54，另上下margin各6。 | **已复现**，FI05取消状态新增的框/内外距占位。 |
| Forms显式80、单项120 / 320px | 前两列80、值区x104；法文单项120、值区x144，标签增高至36。 | **现有能力有效**；保护显式宽度/继承/换行。 |
| top / 320px | 标签14/20，基础根高66；源码label上下距8/6、top自身padding0。 | 视觉选择FI01/FI03，不报交互故障。 |

此次页面console检查无error/warn，不代表完整示例和所有首次加载已验；临时HTTP日志另有favicon.ico请求404，与组件构建/布局无关。未测试实际App/MP、系统暗色、字体缩放或复杂slot。当前没有after，因此没有生成伪造前后图。独立IAB已恢复viewport并关闭，自己的临时HTTP服务已停止，不动其他窗口服务。

旧台账核对：`bug.md`117/247行和根目录`剩余问题-review.md`H05的旧私有颜色变量问题已由当前源码替换，不重复计划。validate.js活动链路仍有中文默认文案，locale.ts存在不能证明全链路国际化。现有forms.test.js和allform.style.test.js没有覆盖上述标签/错误几何。

## 4. uni-forms逐项修改清单

| 编号 / 性质 | 当前 → 建议目标 | JS / CSS / 行为影响 |
| --- | --- | --- |
| FM01 / 保持职责 | 根View+slot → 相同结构；仅FM02需要时增加根ref。 | 不加卡片、padding、字段高度或交互状态。常态节点+0，容器CSS新增0。 |
| FM02 / **DC01待review** | 空labelWidth各项自然宽 → 最近Forms内无指定宽度的标准left标签共享自动列，40%cap；显式auto独立自然列、显式长度不参与。 | 先独立fixture可测/性能验证，再决定采用；100项最多300临时节点，非普通CSS收尾。需有限测量、缓存与私有布局协议，改变空宽默认语义，最小同步JSDoc/README。与FI04独立，不确认则不实施、不声称自动对齐。 |
| FM03 / 校验隔离 | 只有原校验context → **仅FM02获采用时**新增独立布局注册，与校验注册/代次分开。 | 私有layout context按实例身份，不用name去重，无name项也可参与。现有UNI_FORM_CONTEXT/方法签名不改，不为布局调用registerField；FI04-A不需要这个context。 |
| FM04 / 更新 | 没有标签尺寸监听 → **仅FM02需要时**对必要文字/宽度变化有限调度，多表单/嵌套按最近Form隔离。 | Web一个RO实例；App/MP公开异步尺寸API+实证生命周期，最低SDK保持。通知边界列门槛，不用轮询；FI04-A不增加监听，B仅本行必要测量。 |
| FM05 / 校验保护 | toast/undertext/modal、bind/blur/submit、legacy/schema、callback/Promise → 全保留。 | 不改校验器；布局不额外触发model/validate/submit，也不吞异步结果。旧API示例欠账不扩成校验器重构。 |
| FM06 / 各状态职责 | 容器不绘制明暗/hover/focus/disabled UI → 保持。 | 不自动left→top、不增加form disabled/error/loading props，不推断子控件状态或新增滚动到错误能力。以容器真实宽度处理窄屏，不用window宽假定。 |

## 5. uni-forms-item逐项修改清单

### 5.1 默认视觉与布局故障分列

| 编号 / 性质 | 当前选择器 / 当前 → 目标 | 必要性与边界 |
| --- | --- | --- |
| FI01 / 视觉 | `__label-text/__required/__top-font`：left继承（Web16），top14/20 → 内置标签/星号统一14/20、400，required右距4保留。 | label用uni-text，星号用uni-system-red。外部字体类仍可覆盖，不用inline锁死字体。不强改slot子Text。 |
| FI02 / 防挤压 | `__label-block`自然宽无限 → 未指定长度的left列最大占有效横排空间40%、min-width0、可多行；内置Text不省略。 | 无FM02也可独立CSS cap自然列；FM02时按实测计算。显式80/120/0/%/rpx不被cap覆写；显式auto保留自然列但也防挤压（DC01说明）。连续Latin优先用最低SDK支持的word-break:break-all，实施时核对可读性/解析，不依赖Web独有overflow-wrap。垂直对齐由DC03独立选择：A首行锚定，B完整保留旧整列居中。 |
| FI03 / 已复现+视觉 | `__body margin-left8` → 有标签块4、无标签块0；A将这段默认间隙放外层控件列，原body默认左距0，避免双加；B仍由body承接。top最后标签信息到field6→4；description2/-2 → label后4、到field4。 | 只改外围间隙，控件内部8px留白不动。内置top用条件样式消除重复margin；仅top自定义label slot新增1个分组View承接多根标签slot间距。top default仍直接在根，content-class不扩top/错误。 |
| FI04 / 已复现、DC03待选 | `__error-row/__error-main`自然标签错误flush左 → 所有left错误与值区同起线、距field底4、12/18、完整换行。 | **优先验证A：外层控件列包住原body与错误Text**，首行32px锚定，删除旧row/main/标签spacer/箭头spacer，不测错误宽。原body只含slot+content-class，不直塞错误。完整旧居中才选B保留独立错误行并按需测本行；两路均不依赖FM02，无空错误行，top仍margin-top4。 |
| FI05 / 已复现+视觉 | `--error`新增margin6、padding10×8、border1、radius8与fill → 常态预留1px透明边框，错误只换边框色；margin0、状态前后padding不变、radius用uni-field-border-radius（5）。 | root上下padding8→7，加上下1px边框，保持32px控件对应48px项高；左右padding0，默认增加左右各1px框内缩。去错误新增底色/阴影，保留toast整项红框与error-class落点，不染子控件边框。 |
| FI06 / 视觉 | `--top padding0`、`--border padding10`、top独立0.5px线+margin10 → top/left共用7+1上下空间；border底线1px，top复用根底边并删除旧line View。 | 无附文/错误、单行label、32pxfield：left48、top72（20+4+32+16），相邻控件组盒外间距16。DC03-A首行最小32；单个原生24px控件/26px步进器自身不增高，但外围left至少48，B对应left40/42，top64/66。DataCheckbox按实际组高另算，内部末行8px可使可见净距累计24px，不普遍减8补偿。内容自然增高，不硬锁root高。 |
| FI07 / 视觉 | `__description/__error-message`12/18 → 保留，消除top负margin。 | 描述secondary、错误system-red；说明仍在标签下，不迁值区。长帮助/错误完整展示，不ellipsis/不重复同条错误。G0保留现有red，不用私有色补G1，不声称对比度缺口已解决。 |
| FI08 / 视觉保护 | `__arrow`8px边框图形、16px占位、左距8 → 尺寸/结构保留，颜色text→secondary。 | 向右提示与field下拉箭头不同；不改30px按钮，不加事件/cursor/tabindex。保留arrow-class的border/transform协议，不迁到字体Text或新增依赖。 |
| FI09 / 明暗、状态 | 局部明暗色 → 仅现有uni-spec角色和对应fallback：uni-text/secondary-text/system-red/separator/field-border-radius。 | 根透明、无阴影；不给整项加hover/pressed/focus，焦点/禁用由slot控件负责，不整体opacity遮错误。蓝色由子控件焦点/选中表达，不在label加蓝装饰。 |

FI05选择常驻透明边框以避免叠层节点、outline/阴影兼容风险；代价是常态左右各1px内缩，必须在图中review。border=true时仅让常驻bottom边色为separator，错误时红框优先。不用负margin或改子控件宽度补偿。取消toast框会改变error-class职责，不默认实施，另列DC02。

描述/顶部间距的准确组织：有内置label时label本身上距0；有description则label下距0、description上4/下4；无description则label下4；description-only上0/下4。top label slot分组遵循同样下距，内容不克隆、不强制排版其内部。default多根slot不应用笼统row-gap，避免无意改变控件内部组织。

### 5.2 交互与公开定制

| 编号 | 当前 → 建议目标 / 必须保护 |
| --- | --- |
| FI10 | 项→Forms的position/width/align继承保留，显式left/top/center/right/0/单位字符串优先，动态props走真实Vue调度。right/center在实际列中对齐。窄屏不暗改显式位置。 |
| FI11 | label slot仍替代内置label/星号；default无参数；class/style仍根。不克隆/禁用/抢焦点，content-class仍仅left的原body且只作用控件，错误Text必须在body外；不迁移/重复该类。A需验证新父列对显式height/overflow/背景与默认多根slot布局的影响；不能为省节点牺牲职责。七类用强样式实测，不因B06修过就假设同根因。 |
| FI12 | toast框validateState条件、error-class职责、errorMessage字符串/false、modal/undertext保持；不为pending造spinner/loading。Tab次序来自slot控件，不加整项tabstop，不拦Enter/Space/方向键，不吃触摸/input事件。 |
| FI13 | label/description/装饰箭头不是按钮；不凭子树推断disabled，不增加readonly/disabled props。错误ARIA关联/自动focus需字段定位契约，单列DC04，推荐本批不做。 |

## 6. 自动列与自然错误对齐的可审候选

### 6.1 FM02算法与语义（DC01）

1. 参与者是最近Forms内、有效position为left、item/form未指定宽度、非label slot的标准标签项；无name也可参加，布局按实例身份。显式top、显式长度、显式auto、独立FormItem、任意label slot不加入共享列。纯空项无标签列。description-only可使用已有共享列，但不以长说明拉宽整组；全组只有description-only时按各行自然列+cap处理。
2. 令N为内置label自然宽+星号实际宽+4px间隙的最大值，R_i为本行真实横排内容宽；共享`C=min(ceil(N), floor(0.4×min(R_i)))`，下限0，与自然列CSS的max-width:40%一致。值区至少得到约`0.6×R_i-4-箭头占位（有则24）`；较窄子区域共同约束cap，显式行不参与N/R，不污染他项。不能按window或字符串长度推测几何。
3. 首次可读现有自然标签；C应用后不能再把列宽当自然宽。dirty内置label候选使用临时非交互测量组：1个absolute/opacity0/nowrap/row View+label Text，required再1个星号Text；Text不收缩，分别读真矩形。沿用原文字类/父主题，测量组不复制slot、不画第二份可见背景。外部class含字号/宽度/边框时须实际验证，不声称任意布局样式完全透明，不用SDK私有scope协议补。
4. 一批dirty项nextTick后读，一次发布C；隐藏/无尺寸不提交0，保留自然cap，显示后有限重测。每Form持有布局代次，标签/宽度/位置/slot变化、删除、卸载使旧结果失效。布局代次不使用validationSequence。
5. 首帧先有cap的自然列，获得C后一次对齐；不隐藏控件、不重挂slot、不用长动画掩盖位移。若首帧横移/开销不可接受须回到DC01调整。这是**候选，尚未实现或运行**，40%不是新token/公开参数，也不是照抄外部尺寸。

### 6.2 调度、节点和性能成本

| 触发 | 建议工作量 / 边界 |
| --- | --- |
| mount/插入/删除 | 只测新增dirty文字，复用其他自然宽缓存；删除最大项允许收回，必要O(N)重算。每批一次读阶段+一次写阶段，不逐项交替读写。 |
| label/required/label-class/required-class/有效width或position/slot身份变化 | 只失效对应项；退出聚合立即撤销旧贡献。description改字只改变本行高度，不重测全部标签。 |
| Web容器变化 | 一个RO实例观察Form与参与行，缓存真实宽度；宽变仅重算cap，字体变才使自然宽失效。自身C引起同宽回调立即返回，卸载disconnect。 |
| 字体/语言/隐藏恢复 | label变化正常触发；Web必要时字体加载完成批量重测一次、监听可清理。原生系统字号/外部样式/祖先布局变化通知仍需验证，不用常驻查询。 |
| input/model deep watch/焦点/校验结果 | **不重测整组标签**，不借模型watch调布局。DC03-A没有错误spacer/测量；只有B才用缓存或首次需要时读本行。 |
| null/reject/晚返回/卸载 | 旧代次安全丢弃；仅未布局项有限重试，无setInterval/逐帧循环/长重试链。隐藏恢复通知须实际核实。 |

稳定后测量节点0。dirty标准项临时+2、required项+3，N个required同时dirty最多+3N，100项即300临时节点，**flatten不是零成本**。每dirty项读label/required及必要行宽，必须记录次数/耗时。App flatten Text无有效矩形时可试非flatten临时Text，仍须记成本、不改正常展示的拍平规则、不提高SDK。

### 6.3 FI04 / DC03：先验证CSS列布局，保留旧居中才测量

**源码核对**：left的body在62–64行，只有default slot与content-class；错误Text在77–79行，由独立error-row/main包裹，另有可选标签spacer与箭头spacer。原row为align-items:center，错误在row外，因此不参与旧居中。仅将错误塞body会扩大content-class对背景、固定高度、overflow与布局的作用范围，**该直塞方案排除，不作为可实施候选**。

**A：CSS控件列，优先验证，待用户选择垂直对齐变化。** 复用原根/row/标签/箭头，row改align-items:flex-start；在原body位置增加一个flex:1/min-width:0的纵向控件列，承接原有标签field间隙。原body仍只有default slot并保留唯一content-class，错误Text是它的兄弟，保留error-message-class与条件message。删除独立error-row/error-main及两种spacer，错误与控件自然共列，无读矩形、布局watch、RO、代次或异步取消。FM02不开启也成立。

首行参考区域为32px（使用现有uni-field-min-height，非公开新参数）：内置14/20标签第一行按顶部6px锚定，description继续向下展开；16px箭头顶部8px。控件首行32px区域内，24px控件上下各4、26px各3，32px控件不额外加空白；多行/高控件允许区域自然增高，标签和箭头仍按其顶部首行锚定，**不随整个控件高或错误高重新居中**。自定义label slot不假设20px字体/任意多根高度，不克隆；需在fixture验证其首行锚定方式与长slot/description，不能给未知交互slot硬编码文本基线。

| A的布局结构备选 | 成本 / 验收门槛 |
| --- | --- |
| A1最少骨架：新控件列 → 原body（slot+content-class）、错误Text | 无错误+1布局View。标准控件可由body默认min-height32与justify-content:center承担首行区域，但**新增min-height不能硬压用户content-class显式height/overflow**；须先证明显式定制仍有效。若做不到，不能因少1节点默认采用，也不能偷偷把错误移进body。 |
| A2保护显式几何：新控件列 → 新首行对齐View → 原body（slot+content-class）；错误Text与首行View同级 | 无错误+2布局View；外层负责列宽/错误，首行View负责min-height32/居中，原body保留用户固定height/padding/background/overflow且不含错误。不测量、不加公开类。此为A1不满足显式定制时的可审回退，需验证原body flex规则调整、百分比高度/多根slot，不声称新父层完全无布局差异。 |

**A的明确视觉/布局差异**：长description、多行标签、多行控件、多个slot根不再按旧“标签列与完整控件列”居中；标签/箭头固定首行锚点。错误在控件下而非整行下，若长description更高，错误可能出现在标签列尚未结束时；长描述决定总高时，显示错误可能不再额外撑高整项。无附文时24/26控件自身尺寸不变，但left外围行都至少48px（首行32+上下16），不能说仍是40/42。以上需要用户review，不能说无行为差异；显式label-position/width/align、slot参数、校验/事件不变。

**B：完整保留旧整列居中，按需本行测量（仅用户明确要求旧对齐时推荐）。** 保留原row align-items:center与外置错误行。显式宽度复用spacer，已有共享C复用C；自然/独立/label slot只在错误文字出现时读现有标签块真宽，不克隆slot。标签/description/width/position/slot及已验证resize/字体变化才重测，缓存/代次防过期；初始错误、隐藏恢复、null/reject需真实验证。不可按字数估计，不承诺零帧延迟，做不到时保留具体限制。此路线也不需要默认启用FM02。

**两路验证顺序**：用户可在本次方案review一次选择A（含已列首行锚定、A1/A2最多+2节点范围），随后先独立fixture覆盖无错误/长错误、24/26/32/多行、长description、label slot和content-class强背景+固定高+overflow；达标后合入，无需对同一已批准范围重复确认。A不加错误测量逻辑；若用户选择完整保留旧居中才进入B。不能把两套结构与测量一起上到生产；超出已列职责/节点范围须先给具体增量。本阶段未实现A1/A2/B。

### 6.4 已核对能力与实施前门槛

- [官方UniElement](https://doc.dcloud.net.cn/uni-app-x/api/dom/element.html)当前兼容表：getBoundingClientRectAsync在Web/微信4.41、支付宝5.31、Android Vapor5.21、iOS5.11、Harmony5.0可用，不超过本组件最低声明。同步getBoundingClientRect的App Vapor要求更高，不能替代跨端异步实现。文档能力不等于隐藏探针已实机可测。
- 官方[display](https://doc.dcloud.net.cn/uni-app-x/css/display.html)/[width](https://doc.dcloud.net.cn/uni-app-x/css/width.html)值列表不能直接当全值兼容承诺。本机5.42 App Android/iOS/Harmony三目标CSS解析均拒绝`grid-template-columns:subgrid`、`width:max-content`；absolute/opacity0/nowrap/row组合无静态诊断。**解析不证明运行/最低SDK布局。**
- 不采用subgrid/display:contents穿透FormItem、Web自动/原生另一语义、按字数或canvas估字体、复制交互slot、持续轮询、私有data-v/^/SDK继承链补丁。
- 原生/MP“祖先尺寸变了但窗口未resize”、系统字号/外部类动态改变、隐藏恢复的可靠有限通知尚无运行证据。实施前先验证公开生命周期/尺寸能力；做不到就报告具体限制/候选，不追加新API或轮询。
- **FM02不能凭Web效果直接合入全平台。** 建议先授权独立fixture可测性验证；不通过则向用户列明确限制，保留FI局部改进，不降低旧平台支持。当前阶段不必跑完未来矩阵或预实现整套算法。

## 7. 逐文件新增/修改/删除计划（本轮未执行）

| 文件 | 后续拟做与必要性 |
| --- | --- |
| `uni_modules/uni-forms-x/components/uni-forms/uni-forms.uvue` | FM02确认才加根ref、私有布局provider/聚合/调度/清理；无可见包装，不改字段注册/校验方法。未采用自动宽可保持原样。 |
| `uni_modules/uni-forms-x/components/uni-forms-item/uni-forms-item.uvue` | FI01–FI13局部CSS/条件间隙，删除top divider。FI04-A新增外层控件列（A1+1/A2+2），移错误Text到body外同列、删error-row/main/spacer及leftErrorIndentClass等专用布局计算；无错误测量JS。只有选B才保留错误行、按需读本行。FM02独立确认后才加聚合注册/探针；无公开类迁移。 |
| `uni_modules/uni-forms-x/components/form-layout.ts`（候选新增） | 私有布局类型/key、纯聚合与代次缓存辅助，避免扩张common已有校验协议；是否拆文件以最小实现决定，无依赖/用户API。 |
| `uni_modules/uni-forms-x/components/common.ts` | 默认不改；不得改变现有field/form上下文签名、pathKey和校验类型，不借布局重写公共模型。 |
| `pages/uni-ui/forms/form-item.uvue` | 更新当前“left继承字号”等已变说明，补默认标签、长标签/description、无标签、slot、错误对齐；默认展示不传统一label-width，保留专门的70/80/96/120显式宽度例子。 |
| `pages/uni-ui/forms/styles.uvue` | 保留7类职责，必要强边框/背景/字体对照；不写deep/important/inline遮故障。仅移除已证实重复的局部间隙，不做E1全库排版。 |
| `pages/uni-ui/forms/forms.test.js` | 保留4项既有校验/重置/快照，补实际错误几何与显式布局保护；不先更新快照消除故障。 |
| `pages/uni-ui/forms/form-item.layout.test.js`（拟新增） | 真实uni-automator布局/动态props/slot/外部类回归；宿主缺失标未验，不伪造几何。 |
| `tools/uni-forms/tests/layout.test.cjs`（必要时新增） | FM02或FI04-B加入测量逻辑才需相应取消/注册隔离回归，用真实源码处理器+Vue调度，支持UNI_HBUILDERX_PLUGINS；A不为纯布局新增异步测试架构。几何由Web/宿主证明，不按props造矩形冒充通过。 |
| `uni_modules/uni-forms-x/人工测试注意.md`（必要时新增） | AGENTS要求的机器无法覆盖的App/MP/触摸/字体与性能步骤，明确未验；不另建重复review/截图报告。 |
| `uni_modules/uni-forms-x/readme.md` | **预计只有FM02默认语义获接受才需要最小修改**：标签段说明空宽自动列/显式优先/auto与slot限制。不因像素微调例行更新；如需纠正原文，最多澄清border只由Forms统一设置、FormItem只覆盖三项标签属性的含糊句。无节点/尺寸表/测量/测试章节。 |
| 本专案 / `组件精修/效果对比/Forms/` | 专案补实际状态，后续只留最终合并PNG；当前无after，不造对比图。 |

明确不改：validate.js、validation.ts、locale.ts、schema说明、迁移文档、兼容API、App/pages/manifest/theme、uni-spec.css/common/uni.css、其他组件及公共台账。本表是未来授权建议，不是本轮写入许可。

### 7.1 节点账与条件编译

| 场景 | 相对当前模板的数量 / 职责 |
| --- | --- |
| Forms根 | +0/-0，复用根。 |
| left无错误，FI04-A | A1+1外层控件列；A2再+1首行对齐层，即+2。原body/slot/content-class保留，不复制slot；A1显式几何不保时不得强行选。 |
| left有错误，FI04-A | 错误Text移位不增删；删除error-row与error-main各1，显式宽标签spacer可再-1，showArrow错误右spacer可再-1，共删2–4。A1计入+1后净-1至-3；A2计入+2后净0至-2。不能把有错误的净减写成所有状态都减节点。 |
| left普通/required/description/arrow，FI04-B | 展示节点+0/-0，仅样式与必要ref；有错误且原无列宽spacer时按需+1，已有固定宽spacer复用，无标签不加。 |
| top内置label/required/description | +0；border=true删除旧divider（-1），复用根底边。 |
| top自定义label slot | +1标签分组，承接多根slot外间隙；border=true另-1 divider，净0。default slot不包装。 |
| FM02 dirty探针 | 标准+2/required+3临时节点，读后删除，稳定0。 |

样式主体全平台共用。FI04-A控件列/首行锚定用通用flex，不引入错误宽测量与Web/非Web分支；必要布局View承担列或对齐职责，不因flatten称零成本。只有FM02/FI04-B才需要Web RO/字体监听条件编译及App/MP公开异步矩形与实证生命周期；非交互文字继续flatten。不能据CSS解析称真机运行/性能通过。

## 8. meaningful验证矩阵（后续实施要求）

冻结68ca5b0 before：已证问题须旧版失败/新版通过，保护项旧版就通过。事件/异步用真实处理器+Vue调度及受控Promise，不置空watch；几何必须真实Web/宿主。fixture不得改子控件默认field样式来通过。

| 编号 | 场景 | 通过标准 |
| --- | --- | --- |
| VX01 | left/top、label/required/description有无、description-only、32px field/单个原生24px控件/26px步进/多行、真实DataCheckbox组 | 标签14/20、帮助12/18、外gap4、控件组盒外间距16；A在32px首行区使单个24/26居中、left最低48，B仍40/42。DataCheckbox内部末行8另计，可见净距可能24，按真实组盒高而非标记24计算。不改控件尺寸，无标签gap0（除常驻1px框），自然增高不裁切。 |
| VX02 | 空/80/数字80/0/120px/rpx/%/auto，继承/覆盖，center/right，top-left混合、独立/多Form/嵌套 | 显式参数不被聚合覆盖；自动项起线差≤1px；排除项不污染最大值，0不被truthy判断丢弃。 |
| VX03 | 30字中文、长法文、无空格Latin、三行description、字体放大、320px与窄父容器 | 自然列40%cap不吞值区、文字完整；控件/arrow不覆盖，无新横溢。显式超大宽仍尊重用户参数并报告风险，不暗改自动。 |
| VX04 | 真实validate失败/成功/clear，toast/undertext/modal，errorMessage字符串/false，自然/显式/slot/无标签 | toast值区x/y/宽/高及项外距前后差≤1px；错误gap4、起线差≤1px、无重复，默认toast。A错误入独立控件列后可占用长description旁已有空间，不能仍断言整项必增4+文字高度；标签/arrow首行锚点不随错误动。B保持旧整列居中和外置错误增高。 |
| VX05 | 动态增删最长项、label/required/width/align/position/slot，隐藏显示/窄宽/卸载 | 删除最大项能收回；倒序/null/reject/旧代次不回写；不自动切显式位置，不额外丢模型/焦点；异步布局不重挂slot。 |
| VX06 | 测量期间异步legacy/schema、bind/blur/submit、name变更/重复/无name、reset/initial snapshot | 布局不注册/注销校验字段、不动validationSequence；模型/validate/submit次数参数同基线；callback/Promise/keepItem等保护。 |
| VX07 | 七外部类改字色/字号/背景/边框、root class/style、label多根/交互slot、default多根 | 只在原职责处生效一次；content-class不扩top/错误，强背景+固定height+overflow只影响控件，不能裁错文字；A1若新min-height压显式height则拒收，核对A2必要成本。error-class只toast失败，无双画/私有scope补丁。B/FM02的字体测量正确或明示限制。 |
| VX08 | Tab/ShiftTab/Enter、input选区/blur、slot按钮/弹层、原生switch/radio/checkbox、移动键盘 | 无新整项tabstop/抢焦点/重复点击，不拦原控件键盘/触摸/事件，装饰箭头非按钮；disabled由控件阻断。 |
| VX09 | light/dark、白底/分组底、错误/禁用控件/长描述 | 主次文字/红/分隔线清楚，根透明不叠field；不用G1色，隔离dark规则预览不当系统主题验收。 |
| VX10 | 10/50/100项，冷挂5次，标签/宽变化各30次，input100次，删除/卸载 | 记录中位/最大耗时、矩形读/批次/临时节点峰值；输入不测整组，稳定无探针/轮询/RO循环/残留回调。缺原生设备就标性能未验。 |
| VX11 | Forms11 props/3 events/8 methods；Item18 props/6 methods/2 slots/7 classes | 核对签名默认值无删改，至少执行既有用法及关键参数/异步次数；缺失参数覆盖明确列出，不以方法存在冒充通过。 |
| VX12 | 官方Web Vapor；App Android/iOS/Harmony与微信/支付宝预处理/模板/TS/CSS、最低SDK和实际设备 | 构建/解析与运行分开；隐藏测量、动态字体/容器/触摸有真实环境证据再标已验；不提高SDK/改宿主。 |

继续运行forms.test.js现有4项与allform.style.test.js；控件测试不等于标签测试。联调由主调度安排EasyInput/DataCheckbox/NumberBox/Picker，FormItem不统一field高度或补内部padding。当前仅第3节before实测与第6.4能力核对已做，**上表不是已通过清单**。

## 9. 实施顺序、依赖与截图

1. 用户review DC01–DC04与视觉表后另行授权，当前不实施组件。
2. 先冻结before失败/保护用例，再做FI01/02/03/05/06局部CSS与必要条件样式；不依赖新接口或校验器重构。
3. 按本次review选定的FI04路线先做fixture验证：A核对有职责控件列/首行锚定、最多+2节点与content-class隔离，达标后在已批准范围合入；要求完整旧居中才进入B测量。FM02仅独立做可测性与10/50/100项性能验证，100项最多300临时节点不默认合入CSS批次；有真实可审结果后再决定新的默认共享语义，不选则保持自然cap。两者不绑定。
4. 跑VX矩阵、与其他两组只做职责联调，主调度统一review和台账，不修改对方文件。
5. 保存同数据/尺寸/主题/状态实际前后合并PNG，左右固定before/after；检查起线、长内容、错误几何与明暗观感，不仅量尺寸。清理单图/JSON，关闭自己的临时服务/标签，恢复viewport。

| 拟保留合并图 | 内容 / 单侧viewport |
| --- | --- |
| `01-默认横排与顶部-浅色.png` | 姓名/公司/法文、required/description/无标签，空值与有值；375×900。默认不传label-width，另有标明80/120保护行。 |
| `02-错误状态几何-浅色.png` | 真实toast失败/清除、undertext长错误、errorMessage=false；375×900。A需含长description+24/26/32/多行与强content-class，标明首行锚定差异；B标完整旧居中。截图不代替事件断言。 |
| `03-长标签与窄屏-浅色.png` | 30字中文/无空格Latin/长说明/slot/arrow及窄父容器；320×900。 |
| `04-对齐与显式定制-宽屏.png` | 多Form/混合top-left、left/center/right、80/120/%/0/auto与七类职责；768×900，必要时1024×900。 |
| `05-明暗与控件联调.png` | 同数据明暗、EasyInput左右slot/24px选择/26px步进/多行、禁用控件+错误；375×900。标注真实主题方式。 |

仅在`组件精修/效果对比/Forms/`留最终合并PNG，数量随实际差异收敛；不留单图/测量JSON/截图README/重复报告。图内中文说明基线、环境、尺寸和状态；隔离dark规则不称系统主题/原生通过。当前阶段无after，不生成图。

## 10. 待review选择与推荐

| 编号 | 推荐与代价 / 备选 |
| --- | --- |
| DC01 / 空宽自动列 | **先独立fixture可测/性能验证，再决定采用FM02**：100项最多300临时节点，非普通G0 CSS收尾，与FI04错误对齐无绑定。候选空宽共享/40%cap、显式优先/auto自然/slot不克隆，改变默认语义。备选自然cap+现有显式宽，明确默认整组自动对齐未做。任意slot聚合暂不推荐。 |
| DC02 / toast框稳定 | **建议常驻透明1px边框+颜色切换**，接受常态左右各1px内缩，radius5，去错误额外margin/底色，保留error-class职责。取消框/迁到控件本体需另行确认，不混入推荐。 |
| DC03 / 错误对齐与垂直锚点 | **优先验证A：有职责的外层控件列，原body只含slot+content-class，错误是兄弟；首行32px锚定，无错误宽测量。** A1至少+1节点，显式高度不保则A2+2；有错误可净删节点（6.3/7.1）。用户需接受长description/多行由整列居中改首行锚定、24/26外围left最低48。直接错误入body扩大类职责已排除；完整保留旧居中才推荐B按需测本行。FM02独立。 |
| DC04 / 新错误联动与定位API | **本批不增加**。不让EasyInput自动感知FormItem错误、不增slot error参数/字段id/自动focus；任何新context/slot/ARIA关联契约另行确认。 |

不待选而明确保留：默认toast、显式top/left/width/align、description仍在标签下、校验模式/注册/异步/兼容方法、现有7类职责与slot参数。**整列垂直居中改为DC03单独待选，不再写成两路都保留**。标签到控件间距由FormItem改，field内8px与图标区域由控件组改，避免双加。

## 11. 阶段记录与未验

- **已做**：核对68ca5b0、AGENTS、最新第15节/跨组补充；读两组件/JSDoc/README/common/validation/locale/示例/测试/H05；原样源码官方Web构建与CUA真实before布局/错误测量完成。本文已补FM/FI旧→新、文件/JS/CSS/节点/契约/验证/决策完整清单，不留进度占位。
- **借鉴方法与差异**：同语义起线、14/20与12/18层次、4/16留白、轻分隔线、错误不挤内容；通过现有uni-spec与32/24/26px控件差异落实，不复制黑白主题。表单保留top/left、开放slot、真实校验和原生控件，不套菜单选中/hover样式。实施后必须结合实际合并图review完成度。
- **实际变更**：仅本方案。源码/CSS/README/示例/测试/全局文件0变更；共享工作区其他方案/公共文档属于其他窗口，不回退、不纳入本窗口交付。
- **交付核查**：FM01–06、FI01–13、VX01–12、DC01–04编号齐全，文内相对链接有效；Forms两组件/common/README及两份公共CSS与68ca5b0逐字一致。独立IAB与临时服务已关闭，无截图/测量JSON留入仓库。
- **未验/门槛**：未实现after；FM02探针自然宽、最低SDK App/MP、隐藏恢复/任意祖先布局通知、字体缩放/系统主题/触摸/原生性能无运行证据。CSS解析不能核销。旧国际化/兼容用例债务独立保留。
- **主调度复审补充已纳入**：FI04/DC03新增优先CSS轻路径，原body的content-class职责保持，直塞错误已排除；A1/A2节点与显式高度门槛、长description/多行首行锚定差异、24/26外围行高均列明。只有要求完整旧居中才推荐B；FM02的100项300临时节点成本已前置到结论，先独立fixture验证，未预实现候选。
- **下一步依赖**：主调度汇总并review，用户确认后再fixture验证/实现；当前不向其他聊天发消息、不创建窗口或子代理。


## 12. 2026-12-15阶段3实施记录（3fb5465）

- 授权：主调度最新第16节与本窗口分派；CalendarView阶段2临时截图/测量JSON、IAB/viewport及本窗口服务已清理。本阶段只写Forms归属，不切分支/暂存/提交/推送。
- 正在做：原样before从主调度冻结目录复制到本窗口隔离工程，先保存真实before；A1用原body min-height32的CSS骨架验证显式24px content-class门槛，失败才采用A2外层列+首行对齐层。错误Text必须是原body的兄弟，原body只含slot+唯一content-class。
- 拟最小实现：FI01–13局部字体/间距/长标签cap/错误几何与CSS列；删旧错误row/main/spacer及专用布局computed，不改校验/注册/模型/异步和兼容方法；Forms容器原样。显式宽度（含0）/position/align保持，发现既有0判定问题则单独回归。
- FM02：仅独立fixture验证10/50/100项自然宽可测性、批量读写、临时节点/更新成本；正式组件不加布局provider/RO/测量探针，不改变空宽默认自然列。
- 未验边界：实际App/MP、系统主题/触摸、真机性能仍需对应环境，静态检查和隔离dark规则不当作通过。README仅必要用法/职责更正。

### 12.1 实施选路、数字0原有故障与验证进度

- A1独立fixture实际失败：24px content-class宿主被min-height32撑为32，80px宿主又受原flex:1规则收缩到52。正式采用已授权A2：新增control-column与control-line两层，原body只含slot+唯一content-class且flex-shrink:0，错误Text为body外的兄弟；实测24/80px均保留、错误完整可见，24/26控件在32px首行区上下4/3px居中。未新增任何测量/watch/RO/布局provider。
- 已证数字0是**原有bug**，不能说基线已保护：父80时项数字0得到80px、字符串0得到0px；父数字0被忽略、父字符串0正确。仅toWidth、项/父宽度三处空串判断改严格比较，不改类型/校验。真实Web已比较父空/数字0/字符串0/80×项数字0/字符串0/空/auto/25%/120；修后0均为0px、auto独立、百分比/覆盖保留。0宽的标签仍按原显式宽度参与文字布局，不另造“0=隐藏label”的新接口语义。
- `tools/uni-forms/tests/layout.test.cjs`用官方SFC setup及SDK Vue实际renderer/provide/inject/watch/调度，不置空watch；模板几何由浏览器另证。12项同套基线8通过/4失败，当前12通过；覆盖数字0/动态继承及原本就通过的字符串/单位/自然宽，真实注册校验/清除/填值/重置、errorMessage=false、布局变化期间异步Schema结果与validate次数。
- 实际Web：toast前后姓名/公司body的x/y/宽/高完全一致，48px外部行节距保持（最终根盒44px+上下margin各2px）；undertext错误x等于body x、距32px控件底4px。375px自然标签仍各自宽（未合入共享列）；320px超长标签原body宽0，修后约167.61px；法文/长中文可换行。无标签body x=根x+1px预留框，无旧8px空缩进。七类分别用颜色/字号/背景/边框及height/overflow实测，错误不在content-class内，label slot按钮正常一次。
- Web实际后代节点账：自然required无错误10→12、普通8→10、无标签6→8；有undertext的required13→13、普通11→11。A2常态+2，有错误删除旧row/main后净0；固定宽/arrow另删spacer可净少1/2。top内置+0且border时-1分隔View；top label slot+1必要分组（border时净0）。新View按规范flatten，不称原生零成本。
- README仅补首行锚定/长标签自然布局/content-class不含错误的必要注意，澄清FormItem不能逐项覆盖border；无尺寸表/实现/测试章节。示例仅新增无统一宽的默认段及改过期字号/居中文案，不动allform既有精修与标签点击。

### 12.2 FM02独立可测/成本候选（不合入默认）

独立页使用当前真实Forms/FormItem、注册字段和v-model；测量节点是非交互View+星号Text+label Text，公开$page.getElementById/getBoundingClientRectAsync读取，自然宽加总后仅在实验页传既有显式label-width。正式组件无FM02代码/新API/新默认。Web375px候选得到137px共享列，实际前三个label-block均137px，测完probe-row为0。

| 项数 | Web重挂载到nextTick，5次中位/最大 | 探针挂载+异步读取+发布/清理，中位/最大 | 每批矩形读数 | 临时模板节点上限 |
| --- | --- | --- | --- | --- |
| 10 | 3.2 / 3.6ms | 0.9 / 1.1ms | 21 | 30 |
| 50 | 10.2 / 11.3ms | 2.5 / 2.6ms | 101 | 150 |
| 100 | 19.0 / 20.4ms | 4.2 / 4.3ms | 201 | 300 |

100项只改最长标签后新增3次矩形读（星号/标签/容器）约1.1ms；只重算cap增加1读约0.2ms，输入后读数/批次未变。此为本机5.42 Web单页重挂载与同步到nextTick的实测，**不是冷启动、最终绘制耗时、最低SDK/原生性能或完整动态通知保证**。300节点仍是成本，App/MP隐藏探针可测、外部字体/复杂slot、祖先任意布局/系统字号通知待验证；FM02维持仅候选，不自动推荐合入空宽新语义。采样/测量JSON写入本专案结论后删除，不新增报告。

- 本组稳定后按主调度分派，只读复审DataCheckbox最终第13节、工具state回归与必要事件场景；不写对方文件，确定问题在本专案另节记录。

### 12.3 本组实现已稳定（供交叉review）

- G0/FI与数字0最小bug修复完成，正式Forms容器/common/validation/locale/旧validate.js逐字未改。FormItem只删除旧错误缩进布局computed、三处严格空串判断及必要模板/局部CSS；公开API与默认toast、模型/注册/异步/兼容方法保留。
- 视觉最终自查：相邻toast框原方案上下贴边，最终将16px纵向留白分配为上下margin各2+padding各5+边框各1，32px首行的外部节距仍48px、控件位置不变；根盒44px。上下边框之间留4px，正常/错误使用同一几何，不新增节点。此处是相对原padding7/margin0方案的明确视觉收敛，不隐去差异。
- FM02 DOM探针峰值又实测为30/150/300，稳定后0；加DOM计数 instrumentation的一轮100项测量总5.0ms，早期五样本4.1–4.3ms不含此额外计数开销。均仅隔离实验，正式空宽仍自然列、无新测量逻辑。
- 12项Node回归通过（3fb5465旧版8过4失败）、4个SFC六平台静态通过；完整uni-automator未连接，实际App/MP/软键盘/系统主题/原生性能未验。Web已核对320/375、明暗、toast几何、错误起线、显式24/80及0/单位宽度、slot按钮与真实填值/校验/重置。
- 新增6张实际合并PNG，逐张自查，见效果对比/Forms。正在进行主调度要求的只读DataCheckbox交叉复审；本节表示本组已稳定，不将对方文件纳入本组写入。

## 13. 只读交叉复审DataCheckbox（阶段3）

- 以对方专案13.1最终状态为准，只读完整生产diff、公开声明、派生函数/合并watch、键盘handler、28项state回归与Web夹具；未写对方文件。当前生产源码SHA256为`250c4cbca1c12221921ab1b5f6e7e8ffaa43fbe9f492fe182027c7806b5975b2`，独立fixture逐字相同；公开props/emits/expose/externalClasses块与3fb5465逐字相同。
- 工具28/28通过。新监听只deriveState(dataList.value)，不refresh外部空值，所以source.selected与父不回写的内部选择保留；_sourceDisabled与min/max派生禁用分开，每次从源布尔重算，放宽不粘住旧disabled；已有过限值不裁剪、不为展示props发事件或重查云。此为逻辑/调度证据，非样式字符串断言。
- 独立真实Web320px：SDK原生checkbox Space选择乙后value=[a,b]、updates=1/changes=1；Label Enter撤乙后value=[a]、updates=2/changes=2。原生事件不是伪造handler调用。四模式和icon/disabled/min/max来回切换，source默认甲与无父回写内部乙均保留，绑定组事件数仍2。
- 右勾默认短项选中/未选均实测38px宽，padding-right分别0/24，不为未选项添节点；长button组288px，三段40/147.34/98.66均位于组内，各自scrollWidth=clientWidth，无横向裁字。没有将14px/CSS类出现当作几何通过。
- 原生/Label路由、四模式与定制职责按现有接口保持；未发现需要修改对方文件的已确认新问题。单选原生键盘/显式外部类补验证据见本节末。App/MP原生触摸、系统字体/主题、真实云与原生性能仍未验，不能由此次Web/Node复审核销。

- DataCheckbox补验完成：真实radio Space选择乙时radioUpdates/radioChanges=1/1，Label Enter回甲后=2/2。max收紧1后乙不能新增且不发事件，放宽3后Space选择乙只到updates/changes=1/1，源禁用丙aria-disabled仍true。list/right显式外部类选中/未选/源禁用三项均计算padding-left/right20px、border2px、文字17px，选中勾32px生效。当前console无error/warn，没有为了review改对方源码/示例/测试。

## 14. 用户要求暂停：2026-12-15恢复点

- 已做：Forms/FormItem G0、A2错误同列/首行锚定、content-class职责隔离、数字0三处严格比较修复；12项Node回归通过（旧版8过4失败），六平台静态检查通过，README仅必要注意、示例/人工说明/测试已保存。正式Forms/common/校验器未改。6张最终合并PNG已保留。
- 已做只读review：DataCheckbox最终13.1源码/公开声明、28项state测试及实际Web checkbox/radio Space与Label Enter各一次、无父回写/source选择保护、min/max放宽/源禁用、右勾与长button、显式外部类均已核对，未发现确定新问题；未写对方文件。
- 正在做被暂停：最后按最终构建重拍的12组after状态已保存到`/private/tmp/forms-g0-3fb-20261215/shots/`，尚未将这一轮重拍重新合成为最终PNG并做最后材料清理/交付核查。既有6张合并PNG保留，不因暂停删除源码、图片或实验材料。
- 未完：恢复后先核对共享工作区/主调度最新状态，再复核最终合并图、清理临时单图与测量JSON、完成本组结果交付；现在不继续测试/实现/复审。FM02仅独立Web候选，未合入正式默认；App/MP、系统主题/软键盘/原生性能仍未验，不能因已有Web采样核销。
- 临时环境：本窗口最后IAB标签12已关闭、viewport已reset；此前本轮所有新建IAB标签均已关闭。本窗口Forms临时服务60774/62490/62579/64859/50635均已停止；CalendarView阶段2服务此前已停止，未碰他人服务/标签。源码、最终合并图、隔离before/after/A1/candidate夹具与日志保留在原位置。
- 用户明确暂停以更新软件，等待其稍后明确继续。未切分支、暂存、提交或推送；暂停后仅追加本恢复点与关闭自己的临时服务，未再新增生产改动。

## 15. 2026-12-15恢复后的最终收尾与只读复审

用户明确恢复任务后从第14节继续，复用未提交源码和`3fb5465`基线。没有新增生产实现，没有重做已完成的DataCheckbox复审，也没有创建窗口/子代理、暂存、提交或推送。第14节的“未完/等待恢复”现已完成，作为历史记录保留。

### 15.1 本组交付、材料与成本

- 重新合成6张最终图后发现顶部/长标签/显式宽度的after残留此前toast；已用全新真实页面直接进入undertext、匹配校验次数重拍这3处，重新合成并目视复核。未涂改组件或覆盖提示。左右固定before/after，320/375×900，主题/数据/状态一致；暗色仍只是隔离产物的既有dark规则，非系统主题/原生验收。
- 效果对比/Forms最终仅6张合并PNG：`01-自然标签与toast几何-浅色.png`、`02-错误起线与顶部-浅色.png`、`03-长标签与显式高度-窄屏.png`、`04-标签插槽与外部类-明暗.png`、`05-默认与错误-暗色窄屏.png`、`06-显式宽度与数字零.png`。PNG完整性与文件数量已核对。
- 本窗口隔离目录`/private/tmp/forms-g0-3fb-20261215/`的26张单图及`widths.json`、`fm02-cost.json`、`compiler-results.json`已删除，共29项；shots目录为空。保留必要的fixture源码、配置、构建日志和compose脚本，不新增截图README/重复报告。
- **实际归属文件**：修改`uni_modules/uni-forms-x/components/uni-forms-item/uni-forms-item.uvue`、`uni_modules/uni-forms-x/readme.md`、`pages/uni-ui/forms/form-item.uvue`；新增`uni_modules/uni-forms-x/人工测试注意.md`、`tools/uni-forms/tests/layout.test.cjs`、本专案及上述6张图。Forms容器、common/validation/locale/validate.js、allform、全局CSS/配置/依赖未改。其他组共享diff不属于本组写入。
- **JS/CSS/行为**：JS只删旧错误缩进computed并修三处数字0空串宽松判断；未增watch/测量/监听/异步任务。CSS/模板采用A2控件列：content-class仍仅slot宿主，错误为兄弟；首行锚定代替长说明/多行的整列居中，自然长标签cap防止控件被挤没；默认toast透明边框预留几何、仅颜色切换。数字0现在真实为0px，公开类型/校验/注册/异步/方法/事件/slot参数不变。README只说明必要布局职责并纠正border误导，不加内部实现章节。
- **节点与性能**：left常态最多+2有职责布局View，undertext删除旧row/main等后实测净0或少1/2；top内置+0、label slot+1分组、border删1分隔View。flatten不等于原生零成本。正式组件无FM02探针/provider；100项300临时节点及4.2/4.3ms中位/最大读测阶段只属于独立候选，默认空宽仍各项自然列。App/MP节点与原生性能未验。
- **验证结论**：本组原12项回归当前12通过、同套基线8通过/4失败；六平台源码/模板/App CSS静态检查通过。真实Web错误起线/toast几何/24与80px高度/数字与字符串0/动态宽度/slot/定制/明暗窄屏证据见第12节和最终图。本次仅重拍与收尾，未因无源码变化重复跑全套。uni-automator宿主、真实App/MP、触摸/软键盘/系统主题/大字/原生性能仍未验。

### 15.2 EasyInput / NumberBox只读复审范围与通过证据

未写两组件源码、README、示例、测试或专案。只读生产完整diff、公开声明与22项现有回归；正式组件与对方最终隔离candidate源码逐字一致。核对时EasyInput SHA256=`c59688979ea2f74d9d6160d61e1a9df1a73636466a25b7705c14065615c6a776`，NumberBox=`717f6bd40777fef8e0d14bdfd48c8e123ee1ff6a3bfaf5d131c6084f96b429e4`。

- `node --test tools/uni-easyinput/tests/state.test.cjs tools/uni-number-box/tests/state.test.cjs`实际22/22通过。另在本窗口`/private/tmp/forms-cross-c1-20261215/c1-contract-check.cjs`执行14项独立契约检查：真实源码Babel运行脚本AST相对3fb5465相同；官方预处理后的Web/Android/iOS/Harmony/微信/支付宝input/textarea全部非class绑定、条件与原生事件相同。没有把watch置空，不通过镜像重写handler做判断；这些静态检查不证明DOM几何/原生运行。
- 独立IAB打开从已核对正式源码构建的只读产物，320/375px实际DOM每个EasyInput/NumberBox实例均只有1个原生input或textarea。Web+1外观View只承接原定制类一次；非Web仍原编辑宿主，JS无新增逻辑。不能把该外部类承载迁移称完全无职责差异，README/JSDoc已按Web外观区域作最小说明。
- EasyInput值区180×40、边框2、padding4×6实测原生编辑器164×28，18px/主色/右对齐继承，原生自身border/padding均0；未父子重复尺寸类。disabled原生true且前景为disabled-text，解除后恢复15px/主色。placeholder仍实际SDK占位节点，定制15px/红色；left/right插槽保留，未造prefix/suffix/readonly/error API。
- autoHeight+18px/边框/padding长12行：外观180×272、原生164×260、偏移8/6；切autoHeight=false后外观80/原生68高，切回并恢复短文后外观92/原生80高。实际增高/收缩，未用props猜几何、未增加测量复制；不同固定高度受既有textarea最低80px约束。类型text→textarea→text均只1编辑器且保留`C1核对0`值。
- EasyInput真实fill/离焦事件为`focus:初始内容 → update:C1核对0 → input:C1核对0 → blur:C1核对0 → change:C1核对0`，各一次；公开置焦方法实际聚焦原生。清除实际得到空值且恢复原生焦点，新增update/input/clear各一次；密码点击仅eyes:true一次、真实type由password到text、编辑器仍1。未把Node方法调用冒充浏览器焦点/输入顺序。
- NumberBox默认40×26；定制高度32/宽80与15px真实生效；110×40外观的原生94×28，偏移8/6、18px/主色/右对齐，禁用保持disabled-text。动态外部类切换后尺寸/字体生效且唯一编辑器和值7保留。Enter减、Space加各update/change一次，稳定DOM与模型同为7；未把调度尚未刷新的即时DOM当最终结果。唯一确定旧故障如下，不能据22项通过称全部交互通过。

### 15.3 确定问题：NumberBox编辑后pointerdown步进被blur旧值覆盖（基线已存在）

- 文件：`uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue`，加号模板`@pointerdown="onPlus"`，`onPlus`第413–434行先改inputValue并发事件；`onBlur`第458–474行随后无条件按`event.detail.value`再提交。运行JS相对3fb5465未改，所以不是C1新增回归。
- **实际触发**：默认v-model=1，真实聚焦原生input并fill为7，保持焦点直接鼠标点“+”。预期最终8且接受一次步进；当前最终绑定值/原生值均7，事件为`focus:1 → update:8 → change:8 → blur:7 → update:7 → change:7`，加1被撤回且产生两对值事件。当前正式C1与3fb5465原版在相同375/320页面数据和操作下均复现此序列；待Vue调度稳定后仍为7，不是读取过早。
- 现有22项源码回归分别覆盖handler，未覆盖此真实pointerdown→blur组合，故仍全绿。此次真实浏览器基线/当前对照是额外非镜像保护证据，不能用单handler通过抵消已证故障。未伪造/派发浏览器事件，也未修改SDK/生产源码或把候选修复合入。
- **交给主调度**：判断是否独立安排修复。候选方向为消费同一编辑会话中的过期blur提交，或在步进前明确完成编辑提交，须保持既有pointerdown规避Chrome133原因；真实输入→点击±、非法/越界值、父不回写、真实焦点与事件次数需修前失败/修后通过。此处只是具体边界与候选，不默认扩大本窗口写权限。
- 未发现其余已确认C1新故障；IME、移动触摸/软键盘、App/MP原生焦点与性能未在本次只读Web复审核销。

### 15.4 环境与最终状态

本次Forms独立IAB标签1与C1标签2均已关闭，viewport已reset；本窗口临时服务50050/session98038、54402/session29602均已停止。未动他人HBuilderX/5173/5174/98225或临时标签/服务。Forms临时单图/测量JSON清理完成，源码、6张最终合并图与必要fixture/日志保留。等待主调度交叉review；本组无未完成实现，FM02维持不合入，已证NumberBox原有竞态以只读问题交付。

## 16. NumberBox编辑竞态正式安排后的追加只读复验

主调度已确认第15.3节为本轮需要修复的编辑正确性问题，正式分派CP窗口最小修复与失败回归；本窗口不写对方代码。最初等待对方实现，现已完成第16.1节所列正式源码快照的追加复验。其他已完成审查不重做。

复现资料与入口：

- 只读before与首轮C1产物冻结副本：`/private/tmp/forms-cross-c1-20261215/before-light/`、`/private/tmp/forms-cross-c1-20261215/candidate-light/`，均为官方Web Vapor构建；首轮C1的NumberBox源码SHA见15.2，不会因对方后续修复覆盖本冻结副本。来源源码工程`/private/tmp/input-number-refinement-3fb5465-20261215/before/`及`candidate/`，后者将可能随对方更新，不当作本轮失败冻结版。
- 服务根设为`/private/tmp/forms-cross-c1-20261215/`、绑定127.0.0.1自动端口；路由分别为`/before-light/#/pages/probe/number`与`/candidate-light/#/pages/probe/number`。本轮旧端口54402已停止，恢复时用新端口，不接管他人服务。独立IAB真实fill `.sample.default input`为7，保持焦点click `.sample.default .uni-numbox__plus`，随后读`.result`、`.events`与原生input.value；失败事件原文与稳定值见15.3。该浏览器证据已写在既有专案，不另建截图报告/JSON。
- 原22项回归原始日志：`/private/tmp/forms-cross-input-number-20261215.log`；入口`node --test tools/uni-easyinput/tests/state.test.cjs tools/uni-number-box/tests/state.test.cjs`。独立14项契约脚本`/private/tmp/forms-cross-c1-20261215/c1-contract-check.cjs`保存首轮C1的运行逻辑/原生绑定保护。后续获批修JS后“脚本AST相同”当然不再是目标，需按实际最小修复核对差异，不把此旧检查改成放行或要求恢复旧bug。
- 对方稳定后只追加：pointer加/减两个方向（输入7后分别应8/6）、普通输入focus/blur、修复后再编辑/后续步进、blur原参数与越界裁剪、Enter/Space及对应事件次数；运行对方新增真实源码失败回归并用独立实际Web操作交叉验证。保留本轮未改的C1外观职责/唯一编辑器检查，不重复全库截图或已完成DataCheckbox审查。

### 16.1 追加复验结果：当前NumberBox修复通过

复验的正式源码SHA256为`34df64ad9f97f5b5c04dfde526441cc327b770ee5550cf3f7da60047c7952469`；结束时再次确认与当前生产文件逐字一致。独立源码`/private/tmp/forms-cross-c1-20261215/after-fix-source/`仅接入对方本组件的修复，官方5.42 Web Vapor从该cwd构建到`after-fix/`，日志`after-fix-build.log`为Build complete。首轮失败冻结产物未覆盖。以下是对此SHA的复核；若对方后续再改运行逻辑，需按新diff补核，不能沿用旧SHA结论。

| 实际Web操作（375×900，真实原生编辑/鼠标/键盘） | 稳定结果与事件 |
| --- | --- |
| 初值1，fill7后保持焦点直接点+ | 原生/绑定均8；`focus:1 → update:8 → change:8 → blur:7`，没有回写7，无第二对值事件。 |
| 再fill7后直接点− | 原生/绑定均6；`focus:8 → update:6 → change:6 → blur:7`，两个方向均保留原生blur7。 |
| 上一事务完成后再编辑9，点击外部输入离焦 | 原生/绑定9；`focus:6 → blur:9 → update:9 → change:9`，保护未粘到下一次编辑。 |
| 聚焦9但不修改，点击外部离焦 | `focus:9 → blur:9 → update:9 → change:9`，原有有效未改值blur仍提交一次。 |
| 编辑250 / −5后普通离焦 | 分别裁剪100 / 0；blur原值250 / −5保留，先blur后update/change各一次，不为保护改写原事件detail。 |
| 清空后普通离焦 | 原生回退legacy value=1，绑定仍0，只有`focus:0 → blur:`，保留原空/非法回退语义，不顺手统一模型。 |
| 按钮Enter加 / Space减 | `update:2 → change:2 → update:1 → change:1`，调度稳定后原生/绑定均1；仍只有1个真实input。 |

- 原15项回归再次实际运行15/15通过：`/private/tmp/forms-cross-c1-20261215/numberbox-after-fix-tests.log`。新增用例覆盖两方向/一次消费/后续编辑/父回写与外部重写/连续接受与拒绝步进；真实浏览器事件组合由上表独立补证，不把handler测试等同DOM顺序。
- 复审期间发现过测试装载器直接导出新onInput，使旧源码先ReferenceError的问题；已在本线程报告，对方随后将仅缺失的新输入处理器作旧版兼容，Vue watch/nextTick与真实源码逻辑均未置空。修正后按同一入口运行`NUMBER_BOX_REVIEW_SOURCE=<冻结before组件绝对路径> node --test --test-name-pattern='focused pointer step survives' tools/uni-number-box/tests/state.test.cjs`，**实际失败为AssertionError：`'7' !== '8'`，到达正确性断言**，不再是装载失败。最新日志`baseline-pointer-assertion.log`；早期`baseline-regression-loader.log`仅保存已更正的装载问题，不能用作修前失败成功证据。
- 对方增量为仅Web两个非响应式有界状态及常数时间处理：input事件清旧快照、focus重置、接受步进才保存原输入、blur消费一次并保留原对象；正常裁剪/格式化与父watch不改。无新公开API、节点、测量/观察器/定时器，不改变App/MP该逻辑。此次不写对方任何文件，不重拍无视觉变化的NumberBox图。
- 本窗口NumberBox复验IAB标签3已关闭、viewport已reset，64923/session29543服务已停止，无本窗口服务/标签遗留；复验未生成单图或测量JSON。实际App/MP、触摸/IME/软键盘/原生性能仍未验。当前SHA未发现需退回的确定问题，提交与最终合并由用户/主调度处理。

## 17. 2026-12-15新增反馈：恢复卡片分组示例

- 授权/范围：用户截图指出form-item页“卡片不见了”并明确开始修复；本窗口仅改该示例的局部CSS、本专案、必要人工说明与新增合并图。组件源码、JS/API、README、全局CSS/配置/依赖均不在此次改动内，不操作IDE/设备或提交。
- 当前事实：`.demo-card-radius`的10px圆角、`.demo-card-color`的`--uni-card-group-bg`、第二组`.card-line`均还在，未删卡片节点。当前page继承`--uni-page-bg`为白、卡片同为白；`.card-block`只设上下padding，无衬托背景。截图中标题/输入/分隔线在而卡片轮廓消失，与此相符。
- 历史证据：`4077582`引入真实卡片演示；`d2e73b3`统一示例时移除了page的`background-color: var(--background-color)`及原灰底设置，后续换用现有uni-spec白色卡片变量而未给卡片演示区补对应底色。不能把有意展示卡片的场景误作普通分段装饰卡片而删除。
- 本轮before不是3fb旧样式：已冻结当前未提交的失败页面及真实Forms/ComboBox等依赖到`/private/tmp/forms-card-current-20261215/before/`，原页面另存`baseline-source.uvue`。先实际运行/保存before，再只接入本轮example变化建after。
- 拟最小变更：仅现有`.card-block`增加`background-color: var(--uni-page-include-card-group-bg)`与左右12pxpadding，使白色/暗色卡片四周有衬底；保留原圆角/矩形分组区别、分隔线/标题/显式80px标签/真实input。模板节点+0、JS+0、测量/监听/异步+0、全局CSS+0，无新变量/API。先核对真实320/768px明暗的输入命中/窄屏溢出和分隔，再决定是否需进一步收敛，不凭CSS出现即算修复。

### 17.1 卡片分组修复完成与实际验收

- 当前失败基线页面SHA256=`7e9e5e5ef3e8f5f1d21285d4e7d3a0897c9b3300d24c032bb92a5074cd02ccbb`，从本轮当前工作区冻结，**包含前一轮已实施的Forms精修，不用3fb旧页面代替失败状态**。`/private/tmp/forms-card-current-20261215/`保存before/after隔离源码、原页`baseline-source.uvue`、官方构建日志、单页六平台`static-check.log`及合成脚本。after只接入本轮该页3条CSS，其他模块来自同一before快照。
- 实际Web再次确认根因：before卡片外层透明，浅色卡片为`#ffffff`，与页面同色；暗色page为`#191919`、卡片`#222222`已有色差，因此“暗色也完全没卡片”并不成立。after仅给现有外层使用uni-spec的`--uni-page-include-card-group-bg`（light `#f2f2f7`/dark `#191919`），左右12px留下可见衬底，不改卡片表面token或圆角/分隔语义。
- 正式增量：`pages/uni-ui/forms/form-item.uvue`的`.card-block`新增padding-left/right各12px及background-color一条；模板/script与本轮before逐字一致。人工测试注意仅增有意卡片演示的检查项，本专案补状态，新增下列2图。README、组件源码/API/依赖/SDK、其他示例/全局CSS/配置均无本轮新增改动。
- 320×1000实际：外层宽288、两卡宽264/x28、原生input均宽158、4个输入可填写并保持`123/123/333/333`，Tab从首个输入进入第二个；768×1000外层宽736、卡片宽712。明暗及两尺寸均无横向溢出；第一卡圆角仍10px、第二组矩形与行分隔保留。Web实际分隔为1px（声明0.5px经框架量化），light `#e7e7e8`/dark `#38383b`前后相同，不以CSS声明冒充实际宽度。
- `.card-block`实际后代节点前后均51；模板节点/布局层新增0、JS新增0、测量/监听/异步新增0、全局CSS新增/修改/删除均0。仅现有容器多一层背景绘制与水平内距计算，没有新增容器、阴影或其他组件默认美化补丁。无运行逻辑变化，不为3条可逆CSS新增镜像测试或重复跑全库逻辑回归。
- 官方5.42 Web Vapor before/after均Build complete；该示例单文件Web/Android/iOS/Harmony/微信/支付宝的真实预处理、TS/模板、App CSS静态检查通过。App/MP真实运行/软键盘/触摸/系统主题/大字未在本窗口核销，主调度负责Android/IDE。暗色图片只激活隔离编译产物现有dark规则，不改颜色值、不走raw CDP。
- 最终真实合并图：[07 当前失败基线·卡片分组·窄屏明暗](效果对比/Forms/07-当前失败基线-卡片分组-窄屏明暗.png)、[08 当前失败基线·卡片分组·宽屏明暗](效果对比/Forms/08-当前失败基线-卡片分组-宽屏明暗.png)。均左before右after、同数据/状态/主题/视口；已目视核对。首次宽屏默认截图位图被裁至724px，已弃用并重拍明确768px clip，最终位图匹配768×1000，未拉伸补图。
- 收尾：本轮8张临时单图核查合成后删除，无新增测量JSON/截图README/重复报告；独立IAB标签4/5关闭、viewport reset，本窗口59223/session69112服务停止。未改他人源码、未操作IDE/设备，未暂存/提交/推送。供主调度最终交叉复核。

## 18. 2026-12-15只读交叉复审CP/DP本轮native resize增量

**结论：本轮最小替换及新增回归未发现确定阻塞问题。** 仅审本次冻结失败源码→当前的resize改动及其测试，不翻修此前视觉/测量逻辑；本窗口只写本节，未改CP/DP源码、测试、专案，未操作IDE/设备、未启动额外服务或浏览器。

### 18.1 源码与兼容性

- 独立对比`/private/tmp/cpdp-native-resize-20261215-before/`，CP仅非Web第1686行以`onResize(onNativeWindowResize)`替换mounted/unmounted的uni.on/offWindowResize；DP View第273行在setup注册`onResize(syncPathWidth)`，保留mounted首读并去掉不存在的全局API。当前CP SHA256=`520573d9275c5ef75add0948b290980fa0571531ed414d06340fea213bf54f44`、DP View=`9f5ad73209061260cd5c47f61fbef8e527e4d8dd942f090e42562f8e4bd5b819`。本轮template/CSS/公开接口/数值与测量算法无增量，仍每实例一个页面回调，无轮询、typeof吞错或额外节点。
- 重新核对[官方窗口API](https://doc.dcloud.net.cn/uni-app-x/api/window.html)：App不提供uni全局resize监听，应使用页面onResize；支付宝也不能从非Web推导全局API可用。[官方页面生命周期](https://doc.dcloud.net.cn/uni-app-x/page.html)列出的onResize门槛为Web4.0、微信4.41、支付宝5.31、Android3.9/iOS4.11/Harmony4.61，低于当前CP5.35/DP5.33既有组件门槛；文档明确组合式组件可监听应用/页面生命周期。setup注册时机正确，无需给不存在的全局API补stub或提高最低SDK。
- 本机5.42 SDK的`@dcloudio/uni-app/dist/uni-app.es.js`中onResize由`createLifeCycleHook(ON_RESIZE, HookFlags.PAGE)`创建，经Vue injectHook关联实例；这是来源核对，**不把Node夹具自投事件等同App实际生命周期分发**。本改动移除组件自行申请的uni全局订阅及off，原异步/卸载guard仍负责迟到工作；真实平台钩子分发、页面销毁释放与旋转由主调度设备验证。

### 18.2 测试真实性、运行结果与关闭边界

- `tools/uni-calendar-picker/tests/native-fixture.mjs`实际执行官方五种非Web预处理后的完整setup，使用SDK Vue createRenderer、真实onMounted/onUnmounted、watch及nextTick。其uni对象只提供实际用到的getWindowInfo/getLocale（DP为getAppBaseInfo），**没有uni.on/offWindowResize**。错误被Vue errorHandler收集并由测试断言为空，不是跳过mounted/unmounted或吞异常。DP同时执行真实useDataPicker模型；未把watch置空。
- Node宿主的onResize只收集/投递回调，矩形Promise与时钟为明确受控输入。它故意保留卸载后的旧回调，再resize/直接调用旧handler，验证组件现有guard，不通过替身自动删回调伪造清理成功。该替身能证明处理器/代次/任务清理，不能证明原生平台的注册/自动解除或真实UI几何；对方专案已准确写出此边界。
- 实际运行`node --test tools/uni-calendar-picker/tests/native-resize.test.mjs tools/uni-calendar-picker/tests/lifecycle.test.mjs tools/uni-data-picker/tests/native-resize.test.mjs tools/uni-data-picker/tests/path-observer.test.cjs`：**21/21通过**。日志`/private/tmp/forms-cross-native-resize-20261215.log`。覆盖CP7项、原生命周期4项、DP6项、Web路径RO4项；此次没有为狭小改动重复跑全库或重拍无差异图。
- 使用同一最终测试分别经`CALENDAR_PICKER_REVIEW_SOURCE`/`DATA_PICKER_PATH_SOURCE`加载冻结失败组件，执行两份native-resize：**0通过/13失败**。日志`/private/tmp/forms-cross-native-resize-before-20261215.log`。失败明确来自实际mounted/unmounted中的`uni.onWindowResize is not a function`和`uni.offWindowResize is not a function`，不是装载缺依赖、未定义新helper或预设断言；修后21项没有这些错误。
- CP打开resize确实先清测量再由原调度重读；关闭中、关闭后、卸载后不再读窗口/重启计时器，原contentRequestId与isOpened/closing拒绝迟到矩形，pending最终0。DP mounted首读仍在；resize读取当前path ref，ref变化/卸载递增版本、pathDisposed阻止旧Promise或旧回调写回。DP View自身不拥有父弹层open/close API，不能为本次监听替换另造关闭语义；其原条件ref和卸载边界保持。
- `path-observer.test.cjs`只是将有CRLF漏洞的手写条件过滤换成官方Web预处理，原4个RO用例不减、不额外注入no-op onResize；原CP lifecycle4项改装载器后保留事务断言，补真实mount盲点。独立用官方h5预处理对比两源文件与冻结失败版，忽略空白后**整个Web输出一致**，非Web更改未泄漏Web。
- 对方六平台静态/官方Web构建日志与源码差异已核对，本窗口新增证据是上述独立21项/修前13项与Web输出比较，不冒称亲自完成Android页面运行、旋转/软键盘/返回销毁、iOS/Harmony/小程序真机或原生性能。本次无确定需回退问题，主调度继续实际Android进入/开关/退出及resize验证后给出整体验收。


### 主调度本轮Android入口复验（2026-12-15）

官方HBuilderX CLI指定`pages/uni-ui/forms/form-item`，16:29:50正式页实际进入，编译/同步/启动成功，无TypeError或Vue mounted警告；日志`/private/tmp/forms-card-review-android-20261215.log`。这证明页面挂载，不把CLI日志当原生卡片像素/输入法验收；卡片层次的前后证据来自本轮两张真实Web明暗合图。临时CLI任务已停止并恢复原界面调试；源码及三条局部CSS未再更改。

## 19. 新批次：H05旧校验文案国际化与既有API示例（基线7f01007）

用户已提交7f01007并授权继续本批正确性/既有示例工作，不重启FM02或共享标签新默认。已用git archive冻结该提交完整工程到`/private/tmp/forms-h05-7f01007-20261215/before/`，不纳入其他窗口新增改动。仅写uni-forms-x、pages/forms、tools/uni-forms、本专案/人工注意/本模块合并图；不改公共台账/总入口、全局CSS/SDK/API/依赖，不切分支/暂存/提交/推送或操作IDE/设备。

### 19.1 当前事实与本批逐文件最小方案（先记录，再实施）

- 重新读剩余问题第12节与实际7f源码：locale.ts已有五语/未知英文的通用兜底和modal标题；validation.ts真正调用LegacyValidator.validateUpdate，其默认required/type/length/number/pattern/enum等仍来自validate.js中文表，不是仅文档漏写。静态SchemaValidator.message是现有消息入口，构造器捕获该对象；不需重写vendor规则/正则/算法。Forms会按字段规则引用和label缓存实例，消息更新需同时处理语言变化，不让缓存保留上次语言。
- 重新核对示例，不沿用旧覆盖数字：当前validation页已有validate Promise/整表callback、validateField Promise、全量clearValidate，以及大量业务自定义errorMessage；styles实际已有left/right标签，center只写在介绍列表中。FormItem六公开方法、具名label slot、项rules/触发/显式错误false仍无直观实例；modal/bind、setRules/setValue、keepItem、指定字段callback/清除/重置分支需补。已有Valibot/异步/嵌套/三方接入示例保持。

| 编号/文件 | 为何必要、拟改什么 | 行为/JS/CSS/节点与成本 |
| --- | --- | --- |
| FH01 `components/locale.ts` | 在现有locale解析下提供旧规则消息字典，覆盖简繁英法拉丁、未知回英文，保留占位符和简中现有语义。 | 仅文案数据/内部读取函数，0节点/CSS/监听；不新增公开locale prop。 |
| FH02 `components/validation.ts`、`uni-forms.uvue` | 经SchemaValidator.message现有入口给新实例传当前语言表；字段缓存增加语言表身份判定。不能只改通用兜底或全局静态表而让已缓存实例失效。 | 仅旧校验适配和缓存失效条件；规则/trigger/显式errorMessage优先、模型/Schema异步代次/Valibot不重写。新增常数时间身份比较；语言变化时按原缓存方式重建，不每次输入重建全部字段。validate.js预计0改动。 |
| FH03 `pages/forms/validation.uvue` | 在既有完整校验页补集中、可理解的实际API场景：modal/bind、动态规则、setValue、keepItem、字段callback/指定names清除重置；行rules/labelAlign/触发/errorMessage/label slot及项方法。 | 增加示例状态/操作和必要FormItem/说明/按钮，沿用现有分段与控件样式，不造新组件能力/默认样式。逐个按钮有可观察结果，不靠自动调用内部实例。具体节点账按最终模板列；组件运行节点0新增。 |
| FH04 `tools/uni-forms/tests/` | 完整真实SFC setup+SDK Vue注册/调度执行，建立7f必填文案修前失败与修后通过；覆盖规则类别、显式覆盖、动态语言/规则、异步与兼容API。 | 不置空watch，不把函数镜像或模块文案输出当整组件。原12项与共享225保护保留。 |
| FH05 README/人工注意/本专案/合并图 | README仅当需说明默认文案随应用语言/业务文案不自动翻译时最小一段；人工说明补原生多语言与新增示例检查。 | 不例行加入内部节点/像素/测试章节；真实Web完整组件明暗/窄屏多语与正常/错误/自定/动态规则，差异仅保留合并PNG，单图/测量JSON删。 |

FH05补充：本批完整Web五语已实测后，`package.json`原`i18n: x`最小更正为`√`，仅修正能力声明，不改版本、engines、依赖或平台声明。

### 19.2 兼容取舍与验收顺序

- 常用公开API及非废弃分支本批补实际示例；`value/model`废弃兼容属性、`submit`废弃方法和`reset`别名不堆用户按钮，保留真实测试保护并在需要处用最短兼容说明。不能为覆盖数字而教用户采用废弃调用。
- 按现状→有效失败回归→最小消息接入/缓存→完整组件Web多语→示例实际操作→原225回归/六平台静态/合并图清理推进。原始业务errorMessage、自定义函数返回文本与Schema issue原文优先，不能自动翻译使用者文本。未知locale仅内置文案回英文；不承诺任意业务label可翻译。
- 默认表面/尺寸/节点/全局CSS均不重画；新增视觉方案超出既有G0时单列候选不实施。App/MP/IME/系统主题与原生性能未在本窗口核销，主调度设备工作不介入。正在建立完整组件的修前失败证据，具体实现与结果随后追加。

### 19.3 本批实现、示例取舍及成本（已冻结）

- H05已修：locale.ts新增完整旧规则语言表，经原SchemaValidator.message入口供新实例捕获；uni-forms仅在字段缓存原rules/label条件外增加语言表身份，语言改变后下次校验重建相应缓存。不会原地改已有实例消息对象，异步校验开始后即使另一表单改语言，其结果仍保留本次捕获文案。未新增语言监听/响应式翻译或自动重跑已显示错误。
- `validate.js`与7f01007逐字一致，旧类型/规则顺序/格式化/空值/数值转换/自定义回调优先级未改；errorMessage仍优先于内置文案，业务回调/Schema返回原文按原契约保留。Valibot、Standard Schema转换写回、异步代次与注册/模型协议未重写，无新公开API或依赖。简中消息沿用原值，繁中、英文、法文、拉丁文及未知英文回退均覆盖旧消息键和占位符。
- 正式示例仅在既有validation页追加两个场景，不动主入口/卡片页或全局排版：表单bind、modal、center标签/行right覆盖、动态setRules/null恢复、setValue、validate keepItem、validateField callback、指定names clearValidate/resetFields；表单项具名label slot、rules/blur、显式错误字符串/false及六公开方法均有实际接入。不是只在说明中列API名。
- 常用Form方法6/6有实际示例，reset别名/废弃submit和value/model由真实兼容测试保护，未加推荐废弃写法的按钮。FormItem六方法均有ref或原生事件调用。原Valibot、异步/嵌套、整表callback和三方接入示例保留；本批没有把原覆盖数字照抄成验收结论。
- 组件模板/CSS/布局层新增0；组件JS仅语言表接入和缓存身份判断，无新测量/观察器/定时器/事件监听。五张稳定消息表常驻模块内存，每次旧规则校验增加当前应用语言读取/常数时间比较；同语言缓存继续复用，切语言时按原字段缓存方式重建，不每次输入重建全组。
- 示例静态模板新增37个元素（含1个不渲染的具名slot template）：5个有职责View（2段/2按钮区/1原生输入外观区）、9个Text、2个Forms、4个FormItem、3个EasyInput、1个原生input、12个常用操作/状态按钮。组件宿主会展开，不能称37个原生节点：实际Web初始DOM在uni-page-body内137→217（+80），原生编辑器6→10，FormItem8→12。新增4字段有实际注册、校验和组件布局成本，无原生性能通过声明；组件默认每实例节点不增加。
- README只补一段默认文案语言/业务文案职责；package.json只把已实测能力声明i18n由x改√，不改版本/engines/依赖/平台。人工注意补多语/新增示例/兼容边界，不加入用户README实现表。

### 19.4 真实验证与交付材料

- 新增`locale.test.cjs`16项与`api.test.cjs`4项，共**20项**，共用真实SFC setup/SDK Vue provide/inject/mounted/watch/nextTick夹具`fixture.cjs`；原layout.test.cjs12项未改，Forms共**32/32通过**。完整组件状态与事件断言覆盖语言/缓存/规则类别/占位符、业务消息、动态规则、并行异步实例、Schema原文，以及keepItem/callback/names/alias/废弃兼容；不以模块字典输出替代组件。
- 有效修前证据：早期同套9项在7f模块4通过/5失败；最终测试入口再次对7f指定英文必填用例，准确失败于`Name必填 !== Name is required`，不是缺新helper/装载错误。日志分别`locale-before.log`、`final-before-required.log`。修后日志`forms-tests.log`；均在`/private/tmp/forms-h05-7f01007-20261215/`。
- 原225保护未减少：原相关组件191项+本批19项在23文件运行**210/210**（`shared-tests.log`），其余原Icons/NavBar保护**34/34**（`original-other-protections.log`），合计**244/244**。这次核对后未按最后调度重复跑共享225。ExpandableText新6项属root，不混计成本窗口新增19项。
- 官方5.42 Web Vapor隔离before/after均Build complete；本批Form/FormItem/正式validation页及locale/validation TS在Web、Android、iOS、Harmony、微信、支付宝真实预处理/TS/模板/App CSS静态检查通过。TS文件按脚本解析，不当CSS解析；日志`static-check.log`。没有以此核销原生运行。
- 完整Web：同数据下简繁英法拉丁与zz未知回退分别实际setLocale→完整Form注册/validate→错误Text；每次真实validate事件1次。非中文required/length修前中文、修后本语，Business copy不变；六种语言有效值均返回PASS且0错误。相同动态八位规则下法文→英文不改rules仍更新文案；320px暗色法文换行完整且无横向溢出。语言选择仅隔离fixture提供，不新增生产locale API。
- 正式示例实际操作：setValue写UNI-2026；整表结果保留recordId且包含Note；Code=ab时动态六位规则报错、setRules(null)恢复后callback通过；仅重置Code保留自定Note；bind清空Code出现当前法文默认错；modal标题Avertissement、内容Code est obligatoire；项setValue(Ada)/setRules五位/validate/恢复/clear、原生onFieldChange/onFieldBlur及errorMessage=false均正常。labelAlign实算center；320/768无横向溢出、控制台无error/warn。原生input的SDK占位由单独节点绘制，CUA使用实际编辑器操作，没有通过属性推断输入成功。
- 最终仅新增四张实际合并PNG：
  - [09 英法拉丁默认文案](效果对比/Forms/09-7f01007-默认文案-英法拉丁.png)
  - [10 简繁与英文回退](效果对比/Forms/10-7f01007-默认文案-简繁与回退.png)
  - [11 暗色窄屏动态规则](效果对比/Forms/11-7f01007-动态规则-暗色窄屏.png)
  - [12 正式API示例明暗窄屏](效果对比/Forms/12-7f01007-既有API示例-明暗窄屏.png)
- 09–11使用同数据/语言/尺寸/状态、左7f右本批；12为正式同页均滚至底部，明确展示已有场景→新增API场景，不假装新增内容在before已存在。四图已目视核对，18张临时单图删除，无测量JSON/截图README/重复报告。暗色仅隔离产物既有dark规则，不改颜色值，不称系统主题。

### 19.5 冻结文件与未验边界

- 实际运行源码冻结SHA256：locale.ts `065dff7a076daff17bb2670e2d759399e9a102d7b02fa2d6ae6e6d98d73ffff5`；validation.ts `f4e9459018db716c1d7fb162bb4417e0b6ce6624bcec56eb5acb6aa6becde267`；uni-forms.uvue `a58c18d478b3b13156d5b06485a86e150ded84a66333bdd13d5588e115decd98`；正式validation.uvue `17f9db22c7142598f9081a3b1c1b4a7ab59acf1459b5fc9b698a6fa3e4aa79cb`。最终与已构建after逐字一致。
- 除这4个运行文件，正式文件仅README最小段/package i18n一值/人工注意、本专案、3个tools文件、4张图。共15文件。FormItem、common.ts、旧校验器、卡片页及两份公共CSS与7f逐字一致；没有改公共台账/其他窗口文件，未切分支/暂存/提交/推送。
- 本窗口独立IAB标签6/7均关闭，viewport恢复；54801/session91646服务停止，无本窗口环境遗留。隔离源码/配置/必要构建与测试日志保留供review，不保留临时截图/测量JSON。
- **未验/保留边界**：本批未操作App/MP设备、IDE/uni-automator、真实系统语言/软键盘/大字与原生性能；这些由后续真实环境验收。已显示的错误不自动随切语言重跑，下一次校验读取当前语言；业务label与业务返回不自动翻译。FM02仍不合入，所有公共API/旧规则算法与Valibot契约保持。没有本窗口已知未完成生产实现。

### 19.6 主复审补充：factory静态消息表不残留（最终冻结）

- 已按主复审最小封装：先按原逻辑克隆safeRules，在同步`new Constructor(safeRules)`附近临时设置当前语言表，try/finally恢复原Constructor.message。RuleValidator已捕获的实例表不变，旧默认/直接vendor使用不被污染；不改vendor，不包装validate/validateUpdate。
- 新增1项真实factory回归（包含在locale16项中）：构造后静态对象身份仍为原对象；本次法文实例报Name est obligatoire；随后直接new Vendor报原Name必填。修前模块冻结`factory-before/`，同套用例准确失败于静态表reference equality（`factory-before.log`）；修后本模块32/32全过（`forms-final-factory-tests.log`），未重跑共享225。
- validation.ts最终SHA更新为`f4e9459018db716c1d7fb162bb4417e0b6ce6624bcec56eb5acb6aa6becde267`，其他3个运行文件SHA不变；after隔离源码已同步。六平台定向静态再次通过（`static-check-final.log`），官方Web Vapor定向构建见`after/build-final-factory.log`。此保护正常Forms可达规则输出不变，不重拍无视觉变化的4张合并图。
- 正常Forms适配先构造当前字段schema，再以相同key调用validateUpdate，vendor静态defaultInvalid非法字段分支不在正常调用路径；本批**不声称整个vendor所有私有/直接调用入口已国际化**。静态私有非法字段提示保留原vendor默认，按窗口3可达性结论保留边界，不扩大vendor改写。当前累计新增20项（16国际化/factory+4API），原12不变，Forms共32。

## 20. 本批只读交叉复审ExpandableText（root归属）

**结论：当前增量无确定阻塞问题。** 核对正式源码SHA256=`b68cf6850191d0e6f26cf31d9e23ece1d452a38f08b3835fb6ee23616d8ae87e`，只读组件/示例/旧页面测试/新增state.test.cjs，未改对方文件或测量链。

- 键盘只绑定原触发Text的Web分支；tabindex=0、role=button、aria-expanded跟随isExpanded。Enter/Space先preventDefault，再在非repeat时调用既有toggle；未加keyup/root第二个toggle或人工click派发。组件内部没有额外父keydown处理器，因此未引入内部冒泡双切换；没有stopPropagation，保留外部正常事件传播。真实宿主是否合成点击/Space滚动与650ms长按由root已完成浏览器证据负责，本窗口不把Node handler调用当该证据。
- 外部triggerClass仍只在原Text一次，未迁移/复制职责；focus-visible为既有primary-focus 2px内轮廓和4px局部圆角，明暗fallback明确，只在Web生效。节点/持续工作新增0、只有一个无状态handler，无测量/RO/异步链重构。show-collapse=false隐藏触发器的原条件保持，inline原暂不支持范围未扩/未删API。
- 独立官方五平台预处理后，Android/iOS/Harmony/微信/支付宝**整份输出忽略空白与7f一致**，不只是处理器字符串相同。公开props/events/methods与原生模板/CSS路径未因键盘增量改变。
- 新6项实际运行6/6通过；同套加载本窗口冻结7f源码4通过/2失败，准确为false!=true及0!=2的键盘状态/默认行为断言，没有ReferenceError。实际SDK Vue挂载/调度、原方法幂等/事件顺序、动态props、空文本、五语与显式标签保护保留；几何refs为空的Node夹具不证明溢出测量或真实Tab路径。日志`expandable-review-after.log`、`expandable-review-before.log`位于本批Forms隔离目录，未重复跑共享225。
- 旧页面测试等实际正文`.test-default-text`正确匹配示例text-class；四动态按钮限定`.test-dynamic-actions button`，不再把页面其他公开方法按钮计入该分区。只新增测试定位class，无样式匹配或节点变化。没有把页面自动化代码改正当作已连接uni-automator运行通过。
- 本窗口只补源码/调度/原生预处理交叉证据；root提供的真实Tab/Enter/Space/长按/不滚页及动态宽度/方法验收不冒称由本窗口再次操作。App/MP实际运行、系统主题/原生性能仍未核销；未发现需要求root改源码的问题。
