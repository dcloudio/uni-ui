# 功能逻辑对齐dev：专项复审

2026-12-16。首次为只读评审；随后用户明确要求“再修复一轮”，已修复下述两个模板残余，收尾证据见末节。**后续用户又授权恢复精修样式并拉取合并dev：当前已合并到16156d2且恢复31个示例页的视觉，最新状态见[dev合并与样式恢复说明](dev合并与样式恢复说明.md)。下列07d63dd基准及“当时未改页面”仅描述前一阶段，不能作为当前工作区状态。** 未提交/推送。

专项复审当时比较当前工作区与已获取的`origin/dev=07d63dd`；本地`dev=2fc9740`较旧，不用它掩盖差异。首次审查HEAD为wangan的`d43573e`；修复开始时用户已本地提交为`c8308b2`。

`07d63dd`相对上轮基准`3bab51d`只更新17个组件package兼容性声明，不涉及组件运行逻辑。本次没有再fetch或同步它。结论只对应已获取的基准，不代表未获取的远端后续状态。

**修前复审不通过：发现1处越界键盘状态修改、1处全量attrs透传问题。本次授权修复后，两项已收齐，并完成真实dev/修前/修后三版验证；其余保留的UI几何/样式接口差异仍须如实披露，不声称全组件逐字等于dev。**

## 修前发现：DataPickerView新增focus/blur改了原方向键起点

位置：`uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue:34`、`:35`；方向键使用该状态的位置为`:330`附近。

相对dev，模板新增：

```html
@focus="highlightIndex = index"
@blur="highlightIndex = -1"
```

`highlightIndex`不只决定焦点外观，原`onItemKeydown`也读取它，决定ArrowUp/ArrowDown的下一项。因此即使函数只多一条修饰键guard，模板仍改变了原键盘导航。

真实源码处理器对照（不是浏览器完整挂载测试）：列表为a/b/c/d，已选c（第3项），焦点进入a（第1项），再按ArrowDown。

| 版本 | 进入按键处理前的highlightIndex | 按键后的高亮 |
| --- | --- | --- |
| dev | -1，首次方向键从已选项计算 | 第4项d（索引3） |
| 当前 | focus事件写入0 | 第2项b（索引1） |

脚本对照实际输出为`3`与`1`，两者均消费纯ArrowDown。没有据此宣称最终绑定值或Enter选值被改；已确定的是原键盘高亮导航语义改变。blur清空状态也与dev不同。

**处理建议：撤回这两个新增内联状态赋值，焦点外观使用CSS focus-visible；保留用户明确要求的修饰键早退。** 该状态重写没有用户提出的问题作为授权依据，不能因为用于焦点效果就保留。

对应正式页：`pages/uni-ui/data-picker/data-picker-view`；DataPicker弹层内部同样使用此组件。修改后应对照dev检查首次方向键、已有高亮、Tab移入移出、组合键不拦截，不顺手重写整套键盘协议。

## 修前发现：ComboBox全量attrs透传

位置：`uni_modules/uni-combobox/components/uni-combobox/uni-combobox.uvue:4`和`:141`。

相对dev新增`inheritAttrs:false`，并在触发器上使用`v-bind="$attrs"`。意图是让根class/style和bare样式正确生效，但传入范围包含全部未声明属性及监听，而不只是class/style。

因此本次确有属性/事件路由策略变更，不能仅写为“样式类落点修复”。例如调用方的@click、@keydown等未声明监听也在转发范围内；是否相对目标SDK默认继承产生新的实际回调、次数或目标变化，本次没有完整挂载证明，不作为已复现运行Bug。

**处理建议：将新增手动转发限制到确有必要的样式属性，或先证明原事件路由与dev一致后再保留。** 保留必要样式适配，不扩展未请求的事件透传行为。正式测试页为`pages/uni-ui/combobox/combobox`，需补带调用方监听的dev/当前对照，不只检查外部class是否出现。

## 相对dev仍有的JS/接口差异及边界

| 组件/文件 | 实际差异 | 结论 |
| --- | --- | --- |
| CalendarPicker | 宽度280/560、85% sheet、700px断点、实际内容/边框/标题高度、单双月净宽布局、定位和RO/测量清理；6个样式外部类；四修饰键早退；App onResize | 主要是美化/原用户短屏和31日反馈的UI计算，以及用户主动报告的App挂载异常。不是0 JS，也不是新增选择/提交协议。保留需以这些UI职责为限。 |
| DataPicker | 视口定位/限高、visualViewport和触发区RO、滚动事件跟随；5个样式外部类；ellipsis换行展示；三个按键入口的四修饰键早退 | 视觉布局适配和用户长文本反馈可保留；数据composable、选择/值/查询协议已回dev。没有新增云请求隔离等状态补丁。 |
| DataPickerView | 路径摘要宽度、当前Tab横滚、列表Web滚动宿主及scrollTop事件适配、选中外观helper、原生onResize；新增focus/blur | 几何/滚动适配对应用户长Tab与外部类展示问题；**focus/blur写导航状态不属于可保留的纯样式范围。** 点击改成onNodeClick别名，该函数只原样调用dataPicker.onNodeClick，不算新的选择算法。 |
| ComboBox | 候选行高、菜单高度/边框/上下避让、同位Web滚动宿主及活动项可见、popup ref挂载重测、修饰键guard、attrs策略 | 几何/滚动宿主改变服务UI；**全量attrs转发单列待收窄/核实**。原筛选、selectOption、open/close核心未新增业务协议。teleport条件有差异，但当前所有close均同步把popupReady设false，未据此报残留弹层故障。 |
| DataCheckbox | withClasses仅增加/限制右勾布局类；一个修饰键guard | 保留样式class生成；选择、disabled派生、watch及限额归一化的新功能已撤。 |
| Forms / FormItem | Forms主逻辑、locale、validation逐字dev；FormItem删未再使用的leftErrorIndentClass computed，保留标签/错误区布局 | 无新增校验/注册/值同步协议；不用的computed删除不是新功能。 |
| EasyInput / NumberBox | 既有按键入口加修饰键guard；Web真实编辑器外加视觉承载View，外部样式类移到承载区域 | 输入/清除/密码/步进/blur脚本按dev。外部class作用节点与dev不同，是必须披露的样式兼容变化，不能说模板和接口使用完全不变。未保留NB blur保护。 |
| Collapse / Rate / Link / Fab / FilePicker / TabItem / NavBar / Sidebar / 旧Combox / Marquee | 既有键盘入口先判断Ctrl/Alt/Shift/Meta；其余主要为局部样式 | 组合键问题由用户明确提出，可保留；不因此新增键盘入口或单键功能。 |
| DragCell | script及事件template与dev一致，CSS独立删除红 | 无新的拖动/排序/删除状态处理；普通完整长按实际验收仍未完成。 |
| RefreshBox / IndexBar | 运行组件与dev逐字一致；package落后本次dev的新元信息 | 运行功能已回退。不能把旧SDK原故障列本次修复；也不能继续说整模块含package均等于最新dev。 |
| CalendarView | script与dev逐字一致；模板保留日期命中格、范围/禁用/节假日视觉class，焦点/颜色等CSS | 无新增日期/范围/异步点击算法；用户提的周末颜色和范围视觉可保留。 |
| ExpandableText | script/template按dev；固定颜色采用wangan最新值；去掉新增键盘入口 | 没有新增展开收起功能；颜色是明确反馈。 |
| BadgeView / Icons / 其余未列运行文件 | Badge主要CSS fallback；Icons运行源码无差异 | 未发现新增运行功能；package兼容性差异另计。 |
| 正式pages/uni-ui示例 | 六平台预处理后脚本AST与dev均相同，事件绑定也无新增差异 | 未保留上轮新增功能示例处理器。模板排版和作者Link嵌套示例仍有差异，不等于页面逐字一致。 |

CalendarPicker新增的是`value-class`、`dropdown-class`、`bottom-sheet-class`、`confirm-class`、`cancel-text-class`、`confirm-text-class`；DataPicker新增`field-class`、`value-class`、`placeholder-class`、`dropdown-class`、`bottom-sheet-class`。这些是样式接口扩展，不是业务值/事件/方法扩展，但应作为相对dev的API差异披露，不能写“没有任何API差异”。不新增本轮曾明确拒绝的day-selected-text-class。

## 这次核对覆盖与证据

1. 固定基准`07d63dd`，读取全部组件运行文件及正式pages/uni-ui，比较Web、Android、iOS、Harmony、微信、支付宝6种预处理结果。Web18个SFC有script差异，非Web各6个；正式页面script差异各平台均0。新增3个几何helper单独读过，只有尺寸/定位计算；EasyInput types.uts只改样式职责注释。
2. 模板事件绑定独立比对，不能被script AST代替：唯一新增状态事件在DataPickerView。点击别名进一步检查了函数体，为原样委托。
3. Web预处理后36个组件defineEmits/defineExpose声明AST与dev一致，未发现事件参数声明或公开方法声明增删；这不能证明事件时机/次数相同，也不能排除attrs转发风险，因此不拿这一结果核销上述发现。
4. 再次逐字/AST验证Forms主组件及locale/validation、DP数据composable、RefreshBox/IndexBar运行组件、DragCell script/template、CV script。没有用“只看差异行少”代替对照。
5. 新建临时脚本执行dev与当前真实onItemKeydown/findCurrentIndex，按模板新增focus状态设置输入，确认高亮索引3→1的差异。这是源码级证明，没有冒充浏览器完整挂载。
6. 未重跑不相关全套编译/128测试，也未以它们推断“与dev等价”。现有修饰键检查只证明组合键早退，不能发现本次纯方向键与focus联动的变化。

本机证据：`/private/tmp/ui-logic-review-20261216/audit.json`、`audit.log`、`contracts.log`、`keyboard-case.log`。JSON仅为临时审查证据，不是用户效果图附件，不复制进组件精修。

## 为何前轮漏检，以及当前结论

前轮主要检查script函数与dev的AST，以及修饰键是否早退；没有把模板内联focus/blur赋值纳入业务状态检查。函数体几乎相同，但进入函数前的状态已被模板改变。此前“业务逻辑已对齐”的表述因此不准确，本次明确纠正。

首次审查时可以确认多数自行加入的业务补丁已经回退；不能确认“只剩美化和用户指定修复”，因为DataPickerView仍留确定的导航状态改动，ComboBox还留超出样式属性的转发范围。应先收掉这些残余，再针对普通按键/事件路由回归。本轮不擅自修改它们，也不把dev原有Bug转成新增修复任务。


## 本次授权修复与复审收尾

生产增量仅2个组件模板：

- DataPickerView：删除`@focus="highlightIndex = index"`和`@blur="highlightIndex = -1"`，恢复dev原高亮导航状态；既有Tab、方向键与用户要求的modifier早退保留。
- ComboBox：`v-bind="$attrs"`改为`v-bind="{ class: $attrs.class, style: $attrs.style }"`，继续保留inheritAttrs:false及必要根样式适配，不再手动透传未声明事件。未改声明事件/公开方法。

两个组件script/style与修前快照逐字一致；无新节点、业务状态、计时器、监听、全局CSS、README或依赖改动。本轮diff为1行新增/3行删除；本报告和合并图另计。

### 真实三版交互结果

官方5.42 Web Vapor，修前c8308b2/dev07d63dd/修后在相同隔离宿主页面、相同数据、同一1280×720浏览器视口，真实鼠标和Tab/方向键操作；没有用脚本赋focus或调用组件私有方法。

| 操作 | 修前 | dev | 修后 |
| --- | --- | --- | --- |
| DPView先点击C，再从路径Tab进入A，按一次Down | 高亮B，selected=c | 高亮D，selected=c | 高亮D，selected=c |
| Combo点击打开，再Down、Enter，调用方未声明click/keydown/focus计数 | 1 / 2 / 1 | 0 / 0 / 0 | 0 / 0 / 0 |
| Combo选值 | One | One | One |
| 修后根class/style | — | 对照原行为 | review-root class保留；外部border2px、min-height40px、内联margin-top7px、内部position:relative均生效 |

因此先前仅按源码列风险的全量attrs透传，现已在目标Web工具链真实复现其多余回调；收窄后与dev相同。对照宿主中的数据和计数仅存在`/private/tmp/ui-logic-fix-20261216`，没有加入正式示例或公开接口。

正式`pages/uni-ui/combobox/combobox`另验：基本选择“二年级”回显，禁用“三年级”不弹层，两个bare字段均透明且border0，input插槽输入“北京”正常过滤并Enter关闭，console无error。没有顺手修改其功能。

修前/dev/修后隔离Web构建均通过；仅两组件×六平台预处理/TS/模板/App CSS静态检查无新诊断；相关滚动与跨组件组合键33项通过。六平台静态不代替原生运行；本轮无原生设备实测，不据此扩大通过范围。

再跑六平台模板事件差异检查后，新增focus/blur状态事件已消失，仅剩DataPickerView点击别名（函数原样委托原处理器）。本轮两个发现已处理，没有重新启用旧功能修复台账。保留的UI测量、节点和样式接口仍按前表披露。

三版交互的DOM结果和监听计数已实际核对；采图存在空白画面，已撤掉无效合图并清理单图，不以无效截图作证。验证源码hash、日志及初始问题回归在`/private/tmp/ui-logic-fix-20261216/`。

用户追问的示例历史：DataPicker的长路径/长候选组在dev原版没有，精修时补充，c8308b2恢复dev页面时撤掉。用户随后明确“原本没有就不要加回”，没有恢复或新增它们。ExpandableText大按钮为dev原有测试动作；精修曾改成短文案和小按钮，c8308b2整页回dev后恢复大尺寸排版。此专项修复结束时该页仍等于dev；后续样式恢复阶段已恢复短文案和紧凑按钮，script、事件与原操作保持不变，详情及合图见上述最新交接说明。
