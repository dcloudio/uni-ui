# uni-ui-x 规范检查与整改记录

> **2026-12-16 当前范围覆盖说明：** 用户要求撤回自行加入的非UI功能，功能对齐最新 `origin/dev=3bab51d`，保留最新修改。下文原“已修复”及测试数字为历史记录，不代表本轮保留。当前结论见[本轮回撤与样式修正](组件精修/本轮回撤与样式修正.md)及[本批测试清单](组件精修/本批手工测试清单.md)。
>
> 已回撤：B11 NumberBox blur保护、B07 DataCheckbox派生/动态状态处理、B08 DataPicker本地/云数据补丁、B09 DragCell新拖动状态链、B13/RF06 RefreshBox timer、H05 Forms新国际化/校验接口、CalendarView异步点击保护、F02 ExpandableText新增键盘入口。RefreshBox/IndexBar整组件按dev恢复；不再按旧台账继续修功能。B01/B05/B06外观承载及用户主动报告的B12 App挂载问题可保留；B04继续不加API。未验证平台/真实完整长按不核销。不新增自行发现Bug的修复任务。

依据 `AGENTS.md` 规范，对 `uni_modules` 下组件（含组件源码、readme、`pages/uni-ui` 示例页）逐项检查并整改。
范围：除未完成的 `uni-date-picker`、`uni-swiper-action` 外的全部组件。

图例：

- `[已修复]` 已直接修改。
- `[待确认]` 需人工确认或风险较大，暂未处理。
- `[已确认无问题]` 检查后无需改动。

---

## 一、全局整改

1. `[已修复]` **jsdoc `@uniPlatform` 规范化**（脚本批量处理 29 个文件）
   - 删除全部 `uniVer`；App 平台仅保留 `unixVaporVer`；mp/web 仅保留 `unixVer`；每个平台一行、不换行。
   - 涉及组件：backarrow-circle、badge-view、calendar-view、collapse-x、combobox、combox-x、data-checkbox-x、data-picker-x、data-v-marquee、drag-cell、easyinput-x、fab-button、forms-x、icons-x、index-bar、link-x、nav-bar-x、number-box-x、rate-x、refresh-box、tab-bar、time-format 等。

2. `[已修复]` **鼠标 / 键盘适配（web 条件编译）**：为可点击元素补 `cursor: pointer`、`:hover`；为可交互元素补 `:tabindex` / `@keydown`（Enter/Space）；弹层补 `Esc` 关闭、列表方向键与 Enter。参考实现 `uni-combobox`。

3. **编码事故（已修复）**：`pages/uni-ui/backarrow-circle/backarrow-circle.uvue` 曾被 PowerShell `Set-Content`（ANSI 编码）破坏，出现多处 `U+FFFD` 替换字符（如「按钮」二字被写坏为不可解析的字节）。已 `git checkout` 还原并用正确的编辑方式重做，当前全仓库源码 `U+FFFD` 计数为 0。后续一律使用专用编辑工具，禁用 PowerShell 写文件。

---

## 二、逐组件记录

### uni-backarrow-circle

- `[已修复]` Web 可点击区 `.back-circle` 补 `cursor: pointer`。
- `[已修复]` 组件 jsdoc 名称改为 `uni-backarrow-circle`；`click` 事件改为 `defineEmits<{}>` 并补 jsdoc（含 `@uniPlatform`）。
- `[已修复]` readme 删除「事件」表。
- `[已修复]` 示例页去掉单根 `<view>`；分段标题改用 `uni-h4`。
- `[待确认]` 组件仍通过 CSS 变量 `--uni-backarrow-circle-color` / `--uni-backarrow-circle-width` 暴露箭头样式（箭头由 border+伪元素绘制，externalClass 无法命中伪元素），readme 已说明。是否需要改为 externalClass 方案待确认。

### uni-badge-view

- `[已修复]` 移除 `badge-style` 属性（规范：不通过属性控制 css），样式统一走 `badge-class` 外部样式类；同步更新示例页与 readme。**破坏性变更。**
- `[已修复]` 角标 `text` / `dot` 节点补 `flatten`。
- `[已修复]` 独立 `text` / `dot` 根分支补 `v-bind="$attrs"`，消除 `Extraneous non-props attributes` 告警。
- `[已修复]` readme 重写为规范结构；修正示例页路径为 `pages/uni-ui/badge-view/badge-view.uvue`。
- `[已修复]` 示例页去掉单根 `scroll-view`/`view`（内边距改 `page`）；标题改 `uni-h4`；补 `always-wrap-with-content` 演示；`badge-style` 示例改 `badge-class`。

### uni-calendar-view

- `[已修复]` `CalendarDayExtra` 字段补 `@description` jsdoc。
- `[已修复]` readme 删除 属性/事件/方法/外部样式类 清单表，重写为规范结构。
- `[已修复]` 示例页分段标题改用 `uni-h4`；补 `goToMonth` 方法演示。
- `[待确认]` 运行期告警：`onExtrasMonthChange`、`extrasRangeText`（及新增的 `onGoToMonth`）被报「accessed during render but is not defined on instance」。源码中均已定义，疑为蒸汽模式 HMR 中间态或模板绑定问题，建议单独复现确认。

### uni-collapse-x（uni-collapse、uni-collapse-item）

- `[已修复]` 标题行补 `:tabindex` / `@keydown`（Enter/Space 展开切换）、`cursor: pointer`、禁用态 `not-allowed`、`:focus` 焦点环（仅 web）。
- `[已修复]` 根节点、`title-main`、标题 `text` 补 `flatten`（箭头因带 `transition` 拍平后过渡失效，保留独立节点）。
- `[已修复]` 暗黑适配标题/内容背景与文字、箭头颜色。
- `[已修复]` jsdoc 补齐 `change` 事件及参数、方法与方法参数、插槽及插槽参数。
- `[已修复]` readme 重写；示例页去单根 `scroll-view`、标题改 `uni-h4`、去掉带底色圆角分段、补 externalClass 与组件方法演示、暗黑适配。
- `[待确认]` 示例页 `is_open` 暴露值经 ref 读取可能为 Ref 对象，展示方式待定。

### uni-combobox / uni-combox-x

- `[已修复]` 空态文案 `无匹配项` 国际化（zh-Hans/zh-Hant/en/fr/la）。
- `[已修复]` web 下 `field`/`arrow-wrap`/`option-row` 补 `cursor: pointer`（禁用态 `not-allowed`、`:hover`/`:focus` 已有）。
- `[已修复]` `input-slot`、结果/候选/空态文字补 `flatten`。
- `[已修复]` 关键定位（`field` 的 `position`、浮层 `position: fixed`）改为内联 style，防外部覆盖。
- `[已修复]` jsdoc 清理遗留 `@property/@event` 列表，补事件 `@param`、方法与方法参数 jsdoc。
- `[已修复]` readme 重写；示例页去单根包裹、标题 `uni-h4`、补属性与组件方法演示。
- `[待确认]` `uni-combox` 全屏透明遮罩可点击关闭但未加 `cursor: pointer`（避免整页手型），是否要求补待定。

### uni-data-checkbox-x

- `[已修复]` web 下选项补 `cursor: pointer`、`:focus`/`:hover`（含暗黑）；选项补 `tabindex` / `@keydown`（Enter/Space 选中），禁用项 `tabindex=-1`。
- `[已修复]` 文字、选中标记、空态文字补 `flatten`。
- `[已修复]` 去除固定中文，空态/datacom 提示按语言国际化。
- `[已修复]` 事件补 `@param`；readme 增加职责分工、删除 `mode` 属性清单表；示例页去单根 `view`、标题 `uni-h4`、补 `value`/externalClass/datacom 与组件方法演示、暗黑适配。

### uni-data-picker-x（uni-data-picker、uni-data-picker-view）

- `[已修复]` 叶子文本/箭头/错误提示补 `flatten`。
- `[已修复]` 输入框 web 焦点样式；弹窗 `Esc` 关闭、关闭按钮 `tabindex`+Enter/Space；输入框 Enter/Space/ArrowDown 打开。
- `[已修复]` picker-view 层级 tab 与列表项补 `tabindex`、方向键高亮、Enter/Space 选择；css 补 `cursor: pointer`/`:hover`/`:focus` 与暗黑高亮。
- `[已修复]` 条件编译 `H5` 统一为 `WEB`；jsdoc 补齐（含 datacom 共享属性 `types`）。
- `[已修复]` readme 重写；示例页去单根 `scroll-view`、标题 `uni-h4`、补参数与 externalClass、方法与暗黑演示。

### uni-data-v-marquee

- `[已修复]` web 下文字补 `cursor: pointer`/`:hover`/`:focus` 与 `tabindex`（Enter/Space 触发点击）。
- `[已修复]` 补 `field`/`orderby`/`where`/`pageSize` 属性与事件 `@param` jsdoc。
- `[已修复]` readme 删除清单表；示例页标题 `uni-h4`、补 `where`/`page-size` 演示与暗黑适配。

### uni-drag-cell

- `[已修复]` web 下可排序项补 `:tabindex` / `@keydown`，方向键可移动排序项（等效拖拽）；`.drag-cell-item` 补焦点样式。
- `[已修复]` `modelValue` 补 `@default` jsdoc；readme 重写并补键盘说明。
- `[已修复]` 示例页去单根包裹、标题 `uni-h4`、补 `update:modelValue` 演示、暗黑与 `cursor: pointer`。
- `[待确认]` 插槽/手柄宿主容器（`.drag-cell-slot-content`、`.drag-cell-item-inner`）未拍平，建议后续评估。

### uni-easyinput-x

- `[已修复]` 清空/显隐图标 web 补 `:tabindex` / `@keydown`（Enter/Space）、`cursor: pointer`、`:focus-visible`。
- `[已修复]` `types.uts` 全部属性补 `@uniPlatform`；组件事件/插槽/方法补 `@uniPlatform`。
- `[已修复]` readme 增加职责分工；示例页去单根包裹、标题 `uni-h4`、补全属性/事件/方法演示与暗黑。

### uni-fab-button

- `[已修复]` 根节点 web 补 `:tabindex` / `@keydown`（Enter/Space 触发）；补 `:hover`/`:focus-visible`。
- `[已修复]` readme 重写；示例页去单根包裹、标题 `uni-h4`、定位改 `fixed`、暗黑适配。
- `[已修复]` App 编译崩溃修复：示例页 `page` 选择器内的 `padding: 15px 15px 0 15px` 触发编译器崩溃（见「三-5」），改为 `padding: 15px 15px 0px 15px`。
- `[已修复]` web hover 由 `filter: brightness(1.06)` 改为 `background-color`（规避 `filter` 兼容性风险）。

### uni-icons-x

- `[已修复]` readme 删除 Props 表、重写为规范结构。
- `[已修复]` 示例页去单根 `scroll-view`、标题 `uni-h4`、暗黑改 `@media`、可点击项补 `cursor: pointer` 与 `:tabindex`（Enter/Space 复制）。
- `[已确认无问题]` `uni-icons.uvue` 仅承载字形，无交互/无固定文案，jsdoc 已合规。

### uni-forms-x（uni-forms、uni-forms-item）

- `[已修复]` 新增 `locale.ts`，按语言国际化（zh-Hans/zh-Hant/en/fr/la）；`validation.ts` 去除硬编码「默认错误」，弹窗标题国际化。
- `[已修复]` 全部 props / 事件（含 `@param`）/ 方法补齐 `@uniPlatform`。
- `[已修复]` readme 增补职责分工与注意事项；示例页去多余根包裹、标题 `uni-h4`、交互元素补 `cursor: pointer`。
- `[待确认]` `validate.js` 内置旧版校验器仍有中文默认文案（遗留打包文件，改动风险大）；`uni-forms-item` 使用 `--divider-color` / `--forms-error-background-color` css 变量（对外暴露变量）。
- `[待确认]` 示例页未逐一演示 `errShowType="modal"`、`labelAlign="center"`、`setRules/setValue/reset/submit` 等。

### uni-index-bar

- `[已修复]` web 下索引条补 `:tabindex` / `@keydown`（上下方向键切换、Enter/Space 确认）、`.index-text` 补 `cursor: pointer` 与焦点样式。
- `[已修复]` Alipay 分支 `index-item` 补 `flatten`；暗黑适配索引文字/指示器。
- `[已修复]` readme 重写、修正示例页路径。
- `[已确认无问题]` 示例页根 `view` 为定位容器 + list-view 的必要结构，非冗余。

### uni-link-x

- `[已修复]` web 补 `cursor: pointer` / `:tabindex` / `@keydown`（Enter/Space 打开）。
- `[已修复]` readme 重写、删除 Events 表；示例页去根 `scroll-view`、标题 `uni-h4`、补 `href`/`target`/`blank-fallback`/`error` 演示与暗黑。

### uni-nav-bar-x

- `[已修复]` 返回箭头点击区补 `:tabindex` / `@keydown`（Enter/Space），`cursor: pointer` 移到真正点击元素。
- `[已修复]` 装饰箭头补 `flatten`。
- `[已修复]` 组件 jsdoc 补 `@property`；readme 重写、删除支持属性清单。
- `[已修复]` 示例页 `.txt-button`、mid 插槽可点击元素补 `cursor: pointer`。

### uni-number-box-x

- `[已修复]` 加/减按钮 web 补 `:tabindex`（禁用 -1）/ `@keydown`（Enter/Space）；图标补 `flatten`。
- `[已修复]` 暗黑适配按钮/输入框背景、图标线段、禁用色。
- `[已修复]` 事件补 `@param`；readme 重写。
- `[已修复]` 示例页去单根包裹、标题 `uni-h4`、补 `focus`/`blur` 演示、去掉固定深色圆角块。

### uni-rate-x

- `[已修复]` 可点击容器 web 补 `:tabindex`（只读 -1）/ `@keydown`（方向键调整）、`.rate-interactive` 光标；非只读才加交互类。
- `[已修复]` App 非蒸汽分支前景亮星补 `flatten`；jsdoc 补 `@property`/`@event`/`@default`/`@param`。
- `[已修复]` readme 重写、删除不存在的 `star-style`/`star-active-style`。
- `[已修复]` 示例页标题 `uni-h4`、自定义大小/颜色示例改 externalClass、新增暗黑适配。

### uni-refresh-box

- `[已修复]` `pullingText/loosingText/loadingText` 去除写死中文默认值，按语言内置文案（传空串仍表示不显示）。
- `[已修复]` 提示文字补 `flatten`；方法 `currentState` 补 jsdoc。
- `[已修复]` readme 重写、删除 Slots 清单；示例页标题改 `uni-h4`。
- `[待确认]` 示例页根 `view` 为多滚动容器分屏布局所需，保留。

### uni-sidebar

- `[已修复]` `list-item` web 补 `:tabindex` / `@keydown`（Enter/Space 触发、上下方向键移动高亮）、`cursor: pointer`。
- `[已修复]` 事件补 `@param`；readme 增补注意事项（含键盘操作、示例页路径）。

### uni-tab-bar（uni-tab、uni-tab-bar、uni-tab-content、uni-tab-item、uni-tab-midbutton）

- `[已修复]` `uni-tab-item` 根节点 web 补 `:tabindex` / `@keydown`（Enter/Space）与 `cursor: pointer`；badge 文本/红点补 `flatten`。
- `[已修复]` `uni-tab-midbutton` 插槽容器补 `flatten`；`uni-tab` 补 `@default` 与事件 `@param`。
- `[已修复]` readme 重写、删除事件与属性表。
- `[已修复]` 示例页 `tab-bar-midbutton(-notch)` 中间按钮补 `cursor: pointer` / `:tabindex` / `@keydown`。
- `[待确认]` `tab-bar-blur.uvue`（浅色毛玻璃演示）、`tab-content1/5.uvue` 写死浅色且无暗黑；组件根写死 `background-color:#ffffff` 未加暗黑。

### uni-time-format

- `[已修复]` readme 增补用途与职责分工；示例页去根 `scroll-view`、内边距改 `page`、标题改 `uni-h4`。

### uni-ui-x

- `[待确认]` 非功能组件：`components/uni-ui-x/uni-ui-x.uvue` 为空占位，`readme.md` 为整库级介绍（组件清单 + 升级映射），不适用单组件 readme 结构，未改动。

---

## 三、系统性问题 / 待统一确认

1. `[待确认]` 多个组件仍使用「同名 prop + externalClasses 双声明」承载 externalClass（如 `fieldClass`/`arrowClass`/`starClass` 等）。经核对这是仓库既有约定（与已整改的 `uni-calendar-view`、`uni-expandable-text` 一致），为兼容未移除。是否彻底改为仅 externalClasses 需统一决策。
2. `[待确认]` 部分组件/示例页写死颜色仅在暗黑下可读性尚可但未加 `@media`，或写死浅色无暗黑处理（见各组件条目标注）。
3. `[待确认]` `uni-calendar-view` 示例页运行期告警（`onExtrasMonthChange`/`extrasRangeText`/`onGoToMonth`）疑似蒸汽模式问题，需单独复现。
4. 编译验证：Web 平台编译成功；`app-android` 已全量编译通过（39 页 + 全部组件）。iOS / 鸿蒙 / 小程序平台未做全量编译与真机初验，建议补充。初验通过后按规范补充自动化测试（部分示例页 DOM/样式结构调整会影响既有截图快照基线）。

5. **`[DCloud引擎bug]` App 编译崩溃：`page` 选择器内多值简写中无单位 `0`**
   - 现象：`app-android` 编译报 `[plugin:uts] _0x40ce59.value.trim is not a function`，定位 `pages/uni-ui/fab-button/fab-button.uvue:1:0`（错误信息仅显示该文件，实际由样式规则触发，非该文件代码）。
   - 最小复现：页面 `<style>` 内写 `page { padding: 15px 15px 0 15px; }` 即崩溃；改为 `padding: 15px;` 或 `padding: 15px 15px 0px 15px;`（`0` 加单位）均正常。
   - 结论：`page` 选择器规则的多值简写中，无单位 `0` 会触发 UTS 编译器崩溃；普通 class 选择器中的同类写法（如 `padding: 0 8px`）不受影响。
   - 影响面：全仓库扫描仅 `uni-fab-button` 示例页命中，已修复；其余组件/页面无同类 `page` 规则写法。
   - 后续：按 AGENTS.md 要求，制作最小复现工程并提交 DCloud issues。

## 四、未解决问题统一台账

更新：2026-12-10。此前各批次暂未解决的问题集中记录于此，后续用编号更新；前三节保留为历史检查记录，不代表当前状态。下列内容只是登记和安排，不包含这些问题的修复。已撤回的候选不算完成。

当前推进原则：优先统一样式。可直接修正的简单样式或说明遗漏随批处理；需要 SDK、作用域、状态链路或多平台深入验证的问题先记录并暂缓，后续集中修复。

状态说明：**已复现未修复**表示已有实际对照证据；**待复核**表示代码审查、用户反馈或一次操作发现异常，尚不足以定因；**功能缺口**与**验证债务**单独记录，不混为确定Bug。

### 4.1 组件与示例问题

| 编号 | 状态 / 平台 | 问题与已知事实 | 后续验收 |
| --- | --- | --- | --- |
| B01 | Web已修复；原生待验 / NumberBox | **输入区定制已生效**。2026-12-15按NB-C1仅Web增加1个外观承载View，32px高度、80px宽度、15/18px字号、颜色及边框/padding实测生效；默认仍96×26，真实input唯一。另补旧blur覆盖步进修复，见B11 | Web的input-class改作用外观区域，已在JSDoc/README明确；输入/裁剪/步进/禁用/焦点与15项源码保护通过。非Web保留原input和逻辑；实际原生/IME/系统主题/性能仍待验 |
| B02 | 已复现未修复 / Web Vapor | **RefreshBox默认显示刷新圈/文案，不能下拉刷新**。同SDK官方Web原始与当前源码均出现；当前安装SDK的Web Vapor ScrollView缺refresher属性、事件、插槽消费链路，提示落入普通内容。仅换具名插槽可隐藏提示，不能恢复刷新 | 用具备对应能力的SDK或独立兼容方案验证；首次进入应隐藏刷新区域，下拉阈值/触发/完成复位均需实际通过。不能把隐藏提示当修好 |
| B03 | 已复现未修复 / Android暗色 | **IndexBar根class定制颜色不生效**。点“自定义样式”后按钮为“默认样式”，root已带custom-index，索引仍默认灰、没有预期#409cff；用户反馈浅色正常，本轮真机对照集中在暗色。两个indicator外部类样式读取已变，但隐藏气泡不算可见像素通过 | 根因未定。Android内部fallback候选在确认新原生CSS已加载后仍失败，已完整撤回，组件相对本轮基线零diff。后续独立检查普通root attrs class与typed external class的样式上下文/编译元信息；本轮按用户决定暂停 |
| B04 | 按用户决定保留现有接口 / CalendarView | **day-selected-class跨布局字色覆盖不一致**。370bd2c后再次实际验证：普通Text可覆盖，附文/标签父View可改背景/圆角/边框，内部数字仍白色；上下附文类独立生效 | 不采用跨端不支持的inherit或父子重复类。仅fixture验证可选day-selected-text-class后，用户明确选择“保持现有接口，暂留该限制”；不新增公开API，B04不核销。README只更正现有职责误导；实际App/MP字色叠加仍未验 |
| B05 | Web已修复；原生待验 / EasyInput | **字号及值区定制已生效**。2026-12-15 EI-C1仅Web增加1个外观承载View，15/18px和独立文字色、尺寸/边框/padding生效，真实input/textarea唯一且脚本未改 | value-class/input-class的Web外观职责已明确，placeholder通道保留；autoHeight内容驱动，12项源码保护、实际编辑/清除/密码/焦点及独立复审通过。4张合并图已修正隔离发布资源路径并重拍；实际IME/原生/系统主题与性能未验 |
| B06 | Web已修复；非Web行为保留待实测 / ComboBox | **定制下拉边框现已生效**。370bd2c后实际确认reserved scroll-view根缺页面scope，2px规则不匹配；仅Web同位置改为直接滚动View，scope自动传递。五项菜单1px/170px→2px/172px，正式示例与120项键盘末项通过 | 外部类仍只作用同一弹层滚动外壳；无新节点/公开API/全局CSS/SDK修改。Web活动项滚动由已有nextTick按自身视口调整scrollTop，App/MP保留原scroll-view；实际原生触控、IME与系统主题仍未验 |
| B07 | 本地逻辑/Web已修复；原生待验 / DataCheckbox | **动态展示/限额状态已修复**。源disabled与限额派生禁用分离；合并标量props监听从当前selected重算，不以空外部值重建，保留source.selected与父未回写选择 | 28项真实源码回归、实际Web动态模式/标记/禁用/限额与原生Space单次事件通过；模板节点未增加，无新云请求/测量/计时器。真实云、App/MP触摸/系统主题仍待验 |
| B08 | 本地逻辑/Web已修复；原生待验 / DataPicker | **本地字符串初值的路径回显**。2026-12-14已复现并修复，首次字符串值、数据晚到、异步换值、无效值、字段映射和重开路径通过源码回归及Web运行。Review另发现的云v-model回写清空路径也已修复，受控传输验证同值回写不重复查询、外部换值及过期响应隔离 | 真实uniCloud服务空间、原生/小程序回显与触摸仍需验证；云stub不等于线上查询通过 |
| B09 | 已修handler缺陷；完整真实长按待验 / DragCell | **提前松手、超阈值移动、取消及旧异步测量保护已补**；正确追踪指针/触点，取消不提交，外部同长度列表更新不被旧预览覆盖，删除不破坏其余id。30项真实源码调度回归修前4过26败、修后全过 | 实际手柄排序/删除各提交一次，320/390/1024亮暗默认几何不变。CUA快速drag不满足350ms静止长按，不能据其断言普通排序失败或已修；完整长按、物理触摸/App/MP及性能仍待验。既有Web item阻止触摸滚页限制未改，slot/handle宿主保留 |
| B10 | Web显示/滚动/命中已验证；原生待验 / CalendarPicker | **范围日历第六行展示与操作**。2026-12-14实测普通范围popup266px、confirm355px，空间足够时完整显示；短屏只滚内容。进一步复现5.42 Vapor空swiper指示器宿主遮挡31日，已用日历自有局部命中规则修复，无SDK/全局改动。1024×800及1024×420滚到底后，1月25→31日预览正确、确认只提交一次 | 原用户截图的高度裁切未在隔离原版同条件重现，不据此断言唯一根因。Android/iOS/Harmony/小程序实际字体、触摸、安全区、手势和性能继续未验 |
| B11 | Web旧故障已修复 / NumberBox | **输入7后点加得到8，随后旧blur携7将其撤回**。3fb5465与首轮C1均真实复现；仅Web保存本焦点内首次已接受步进前的输入快照，旧blur命中时消费保护，仍原样发blur；新输入/新焦点清快照 | 修前回归准确失败于7≠8数值断言，修后15项通过；独立Web加/减8/6、后续编辑、空值回退、越界裁剪、Enter/Space通过。2个非响应标量和1个input监听，O(1)，无测量/计时器；非Web逻辑不变 |
| B12 | App挂载报错已修复 / CalendarPicker、DataPickerView | **非Web分支调用App不支持的uni.on/offWindowResize**，CalendarPicker示例21实例反复报挂载异常。改为组合式页面onResize，保留尺寸重算、关闭/卸载与过期测量保护 | 新增13项真实SDK Vue挂卸回归，修前均失败于缺失API，修后通过；完整225项通过。Android官方CLI直达两示例页，实际挂载无该异常；旋转/原生生命周期事件分发仍待专项实测。无CSS/节点/API/全局改动，Web预处理输出不变 |
| B13 / RF06 | 已修复 / RefreshBox提示状态 | **完成态300ms内重开刷新仍显示3，卸载后残留timer**。两项修前真实Vue回归准确失败；现保存唯一完成timer，重开先清理并回到2，卸载清理，旧期限不写新状态 | 本组8项通过、实际Web程序重开显示state2/刷新文案，正常完成3→4→0保持。只有一个句柄和O(1)清理，无CSS/节点/API变化；这不是B02手势修复，App/MP实际状态仍待验 |

B02/B03仍为独立待办，B03继续按用户决定暂停。B01/B05已分别完成本组件Web兼容路线，不能据B06自动核销其他组件；各自真实证据、职责变化及未验平台独立记录。未重写用户已裁剪的各模块人工说明；本清单是统一跟进入口。

370bd2c后补充：DataPickerView的list-class背景同样在实际Web复现scope缺失，现仅Web替换同一列表滚动宿主并适配原生scroll事件；背景、2px边框、140px定制高度、默认几何、getScrollTop与切路径回顶通过，非Web保持原模板/脚本。CalendarView异步点击期间切月/刷新/卸载的旧结果现会丢弃，同月重叠点击按发生顺序提交，保留范围起止；23项新回归通过。以上不核销真实云、原生手势或性能债务。

### 4.2 功能与规范尚未实现

| 编号 | 范围 | 当前状态与边界 |
| --- | --- | --- |
| F01 | Calendar Picker尺寸/单双月/短视口布局（主线10） | 2026-12-14已实施独立280/560px下拉、按实际净宽排双月及实测内容限高。Web断点、默认/confirm与短屏滚动通过；Review发现的布局循环已修复，厚边框稳定。370bd2c后补修打开中range切换宽度不收窄，真实Web560↔280且未重新打开/提交。B10末行操作已通过，原生/小程序与性能仍待验 |
| F02 | IndexBar与ExpandableText键盘入口 | ExpandableText现有block trigger已补仅Web Tab、button/aria-expanded、Enter/Space与局部焦点轮廓，真实键盘/长按repeat及6项回归通过；节点0增加，非Web输出与7f一致。IndexBar仍未适配，按用户决定暂停，不一起核销 |
| F03 | ExpandableText inline模式 | 原模板仍未实现且README已明确暂不支持，本批保留原接口/限制；未自动恢复嵌套Text/新测量或删除prop。进一步支持须独立方案与跨端验收 |

### 4.3 历史事项复核状态

以下保留历史事项并按当前证据更新状态。已静态核销只关闭对应源码/约定事实，实际运行验收另计；未复核的项目不当作当前确定Bug，也不按旧清单直接改代码。

| 编号 | 历史事项 | 当前跟进方式 |
| --- | --- | --- |
| H01 | Calendar示例onExtrasMonthChange/extrasRangeText/onGoToMonth出现render未定义警告 | 先在稳定完整运行中复现，区分HMR中间态；确切原因未定 |
| H02 | Collapse ref读取is_open可能是Ref对象 | 7f真实组件Web父ref公开值输出为boolean，初始/开关/重复打开/disabled与事件符合契约，Web疑点核销，生产0改动；openOrClose只改内容、不改is_open是既有明确约定。App/MP读取仍属V03 |
| H03 | Backarrow旧私有变量记录已静态核销 | 当前源码/README已有typed arrow-class：App绑定箭头text，Web/MP绑定根并由字体伪元素继承；旧两个私有变量已不存在。对应接口缺口不再列为未实现，实际滚动/原生显示仍按V03验收 |
| H04 | 旧Combox兼容样式与遮罩cursor、DragCell宿主flatten | 三个原方法按钮已补仅Web pointer；遮罩/flatten仍需评估。旧Combox组件仍有height40/r4/padding10、多处固定色与旧层级，需另排最小样式迁移方案；尺寸差异本身不单独判功能Bug，不机械套现代组件 |
| H05 | Forms国际化、API示例覆盖与Valibot说明欠账 | 本批已复现非中文整组件默认中文并修正：五语/未知英文回退、语言缓存失效、显式业务/Schema原文保留；常用Forms/FormItem方法、规则、slot和modal/center/bind演示已补。20项新增保护（含静态默认恢复）及实际Web多语言/动态规则/正式示例通过；别名与废弃能力只做兼容保护，不堆演示按钮。vendor算法不改，原生/系统语言及软键盘仍待验，factory同步构造后以finally恢复vendor静态默认，私有非法字段分支仍沿vendor原默认；正常Forms不传未知字段 |
| H06 | TabBar blur/content1/content5暗色记录 | content1局部角色与强制暗色本轮已补齐；blur保留明确浅色玻璃对照，content5当前无引用。历史条目不能整体当作仍未修复，未运行部分继续核对 |
| H07 | 同名prop与externalClasses双声明、uni-ui-x占位模块文档职责 | 属既有约定/文档边界，单独决策，不在纯样式轮次批量删除 |
| H08 | page多值简写无单位0引发App编译崩溃 | 项目侧已用带单位0px等方式规避；上游最小复现/issue跟进另列，不算当前示例仍编译失败 |

上述9/11、14/18及4/8、0/6是本批前的历史覆盖，不再表示当前示例缺口。本批补常用现有能力，废弃/别名保留兼容测试；并未承诺每个参数组合都做用户按钮。最新逐项证据见Forms专案第19节。

### 4.4 验证与测试债务

| 编号 | 未完成内容 | 说明 |
| --- | --- | --- |
| V01 | 历史版本条件的实际宿主验证 | 新5.42编译器的旧条件预处理不等于旧SDK运行；不能以此证明全部兼容分支 |
| V02 | TimeFormat固定12px/#999的性能与背景可读性 | 已形成完整方案及隔离候选：保留12px、建议既有次级文字角色，浅白背景对比由2.85:1到5.97:1；生产未改。200实例更新仅冒烟，原生性能量化未证明，不据注释或Web图断言性能优劣 |
| V03 | 原生App/MP与完整工程验收 | 字体、输入/软键盘、真实触摸/拖拽、安全区、系统选择器、真实云环境及组合页仍有缺口；Web/解析通过不替代真机 |
| V04 | 既有自动化用例与示例漂移 | ExpandableText已改为既有正文类等待、仅动态操作区4按钮，并给原区加1个定位class；产品按钮/节点不改，uni-automator runner未连接执行。Backarrow旧event-result选择器漂移另排，不能为迎合旧测试改产品 |

后续每项至少补充：复现环境、最小步骤、预期/实际、证据、最终修复提交与回归结果。证据不足时保留待复核；修复后更新本节状态，不散落建立新的未解决列表。
