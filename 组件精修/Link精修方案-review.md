# Link 精修完整方案（仅方案）

> **最新主线：UI效果优先。** 本轮停止主动扩查/实施下文LK功能项，仅以当前真实源冻结before，在`/private/tmp/rate-link-ui-20261215/after`制作CSS视觉候选并交实际合图。生产源/README/示例/测试/API/JS均未改；下方原“仅方案、未出图”属于此前核对记录，以本条及末尾为最新状态。目标是行内链接的细致可读，不为扩大差异改成按钮或换主题。

> 当前源码核对`7f01007`，实际仓库`uni-ui-x-release`；Link模块、内置页、README、示例/旧测试相对该提交无diff。本轮只写本完整方案，生产实施/视觉默认尚未进入本批授权；不改源码/README/示例/测试，不新开窗口或跑共享225，不生成假before/after。
>
> G0全局CSS新增0、修改0、删除0；不改公共入口/配置/SDK/依赖，不增加公开props/external class或私有主题变量。参考shadcn的文字层次、清楚且克制的状态、稳定几何，保留uni-ui蓝色下划线文字链接和当前打开策略，不能改成按钮/菜单。

## 1. 当前文件与公开职责

| 文件/位置 | 当前事实 |
| --- | --- |
| `uni_modules/uni-link-x/components/uni-link/uni-link.uvue` template | 一个Text，默认slot，内联underline，click调openURL；Web tabindex0/keydown。没有原生a元素、role/href属性或独立操作图标。 |
| 同文件props/options | href默认空、target默认_self、blankFallback默认turn-self；options为name/styleIsolation:app，没有externalClasses或defineExpose。普通class是示例的现有定制入口，不能新增field/value类。 |
| 同文件openURL | href.trim；空字符串error。_self用encodeURIComponent进入组件自带webview页。Web_blank用window.open，null后按回退；APP调用已声明的uts-openSchema并catch；MP无法外开，按分支回退。 |
| 同文件locale/getLocaleMessages | 简繁英法拉丁/未知英文已有文案，应用语言在setup读取一次；不承诺不重挂时动态切语言。原生未知异常message保留原文。 |
| 同文件CSS | 色为--uni-link（#007aff/#409cff），字号/行高继承，padding1px、align-self:flex-start；focus而非focus-visible，1px透明primary-focus内轮廓，cursor:pointer。没有hover/pressed专门反馈、宽度约束或长URL断行声明。 |
| `uni_modules/uni-link-x/pages/link-webview.uvue` | 一个web-view，onLoad对url decodeURIComponent，错误弹窗固定Error:前缀+宿主errMsg。是否框架已解码要走真实路由核对，不能据一行代码断言双解码已坏。 |
| `readme.md` | 已覆盖三种策略、平台约束/页面注册、键盘Enter/Space；承诺none会error。target属性JSDoc说小程序会复制，和当前默认turn-self不一致，README当前更准确。 |
| `pages/uni-ui/link/link.uvue` | 默认/20px class、href、_self/_blank、copy-link-modal/none、空href及最近error均有；没有长URL、行内相邻文、多行插槽、动态props和repeat操作场景。 |
| `pages/uni-ui/link/link.test.js` | 只setPageData写lastEvent和整页快照，不是真正触发empty-href/error/open/fallback；无Link tools回归。 |

只保留3 props、1 error(string)事件、默认slot；没有disabled/readonly/loading/error外观、success/click事件或公开方法，不造新能力。href空是当前可点击报错示例，不自动设为disabled或移出Tab。_self是应用内页面而非Web location.assign，不能为了更像HTML链接改语义。现有uts-openSchema依赖保留，不能提高最低SDK或替换插件。

## 2. 故障、静态风险、视觉选择分开

| 编号 | 当前→建议目标 | 证据/实施门槛 |
| --- | --- | --- |
| LK01 MP none | **处理器级已复现**：官方mp-weixin预处理后的实际openURL，target=_blank/blankFallback=none，actions和error都为空。→发一次适当的本地化error，不导航/复制/弹窗。 | 与README“none触发error”一致。先加同一实际源码各平台回归，其中MP必须修前失败/修后通过；MP不能外开不是浏览器拦窗，内部locale增加准确的“不支持外部打开”提示，不复用不准确popupBlocked。0节点/1分支，不改其他策略。尚非小程序真机证据。 |
| LK02 Web repeat | 源码keydown忽略repeat，每次Enter/Space都openURL。→preventDefault保留，repeat仅消费默认动作，不再次打开/发error。 | 先实际长按650ms和真实事件计数复现，确认无keyup/SDK合成click双开；仅Web一个repeat guard，不加全局debounce/锁或丢弃正常第二次用户操作。 |
| LK03 JSDoc职责 | target说明笼统说小程序复制→改为“不能系统外开，按blankFallback回退”。 | 源码/README默认turn-self已明确，属于必要公开用法纠正；不是将README改成内部实现清单。 |
| LK04 Web异常 | window.open只处理null，抛异常是否漏error/回退是**静态疑点**。→若实际环境/可控失败宿主证实，按同一既有fallback处理，不静默吞错。 | 测试中throw只证明分支未catch，不证明浏览器常态会throw。先分清浏览器行为与SDK；不顺手新增URL协议白名单/超时/取消/导航服务。 |
| LK05 内置页解码/错误 | decodeURIComponent缺异常保护，固定Error前缀，均为**支持页待核对项**。 | 用真实navigateTo/onLoad传中文、query、%25/%2F/畸形%与web-view失败，确定真实解码次数后给最小候选；不提前重写路由或把未知宿主错误全文翻译。支持页国际化前缀若要共享locale另列文件成本，主清单先不动。 |
| LK06 动态语言 | setup固定appLanguage→本G0保留当前生命周期语义；五语/未知要按当前实例初始化验。 | 若明确要求不重挂更新，另确认在每次操作读取语言的局部候选，不新增语言监听；不把“未实现动态语言”直接算成已有承诺故障。 |

LK01为明确契约最小修复，LK02先补真实事件门槛，LK03直接文案纠正；LK04/05不因静态风险扩大实现。本轮只有实际源码处理器核对，没有打开外部网站、剪贴板写入、页面跳转或真实MP/APP运行。

## 3. 逐项默认样式与内容目标

| 编号/职责 | 当前→建议目标 | 落点/约束 |
| --- | --- | --- |
| LV01 字体/行高 | 当前继承→**继续继承上下文**，行内链接应与相邻正文同字号/行高，不硬设14px或32px field高度。 | 验收14/20与16/24正文、已有显式20px class及系统大字；不固定line-height裁掉定制字体。默认slot不加承载Text/标题/副文新API。 |
| LV02 颜色 | --uni-link #007aff/#409cff→保留。下划线正常态就存在，不只靠蓝色色差。 | `.uni-link__anchor`及dark fallback；不换黑白主题，不将普通链接改主要按钮背景。当前light小字对比仍有全库已记缺口，G1未批准，不宣称全面WCAG通过。 |
| LV03 hover | pointer/持续下划线→保留色值，Web hover下划线厚度建议2px，不改变字重/字宽。 | text-decoration-thickness仅Web，实际SDK Text/slot继承不成立时保留原下划线，不新增节点/JS模拟线。 |
| LV04 focus | :focus透明1px→Web :focus-visible不透明--uni-link 2px内轮廓，offset -2px、radius2px；鼠标点击不额外常驻环。 | 父overflow可能裁切外轮廓，不能简单改正offset；当前Link是否触发尚未实测。没有边框宽变化/布局位移；2px若压住正文或长行轮廓不完整，先实测再选局部修正。 |
| LV05 active | 无专态→建议Web按下用现有--uni-hover-bg作轻底色，仍仅1px padding和下划线；不新增阴影/scale/动画定时器。 | 同一Text局部绘制；显式业务class背景/字体/颜色优先级必须实测，无important/私有scope补丁。若会盖过原定制，则保留原active，无需为反馈引入新公开类。 |
| LV06 留白/命中 | padding1px→保留；行内链接不膨胀到44px并挤散段落。 | 单独触屏动作由业务真实排版留空间，不加透明点击遮罩拦截相邻正文。没有图标/分组/分隔/圆角卡片职责。 |
| LV07 长文本 | 无明确宽度/断行→推荐root max-width100%、min-width0，继续align-self:flex-start；长中文/英文URL自然折行，不省略唯一可见链接文字。 | Web长无空格URL用overflow-wrap:anywhere（必要兼容word-break），限定Web；MP/App沿原Text原生换行，只有跨端真实解析/渲染成立的约束才合入。不向App无条件塞Web CSS，不固定整页/组件宽度。 |
| LV08 插槽/定制 | 默认slot任意现有兼容Text内容、class20px→保持原宿主和通用class落点。 | 测中英法/换行/嵌套Text/前后正文，根class颜色/字号/背景/尺寸仍实际生效；不照搬EasyInput值区包装、不把同一class套父子。 |
| LV09 状态边界 | 空href/打开失败→仍走error回调或已配置modal；不新增红色错误边框/loading/disabled prop。 | 无值不显示“占位框”；错误文案属于既有error回调/提示，不额外在链接下输出两份。 |

借鉴shadcn：链接与正文同节奏、下划线/焦点有秩序、按下反馈克制、长内容仍完整可读；uni-ui保留蓝色文字与现有打开路径，不照搬按钮尺寸/图标/DOM。字号继承和1px内距是行内文本的明确差异，不能为统一把链接做成菜单项。

## 4. API、平台与支持页边界

- 默认slot/普通class/三props/error名称和参数不增删；不新增external class或样式属性。Web可候选加`role="link"`到原Text，0节点；普通aria-label等根attrs是否稳定透传须实际核对，不加固定中文标签/新prop。保持现有Space+Enter双支持，不擅改为只有Enter。
- 事件只在打开失败或明确不支持时发error；成功仍没有success事件。回退turn-self和copy-link-modal原本不额外发“popupBlocked”error，不为统计方便改变次数。正常点击与非repeat键盘一次动作只调用一条打开策略。
- 不把native a作为G0替换：原生导航/下载/修饰键/上下文菜单会扩张行为，且_self当前走组件内置页；改<a href>或直接location是独立API/交互决策。
- MP none修复只补承诺的error，五语文案在现有内部表增加一键（5份字符串）。不伪造Web popupBlocked文案表示MP不支持。不改变其它MP默认turn-self/复制行为。
- 支持页仍要求项目注册；root pages.json本批不改。App openSchema成功但系统用户拒绝可能无失败回调是现有平台限制，不能用新增timer/应用onHide推测补“成功/失败事件”；README已有说明保留。真实域名白名单/基座插件/网络行为由对应环境验，不在线修改业务配置。

## 5. 逐文件清单与成本

| 文件 | 建议新增/修改/删除 | 成本/行为 |
| --- | --- | --- |
| `uni_modules/uni-link-x/components/uni-link/uni-link.uvue` | LK01/03，LK02实际门槛通过后加guard；LV03/04/05/07逐项CSS候选，role属性可单独选。LK04仅复现后最小纳入。 | 原1个Text+slot保持，节点/布局层新增0，外部slot成本原样；CSS只本文件。JS最多MP一个error分支、Web一个repeat判断及5个内部文案。无watch/RO/measure/timer/全局监听/持久锁。 |
| `uni_modules/uni-link-x/pages/link-webview.uvue` | 主清单**不改**；LK05真实路由/失败核对后才列最小解析/前缀候选。 | 原1个web-view，不加壳/加载/重试API；若需共享locale提取，应另列内部helper文件与调用成本，不顺带扩大。本阶段不建helper。 |
| `uni_modules/uni-link-x/readme.md` | 预计无需例行改：现三策略/平台/键盘职责正确。若LK05确认实际限制或class/换行职责发生必要改变，只补最短注意。 | 不写focus像素/guard/测试/重构/验收章节。现小程序none的承诺应由实现兑现，不能删文案掩盖。 |
| `pages/uni-ui/link/link.uvue` | 保留所有打开路径和20px class；补长URL/长中文法文、行内相邻链接、窄父容器/动态href与target、可观察error计数和状态。 | 沿原uni-h4/info/log，不增装饰卡片；新增仅实际对比文字/链接实例与必要日志，不给示例inline/deep/important兜底。动态props/失败提示用原API。 |
| `pages/uni-ui/link/link.test.js` | 等真实链接文字后点击空href、真实键盘并检查error来自组件；正常外开/回退用隔离测试目标，不以setPageData写日志自证。 | 不在回归中打开生产外站/复制真实用户资料；uni-automator不连则未验。 |
| `tools/uni-link/tests/state.test.cjs`（拟新增） | 实际源码/官方预处理/SDK Vue setup，覆盖3×平台回退、空href、语言/未知、键盘repeat；受控平台适配spy用于次数/参数，不代替真机。 | 没有新项目依赖；LK01修前0error修后1，LK02必须加真实Web长按/Space滚动保护。原规则顺序不镜像到测试。 |
| 人工测试注意（需要才新增）、本方案、后续合并图 | 外开/注册页/白名单/插件/剪贴板与原生事件边界。 | 不改公共总入口、台账/全局；无模块文件删除，不新增截图README/重复报告。 |

样式可完成的长内容/焦点不新增JS；若简单根class定制在Web Vapor失效，独立SDK证据/具体候选交主调度，不能默认再加一层View或手写data-v/`^`。根Text在Web是span类文本宿主，键盘处理不新增第二份click监听；原生分支必须官方预处理比对。

## 6. 有意义验证矩阵

| 场景 | 必须证明的结果 |
| --- | --- |
| 默认/有值/空 | 默认slot文字、href前后空白、空href；空href仅1次当前语言error，无导航/复制/弹窗，不改成disabled。 |
| 三种target/fallback | Web open返回窗口/null/受控异常；APP成功/throw；MP三策略。none error次数/参数、turn-self编码路径、复制success/fail提示分别断言。 |
| 键盘/重复 | 真实Tab/ShiftTab/Enter/Space、650ms长按；preventDefault不滚页面，一次正常动作无合成click双开，repeat0次新打开；第二次正常按键仍接受，事件可冒泡但不被内部重复处理。 |
| 长内容/窄宽 | 320/375/768，120px父容器、相邻正文、多行/超长URL/中文/法文和嵌套Text；完整可读、无横向溢出、不同链接命中区不重叠。 |
| 定制 | 原20px class及14/20、16/24上下文，颜色/字号/背景/尺寸、根attrs透传；焦点/hover不改字宽或盖掉业务明确样式。 |
| 明暗/状态 | 正常/hover/active/键盘焦点同几何，opaque内环完整；系统主题与隔离dark规则区分。没有disabled/loading/error外观矩阵可造。 |
| 动态props/slot | 更换href/target/fallback/正文后下一次动作读取新值，正常成功不发error；语言按当前setup语义验，不默认重挂或增监听。 |
| 路由/webview | 注册/漏注册、中文参数、query/%25/%2F/畸形%与失败；真实onLoad/网络环境核对解码次数，不能只调用decode函数就改路由。 |
| 跨端与依赖 | 六平台真实预处理/TS/模板/App CSS；Web实际打开/失败UI，App已包含插件基座/正式包、小程序白名单/复制权限。受控spy不是真实网络/clipboard/系统浏览器通过。 |

实施顺序：冻结实际获批提交与同条件before→LK01源码失败/过→LK02实际Web重复保护→局部视觉与长内容→定制/打开路径→LK04/05候选是否达门槛→记录边界与合图。无跨组运行依赖；共享样式/内置路由全局配置若需变更，仅提出文件/原因由主调度安排，不能默认写入。

拟后续合图：①375×900正常/hover/focus/空href提示的亮暗；②320×900和768×900长URL/行内正文/20px定制；③有可见文案差异的MP none提示或支持页修复（仅真实环境）。同数据/尺寸/主题/状态、左before右after，异步打开/事件另断言，不以静态截图冒充回退成功。最终只保留合并PNG，临时单图/JSON删除；暗色编译规则不称系统主题或原生验收。

## 7. 当前交付与未验

仅本方案新增，源码/README/页面/测试/全局CSS未写；已读组件、支持页、公开声明、全部现有示例和两份旧页面测试，未重跑225、未新开窗口或生成假图。LK01仅处理器级证实，LK03为已证文案不一致；repeat/长URL/opaque焦点及Web异常/真实路由都需其对应门槛，未把静态疑点称已复现跨端故障。

当前无真实Link浏览器/真机验收证据，也未联网打开外部链接/写剪贴板。后续若没有App/MP环境，应完成可验证部分并明确保留外开、白名单/插件、原生排版/触摸和性能边界，不用更多推测替代验收。

## 8. UI优先隔离候选与实际画面（最新）

当前→候选：1px半透明focus→仅Web focus-visible的不透明品牌蓝2px内轮廓/2px圆角；长内容无明确约束→max-width100%/min-width0、Web overflow-wrap:anywhere；hover下划线2px、按下用既有hover-bg轻底色。保留蓝色、正常下划线、1px内距、继承正文16px/行高、原Text/slot宿主和显式20px链接。JS、API、模板、节点、打开策略均未动；没有LK功能修复、新监听/测量/异步工作，生产/全局CSS变更0。

实际观感：390px长URL由右侧内容被截→完整折行；1024px行内正文关系保留，键盘焦点由弱描边→清楚实线，状态不挤动文字。**普通短链接正常态变化很小**，未为显著差异换蓝色/加图标/卡片。仍不满意：必要长URL会在单词中断行，可读但不够优雅；内环较贴文字，跨行焦点和其他字号需后续实际审；品牌蓝的小字对比缺口未借本候选越界改G1。hover/active已进CSS候选，但最终合图只展示正常/真实键盘焦点，不额外宣称这两态完成截图验收。

最终合图同上为`方案预览/Rate-Link/01-390px亮暗-真实UI候选.png`、`02-1024px行内与焦点-真实UI候选.png`；图内注明隔离候选/生产未改及暗色规则预览。官方5.42 Web Vapor before/after构建成功，CUA实际390×900、1024×900；候选390页面scrollWidth=390，长链接实际宽350/右边370，20px定制保持；Tab到正文内链接的computed焦点为2px不透明蓝且实际可见。before源码SHA256 `f3d2ede418fd7bd3d0fb1a9aa9877c74333ed1b609c1a1eab38a45c8098943e8`，fixture在`/private/tmp/rate-link-ui-20261215`。

只做必要冒烟：真实Enter触发空href既有反馈，未打开外网/写剪贴板，未扩查LK或跑共享289。暗色仅激活隔离产物既有dark规则，App/MP/触摸/系统主题/原生性能未验。临时单图合成后删除、无测量JSON，自己IAB标签/viewport/55778服务已清理。借鉴的是正文节奏、清晰焦点与完整内容，保留行内链接及既有平台打开职责。
