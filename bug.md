# uni-ui-x 规范检查与整改记录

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
