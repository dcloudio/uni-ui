# 规范

本项目为uni-ui x组件库示例项目。

uni_modules目录下有所有组件。pages目录下则为组件的示例页面。示例页面文件名一般为组件名称去掉 `uni-`前缀。

所有组件和示例页面的script lang都是ts。

## 性能要求
- 组件的DOM结构应尽可能减少层级，不放置冗余层级，比如一个view下面只有一个text，此时view就是多余的。
- 组件内不接收事件响应的子元素均应该拍平，即加上flatten属性。此时对于能使用伪元素实现的，需要条件编译WEB和MP，使用伪元素实现。
- 除非为了提升性能、或DCloud底层引擎限制，否则组件应尽可能减少条件编译，代码应使用全平台兼容的写法。

## 样式规范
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
	带边框时min-height默认值为32px，--uni-field-icon-size。包括Switch。不包括checkbox、radio，它们属于同行文字并排组件，此时默认高度为24px。
	设置class为 uni-bare 时，触发器去掉边框，背景透明，没有 focus 样式
- value
	选择/输入结果或默认值的文本组件。
	没有默认样式，可通过value-class属性自定义样式。
	在没有value时显示placeholder。placeholder可通过placeholder-class来自定义样式。

对于有弹层选择内容的组件，还需要包括如下元素：

- arrow
	位于field右侧的向下箭头。由一个2侧边框的view旋转而成，且背景色与为--uni-text。可通过arrow-class属性自定义样式。
- pop
	弹出候选数据。
	弹出时有默认动画，并可通过class设置动画效果。
	注意弹层有2种方式，一种是dropdown，即贴在触发器下面4px（空间不足时在上面），另一种是bottom-sheet，从底部弹出的85%全屏高的弹层。
	可通过dropdown-class和bottom-sheet-class设置弹出时需要动画效果。
	picker类组件（如uni-data-picker、uni-calendar-picker），在web宽屏下（width大于700px），贴在触发器下面，宽度与触发器宽度一致；而其他场景则从底部弹出，底部弹出时宽度是全屏，高度为85%，顶部2层有圆角。
	* dropdown模式时，弹层的背景色与触发器背景色一致，并需要相同的边框颜色、粗细；
	* bottom sheet模式时，背景色light下为#FFFFFF，dark模式下颜色为#2c2c2c，此时无边框，但背后需要同时弹出mask遮罩，对顶部剩余区域蒙灰。

弹层的z-index符合如下规范：
已知page-container的z-index是100、dialogPage是999。
- dropdown z-index: 150;
- bottom-sheet z-index: 200;
- bottom-sheet的mask遮罩 z-index: 199;
- tooltip类 z-index: 300;

dropdown类的样式如下：
```css
.uni-dropdown {
	background-color: #ffffff;
	position: fixed;
	border: 1px solid #e5e5e5;
	border-radius: 8px;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
	z-index: 100;
	box-sizing: border-box;
	overflow: hidden;
}
@media (prefers-color-scheme: dark) {
	.uni-dropdown {
		background-color: #2b2b2b;
		border-color: #373737;
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
	}
}
```

bottom-sheet的样式规范：
```css
.uni-bottom-sheet{
	background-color: #ffffff;
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	height: 85%;
	z-index: 500;
	border-top-left-radius: 16px;
	border-top-right-radius: 16px;
	transition-property: transform;
	transition-duration: 250ms;
	transition-timing-function: ease-out;
	box-sizing: border-box;
	overflow: hidden;
}
@media (prefers-color-scheme: dark) {
	.uni-bottom-sheet{
		background-color: #2c2c2c;
	}
}
```

弹出bottom-sheet时，需同时弹出遮罩层，对顶部剩余区域蒙灰。

在field有默认边框时，边框内的元素需遵循如下样式规范：
- background-color 在light下为 #FFFFFF，dark下为 #3b3b3b。
- color 文字前景色，没有默认颜色，uni-app x 框架text组件默认会适配暗黑。disable时，color颜色在light下为 #545454，dark下为 #aaaaaa。
- placeholder颜色，不管light还是dark，都是固定色值：#757575。disable时也不变色。
- font-size默认为14px

组件代码中不能使用 uni-ui-x/common/uni.css 中的样式和css变量。

### 暗黑适配
- 组件和示例页面均需支持暗黑适配，但需考虑到页面背景、text等内置组件已经支持了暗黑模式。无需重复适配暗黑。一般仅对组件内通过css额外设置的颜色，考虑该颜色的暗黑下适配性，如果在暗黑下存在该颜色无法看清的情况，则通过@media来处理该颜色。

### 宽屏和鼠标键盘适配
- 鼠标适配：所有可点击区域，都需要配置css `cursor: pointer`，必要时可增加:hover伪类。表单组件在禁用时不能设置`cursor: pointer`。
- 键盘适配：可置焦元素需要tab-index；弹出内容需要支持esc按键关闭；在需要响应space、enter、上下左右等按键时，可正确响应。
上述这些适配代码写在web平台的条件编译中。

## 国际化
组件内不得出现固定文字（字符图标除外）。所有组件内文字均需支持国际化，至少支持中文简体、中文繁体、英文、法文、拉丁文这5种语言。
不支持的语言环境中，默认为英文。

## jsdoc和文档
每个组件都需要jsdoc，对组件自身、属性、事件、事件参数、方法、方法参数，都要提供jsdoc。

jsdoc样例如下：

```javascript
/**
 * @description 描述
 * @uniPlatform {
 *   "app": {
 *     "android": {"unixVaporVer": "5.21"},
 *     "ios": {"unixVaporVer": "5.11"},
 *     "harmony": {"unixVaporVer": "5.07"}
 *   },
 *   "mp": {
 *     "weixin": {"unixVer": "5.07"},
 *     "alipay": {"unixVer": "5.31"}
 *   },
 *   "web": {
 *     "unixVer": "5.07"
 *   }
 * }
 */
```

- `unixVer` 指 uni-app x 的最低支持版本
- `unixVaporVer` 指 uni-app x 蒸汽模式的最低支持版本。App平台仅需考虑蒸汽模式，不再兼容vdom模式

注意jsdoc的平台兼容性@uniPlatform中，不需要uniVer。App平台下也只需要unixVaporVer的数据。每个平台只有一行兼容性描述，不换行。

每个组件的uni_modules下有README.md文件，
该文件包括组件的用途和场景、使用方式（不包括如何导入组件，包括组件内和组件使用者的职责分工，组件内部做了什么、什么需要使用者做）、基本用法示例、注意事项。
该文件不包含组件的兼容性、属性、事件、方法清单，这部分内容有额外的构建工具，根据jsdoc生成。

## 质量
- 组件开发完成后，提醒人工初验各个平台，初验通过后需要补充自动化测试脚本
- 发现DCloud引擎的bug时，要制作复现项目验证、提交到issues系统中

## 错误规范

组件如涉及抛错，需符合 uni Error 规范。

## 示例页面规范
- 页面默认是可滚动的，不要在页面根下写单根的view或scroll-view。
- 页面的样式，在全局css文件`/common/uni.css`已经定义过了page选择器，如需在页面中覆盖，可在页面中使用 page选择器
- 页面中组件不同方式进行分段展示时，分段标题使用 `/common/uni.css` 中定义的 `uni-h4` class。分段不使用带背景色的圆角矩形包裹。副标题和描述，使用 `uni-info` class。输出和日志使用  `uni-log` class。
- 示例页面需展示出组件的所有属性、事件、事件参数、方法、方法参数的使用方式，不能有遗漏。
