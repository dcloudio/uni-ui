# RefreshBox精修与B02能力复核方案

> **当前主线改为UI完成度**：按用户最新纠偏，保留已有修复并停止扩展SDK/B02/计时器调查。当前仅在冻结真实before的隔离工程制作RF01/RF04视觉候选，联同TimeFormat正文/列表场景展示，生产源码、README、测试/API/全局CSS均不动。最终以真实亮暗前后合并图评审比例、留白与层次；B02不借程序状态画面核销。候选及观感结论见文末，不再扩写故障篇幅。

> 2026-12-15；本轮基线`7f01007`，当前官方HBuilderX 5.42 Web Vapor。用户授权先重验B02并在既有公开契约内修复；新增视觉先形成完整方案供review。本窗口不改SDK/全局/依赖/最低SDK，不把提示组件改成ScrollView。本页记录仍在验证的状态，不把旧调查直接当本轮通过。

> 当前增量状态：**RF06现有正确性/卸载缺陷已按继续推进授权最小修复，见第10节；B02仍未修，RF01/RF04视觉未实施。** 第1–9节保留最初能力调查与方案形成过程，其中RF06“候选/未修”历史描述由第10节覆盖，不代表需要重复批准。

## 1. 已读取的当前事实与职责

- 组件`uni_modules/uni-refresh-box/components/uni-refresh-box/uni-refresh-box.uvue`：一个根View，fallback为Loading+Text；**刷新提示组件，不拥有滚动/手势/数据请求**。根保留`slot="refresher"`供现有鸿蒙处理，父调用仍把整个组件放在scroll-view末尾的`slot="refresher"`。
- props：pullingDistance=0、refreshing=false、threshold=45；pullingText/loosingText/loadingText省略时内置五语，显式空串清空；completeText=''；loadingClass/textClass为既有外部类。无emits，无刷新命令方法；defineExpose只公开currentState。`loading`具名槽接收state，替换**图形**，槽之后的提示Text仍存在，不能解释为替换整个区域。
- 状态按当前源码：resetting优先3，其次refreshing为2、restoring为4、distance>threshold为1，其余0。等于45仍0。结束刷新置resetting/restoring并启动300ms单次timeout；距离0或新一轮从0下拉解除restoring；每次pullingDistance变化对fallback loadingRef.style写一次旋转，最大540度/200px，无测量/RO/触摸监听。
- 默认CSS：根30px高、全宽、横向居中，图形14px；文字14px、左间距4px，两个前景已有uni-secondary-text及dark fallback。背景透明、无field/边框/圆角/hover/error/disabled能力；这些状态不凭通用规范创造。外部root class/style可调方向/高度，loading-class管图形，text-class管文字。
- 示例`pages/uni-ui/refresh-box/refresh-box.uvue`：四个父scroll-view各flex1、末尾slot，统一45阈值、200px上限和四事件；第2组竖排46px/图形20px/主色、第3组loading槽GIF、第4组纯图形24px，业务1.5s后条数+5并refreshing=false。它本来拥有必要整页flex根，不套新页面包装；四容器可用高度需实际复核。
- 既有page test只setData及快照，没有真实手势/事件断言，不能证明B02通过。模块人工注意中的旧SDK调查本轮重新核对，不能沿用为新证据。

## 2. 本轮能力线索与复现入口（推进中）

- [官方scroll-view文档](https://doc.dcloud.net.cn/uni-app-x/component/scroll-view.html#web-蒸汽模式下拉刷新)现在明确Web Vapor不支持下拉刷新；[Web编译说明](https://doc.dcloud.net.cn/uni-app-x/web/)也列出该限制。自定义refresher的官方契约要求显式宽高、slot="refresher"、父级四事件，Android/iOS不能放首个子节点、鸿蒙放末尾，支付宝不支持自定义该槽。仓库末尾写法符合此契约。
- 当前SDK包`@dcloudio/uni-h5`版本`3.0.0-dev-1794377569`；需查实际`dist-x-vapor/uni-h5.es.js`（**不是支持旧VDOM的dist-x**）。当前ScrollView props只含direction/scroll定位等，emits四个普通scroll事件；setup仅读取slots.default，未见refresher props/事件/slot消费。ListView等其他代码的refresher字样不证明ScrollView支持。
- 新最小复现`tools/uni-refresh-box/fixtures/capability.uvue`分别对照官方末尾slot、Vue具名槽、独立原生View提示；所有都使用同一父属性/四事件，另显示普通scroll事件。程序距离/刷新按钮只验证提示状态，不能计为真实下拉。`prepare-fixture.py`从指定提交git archive创建私有临时官方构建工程，不改真实全局入口。
- 本轮只读源码tar与隔离工程：`/private/tmp/refresh-time-review-7f01007-20261215/`；正在完成官方构建与CUA实际下拖/DOM对照。**B02暂未修；是否可在组件层修复以新实际证据为准**。

## 3. 本轮实际复现与根因结论

- 官方5.42 Web Vapor隔离Build complete。实际使用`dist-x-vapor`，不是从dist-x中找到旧实现便声称支持。7f01007完整示例390×844初入时四区都显示提示；各区实高139px，未刷新的数据始终3/3/3/3。实际鼠标下拖未触发刷新；本次未用合成refresher事件或直接调用业务refresh函数作手势证据。
- 最小复现官方末尾slot模式：父宿主358×180，idle滚动高度178、scrollTop0；`refresher-enabled="true"`落在宿主属性，刷新提示作为普通内容跟在3项后。鼠标从内容内向下拖155px后，distance0/refreshing=false/count3，四类refresher事件数组为空。原生View提示对照同样进入内容，排除RefreshBox内部渲染吞掉整个手势的解释。
- 具名`#refresher`模式：提示不再渲染，三项数据及事件0保持；因此不是可采纳修复。长列表普通scroll实测scrollTop452、scrollHeight630并新增scroll事件，说明宿主正常滚动，缺的是专用刷新消费链。ListView/Waterflow虽有refresher槽字样，当前实现最终仍转交同一ScrollView，本轮不把换宿主当捷径。
- 提示本身的公开输入仍工作：真实UI将distance45→46，currentState0→1、文案“下拉刷新”→“松手刷新”；自定义loading槽传入state2并与“正在刷新”并列；程序结束可见state3/已完成。这只验证提示/props链，不核销手势。浏览器console无error/warn。
- **根因与边界：B02仍未修。** 当前官方文档、实际SDK源码与本轮实际DOM/事件吻合；缺整条ScrollView refresher消费链，无法靠提示组件的CSS或换槽补回。生产未隐藏提示、未换SDK/宿主、未接私有DOM桥。物理触摸与原生/MP本轮未验，不把鼠标结果外推为它们也失败。
- 仅保留真实合并图`效果对比/RefreshBox/01-7f01007-B02宿主能力-亮暗对照.png`，左官方slot现状、右具名槽失败对照，**两边均未修**，不是精修after。图内明示390×844、隔离dark及鼠标/触摸边界；测试页有显式主色externalClass，所以图中蓝色提示是定制实例，并非生产默认配色更改。

## 4. 可逐项review修改清单

以下RF编号是未来可实施清单；本轮生产功能/CSS未改，不能将建议目标写为已完成。吸收的是清晰层级、稳定比例与反馈方法，保留品牌蓝/uni图形、提示身份和跨端宿主差异，不照搬菜单/field/React实现。

| 编号 / 性质 | 当前 → 推荐目标 | 具体位置与行为边界 |
| --- | --- | --- |
| RF01 / 视觉推荐 | 默认根30px横排、圈14px、文字14px/未显式行高、间距4px → 根仍30px，圈建议16px，文字14px/20px，间距建议6px | `.uni-refresh-box-buildin`保持；`.uni-loading-class-buildin`两尺寸、`.uni-text-class-buildin`line-height/margin。仅待review的3个尺寸角色；loading-class原20/24px与text-class显式定制必须覆盖，不增加min-height挡住原更小定制。 |
| RF02 / 视觉保持 | 透明背景、无边框/圆角、居中次级前景 → 保持 | 它属于下拉提示，不加白卡片、焦点框、阴影或整行点击态；默认已有`--uni-secondary-text`及dark fallback沿用，不新增变量。主题由背景宿主和现有token共同决定。 |
| RF03 / 状态保持 | pull / release / loading / complete / restoring → 保留5态及公开数值0–4 | `currentState`/`tipText`及五语保持；默认complete=''、归位文字为空。不添加刷新成功/失败/禁用/错误新API；请求错误由使用者负责。 |
| RF04 / 长内容与纯图形 | 当前总有Text，显式空串仍占左margin；法文较长 → 建议仅当tipText非空渲染原Text，给Text可收缩/自然换行的最小布局 | 一处原Text的v-if与该Text的flex-shrink/min-width（App CSS支持须先静态+实际验证）；无新增节点，空态删除1个Text。不改用户loading槽结构；行高20且30px根下长文是否需要使用者调高，先按320px法文验证，不能裁掉后宣称通过。若需要根自然增高而改变固定30契约，另列用户选择，不偷偷改为min-height。 |
| RF05 / 公开定制保持 | loading槽只能换图形，README曾称整个刷新区 → 准确说明槽仍与Text并列 | 本轮已最小更正文档。纯图形传pulling/loosing/loadingText空串；完整内容替换可用三个空串+loading槽现有能力，不新加default槽或状态prop。root class/style仍定方向/高度，两个externalClass各自职责保持。 |
| RF06 / 功能候选，独立于B02 | 完成态300ms里重启refreshing仍被resetting压成3；timeout未在卸载清理 → 建议保存唯一完成timer，新refresh时清理旧timer并重置resetting/restoring，卸载清理 | `refreshing`watch与新增onUnmounted，仅一个timer句柄/O(1)，删除旧待执行timer；无轮询/新监听/测量。当前真实源码+SDK Vue真实挂载/卸载探测：mounted errors0，新refresh state3而要求2，实际Vue卸载后pending1而要求0，见state-boundaries.log。**本轮未改生产，不以B02为由扩成状态机重写**；实施前将这两项变为正式修前失败/修后通过，保留正常3→4→0及原生restore顺序。 |
| RF07 / 阈值保持 | 子threshold=45，超过（>）才state1；父scroll-view阈值另传45 → 保留，示例明确两者同步 | 不能只把提示threshold改为>=来冒充手势修好；0/44/45/46/自定80都要验，原API文案的“超过”不改变。max-distance由父拥有，本组件旋转上限不是刷新阈值。 |
| RF08 / 示例职责 | 四个父容器已有末尾slot及四事件 → 保留原生/微信接线，明确Web Vapor/支付宝能力限制 | 建议在已存在介绍Text补一句支持边界，不把页面改成“四个手势兼容容器”。若用户选择显式Web按钮fallback，必须先审其交互与事件/展示职责；它不是B02下拉刷新完成。示例计时器4份1.5s完成逻辑可另补unmount清理，不重写数据/刷新接口。 |
| RF09 / 文档修正（本轮已做） | 暗示任意host即用、loading槽替整个区 → 支持宿主前提、Web Vapor/支付宝限制、图形槽职责 | 仅readme用途段两处最小更正；不写节点/像素/定时器/批次/验证结果。不把具体本机版本号永久写成所有未来Web限制。 |
| RF10 / 键盘与触摸职责 | 提示没有可点击动作 → 不加tabindex/cursor/keydown | 真正手势与滚动由父负责；可访问的业务刷新按钮如需应由使用者/示例提供，不能把Text“下拉刷新”变按钮悄悄改变交互。触屏手势/取消/多指与浏览器滚动冲突不是本提示组件既有职责。 |

RF01/04是新默认视觉/节点选择，须随本完整方案review再实施；本轮已授权的B02调查不等于这些视觉已批准。G0全局新增/修改/删除均0，G1/E1/A1未进入。

## 5. 可执行路线与取舍

| 路线 | 可做的具体工作 / 成本 | 能否核销B02 / 推荐 |
| --- | --- | --- |
| RB-C0 维持提示契约，声明宿主限制 | 保留生产结构/props/事件职责；最小复现和必要README边界已交付，视觉按RF01–04另review。App/微信走原父refresher，Web Vapor不承诺手势；可由业务自行提供显式刷新按钮 | **本轮推荐**。B02仍未修，不能因为不显示或文档说明就核销；不需SDK/API/节点/监听增量。 |
| RB-C1 官方宿主能力到位后复验 | 在临时工程换已正式支持Web Vapor的官方工具链后，先跑同一最小复现，阈值/四事件/triggered复位均真通过再讨论支持；本轮不安装/升级SDK、不提高最低SDK | 可作为以后核销门槛；目前官方明确缺能力，不等待不存在路径。若将来只有高版本支持，另审向后策略，不能直接抬最低版本。 |
| RB-C2 独立Web手势宿主 | 新的受控父容器负责scrollTop边界、pointer/touch取消、阈值阻尼、触发锁、回弹、触摸滚动协商、程序结束和卸载；RefreshBox仍只消费props | **需另行确认新职责/公开契约**。至少一个滚动宿主+提示出口及一套手势监听/动画状态，不是G0 CSS或“换View”零成本；不在RefreshBox内部注入、不依赖SDK私有DOM/事件。不在本轮生产实现。 |
| 拒绝的捷径 | 改#refresher、idle时v-if隐藏、伪造refresher事件、复用SDK私有root/scroll controller、把RefreshBox变全套ScrollView | 都不接受为B02修复；已完成具名槽/原生View对照，无需继续堆无效变体。 |

推荐先交付RB-C0与完整视觉方案，再由用户一次review RF01/04及是否另立RB-C2；RF06为已授权的现有正确性缺陷，现已单独修复，非新视觉review项。不反复要求已授权的隔离实验许可。旧VDOM存在refresher实现不等于本项目可切渲染模式，切VDOM不在本轮。

## 6. 逐文件与成本账

| 文件 | 本轮实际 / review后候选 | JS / CSS / 节点与兼容成本 |
| --- | --- | --- |
| `uni_modules/uni-refresh-box/components/uni-refresh-box/uni-refresh-box.uvue` | 本轮0改；候选RF01/04/06 | RF01仅局部CSS；RF04原Text加条件，新增0、空文案减1节点、每次state更新增加一次空串判断；RF06仅唯一timer句柄及卸载清理，不新建手势链。现有每次distance一次transform写保留，无布局读数。 |
| `pages/uni-ui/refresh-box/refresh-box.uvue` | 本轮0改；候选RF08介绍/完成timer清理 | 不动公共入口/外部class归属、四组默认值或槽样例；不新增组件包装，只调整已存在Text及最多4个已有timeout的持有/清理。若另加fallback按钮则单独列节点和事件。 |
| 模块`readme.md` | 本轮最小用途/职责/限制更正 | 使用者必须知道的宿主边界与loading槽职责，非实现账；后续仅实际用法变化再改。 |
| 模块`人工测试注意.md` | 本轮补新复现位置/适用边界；其余历史事实保留 | 区分本轮Web鼠标/状态、待真机；不将支付宝写为自定义slot已支持。 |
| `tools/uni-refresh-box/fixtures/capability.uvue`、`prepare-fixture.py` | 本轮新增可重建官方工程的最小复现 | 仅隔离页面有事件计数/程序props按钮；生产0新增监听/节点。用git archive冻结基线，临时App/pages/Vite只存在私有目录。 |
| `tools/uni-refresh-box/tests/state.test.cjs` | 本轮新增6项真实setup/SDK Vue回归 | 不镜像手势/推算DOM；保护默认、阈值、五语、空串、完整复位和图形槽ref缺省。不能把这6绿称B02修复。RF06未来另加真实失败断言。 |
| 本方案与效果图 | 本轮完成 | 最终目录只留合并PNG；单图/测量JSON核查即删，不增加截图README或重复报告。 |

当前生产RefreshBox结构仍根View+fallback Loading+Text（Loading内部为SDK职责）；自定义loading槽节点由使用者决定。RF04不会把非交互根flat导致slot位置丢失，不为了flatten冒宿主布局风险。所有候选保持既有ClassString props/externalClasses、state数值、loading.state槽名/参数，无新增公开事件/样式API/私有主题变量；如果未来要迁移这些职责，必须单列确认。

## 7. 分平台验证矩阵与验收门槛

| 范围 | 必测输入与场景 | 通过定义 / 本轮结果 |
| --- | --- | --- |
| 提示状态 | 默认0；44/45/46；动态threshold80；refreshing=true；结束300ms；restore dy0；再次下拉 | 文字、currentState与paused一致，默认/自定/显式空串分别正确；本轮6项源码回归及实际UI状态通过。无需错误/disabled新状态。 |
| 并发/销毁 | 完成300ms内重开refresh；结束两次；卸载；loading槽动态替换 | RF06已准确复现3压住2及残余timer，未修；未来修复必须正确失败→通过，正常完成/归位语义不变。 |
| Web Vapor宿主 | 官方slot、named对照、原生View提示；短/长列表、鼠标下拖与普通scroll、program triggered | 本轮真实失败已记录，**不支持手势、B02未修**。物理触摸未验；未来必须低于阈值不触发、越阈值一次refresh、业务结束一次restore、取消abort、二次刷新都实际成立。 |
| Android/iOS/Harmony | 官方父slot末尾、各最低版本、打开后下拉/取消/完成/短列表/长列表/切页卸载、旋转 | 不用编译代替触摸。Android不把refresher-enabled true简写，核对overscroll默认/显式设置与自定义区域是否正确；鸿蒙末尾/root slot现有兼容保留。本轮未操作设备/IDE，真机未验。 |
| 微信 / 支付宝 | 微信自定义refresher/triggered与五态；支付宝按官方不支持自定义slot排除 | 不能用ifndef WEB假定统一支持。当前声明支付宝x保持；建议后续示例条件排除自定义内容并说明，不能展示假成功。微信本轮未运行。 |
| 视觉与定制 | 320/390/1024px、两主题、法文长句、空文案、竖排46、loading20/24、两externalClass、loading槽state | 默认和定制均需真实DOM/可见性；RF01变16不覆盖显式尺寸。宿主正常时idle应由宿主收起提示；提示单独preview初始文字可见不是组件把refreshing设true。 |
| 无障碍/动作 | 提示作为信息，真实父下拉及业务按钮、系统减少动画与大字 | 不加无意义tab；自定义loading动画归用户；不用Paused固定图片冒充动作状态。系统主题/原生字体未验。 |

正式实施顺序：冻结同一基线→RF06事件/生命周期失败回归及已授权修复→RF01/04经视觉review后再实施→支持平台父宿主实际手势→定制/长文→合并图与清理。与其他组源码无依赖，不要求FormItem/Loading/ScrollView修改；需要SDK支持时留在RB-C1，不跨归属擅改。

未来视觉前后图至少①390×844默认/阈值/刷新/完成两主题；②320×844法文长句、空文案、loading槽/竖排；③1024×800父容器默认与定制，固定同数据/尺寸/状态左before右after。异步完成用事件/绑定断言，不能靠静态图代替。

## 8. 本轮完成、复跑方式与决策

- 官方隔离构建成功，源码冻结7f01007；可重建：`python3 tools/uni-refresh-box/prepare-fixture.py /private/tmp/<新的空目录>`，使用官方CLI的UNI_PROJECT_TYPE=hbuilder、UNI_HBUILDERX_PLUGINS、UNI_INPUT_DIR=返回fixture、UNI_OUTPUT_DIR=fixture/dist、UNI_APP_X=true、UNI_APP_X_VAPOR=true后`node <plugins>/uniapp-cli-vite/node_modules/@dcloudio/vite-plugin-uni/bin/uni.js build -p h5`。默认路由`pages/probe/refresh`，页面实际复现路由`pages/uni-ui/refresh-box/refresh-box`。临时预览服务只本机随机端口，勿动他人服务。
- 基线提交内23份测试**225项全部保留通过**，加本轮RefreshBox6项共231/231通过；日志`/private/tmp/refresh-time-review-7f01007-20261215/baseline-tests.log`。不是“手势6项通过”。已有page setData/快照测试没有连接uni-automator，本轮不声称运行。
- 本轮只生产README必要更正，组件JS/CSS/模板/示例/公共配置均未改。新视觉和RF06仍在方案阶段；B02明确未修，RF06旧问题未核销。主调度负责公共台账，本窗口不写bug/剩余/总入口。
- 用户review项：推荐RB-C0及支持边界；RF01圈16/间距6与RF04空Text条件是否采纳；RB-C2新手势宿主需单独授权、不能隐含进本提示组件。RF06已作为现有正确性问题执行，无需重复批准。
- TimeFormat固定12/#999的可读性/性能最小证据另见`TimeFormat精修方案-review.md`，生产默认未改。真实App/MP、系统主题、物理触摸和原生性能仍未验；暗色仅隔离激活既有规则。
- 收尾：RefreshBox组件/完整示例及TimeFormat组件3文件×六平台官方预处理/SFC script/template/App CSS静态检查通过，仅语法/样式可解析，不代表支付宝refresher或原生运行。生产RefreshBox/TimeFormat组件及两示例与7f01007逐字一致；本轮生产仅RefreshBox README必要用途更正与人工说明。`git diff --check`本组通过。
- 自己的IAB标签6已关闭、viewport已恢复，52056/session27761临时服务停止；6张临时单图及测量JSON合成核查后删除，最终RefreshBox目录仅1张合并PNG，TimeFormat仅tmp一张候选合图，源码/构建与测试日志保留。未操作IDE设备、未改他人源码/公共台账、未提交/推送。根因与可实施边界已通知本线程，可交root汇总review。

## 9. 按root追加分派：只读交叉review DragCell

- 已只读核对7f01007→当前组件约220行交互增量及现有`tools/uni-drag-cell/tests/interaction.test.cjs`。实际已扩为30项，当前Web30/30、App Android预处理28/28且2项Web专属跳过。用git show7f01007冻结源跑同一套测试，准确4过26败，非仅装载器失败；日志`/private/tmp/refresh-time-review-7f01007-20261215/drag-cross-before.log`。没有修改DragCell源/测试、重拍对方图或操作IDE/设备。
- **结论可接受，未发现阻塞**。正常提交的`resetDragState`先递增代次并清空context，再releasePointer（组件446–450）；release前先清pointerTarget/id，因此lostpointercapture即使同步重入两个取消绑定也无法再匹配context或撤销提交。外部lostcapture/cancel先回滚，随后pointerup也因context为空不提交。每次只有一次正常update/change，取消和无位移没有提交。
- 私有只读补验5项全部通过：普通/手柄两种normal up在releasePointer内重入cancel与handle-cancel仍提交一次；lostcapture先取消再up不提交；异步测量期间同长度父数组替换后旧读数不写缓存/不激活；删除父回写保持剩余id，下一次手势重新测量并可继续排序。日志脚本`/private/tmp/refresh-time-review-7f01007-20261215/drag-cross-extra.cjs`复用对方真实预处理源码与SDK Vue调度，不用空watch，不称真实浏览器capture事件验收。
- pending移动>10会reset并取消timer；早up、配置变更、卸载使旧query回调及then激活都失效。两个rect回调各检查version/unmounted，旧读最后到达不能覆盖新手势cache；原cache未物理清空不等于失效失败，因为新手势每次重新query且只有当前代次可提交。删除只splice掉对应id，父同序ack经浅逐项比较保留id；不同同长度数据/原数组顺序长度变化正确优先显示，配置计算值变化会回滚预览。
- 成本核对：每item/handle各新增1个lostcapture监听，非全局；新增若干标量/context id，无新节点/CSS/observer/轮询。每次激活仍1query读取容器+全项，move不新增测量。model浅slice+逐项比较为每次通知O(N)，真正替换再复制/建id O(N)，不是0成本；同步多次逐项修改可能重复这一工作。原move碰撞O(N)或网格轴扫描、预览呈现查找累计O(N²)是既有成本，本轮未重构，不冒称大列表/原生性能已通过。
- 保留边界：Web现有touch-action:none未改，长按前原生pan兼容不能由pending handler测试证明；普通完整350ms长按后真实移动、物理触摸/原生slot与删除proxy仍未验，B09不据30绿直接核销。测试中pointer/测量/时钟是受控输入，本次复审仅证明相应状态/事件边界，不新增隐含的键盘排序或自动边缘滚动能力。

## 10. RF06最小修复完成与最终稳定通知

- 依据主调度明确分派，RF06是已授权的现有正确性/卸载缺陷；本轮立即执行，未再次申请实验或实施许可。RF01/RF04仍仅方案，B02仍为SDK宿主缺能力而未修；不扩大CSS/模板/README。
- 先冻结未修源码`/private/tmp/refresh-time-review-7f01007-20261215/rf06-before.uvue`，SHA256 `241e455dc0b09836f1ec81903e2b6a237083e89ada589ca013ee50a21d5d20f0`。测试装载器改为**SDK Vue真实createRenderer挂载/卸载**，props/watch/nextTick真实执行，时钟受控；不再仅effectScope模拟销毁。新增两项RF06测试用该冻结源准确失败在`state 3 !== 2`和`pending timer 1 !== 0`，不是装载失败。日志`rf06-before-tests.log`保留。
- 组件最小JS：新增唯一`completeTimer`句柄与清理函数；每次refreshing实际变化先清旧timer，true时清resetting/restoring并返回刷新态2，false且旧true时按原逻辑设完成3并启动唯一300ms timer，callback清句柄再转归位4。原pullingDistance归零/新下拉逻辑保持；onUnmounted只清timer，不伪造新提交/重置事件。无新API/事件/slot/state数值，无模板/CSS/节点/全局/SDK/依赖/最低SDK变动；每次状态变化/卸载仅O(1)工作，仍最多一个300ms任务。
- `tools/uni-refresh-box/tests/state.test.cjs`现8/8：原6项保持，新增restart在首完成期限前重新结束后的新300ms不会被旧期限提前结束、正常3→4→0、唯一pending timer、真实unmount清空且迟后不写状态。源码回归不声称原生手势通过。基线23份225项+本组8项**233/233通过**，日志`rf06-baseline-tests.log`；两项精准修前失败另有日志，不拿绿测试掩盖原错误。
- 工具fixture仅新增“结束并立即重启”程序按钮，在false/true之间await真实nextTick，再从组件公开ref读取即时currentState记录。实际官方5.42 Web Vapor最终构建：即时记录2，loading槽state2及“正在刷新”一致；正常结束实际出现3/已完成，归零回0；显式空loading文字仅留下原自定义图形，console无error/warn。refresher事件始终0/条数3，明确这是**程序状态验证，不是下拉手势验收**；未注入私有事件。
- 三文件×六平台官方预处理/SFC script/template/App CSS静态检查通过；正式Web Build complete，`fixture/rf06-build.log`保留。隔离工程因基线无tsconfig曾提示读取tsconfig失败但构建完成，该非致命工具提示不当作运行错误消失；未改生产配置来消音。RF06前后完整template/style逐字相同，故不新建静态截图冒充行为证明，既有B02合图保持其明确“均未修”说明。
- 本次实际增量文件：RefreshBox组件uvue（仅上述script）、tools的state.test.cjs及capability.uvue、本方案和模块人工说明；README本次未扩写。先前最小用途更正仍保留。自己的IAB标签7已关闭、未改viewport，61639临时服务已停止；无本次单图/JSON新增，临时编译结果JSON删除。未操作IDE/设备，App/MP实际运行仍未验，未暂存/提交/推送。**RF06实现已稳定，可交主调度统一review。**

## 11. UI优先：真实视觉候选交付

- 本轮停止SDK/B02/计时器继续调查，保留已有修复。独立冻结**当前真实源码（含RF06）**到`/private/tmp/refresh-time-ui-candidates-20261215/before`，不是拿旧7f01007未修版当before；after仅RefreshBox的RF01/RF04和TimeFormat次级文字色。生产模块、README、示例、测试/API/全局CSS均未写，未跑全库回归。
- RefreshBox候选只把圈14→16、文字保持14并设20行高、间隔4→6；RF04仅在原Text上加非空展示条件和可收缩最小宽度，不增加节点/状态/手势/接口。两份组件script逐字相同，正常根30px不变，空文字少1个Text。程序props展示pull/release/loading，完成态通过原refreshing true→false的真实300ms状态采集；自定义三点图形走原loading槽。图中不是Web真实下拉，B02未核销。
- **实际收益**：默认圈与14px文字的重量更接近、行内呼吸更均衡；390px内的长提示从挤走图形/末尾裁切变成完整两行，图形和文字仍相互留白；空提示没有多余Text占位。TimeFormat保持12px、正文/列表位置完全不变，浅色时间更清楚，次级背景的层次更连贯。页面版式在before/after一致，不用改页面排版制造组件收益。
- **未满意点/明确保留**：短提示的差异很克制，暗色时间改善较浅色轻；长文示例使用已有root style给58px高度，固定30px本身未变成自动增高，调用方窄而长时仍需给足高度。loading槽自绘图形的尺寸/节奏仍由使用者负责；本候选没有扩成全区域布局或动画系统。
- 已逐张核对2张官方Web真实前后亮暗合并PNG（左当前冻结/右隔离候选）：[01 窄屏提示与内容时间](方案预览/RefreshBox-TimeFormat/01-提示与内容时间-窄屏亮暗候选.png)（390×1120同视口、裁取内容段）、[02 宽屏提示与内容时间](方案预览/RefreshBox-TimeFormat/02-提示与内容时间-宽屏亮暗候选.png)（768×1000同视口、裁取内容段）。图内明确“候选未合入/程序提示/暗色规则预览”；所有UI来自实际运行截图，没有重绘、拉伸或补字。此前TimeFormat三选一归档仍引用，不重拍同一信息。
- 两套隔离官方Web构建成功、实际浏览器无error/warn；这是视觉候选检查，不是原生/系统主题/手势验收。自身IAB标签8已关闭、viewport恢复、56403临时服务停止；临时8张单图/JSON合成核查后删除，只保留上述2张最终合图及隔离源码/日志。现在应围绕图中的比例、完整文字和时间层次review，不再以Bug列表或测试数量替代UI判断。

主调度归档补充：TimeFormat候选合图已保留到`方案预览/TimeFormat/01-12px与文字角色-亮暗候选.png`，便于直接review；不是生产after。最终统一289项及本批源文件一致性由总入口第19节记录。
