# DataCheckbox 第二批精修完整方案

> 状态：**2026-12-15阶段3本组实现及Forms只读复审完成；恢复后的留白精修已消除default/tag组合首行4/2px偏差，受影响01–04合并图已更新，05/06保留。** 本轮基线 `3fb5465`（已合并dev），恢复的原方案及2026-12-14复现基线 `68ca5b0` 保留为历史；完成记录见第13/14节。实际仓库 `uni-ui-x-release`。独占组件模块/pages/tools、本专案与DataCheckbox合并图；全局CSS/配置/依赖/API不变。复用原窗口，不创建线程或子代理，未暂存/提交/推送。

## 1. 范围与设计取舍

覆盖唯一公开组件 `uni-data-checkbox`（模块 `uni-data-checkbox-x`）的 `default/list/button/tag` 四模式，包含各模式的单/多选、左右标记、禁用、数量限制、数据与事件。不存在独立公开的 DataCheckboxItem 组件。

依据为当前 AGENTS、[UI规范](UI设计规范-review.md)第2.1/11/19.1/20/22节、[总入口](组件精修方案-review.md)第14/15节、当前组件 JSDoc/README/示例/测试、bug.md 与剩余问题 B07。G0 全局 CSS 新增0/修改0/删除0；G1/E1/A1 未批准。上一批组件与 B04 不在本方案实施范围。

吸收用户指定的 [shadcn 参考](https://ui.shadcn.com/docs/components/radix/combobox)中的比例、相邻元素关系、克制边框与明确状态层次；在本库落实为24px同行控件、14/20px文字、自然标签宽度、稳定勾位、明确焦点和禁用反馈。保留品牌蓝、uni-icon、原生 radio/checkbox，以及“自然平铺 / 纵向选择行 / 连续分段按钮 / 独立标签”四种形状。这里没有菜单、field、弹层、搜索或新增多选能力，不移植参考站主题、DOM、代码或具体尺寸。

## 2. 当前源码与公开契约

主要文件：

- [组件源码](../uni_modules/uni-data-checkbox-x/components/uni-data-checkbox/uni-data-checkbox.uvue)：模板1–44行，声明/JSDoc约48–243行，归一化/状态337–436行，交互446–510行，公开方法512–524行，局部样式529–735行。
- [README](../uni_modules/uni-data-checkbox-x/readme.md)、[包信息](../uni_modules/uni-data-checkbox-x/package.json)。最低能力声明保留5.33；右勾已有 Web/MP 内置字体5.36+说明不变。
- [示例](../pages/uni-ui/data-checkbox/data-checkbox.uvue)、[现有4项页面测试](../pages/uni-ui/data-checkbox/data-checkbox.test.js)。当前没有 DataCheckbox 专属 tools 回归目录，也没有模块人工测试说明。

### 2.1 属性、值与数据职责（全部保持）

| 公开项 | 当前事实与默认值 | 本方案边界 |
| --- | --- | --- |
| mode / multiple / icon | `default` / `false` / `left`；mode另有list/button/tag，icon另有right | 保留名称/默认值/四模式，不新增size、density、readonly、error等属性 |
| value / modelValue | 均默认空字符串；`currentValue`在value不为`''`时优先value，否则modelValue | 单选String/Number，多选Array；不自动将字符串转数组、数组取首项，不改兼容value优先级 |
| localdata / map | `[]`；`{text:'text',value:'value'}`；深监听本地数据与map，数字0有效 | 保留数据晚到、文字/字段映射更新、值类型；不把归一化 `_v=String(value)`扩展成新的类型转换承诺 |
| 数据disabled / disable / selected | 前两者兼容合并；多选首次及setRange采用source.selected（绑定非空数组优先） | 保留已选禁用值；不自动清空、裁剪或回写初值；外部新空数组可清除source默认选中 |
| min / max / disabled | `''` / `''` / `false`；min/max仅多选；min用Number或0，max空字符串表示无上限 | 不增加校验弹窗，不重新定义负数/NaN/min>max的容错。建议调用者保持合法约束；收紧限制只改变下一次可操作性，不裁剪已有值 |
| emptyText | 默认`''`，为空使用初始化时系统语言文案 | 保留简/繁/英/法/拉丁五语言与英文兜底；不增加“无搜索结果”等新状态 |
| datacom | collection/localdata优先级及查询由现有datacom承担 | 不改查询/分页/网络并发模型、服务空间、SDK或云数据 |

JSDoc已有 datacom 参数一并保留：collection/action/field/where/orderby/startwith/groupby/groupField 默认空字符串，options默认对象，pageData=add，pageCurrent=1，pageSize=20，limitlevel=10，getcount/gettree/gettreepath/distinct/manual默认false。实际运行声明继续来自 `uniCloud.datacomProps`，localdata/collection本地兜底保留；不能因未关联空间而删掉这些接口。

事件仅 `update:modelValue(value)`、`change({detail:{value,data}})`；一次正常操作依次各一次，单选data为原始数据项、多选为按源数据顺序收集的原始项数组。`applyChange`先emit后refresh；不顺手增加事件、去重“再次点击同一单选”的既有事件或改变参数/顺序。公开方法 `loadData/refresh/clear`分别直连datacom easyGet/refresh/reset，无新参数/返回值承诺。没有公开slot。

### 2.2 外部类真实宿主（名称、落点和职责保持）

| external class | default/list | button/tag | 明确边界 |
| --- | --- | --- | --- |
| label-class / label-selected-class | 每项Label，选中类仅selected时叠加 | 每项同一个可点击Text | 不迁到group，不复制父子；button/tag容器与文字定制本来共用节点 |
| text-class / text-selected-class | Label内文字Text | 同上可点击Text | 保留选中禁用时仍叠加选中external class的原机制，不加!important强压用户类 |
| checkbox-class / checkbox-selected-class | icon不为right时的原生radio/checkbox宿主 | 不渲染此宿主，不生效 | 不把控件类转交给按钮/tag，不重画宿主内部勾/圆点 |
| icon-class | icon=right且selected时的16px内置字体Text | 当前不渲染右标记 | 只定制右勾；不承担行背景、整组布局 |
| empty-text-class | 无候选时的空提示或datacom错误Text | 共用同一空分支 | 不作用loading图形，不扩大到有数据时的整组 |

真实5.42 Web隔离页中，Label、原生radio宿主、文字均带页面scope；自定义背景、17px文字、控件颜色已命中。**没有证据表明当前DataCheckbox有B05/B06式外部类穿透故障**，不借其他组件结论换宿主。对全部8类、四模式和原生/MP仍需正式实施时完整验收。

### 2.3 各模式的当前默认事实

| 模式 | 当前宿主/布局 | 当前默认视觉 | 当前问题性质 |
| --- | --- | --- | --- |
| default | checkbox-group/radio-group行向wrap；每项Label含原生控件与Text；icon=right时仅选中项有右勾 | Label上下各5、右25px；文字14px无显式行高；当前Web原生控件实测24×24、右距5px；Label按内容自然宽 | 间距/比例为视觉选择；长文缺收缩保护属静态风险并有Web宽度证据 |
| list | 同一组改column；Label width100%、上下10/左右8px | 不加默认行边框，背景透明；右勾16px常规字重、主色；默认左标记由原生控件负责 | 保留纵排；min高度与长文首行对齐需局部明确，不搬菜单内层 |
| button | group View；每项交互Text；整组nowrap、align-self:flex-start、overflow:hidden | 外框1px uni-border、5px圆角；分段左线1px separator，首段无线；每项8×16px，选中蓝底白字 | 连续分段形状保留；长总宽可被overflow隐藏，静态与实际宽度一致 |
| tag | group View行向wrap；每项交互Text | 每项margin5/8/5/0、padding6×14、5px圆角、secondary-bg；选中蓝底白字 | 独立标签形状保留；中文/英文默认行高不同，实测短中文32px、纯英文可28px，需稳定文字比例 |
| 无候选 | 一个loading容器，loading→error→empty三选一 | 固定36px高；容器secondary-text，Text未显式12/18或换行约束，loading无显式尺寸 | 长提示固定高度为静态风险；不把全部数据禁用当“无候选” |

选中default/list的文字虽有`__text--selected`类，当前无对应默认颜色规则，普通文字保持uni-text；选中含义主要由原生标记/右勾表达，不应据类名声称当前已有蓝字。button/tag选中禁用使用primary-disabled-bg/primary-disabled-color。当前hover：list轻背景，button/tag整体opacity .82；焦点是2px透明primary-focus外阴影，button外壳overflow可能裁切。控件内部图形和尺寸由宿主承担，本方案不在组件中复制SDK图形。

## 3. 现状验证与问题分级

### 3.1 B07 已复现（当前68ca5b0，尚未修复）

定位：`withClasses`读取mode/icon/disabled（337行起），`buildDataList`依据min/max生成派生disabled（381行起）；431–436行仅监听localdata/currentValue/map/datacom.resData。`groupClass`和模板分支/禁用/tabindex直接读props，预计算项未同步刷新。因此会出现“新模板+旧类/旧限额”。

本轮在 `/private/tmp/data-checkbox-plan-68ca5b0/` 执行真实源码、官方预处理器、SDK Vue reactive/watch/nextTick的15个观察场景；watch没有置空。另以未修改的实际组件完成官方5.42 Web Vapor构建，通过本窗口IAB点击复现关键链路。以下不是仅按源码猜测：

| 编号 | 同实例操作 | 实际类/操作/绑定结果 | 结论 |
| --- | --- | --- | --- |
| DC-B01 | default→button，绑定值不变 | group换为button，候选Text仍`label--default/text--default`；真实计算padding0、背景透明 | 模式样式滞后，未改变绑定值/事件 |
| DC-B02 | icon left→right | 原生控件被移除、选中勾出现，但缺`label--right-icon`，justify仍flow-start | 展示类滞后；不等同“选中逻辑全部失效” |
| DC-B03 | disabled false→true / true→false | 原生disabled/tabindex立即变化，optionClick仍会阻断；但旧文字类和pointer可滞后。解禁后一次操作又触发重算 | 确认样式滞后，**不报告全局disabled可越权选择** |
| DC-B04 | 已选[a]，min0→1，再取消a | Web真实绑定变[]；update/change各1次 | 动态min未阻止越下限 |
| DC-B05 | 已选[a]，max3→1，再选b | Web真实绑定变[a,b]；update/change各1次 | 动态max未阻止越上限 |
| DC-B06 | min1→0 / max1→3 | 源码处理器中选中/未选项仍携带旧派生disabled，合法取消/新增被挡，事件0 | 放宽约束后锁定滞留；需区分源禁用与派生禁用 |

其余7个保护/观察场景包含disabled已有值、同批值更新、数据晚到、深层map更新、source.selected初值后外部空数组、合法multiple切换、真实Enter处理器等；合计15场景，不称为15项未来修复验收均通过。未执行现有页面Jest，因为未连接uni-automator宿主。

### 3.2 静态疑点、视觉选择与未验边界

- 长文：当前Text默认flex-shrink=0，group/Label缺限宽收缩保护；Web319px视口夹具中list文字实测634px、连续英文459px，超过287px内容区。button三段实际宽度之和约1233px，外壳仅287px且overflow:hidden。说明内容存在超出自身承载宽度的事实；尚未完成逐模式可见裁切/系统字体放大的完整矩阵，不能把整个页面scrollWidth未增加当作内容完整。
- 首个临时fixture的 `.default`通用类碰到宿主样式，**其default区16px几何已剔除，不能作为组件证据**。已在临时源纠正命名并重新构建，但为收束方案阶段，没有继续扩大截图实验；正式几何回归用唯一前缀，且不靠外部装饰覆盖默认组件。
- 键盘：当前Web Label与内置控件都可有tabindex0，实际DOM存在两个可焦点宿主。未实测为双事件故障，不据此重写焦点模型/原生行为；正式矩阵核对冒泡、Tab、Enter/Space与事件次数。如需改变为单入口/方向键组导航，另行确认，不在样式轮暗加。
- datacom实例在setup根据初始localdata/collection决定，locale文案也在setup解析。这是当前静态事实；未复现动态本地→云/collection切换或运行中语言切换完整行为，不纳入B07顺手重构。
- G1未批准：蓝底白字在现有light/dark主色上约4.02/2.83:1，普通14px文字未达到4.5:1设计目标；灰色禁用/浅描边也不能声称全面可读性合格。不偷加solid/text新变量或局部新蓝替代G1。
- 原生/MP、实际触摸、系统主题切换、真实云加载/失败/恢复均未验。已有Web暗色值只证明当前浏览器实际计算，不代表App暗色或系统主题切换验收。

## 4. 默认视觉逐项清单（建议，待review）

下表是确定的目标建议，不能在确认前实施。普通/选中/禁用/外部类必须同条件核对；不使用通用field-class/bare等本组件没有的能力。

| 编号 / 模式 | 当前 → 建议目标 | 文件/选择器、必要性及行为 |
| --- | --- | --- |
| DC-V01 全模式文字 | 14px、line-height未给 → 14/20px、400，主要文字uni-text | 组件`__text`；统一中文/英文首行比例，不换字体，不固定所有label宽 |
| DC-V02 default同行 | 上下5、右25px，控件右5 → 上4/下4、选项横间16px，原生控件角色仍24px、控件与文字8px | `__label/__control`；优先margin实现，不依赖新增gap能力；上4/下4px合计8px计入组盒高，详见下文及第16节。选项按内容，不按人数等分。无新透明命中覆盖层，不把每项强制44px |
| DC-V03 default长标签 | 横向标记跟整块文字居中、Text不收缩 → Label min-height24/max-width100%/min-width0，文字可收缩换行；24px标记与首个20px文字行中心对齐，多行自然增高 | `__label/__text/__control`；文字相对首行标记2px起线差可由现有Text的margin完成，左控件align-self:flex-start，不能用整块多行居中。不改原生圆点/勾/选中填充 |
| DC-V04 list行 | width100%/上下10/左右8，无显式min-height → min-height44，左右12，上下10，正文20/控件24自然承载；选中前后宽高相同 | `__label--list`覆盖default间距，margin0；多行按内容增长，不新增逐行分隔线、默认外框或卡片 |
| DC-V05 list/default右勾 | 16px但文字可占满、勾仅选中出现 → 保留16px常规uni-icon/主色，右侧固定保留16+8px空间 | `__label--right-icon/__right-icon`；既有Label未选时预留24px，选中时扣回该预留并由流内16px勾+8px间距占同一空间；利用既有selected状态附加私有类（list原来没有通用label-selected类），不加状态监听。勾与首行文字对齐，保留字号/颜色外部定制。节点新增0，不新增绝对定位或未选占位Text |
| DC-V06 button比例 | 单项padding8×16，中文36px+组框 → 单项padding5×12、min-height30，外框1px后短内容整组32px | `__label--button/__group--button`；是分段按钮自身比例，不代表把所有模式做field。外框uni-border、半径uni-field-border-radius(5px)、内部拼缝仍separator/首段无线，无阴影 |
| DC-V07 button长内容 | nowrap+隐藏、候选不收缩 → 保留连续单行分段结构，每段自然宽度优先、允许flex-shrink/min-width0，文字在段内换行 | `__group--button/__label--button`；不改成tag式分行，不静默省略唯一候选，不固定等宽。长内容整组随最高段增高，验证最窄屏能完整看到全部段。过多候选仍不适用；不新增横滚/分页/搜索功能 |
| DC-V08 tag比例 | padding6×14、上下margin5/右8、中文32/英文28 → padding4×12、14/20正文、min-height28、右8/上2/下6px | `__label--tag`；每项独立5px圆角secondary-bg、整组wrap；短项自然宽，长项限可用宽并换行；纵向2+6px同样保留在组盒高。与button连续边框/32px角色不同，不统一胶囊或等分块 |
| DC-V09 选中层次 | 原生/右勾、按钮/tag蓝底白字 → 保留同一语义；default/list正文保持uni-text，右勾主色，button/tag主色实底白字 | 既有selected选择器；不新加默认整行蓝背景，不重绘原生选择控件。G1缺口保留明确标注，不声称颜色全部达标 |
| DC-V10 选中禁用 | 普通文字灰；button/tag半透明白字/蓝色禁用底 → 全模式文字统一disabled-text，右勾disabled-text；button/tag保留primary-disabled-bg承载已有选择 | `__text--disabled/__text--selected-disabled`及两模式selected-disabled覆盖；原生disabled/checked继续交给宿主，已选值/选择形状保留。去掉叠加整体opacity，禁用无pointer/hover；与未选禁用区分仍靠已有选择标记或禁用选中填充 |
| DC-V11 Web hover/pressed | list轻背景，button/tag opacity .82 → 仅hover-capable环境：list/未选tag/button用hover-bg，选中保持主色和白字、不降整项opacity；按下选中button/tag用primary-pressed | 现有Web伪类；default左原生由宿主反馈，不给所有同行选项铺底。反馈不改padding/border/scale，不给hover注册JS；禁用/限额禁用均排除 |
| DC-V12 Web焦点 | 透明外阴影 → 普通未填充选项沿用首件/G0的`primary-focus` 2px内轮廓；蓝底选中button/tag拟用`page-bg` 2px内圈作为模式例外 | 默认保持共同柔和焦点语言，只将承载移到内部以免组overflow裁切，不默改成实色primary。蓝底例外只负责让已有选中实底上的焦点仍能辨认，不表示各组件焦点同色；实色primary强化单列DC-D07可选。`:focus-visible`及原生左控件`:focus-within`承载候选，不依赖:has/新增JS；须核对原生焦点不双框，若兼容方案也显示鼠标焦点则如实说明。disabled无新增轮廓 |
| DC-V13 空/错误/loading | 固定36px、默认文字/图形 → min-height36、纵向8/横向0，文字12/18、可换行、secondary-text；loading图形16px | `__loading`与已有子Text/loading；有文字自然增高，不人为留大空卡片。datacom错误文本原样显示，不新增组件校验红框或错误图标；empty-text-class仍定制相同Text |
| DC-V14 暗色/窄屏 | 现有media fallback → 所有新增角色对应既有uni-spec light/dark值，fallback同步；320/375px可用宽度内完整标签自然增长 | 局部dark区和上述收缩选择器；不新增独立主题开关、私有变量或系统主题监听。保留用户显式尺寸/外部类，不写死label宽 |

颜色与圆角仅用已有 `--uni-text/secondary-text/disabled-text/primary-color/primary-focus/primary-pressed/primary-disabled-bg/hover-bg/secondary-bg/border/separator/field-border-radius/page-bg`及必要fallback；反白#fff有明确用途。label不承担FormItem标签/description/校验错误职责；没有placeholder/readonly/clear等状态，不造新状态。label与表单外标签之间的4px、表单项目外部16px由FormItem负责；本组件没有额外整组padding-bottom/margin-bottom，但**选项纵向留白仍在组内，不能声称整组末尾没有留白**。

V02/V08最终采用第16节已授权并真实验证的重分配：default上4/下4、tag上2/下6，总留白仍8px；短default组32px、tag组36px保持，多行/长文自然增高。**24px是原生标记角色，不是整组恒高**。不新增JS测行，不用`:last-child`冒充识别wrap末行，不用负margin穿出FormItem。FormItem外部16px及组件内部留白分工保持；最后可见项至后续field的净距会随上/下分配分别变化（相对原末行8方案default减少4px、tag减少2px），不再笼统称全部净距固定24px。完整外部margin覆盖保留；只覆盖某一侧时其他侧采用新默认，不能承诺所有部分定制总高不变。

普通`primary-focus`仍有当前透明色对比偏弱的已知G0边界；默认沿用不等于焦点对比度已全面通过。蓝底`page-bg`例外也须按实际主题和定制背景核对，不宣称所有模式/组件使用同一焦点色。

## 5. B07最小功能修复方向（与视觉分开review）

| 编号 | 当前 → 建议目标 | 具体处理与保留项 |
| --- | --- | --- |
| DC-F01 展示派生类 | mode/icon/disabled更新不重算 → 同实例更新类、禁用外观与实际操作一致 | 在组件脚本增加一条合并监听或等价批处理，仅触发**展示/限制派生**；mode/icon/disabled走当前dataList选中快照，不调用setRange或默认refresh(currentValue)。不改组/原生宿主类型，也不重复查云 |
| DC-F02 数量派生禁用 | item.disabled混有源禁用和限额禁用 → 分离归一化sourceDisabled与派生disabled，每次限制变化重新从源禁用起算 | normalize时保存源禁用布尔值（内部字段，不是API）；按当前selected计数，重算min/max派生，再withClasses。放宽后解除限额禁用但保留源disabled/disable；全局disabled可只参与effectiveDisabled，不写回源项 |
| DC-F03 选中快照保护 | 直接新增watch→refresh(currentValue)会清空尚未外部回写的选择 → 展示/限制重算完全不重建选择 | source.selected已回显而modelValue仍空时，任何mode/icon/disabled/min/max变化不清掉；用户刚操作且父级尚未或根本不回写v-model时也保留内部selected。纯props重算不emit、不改变原始data或绑定值；已有外部值/数据源watch仍有独立重建职责 |
| DC-F04 合法边界与切换 | 动态上下限可能越界/锁住 → 从当前选择推导下一次可选性；已超限初值保留，不自动裁剪 | min达到时只禁取消已选；max达到时只禁新增未选；单选忽略min/max。multiple切换由调用者同批提供合法String/Number或Array值，重建跟随外部值；不偷偷定义无效类型的转换规则，也不发“修正值”事件 |
| DC-F05 原生/键盘事件保护 | 原有Label/原生group/右勾与Text三条通路 → 保留通路与事件参数次数 | before/after分别验证左原生group change、右标记optionClick、button/tag click和Enter/Space。若发现原生延迟change在限制更新后越界，再基于失败证据在提交边界最小复核；当前不据猜测改applyChange、事件去重或拦截宿主事件 |

建议内部职责分三层：`buildDataList`处理数据/外部值，派生函数从**现有items.selected+sourceDisabled**计算可选性，`withClasses`只生成类。现有localdata/currentValue/map/datacom.resData监听保留；新增展示props监听不调用easyGet/setRange、不深监听整个组件、不触发组件自发v-model回写。可合并计算减少重复遍历，但不把“只加watch”称为零成本。

必须保护的两条初值链：①`localdata=[{value:'a',selected:true}]`、multiple、modelValue=[]，先渲染a再单独逐个切mode/icon/disabled/min/max，a仍selected且事件0；②父级仅监听change而不回写modelValue，先实际选择b，再切上述props，b仍selected。两条都不能以currentValue仍空为理由恢复source默认或清空。正式实现先把该保护写成真实Vue调度回归，不能测试时先替父级补回写来绕过。

## 6. 逐文件实施清单（本轮均未实施）

| 文件 | 新增/修改/删除及必要性 | 行为/API影响 |
| --- | --- | --- |
| `uni_modules/uni-data-checkbox-x/components/uni-data-checkbox/uni-data-checkbox.uvue` | 修改：局部style落实DC-V01–14；script只落实F01–04的派生状态与监听。模板仅必要的既有状态类绑定与文字/图形承载属性；不拆CSS文件、不增加候选包装、不迁外部类。清理无引用状态选择器仅在逐条确认后，非本轮全量整理 | 默认比例/留白/焦点/禁用反馈变化；修动态状态故障。props/emits/expose/externalClasses清单、slot、最低SDK、原生控件与数据/云契约不变 |
| `pages/uni-ui/data-checkbox/data-checkbox.uvue` | 修改：补默认无external class的四模式与长文、动态props控制和事件计数；保留现有外部类定制及方法例。默认演示不能套demo-inline-label等覆盖目标默认间距；定制示例明确独立 | 不用inline/deep/important掩盖默认故障；保留全宽与现有段落语义，不趁机重画全页/公共排版 |
| `pages/uni-ui/data-checkbox/data-checkbox.test.js` | 修改：保留0值/外部空数组/嵌套localdata/map原4项，新增B07实际页面类/可选性/绑定值和长内容/焦点断言 | 自动化宿主可用才称运行；不能只assert class存在，几何读取真实元素，异步用事件/值断言 |
| `tools/uni-data-checkbox/tests/state.test.cjs`（拟新增） | 使用真实源码处理器+官方预处理器+SDK Vue watchers/nextTick，覆盖F01–05及初值/无父回写保护；不增加项目依赖 | 已复现B07修前失败、修后通过；不同于仅镜像算法的测试 |
| `tools/uni-data-checkbox/tests/web-fixture.mjs`（拟新增，按需） | 生成隔离工程/默认数据与状态，不控制浏览器；CUA读真实DOM/样式/交互 | 不走raw CDP，不把Node假坐标当真实几何；如复用已有统一fixture无需重复建工具 |
| `uni_modules/uni-data-checkbox-x/人工测试注意.md`（拟新增） | 记录无法自动化的原生/MP触控、字体/主题、真实云与控件定制边界；不另建重复报告 | 开发验证文档，不进入用户README |
| 本文与`组件精修/效果对比/DataCheckbox/`（后者拟新增） | 更新验收结论；最终只放合并PNG，文件名/场景见第9节 | 本阶段没有after，故未生成/伪造对比图 |
| `uni_modules/uni-data-checkbox-x/readme.md` | **预计不需要修改**。四模式/值类型/禁用/限制/定制职责均已有说明，B07是恢复既有承诺 | 仅当真实验证证实原文误导或用户必须知道的限制才改对应句。如有新定制限制先列证据；不加尺寸表、批次、watch/节点/测试内容 |

删除文件0；package/changelog/云模型/全局入口/共享配置均不改。JSDoc原则上不变，只核对与真实契约是否一致；本轮不借精修新增兼容API或变更参数类型。公共台账/总入口由主调度更新，不在本组件实施文件清单内。

## 7. 节点、跨端与性能成本

| 项目 | 现有结构与建议成本 |
| --- | --- |
| group | 四数据分支各有一个互斥根：button/tag View、checkbox-group、radio-group；空分支一个View。均保留；新增/删除/替换0 |
| 每项default/list | 左：Label+原生控件+文字，共3个声明节点；右：未选Label+文字2个，选中再有勾Text共3个。V05以CSS留位，仍仅选中渲染勾，增删0 |
| 每项button/tag | 一个交互Text，同时承载label/text外部类；增删0，不改成Label+Text或原生field |
| 拍平 | 已有普通文字/右勾/空提示flatten保留；交互Text、Label与原生控件不盲目拍平。未因现有flatten就宣称原生渲染/内存成本为0 |
| CSS与布局 | 可换行/限宽增加真实文本排版工作，长文高度增长是目标；无每项测量、JS计算高度、隐藏副本或绝对透明点击层 |
| 派生状态 | 新增一条标量props合并watch（或等价机制），每次变更至多一批派生重算；N项计数+派生+类生成最坏O(N)，保留当前项对象避免重复重建。新增源禁用布尔字段O(N)；无异步队列/计时器/RO/全局监听/常驻轮询 |
| 条件编译 | 基础布局/派生跨端共用；鼠标cursor/hover/focus/key handler只WEB。原生控件不替换、不访问内部DOM、不手写scope/caret/SDK owner链 |

具体兼容备选与门槛：

1. V03/V07/V08的Text换行、flex-shrink/min-width/max-width与自然高度：先官方六平台预处理/App CSS解析，再Web真实尺寸，App/MP实机确认。优先现有节点的跨端CSS；若某端不支持某个word-break属性，采用该端已有Text换行能力和受约束宽度验证。不得擅增包装；若现节点无法完整承载，另给精确节点+external class职责+每项成本候选后再确认。
2. V05保留右勾在布局流中，未选/选中以私有状态类替换同量留白，无新增测量/定位内联。32px自定义大勾仍由其实际宽度占位、文字收缩，不锁font-size或控件宽；固定24px预留只保证默认16px勾的状态宽度稳定，不承诺任意自定义字形也等宽。以大勾/自定义label padding不覆盖文字为门槛；若必须任意定制尺寸也完全等宽，需要另审占位或测量成本，不造icon-width API。
3. V12 Web焦点：先验证原生焦点与Label轮廓覆盖、不裁切且次数不变；若:focus-within不符合目标，先保留宿主焦点并给出CSS兼容取舍，不新增全局keydown/pointer状态机。改变Tab入口/roving导航属另案，见第10节。
4. 不照搬已提交ComboBox/DataPicker的Web滚动View兼容：本组件当前不存在同一scroll-view问题；需要定位外部类时检查实际DOM/scope/匹配规则，不能先移class或改SDK。

## 8. 有意义的验收矩阵

以下是**未来实施门槛，不是本轮已全部执行**。B07行有修前观察事实；其余未验必须标明。JS测试与真实几何/截图分工，不能把watch置空或按props算出的尺寸当浏览器通过。

| 编号 | 场景/模式 | 断言与方法 |
| --- | --- | --- |
| DC-T01 | 四模式×单/多选，数字0/字符串/无值 | 原生radio与checkbox分支、button/tag形状、模型类型；一次操作update/change各1，detail.data和值类型/源顺序不变 |
| DC-T02 | mode四种往返、icon左右往返 | 同一实例新类取代旧类；绑定/选中快照不变、事件0；button/tag无原生标记/右勾。实际Web样式与类同步 |
| DC-T03 | disabled真假、源disable/disabled深更新、选中禁用 | 原生disabled与tabindex、灰字/灰勾/禁用填充、cursor/hover正确；禁止操作事件0，已选值不丢，恢复后能选 |
| DC-T04 | min0→1→0、max3→1→3；0/1/多个已选 | 限制收紧后不越界，放宽即解锁；只有派生禁用解除，源禁用保留；props本身不emit、不裁剪超限初值 |
| DC-T05 | source.selected初显+绑定仍空，分别切mode/icon/disabled/min/max | 初始选中完整保留、限制按当前快照而不是空model计算、事件0；防止新增watch误用refresh |
| DC-T06 | 父不回写或延迟回写：选b→切展示/限制props→再回写 | 内部刚选b保留；延迟有效外部值按原规则重建。分别测试完全无v-model回写与nextTick后回写，不能以主动补回写掩盖 |
| DC-T07 | 外部新[]、初始selected/非空数组、无效值、数据晚到 | 保留原4项与既有source默认语义；数据到达正确回显，外部[]可清空；无效值不造假匹配/不自发修正事件 |
| DC-T08 | multiple单↔多，与合法modelValue同批更新 | 单选标量、多选数组，类型与选择一致；分两tick形成非法临时类型仅记录边界，不自动转换或新增事件 |
| DC-T09 | nested localdata、map替换/深更新、字段值数字/字符串 | 文本/源禁用/映射刷新，源对象不被写入派生disabled/class；不改变value兼容优先级 |
| DC-T10 | 无值/短文/长中文/法文/长连续英文，320/375/700/1024px | 实际rect及可见内容：不超承载区、无唯一候选被隐藏；default/list标记锚首行，tag自然wrap，button段内换行且保持连续结构；选择前后文字可用宽与高度不跳 |
| DC-T11 | 8个external class，四模式默认/选中/禁用/大字大勾 | scope/匹配CSS/计算色/字号/边框/内距实测；button/tag同节点叠加及原生控件类职责不迁移，不用deep/inline/important |
| DC-T12 | Web Tab/Enter/Space/鼠标整个label与控件点击 | 真正focus落点与2px内轮廓；普通项primary-focus、蓝底例外page-bg分别核对，不把可选实色强化当默认；禁用跳过，事件不双发、不冒泡重复选；不把仅调用handler算浏览器键盘通过 |
| DC-T13 | 亮/暗、hover/pressed/focus/selected/disabled组合 | 计算色和实际像素层次、无opacity叠灰；G1色对缺口保留。隔离激活dark规则仅标预览，系统主题切换另测 |
| DC-T14 | 空/加载/错误/恢复、长emptyText、五语言 | 用现有datacom受控返回验证状态分支/文案与高度，loading不假装空/error；真实云必须真实关联且实际运行才核销 |
| DC-T15 | loadData/refresh/clear、localdata优先、分页配置 | 保留现有datacom委托方法/调用次数和源数据顺序；clear只清查询结果，不删除线上数据。本地/传输stub与真实云结果分开 |
| DC-T16 | Android/iOS/Harmony/微信/支付宝+旧支持SDK | 先构建/静态解析，再实际原生尺寸、标签点击/触摸/焦点/系统大字/明暗；未连接设备时明确未验，不以Web替代 |
| DC-T17 | Forms/FormItem组合、顶部/同行标签和校验 | 实测组盒高及最终上/下留白分配（default4/4、tag2/6），分别记录FormItem外gap16与最后可见选项净距；不得把标记24px当组恒高。外部label/description/error由FormItem处理，出现错误不自动把checkbox变红或增加字段状态API |
| DC-T18 | 大候选组（如100项）+连续props变更 | 无逐项测量/逐帧工作；一次batch不重复多次全量重建；对比更新次数与实际帧时间，慢设备另列。100项仅性能样本，不改README“不适合大量候选”的用途 |

实施后的自动测试命令拟为 `node --test tools/uni-data-checkbox/tests/*.test.cjs`，SDK路径沿用 `UNI_HBUILDERX_PLUGINS`，不新增依赖。正式页面Jest使用现有项目宿主；如宿主未连接只能记未跑。六平台预处理/解析不等于运行通过。

## 9. 实施顺序、依赖与截图交付

1. 用户review本方案目标和取舍后，由主调度明确实施范围；当前不修改业务。保留68ca5b0 before，after只接入DataCheckbox归属文件，不能混入其他组并发改动。
2. 先落B07修前失败回归及T05/T06保护项，再做F01–04最小派生修复，确认父级回写/源默认/限制不退化；不先整体重写normalize/applyChange。
3. 再按default→list→button→tag落实V01–14，先默认后external class。每模式亮暗/窄屏核对后再扩所有组合，不靠示例样式修默认。
4. 与Forms/FormItem联调只核对T17：对方拥有外标签与校验，本组拥有选项比例/选中/限制。Forms按真实组盒高计算，明确本组纵向留白与其外gap16的叠加，不按24px标记名义值对齐，也不默认普遍抵消8px。无共享文件实现依赖，无需EasyInput/NumberBox改文件；G1/E1不作为G0阻塞或隐含批准。
5. 完成测试、真实Web与可用原生环境，主调度只读交叉review；再写简短结果到本文/人工说明，用户自行提交。

未来合并图固定左68ca5b0/右实施后，同数据/主题/尺寸/状态，不造“当前after”。拟保存到`组件精修/效果对比/DataCheckbox/`：

| 图 | 固定场景与尺寸 | 验收重点 |
| --- | --- | --- |
| 01-同行与列表-亮暗对比.png | 1024×800，default单/多选+list左右勾，短/长中文、已选禁用；亮暗分别配对 | 24px原生角色、8/16留白、首行锚点、44px列表、勾位不挤字 |
| 02-按钮与标签-亮暗对比.png | 1024×800，button/tag单/多选、空选/已有值/禁用/焦点 | 连续分段与独立标签差异、32/28比例、状态几何稳定 |
| 03-窄屏长标签-亮暗对比.png | 375×800与320×800，四模式中英文长标签/连续英文、长空提示 | 真实可用宽、自然高度、唯一候选完整可见；不能用缩放或font-size临时降低来放下 |
| 04-动态限制与定制-对比.png | 1024×800；同状态重现B07 mode/icon/disabled/min/max，另含8类定制样本 | 图仅呈现视觉差异；竞态/约束的通过必须另有绑定值和事件断言，不用静态图替代 |

图内中文注明环境/数据/状态；暗色规则预览与系统主题区分，云stub明确标记。等实际布局/反馈稳定后拍摄。最终目录只留合并PNG；临时单图/测量JSON即用即删，不新增截图README或重复报告。截图不是原生/真实云通过的替身。

## 10. 需要review的取舍与验收边界

| 编号 | 建议/待选择 | 是否包含在本方案推荐实现范围 |
| --- | --- | --- |
| DC-D01 默认比例与末行留白 | 采用default24px标记/list44px行/button短内容整组32px/tag28px的分工，default4/4、tag2/6总8px留白计组高 | 推荐；单行default组约32px、tag组约36px，长文可增高；与FormItem外gap按真实几何联调，不声称组恒高24px或可见内容净距必为16px |
| DC-D02 选中禁用 | 推荐保持已有primary-disabled-bg以保留按钮/tag已有选择，文字改disabled-text；原生图形不重画 | 推荐；颜色最终像素需review。若改成完全中性底/额外勾或边框标记，另给准确清单，不在实施时临时发明 |
| DC-D03 button长内容 | 推荐保持连续单行段落结构，段内换行；不静默裁切、等宽或改多行tag | 推荐；若必须新增滚动或不同布局模式，涉及行为/接口，需另行确认 |
| DC-D04 新接口/迁移 | 新增样式API、可调标记尺寸、error/readonly/slot、把原生控件替身、external class迁移/复制 | **需另行确认，推荐本轮均不做** |
| DC-D05 键盘模型 | 既有label/原生焦点链先回归；不新增roving方向键，不直接把原生tabindex清掉 | 保留；如实测确定双事件可在现有事件契约内给最小修复，改变公开交互模式另审 |
| DC-D06 颜色/SDK/云边界 | G1/E1/A1、新SDK、动态datacom实例/语言模型、真实云重构 | 均不做；无法在G0达成全部色对目标如实保留，不用本组件私有变量绕过 |
| DC-D07 普通焦点实色强化 | 默认继续primary-focus 2px内轮廓；可选改为现有primary-color实线2px内轮廓，改善必要焦点对比 | **单列可选，非默认实施**；须用户review共同焦点语言后另确认，不借本专案静默强化。蓝底selected项的page-bg模式例外独立核对 |

验收底线：B07六类旧故障有失败→通过证据；T05/T06两条不可丢选保护通过；公开声明/值类型/事件次序与次数/源禁用保持；默认与定制均实际可用；四模式形状与原生控件未偷换；无全局CSS/API/依赖/最低SDK变化。未验环境与确定未修项分别交代，不以“已记录”替代可独立完成的实施。

## 11. 本轮交付记录

- 已核对68ca5b0、AGENTS/UI规范/总入口第14及新增第15节，完成当前源码/JSDoc/README/示例/测试与B07旧台账对照。
- 实际源码处理器+真实Vue调度完成15个观察场景；官方5.42 Web Vapor构建成功，IAB实际复现mode、icon、disabled表现与min/max越界；没有候选实现写入业务仓库。
- 主调度补充的source.selected/无父级即时回写边界已落到F03、T05/T06；新增props监听必须基于当前选中快照，源disabled与限额派生禁用必须分离。没有采用会清空选择的默认refresh候选。
- 主调度文档review已收敛：V12普通项默认primary-focus 2px内轮廓，实色primary强化仅D07可选，蓝底page-bg内圈说明模式职责；V02/V08接受末行8px计组高及与FormItem外gap叠加，T17/联调/决策表同步说明，不新增JS测行。
- 本轮唯一写入为本文。临时state-probe.json已删除，没有保留单图/测量JSON；临时IAB标签已关闭、viewport已恢复、仅本窗口50362随机端口服务已停止，未碰他人服务或标签。
- 当前无需要其他窗口修改的文件；等待主调度跨组方案审阅后统一交用户review。业务实现、全矩阵Web/原生/真实云、正式before/after合并图均尚未开始，不计为已验收。

## 12. 2026-12-15：3fb5465只读核对与阶段3准备

### 12.1 基线、授权与源码一致性

- 当前 `codex/ui-style-unification`，HEAD为`3fb5465`，已合并dev，恢复的7份方案仍在共享工作区；未切分支、暂存、提交、推送或改其他窗口文件。本段仅记录准备结果，不视为阶段3生产实施通知。
- `git diff 68ca5b0..3fb5465 -- uni_modules/uni-data-checkbox-x pages/uni-ui/data-checkbox`为空。当前组件与昨晚隔离fixture逐字相同，SHA256均为`336cb00c40851c802ff6f2cc1e90159889be36dfda6306027395c480c03ed9e8`；原方案的处理器/选择器/外部类职责和B07根因没有因合并dev过期。不能将其他组件新改动或已失效旧基线写回。
- 正式阶段3的before应从届时主调度指定的阶段2完成基线取，不能直接照第9节历史`68ca5b0`制作新图；after只接入本组文件。现在尚未创建新before/after或生产候选。

### 12.2 Web字体声明来源与可证明边界

本机SDK根：`/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins/uniapp-cli-vite/node_modules/`。以下均为只读定位，没有修改SDK/全局字体或引入Geist：

| 证据 | 准确位置 | 可支持的结论 |
| --- | --- | --- |
| SDK Web Vapor基础字体 | `@dcloudio/uni-h5/style/framework/uvue-vapor.css:7–9`：`html, body { font-family: -apple-system, HelveticaNeue; }` | 这组正文栈由框架注入，不是DataCheckbox或项目公共CSS新增 |
| SDK Web VDOM同一栈 | `@dcloudio/uni-h5/style/framework/uvue.css:1–3` | 该栈并非仅本项目精修或Vapor分支新增的主题 |
| 实际加载分支 | `@dcloudio/uni-h5-vite/dist/plugins/pagesJson.js:123–130`依据UNI_APP_X/WebVapor选择uvue-vapor.css或uvue.css | 原样官方隔离构建无需项目主动import这条font-family；昨晚产物也含`html,body{font-family:-apple-system,HelveticaNeue;…}` |
| 项目检索 | App.uvue、uni-spec.css、common/uni.css、DataCheckbox页面无该栈；全仓HelveticaNeue无命中；`-apple-system`仅另见`tools/uni-icons/studio/styles.css:3` | 图标工作台是独立工具页面的Inter等栈，不是uni-ui示例页正文来源 |
| DataCheckbox字体职责 | 组件`:530`只声明正文14px，`:631`的font-family为右勾`uni-icon`，不是正文字体 | 正文继承框架/父级字体，右勾独立图标字体应保留；不应全局替换后误伤图标 |

**不能证明该声明或其中某项冗余，也不能据此认定今早视觉问题由字体造成。** CSS字体列表只表示匹配/回退顺序；相同font-family计算字符串不证明中/英/数字实际都使用同一字面字体，也不能证明删除后所有平台的字体、字宽、基线和换行都相同。未做实际字形来源/各系统浏览器删除前后的可审验证，不给出“删掉也无影响”的结论。`html/body`重复声明也不能只因当前继承结果相似就整体删除。

当前可独立定位的局部比例因素仍是组件明确的14px但未声明line-height、原生24px控件、上下5/右25px留白、Text默认不收缩与button/tag各自padding。SDK Vapor基础节点`uvue-vapor.css:358–387`还给出flex-shrink:0、font-size:16px、Text white-space:pre-line等底层规则；正文组件14px可覆盖字号，长文仍须按本方案核对收缩/换行。**这些是具体源码因素，不代表已经完成今早视觉根因的实际像素定论**；不把“换成参考站字体”当修复。

跨端边界：上述html/body链只解释Web；App原生Text、系统字体回退/字体缩放以及MP宿主不能由Web CSS声明核销。当前没有新增App/MP字体运行证据；主调度负责官方资料与实际可用环境核对，本窗口不重复接管设备或他人页面。若要评估全局字体变更，属于超出本组G0的独立审查，不借阶段3DataCheckbox落实。

### 12.3 B07当前复现与保护回归准备

- 临时目录`/private/tmp/data-checkbox-prepare-3fb5465/`复用真实源码处理器、SDK预处理器与Vue reactive/watch/nextTick，重新执行昨晚15个观察场景；当前仍能观察mode/icon/disabled类滞后、min/max收紧越界与放宽旧禁用粘住。观察脚本特意断言当前故障，不称为“修复测试通过”。生产源码没有候选改动。
- 额外11项当前保护断言通过：source.selected初显但modelValue=[]，分别切mode/icon/disabled/min/max仍保留a；父不回写时先选b，再分别切同样5个props仍保留b且不新增事件；源disabled在max放宽时仍禁用。它们明确构成未来修复不能破坏的保护基线，**不表示B07已修好**。
- 这次不补空watch、不改emit/applyChange、不手动给父补回写；没有生成测量JSON、截图单图或新运行报告。日志/可重复脚本仅在临时目录。未为准备阶段重跑所有未来Web/原生/云矩阵，也未将昨晚Web运行改称今天当前整工程验收。

### 12.4 收到阶段3通知后可执行的最小范围

| 范围 | 已准备的实现方向 | 边界/成本/阻碍 |
| --- | --- | --- |
| B07（F01–04） | 归一化保存源disabled，展示/限额变化基于当前items.selected重新计算派生disabled与class；数据源/外部值重建保持独立 | 优先一条合并props监听，O(N)计数/派生/类生成，无新节点/异步工作。不能使用refresh(currentValue)清空无父回写/源默认；既有值类型、事件次数与禁用已值保持 |
| 四模式G0（V01–14） | 原方案已review的14/20、24px原生标记、list44、button连续形状/tag独立形状、长文与右勾留位 | 原生radio/checkbox保留，节点增删替换0目标不变；普通primary-focus默认、实色强化不自动实施。末行8px代价及Forms实际组盒高联调保留 |
| 测试/示例 | 先将临时观察转成修前失败断言，再补11项保护与已有4项页面回归；默认演示与定制演示分开 | 正式测试写入tools与页面须等阶段3；uni-automator/原生/真实云未连接时如实未跑，不新增依赖或SDK改动 |
| 准确文件归属 | 生产：`uni_modules/uni-data-checkbox-x/components/uni-data-checkbox/uni-data-checkbox.uvue`；示例/测试：`pages/uni-ui/data-checkbox/data-checkbox.uvue`、`data-checkbox.test.js`；拟新增：`tools/uni-data-checkbox/tests/state.test.cjs`，按需隔离fixture工具与模块`人工测试注意.md`；本文及未来`组件精修/效果对比/DataCheckbox/` | 本阶段这些文件全部只读，只有本文更新。README预计0改动；package/changelog、SDK、全局CSS、公共台账、依赖及其他窗口范围均不动 |

当前实施阻碍是**尚未收到主调度阶段3写生产通知**，不是重复索取用户授权。无需其他组修改文件；待阶段2完成后读取最终基线与最新方案决策再实施。字体真实字形/App/MP、CSS换行/焦点的实机兼容与真实云均是明确验收边界，不以准备结论替代。没有扩大试验为整套预实现，也没有发起新线程/子代理。

## 13. 2026-12-15阶段3执行记录

- 主调度已明确正式实施V01–14/F01–05，不因上文历史待review状态重复确认。before由git show 3fb5465保存到`/private/tmp/data-checkbox-stage3-3fb5465/baseline/`，组件/示例逐文件原版保留；不混入其他组日历并发改动。
- 首步：新增真实源码/SDK Vue调度的B07修前失败与选中快照保护测试，再实施源禁用/限额派生分离及合并props监听；不改数据源、云查询、公开事件与已有默认selected语义。随后只用局部CSS落实四模式，模板节点增删替换目标0。

- B07正式回归：同套28项当前修前20通过/8失败，修后28通过（真实源码、SDK预处理与Vue调度）；10项source默认/无父回写逐props保护和原4类数据用法均保留。新增派生函数+一条标量合并watch，源禁用字段与派生disabled分离，不增加云请求/事件或裁剪已有选择。
- 实际Web首验：375px原生控件24×24、列表44、按钮组32、tag28（组含末行8px）；长中文/连续英文在default/list/tag自然增长，button保留连续结构并段内换行。原生checkbox Space冒泡导致原版同次两次update/change已实际复现；F05对原生Space增加target/currentTarget判断避免冒泡双切；Enter仍由Label补齐，原生Space走自己的group change，新增失败回归保护。正式Web复验/合并图正在进行。
- 窄屏几何补充：320px长内容button中极短段被比例收缩为34px，少于24px水平padding+一个14px字形，实际scrollWidth38>client34。局部增加button段min-width40px，保护至少一字的可用空间；仍非等宽、无新节点/测量/JS。正式截图按最终构建重新取after，不保留该中间图作交付。
- 外部类优先级复核发现list+right复合内部选择器会压过使用者单类padding-right20px（实际计算12/36px）。改为预计算的单类私有状态选择器，保持与原默认同层级；随后重验左右padding均20px。没有用!important、deep、内联视觉锁定或迁移external class掩盖。

### 13.1 本组完成与交叉review前状态

- 默认G0已落实四模式：14/20正文、default标记24及8/16关系、list44/左右12、button短组32/tag28、首行对齐/自然换行、右勾留位、灰字灰勾与禁用选中填充、hover不叠整体透明、G0内焦点/蓝底模式例外、16px loading和12/18自然高度提示。没有修改正文字体栈。
- 40px最小宽仅在`__label--button`，default/list/tag仍min-width0。320px中间未保护版短段实测34/client34/scroll38，最终40/client40/scroll40；同套实际Web整段可见性断言，3fb5465原版失败、最终通过。最终320px组宽288，三段40/144.89/101.11均在组内、无横向裁字。页面新增可重复的真实size回归；uni-automator未连接，未称该Jest已运行。
- 显式外部类实际命中：按钮min-width28px、padding6×10、字号15；列表左右padding20（默认选中/未选均同），32px大勾、17/24文字、2px绿色边框、原生控件颜色均保留。自定义选中颜色仍按原机制叠加，不能宣称默认禁用强行覆盖使用者选中类。
- 最终28/28真实源码Node回归通过；同套3fb5465为20通过/8失败。两原样模块/完整示例的官方5.42 Web Vapor before/after构建成功，六平台SFC/TS/模板及App CSS解析通过；不等于原生运行。真实Web复验B07收紧阻断/放宽、source.selected/无父回写保留、Label与原生radio/checkbox Enter/Space、一次update/change、实际焦点、320/375px长文和亮暗定制。
- 键盘最小修复仅跳过原生Space冒泡重复切换，Enter仍由Label处理；原版已真实复现Space双提交，修复后Enter/Space各次update/change一次。未改Tab入口/方向键模型、原生控件/Label点击、事件参数顺序、公开props/emits/expose/externalClasses或最低SDK/依赖。
- 模板声明节点前后均16，新增0/删除0/替换0；仅既有loading/提示补默认类，数据项新增一个源禁用布尔值及私有状态类。新增1条标量合并watch，派生按需O(N)，无新测量/RO/定时器/异步任务/云请求，数据重建原链保留。允许换行增加实际文本排版工作；不声称零成本。
- 实际变更：组件`.uvue`、示例`.uvue`、页面测试`.test.js`，新增`tools/uni-data-checkbox/tests/state.test.cjs`、`web-fixture.mjs`、模块`人工测试注意.md`、本专案及6张合并PNG。README/changelog/package、SDK、全局CSS/配置和其他组件文件均未写入。
- 合并图已逐张核查，固定左3fb5465/右最终：`01-同行与列表-亮暗对比.png`、`02-按钮与标签-亮暗及焦点.png`、`03-窄屏长标签-亮暗对比.png`、`04-外部类与空态-亮暗对比.png`、`05-动态状态修复对比.png`、`06-受控加载错误空态-亮暗对比.png`。长文用375×1000/320×1100完整保存四模式，其他1024×800/状态375×800；前后同尺寸数据。没有静态图替代事件或几何断言。
- 空/等待/错误实际运行沿原datacom传输入口的受控夹具，图内明示非真实云；等待16px、错误自然增长52px、空36px。无服务空间真实请求，不核销云验收。暗色仅激活隔离构建既有dark规则，不核销系统主题/原生验收。
- 未验：App/MP原生控件、实际触摸/系统字体缩放、系统主题切换、真实云、不同SDK及原生性能；现有G1蓝底白字对比缺口保留。没有自行扩大API/主题/数据模型。临时单图/测量JSON已清，IAB标签关闭且viewport恢复；仅本窗口随机服务停止，不动他人服务。未暂存/提交/推送。
- 主调度追加要求：随后只读交叉评审Forms/FormItem，等待其专案12节完成再下最终结论；对方源码/测试/文档不写入，确定问题只写本专案和本线程。

## 14. Forms/FormItem只读交叉复审（已完成）

- 已等到对方12.3明确“本组实现已稳定”再形成当前结论，读取3fb5465→当前全部差异；对方Forms/common/validation/locale/旧validate.js均无diff，FormItem业务JS只有toWidth/项宽/父宽三处严格空串比较和删除旧错误缩进computed。未改对方源码/测试/文档。
- 现有12项真实SFC setup+SDK Vue renderer/provide/inject/watch/nextTick回归通过；另3项临时保护通过（数字0/显式宽度跨布局错误状态、slot/无label/description/required不触发业务、布局变化期间异步schema与数字模型保持）。没有镜像CSS或置空watch冒充几何。
- 本窗口从当前源码复制Forms+DataCheckbox到独立fixture（FormItem SHA256 `011b999f366e093d818a374a61f08a5c1b192aa4199944112a9450444cb27f10`与实际仓库一致），官方5.42 Web构建成功，自己的IAB/随机端口只读核对。实际content-class仅在原body一次，body高24/80、overflow:hidden保留；错误不在body内，左起线相同且完整可见。label slot按钮一次、top无body承载原机制保留。另补显式padding2×4/6×10，body仍24/80且overflow:hidden，错误仍在body外完整可见。
- **组合几何需主调度判断的视觉偏差**：375px无任何外部类补偿时，default组盒32px（24px标记+末行8），FormItem标签中心比标记/候选正文中心低4px；tag组盒36px（28+8），标签中心低2px。准确来源为DataCheckbox `__label`的margin-bottom8且margin-top0 / tag同样末尾8，与FormItem固定32首行、label-block margin-top6、control-line居中完整body的组合。单个组件的高度与末行代价均符合已review方案，但不能因此声称组合首行视觉中心完全重合；此项不当作校验/模型或content-class故障。
- 本窗口不普遍给Forms减8、不用示例偏移补丁、不改对方文件。可接受当前末行留白/首行视觉差作为明确取舍，或由主调度另定本组件内部留白分配的精确增量；不能在交叉review中静默把已review“末行8”改成“上下4”或引入测行/新API。最终组盒/净距数值与结论待下方补齐。

### 14.1 最终复审结论

- 12项现有回归+3项临时保护全通过；当前FormItem哈希仍与隔离复制一致。三处数字0修复在真实Web成立：父80时项数字0/字符串0都0px、项空继承80px、auto独立70px、25%为71.5px、显式120保留；父数字0时继承项0px。没有把旧错误行为描述成原本已支持。
- 真实Web补验：toast校验前后所有body的x/y/w/h完全相同；320px长标签body最小仍约167.61px、文档宽320，无标签不引入旧8px空缩进。top/left、标签slot按钮一次、description、边框预留、显式height/padding/overflow、唯一content-class与错误兄弟均按当前契约成立。未发现确定的Forms业务/API回归，FM02也没有进入生产默认。
- 组合实测最终值（无外部类/内联补偿）：default组32px、FormItem根盒44px；tag组36px、根盒48px；最后可见选项底至下一field宿主顶均24px，符合已明确“内部8+外部16”的代价。不能把原生24px当整个组高。第一行视觉中心仍有上文4/2px偏差，已报告本线程和本文，供主调度决定是否接受或另列针对性留白增量；不普遍减8、不改对方文件。
- 本次只读交叉review使用自己的临时工程/IAB/随机端口，标签已关闭、viewport恢复、服务停止；没有新增截图报告/测量JSON，未触碰其他服务。真实App/MP/系统字体/触摸与原生性能仍未验。

## 15. 2026-12-15用户要求暂停：恢复点

- 已立即暂停实施/测试/复审，等待用户稍后明确继续；未暂存、提交或推送。保留全部源码与DataCheckbox目录6张最终合并PNG。
- 已做：四模式G0、B07派生状态与原生Space重复提交最小修复；28项DataCheckbox回归通过，真实Web/六平台静态和合并图核查完成；Forms只读12项+3项临时保护及实际几何复验完成。详情以第13/14节为准。
- 正在做/未完：没有运行中的修改或测试；待主调度最终联合review。Forms组合首行中心4/2px差异仍待取舍，未用补偿修改双方；真实App/MP/系统主题/触摸/真实云仍未验，不因暂停核销。FM02等其他组候选不计本组生产完成。
- 临时环境：本窗口IAB标签4/5已关闭，viewport已reset；DataCheckbox四个随机端口服务（63418–63421）及只读Forms交叉预览62361均已停止；单图/测量JSON已清。隔离工程与日志留在`/private/tmp/data-checkbox-stage3-3fb5465/`、`/private/tmp/data-checkbox-forms-cross-3fb5465/`供恢复查阅，不触碰他人服务/标签。
- 恢复时先核对实际仓库当前分支/基线和共享工作区、读取主调度最新指令及本节；不重新写回3fb5465旧源码，不把本节当继续实施授权。

## 16. 恢复后的局部留白精修（2026-12-15）

- 用户已明确恢复；主调度授权将本组件原8px纵向留白重新分配：default左右同行上4/下4，tag上2/下6；list的44px/0margin、button连续结构不改。本增量替代第4/10节旧“全部末行8px”的分配方式，总纵向留白仍8px，组高及相邻可见项节距目标不变；不修改Forms/示例作对齐补偿，不加节点/JS/测行。
- 已读13/14/15暂停点并核对当前源码；仅先复制当前Forms与DataCheckbox到`/private/tmp/data-checkbox-margin-3fb5465/current/`及`candidate/`，候选只含上述3条CSS声明变化。正在以真实Web短/长文、default左/右、list/tag/button、完整外部margin与旧部分margin覆盖核对；证据成立才合入生产。

### 16.1 隔离证据成立后合入

- 当前/候选官方5.42 Web Vapor构建成功，CUA真实Forms+DataCheckbox核对320/375/1024px×短/长标签：default左/右首行中心旧差4→0px，tag旧差2→0px；各模式组高/根盒高不变。375px短default组32/根44、tag36/根48；长文左default组102、右default82、tag92均前后一致。list44px行/0margin及button所有尺寸保持，长文无横向裁切或页面溢出。此结果证明本组件内部留白即可修正，无需Forms/示例补偿。
- 完整external margin `3px 10px 11px 0px`在default左右/list/tag/button计算完全相同，长文高度相同。旧示例式tag仅覆盖margin-bottom8/right8时仍准确保留这两项，组件新增默认top2也参与布局：单行36→38px，两行112→116px；这是部分覆盖按CSS逐属性组合的明确结果，不能声称所有部分定制总高都不变，不用更高特异性/important压掉用户bottom。
- 生产只合入3条局部CSS值：`__label margin-top:0→4px / margin-bottom:8→4px`、`__label--tag margin:0/8/8/0→2/8/6/0`；候选与生产逐字核对一致。list/button原覆盖保持；无JS/模板/节点/公开API/全局CSS/依赖增量，原28项状态与事件保护保留。人工测试说明同步此次纵向分配，不改README或对方文件。
- 图像仅01–04受本次default/tag留白影响需重取最终after（配同3fb5465原版）；05动态button/06空载错状态不受影响保持原文件。前后仍同数据/尺寸/主题/状态，暗色只激活已有规则；本轮不扩大真机/真实云声明。

### 16.2 最终核查与清理

- 本次合入相对暂停时组件只有3条CSS值变化；人工说明同步纵向分配。没有新增测试/JS/节点/API，也未修改示例、Forms或README。DataCheckbox28+Forms12共40项回归通过；六平台2个SFC的预处理/TS/模板/App CSS静态检查通过，最终after官方Web构建成功。
- 最终构建实际375/320px长标签仍完整增长，button各段clientWidth与scrollWidth一致，document宽等于视口；default margin4/16/4/0，tag2/8/6/0，list与button覆盖规则保持。候选/生产组件逐字一致，隔离Forms组合证明4/2→0px，不以模型推断几何。
- 仅重拍并核查受影响合并图01–04，仍固定左3fb5465/右最终、同数据/尺寸/状态/主题；05/06 SHA256前后完全相同。目录仍只有6张合并PNG，无新报告。临时单图与本轮结构化测量数据用后删除，自己的IAB标签关闭、viewport恢复，自己的临时服务停止，未触碰他人服务。
- 对比图的暗色仍为激活编译产物既有dark规则预览；本次没有增加App/MP/真实触摸/系统主题/真实云验收声明。原节点/性能/API及G1边界全部保留。未暂存、提交、推送，交主调度最终统一review。
