# 规范

本项目为uni-ui x组件库示例项目。

uni_modules目录下有所有组件。pages目录下则为组件的示例页面。示例页面文件名一般为组件名称去掉 `uni-`前缀。

所有组件和示例页面的script lang都是ts。

## 性能要求

- 组件的DOM结构应尽可能减少层级，不放置冗余层级，比如一个view下面只有一个text，此时view就是多余的。
- 组件内不接收事件响应的子元素均应该拍平，即加上flatten属性。此时对于能使用伪元素实现的，需要条件编译WEB和MP，使用伪元素实现。
- 除非为了提升性能、或DCloud底层引擎限制，否则组件应尽可能减少条件编译，代码应使用全平台兼容的写法。

## 样式规范

- 未经用户明确许可，不得批量修改组件；
- 组件的子元素，样式自定义均通过externalClass实现。不通过组件属性来控制css。默认不对外暴露css变量来控制组件样式。
- 不允许组件外部使用者通过class或externalClass覆盖的样式，比如某子元素的position，这样的样式，写在组件的内联style中。

### 默认样式

带有输入和选择功能的表单类组件，需要包含如下元素

- field
 表单显示在页面内的可点击区域。
 默认样式的class名称为 组件英文名称uni-field。其中包括如下样式：
 边框圆角：border-radius:var(--uni-field-border-radius,5px);
 边框颜色：--uni-border
 左右默认padding为8px，--uni-field-padding-left。
  在右边有可点击的图标时，包括但不限于向下箭头、清除图标，这些图标的大小默认为30px*30px。此时value区域仅padding-left为8px，padding-right为0px。
  对于右侧不可点击的向下箭头，比如data-picker、calendar-picker的向下箭头，是拍平且不独立接受事件的，它们使用font-size，此时field padding-right为 --uni-field-padding-left。
 使用者可以通过field-class属性来自定义这个区域的样式
 带边框时min-height默认值为32px，--uni-field-icon-size。包括Switch也是这么高。
 checkbox、radio，它们属于同行文字并排组件，此时默认高度为24px。
 设置class为 uni-bare 时，触发器去掉边框，背景透明，没有 focus 样式
- value
 选择/输入结果或默认值的文本组件。
 没有默认样式，可通过value-class属性自定义样式。
 在没有value时显示placeholder。placeholder可通过placeholder-class来自定义样式。

对于有弹层选择内容的组件，还需要包括如下元素：

- arrow
 位于field右侧的向下箭头。使用向下箭头图标，从内置字体图标中获取，旋转向下。可通过arrow-class属性自定义样式。
- pop
 弹出候选数据。
 弹出时有默认动画，并可通过class设置动画效果。
 注意弹层有2种方式，一种是dropdown，即贴在触发器下面4px（空间不足时在上面），另一种是bottom-sheet，从底部弹出的85%全屏高的弹层。
 可通过dropdown-class和bottom-sheet-class设置弹出时需要动画效果。
 picker类组件（如uni-data-picker、uni-calendar-picker），在web宽屏下（width大于700px），贴在触发器下面，宽度与触发器宽度一致；而其他场景则从底部弹出，底部弹出时宽度是全屏，高度为85%，顶部2层有圆角。
 	- dropdown模式时，并需要和触发器相同的边框
 	- bottom sheet模式时，此时无边框，但背后需要同时弹出mask遮罩，对顶部剩余区域蒙灰

弹层的z-index符合如下规范：
已知page-container的z-index是100、dialogPage是999。

- dropdown z-index: 150;
- bottom-sheet z-index: 200;
- bottom-sheet的mask遮罩 z-index: 199;
- tooltip类 z-index: 300;
- index-bar z-index: 90;

弹出bottom-sheet时，需同时弹出遮罩层，对顶部剩余区域蒙灰。

在field有默认边框时，边框内的元素需遵循如下样式规范：

- background-color 在light下为 #FFFFFF，dark下为 #3b3b3b。
- color 文字前景色，没有默认颜色，uni-app x 框架text组件默认会适配暗黑。
- 禁用时一般不设置组件的整体遮罩，而是设置前景的禁用色。文字disable的颜色需从--uni-开头的css变量中取。
- placeholder颜色，需从--uni-开头的css变量中取。
- font-size默认为14px

组件代码中不能使用 uni-ui-x/common/uni.css 中的样式和css变量。

### 暗黑适配

- 组件和示例页面均需支持暗黑适配，但需考虑到页面背景、text等内置组件已经支持了暗黑模式。无需重复适配暗黑。一般仅对组件内通过css额外设置的颜色，考虑该颜色的暗黑下适配性

### 宽屏和鼠标键盘适配

- 鼠标适配：所有可点击区域（不含拖动），都需要配置css `cursor: pointer`，必要时可增加:hover伪类。表单组件在禁用时不能设置`cursor: pointer`。
- 键盘适配：可置焦元素需要tab-index；弹出内容需要支持esc按键关闭；在需要响应space、enter、上下左右等按键时，可正确响应。
- Web 置焦颜色仅由 `:focus-visible` 触发，使用 `--uni-primary-focus`。默认外框为 `box-shadow: 0 0 0 1px var(--uni-primary-focus, #007aff)`，不用主色、2px 或 inset；须验证实际轮廓完整可见。输入子节点可用 `:has(:focus-visible)` 在承载层呈现，避免同一焦点重复绘制。
- 焦点样式调整不得顺带改变 Tab 停靠、键盘选择或自动置焦规则；交互变更仅限用户明确指出的具体问题。
上述这些适配代码写在web平台的条件编译中。

### hover-class要求

对于主要交互按钮、菜单选择项，需要设置 hover-class。已经自带hover-class的组件无需重复设置，比如button组件。

hover-class的属性设置要求如下：hover-class="uni-press-bg" hover-stay-time="70" hover-start-time="20"。

其中 uni-press-bg 的样式实现如下：
```css
.uni-press-bg{
	background-color: var(--uni-pressed-bg);
}
```

## 国际化

组件内不得出现固定文字（字符图标除外）。所有组件内文字均需支持国际化，至少支持中文简体、中文繁体、英文、法文、拉丁文这5种语言。
不支持的语言环境中，默认为英文。

## jsdoc和文档

每个组件都需要jsdoc，对组件自身、属性、事件、事件参数、方法、方法参数，都要提供jsdoc。

- `unixVer` 指 uni-app x 的最低支持版本
- `unixVaporVer` 指 uni-app x 蒸汽模式的最低支持版本。App平台仅需考虑蒸汽模式，不再兼容vdom模式

注意jsdoc的平台兼容性@uniPlatform中，不需要uniVer。App平台下也只需要unixVaporVer的数据。每个平台只有一行兼容性描述，不换行。

每个组件的uni_modules下有README.md文件，
该文件包括组件的用途和场景、使用方式（不包括如何导入组件，包括组件内和组件使用者的职责分工，组件内部做了什么、什么需要使用者做）、基本用法示例、注意事项。
该文件不包含组件的兼容性、属性、事件、方法清单，这部分内容有额外的构建工具，根据jsdoc生成。

README.md（含readme.md）直接面向组件使用者，不随每次代码改动例行更新。仅当用途、用法、使用者职责或必须知道的限制/注意事项发生变化，或原文会误导使用时，做最小必要更正。内部重构、视觉微调、节点/布局计算、动画实现、测试与验收结果、整改过程等不写入README，不为本轮修改追加像素表或实现清单；这些内容放在对应代码注释、测试/人工测试说明或既有review/问题台账中。判断是否修改README的标准是：用户是否因此需要改变用法，或了解新的实际使用限制。

## 质量

- 需确保自动化测试脚本对组件的每个功能都进行了测试覆盖。如遇到自动化测试无法完成的、必须人工测试的，在uni_modules下新建 人工测试注意.md，补充相关内容

## 错误规范

组件如涉及抛错，需符合 uni Error 规范。

## 示例页面规范

- 示例页面应使用完整可用宽度并保留正常页边距，不得对页面或承载整页内容的容器设置固定宽度、最大宽度及水平居中限宽布局。
- 页面默认是可滚动的，不要在页面根下写单根的view或scroll-view。
- 页面的样式，在全局css文件`/common/uni.css`已经定义过了page选择器，如需在页面中覆盖，可在页面中使用 page选择器
- 页面中组件不同方式进行分段展示时，分段标题使用 `/common/uni.css` 中定义的 `uni-h4` class。分段不使用带背景色的圆角矩形包裹。副标题和描述，使用 `uni-info` class。输出和日志使用  `uni-log` class。
- 示例页面需展示出组件的所有属性、事件、事件参数、方法、方法参数的使用方式，不能有遗漏。
