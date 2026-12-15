# DragCell 精修与B09/H04复核方案

> 状态：2026-12-15本轮交互修复与验证完成，可交叉review；基线7f01007。B09普通真实完整长按/触摸仍保留验证边界，不将旧即时鼠标输入未排序当成算法故障。仅本组件/pages/tools/人工说明/本方案/最终合并PNG可写，不改共享台账、其他组件或全局CSS，不新建窗口/代理，不暂存/提交/推送，不操作IDE/设备。新的视觉重画先列方案供review。

## 1. 当前源码事实与边界

- `uni_modules/uni-drag-cell/components/uni-drag-cell/uni-drag-cell.uvue`：五个公开props为modelValue、column(0流式，大于0向下取整网格)、showClose(false)、showAppend(true)、handleMode(false)（modelValue无默认数组时内部使用[]）。无disabled prop、公开方法或externalClasses。插槽default({item,index})、handle({item,index})、append；仅update:modelValue与change数组事件。全部保持，不新增disabled/键盘/API。
- 普通item长按350ms，移动阈值10px；手柄仅handleMode=true且有slot时启用，立即开始但需异步测量。Web为pointer事件，其他端touch；内部预览id顺序，松手后才正式排序/删除并各emit一次。普通激活scale1.12，手柄scale1；删除条56px固定底部。没有自动边缘滚动/虚拟列表，保留限制。
- 宿主：drag-cell-host负责溢出与容器，drag-cell负责流式/绝对定位坐标，item是输入/变换/稳定id宿主；item-inner为handle绝对定位参照及slot整体尺寸，slot-content承载插槽自然尺寸/布局，handle承载独立输入。App现有删除proxy重复slot有平台固定定位/触摸职责，不能为flatten机械拍平或删除。
- 台账B09仅记录旧一次鼠标未排序、手柄/删除通过，不是已定位bug。H04是未flatten疑点，当前节点不得直接拍平。
- **待复现静态疑点**：onItemTouchEnd形参_event而调用releasePointer(event)；capture判断反向、普通待长按move未进入moveDrag取消；pointer/touch cancel共用正常提交；异步测量仅在begin检查version但回调先写缓存；无卸载清理；model只监听length、配置变化未终止旧手势。各项先用真实源码回归或Web证明，再决定最小范围。
- before隔离来自git show7f01007，`/private/tmp/drag-cell-7f01007-20261215/frozen`只读用途；不是旧3fb/CV截图。after只接本组件，临时入口与日志不进入真实项目全局。

## 2. 逐项修复计划（证据成立后在旧公开契约内执行）

|编号|当前→目标|文件/处理器|行为与成本|
|---|---|---|---|
|DC-F01|普通长按与pointer收尾存在静态疑点→长按后真实鼠标移动可排序，快速松手/阈值前滚动不激活|组件onItemTouchStart/Move/End、capture/release|保持350ms/10px；只跟踪本次指针，不让另一项/指针抢手势；无全局监听|
|DC-F02|cancel与正常松手共用提交→取消回滚预览、不提交|原cancel绑定和最小handler|事件数组/次数不变；取消无change；不新增节点|
|DC-F03|异步布局完成后旧配置/数据/卸载可能复活→测量结果和激活均校验手势代次|measureLayouts、beginHandleDrag、scheduleLongPress、reset/卸载|复用版本号，新增常数状态和必要watch；不增加每move测量/轮询|
|DC-F04|仅长度同步→明确同长度外部新数组与拖动时变化，不用旧预览覆盖新数据|model watcher/config watcher|O(N)只在真实源变化重建，不裁剪业务数据；父v-model正常回写不重复事件|
|DC-F05|删除id赋值疑点→删除后稳定id与剩余数据一一对应|finishDrag|保持每次排序/删除仅一次update+change，append不入数组|
|DC-F06|无disabled公开状态→不造新API；验证非主指针/右键/空项/边界拒绝、handleMode动态变化|输入guards/tests|公开不适用项明确，不把disabled prop测试假装现有能力|

## 3. G0视觉候选（本轮先review，不自动实施）

|编号|当前→建议目标|选择器/职责|边界|
|---|---|---|---|
|DC-V01|普通grab、手柄grab→仅激活grabbing，待长按仍grab|drag-cell-item/handle Web|CSS可完成时不加JS监听；真实slot文字/表面由调用者负责|
|DC-V02|item无边框/背景→保留插槽内容形状和原中性表面，不把标签/图片/列表变field|item/slot-content|不新增默认卡片或固定高，尊重自然长文|
|DC-V03|删除条16px bold/56高→候选14/20常规或500，危险色/白字和56px触点保持|delete-text/delete-bar|仅视觉候选；五语言长文窄屏完整性需实测|
|DC-V04|拖动scale1.12/手柄1、200ms位移动画→先保留已公开反馈；仅评估减少动态效果偏好|item/handle media|不能用hover改变几何；不新增主题变量|
|DC-V05|item tabindex0却无绑定keydown/清楚焦点→如需键盘排序另列契约确认；可独立候选焦点轮廓|item Web|不凭bug旧“已修”认定当前具备；不擅自新增排序按键|

借鉴精细比例、状态层次和稳定反馈；保留uni-ui蓝/危险红、uni-icon体系和拖动特有占位/缩放/手柄/任意slot形状，不照搬菜单或黑白主题。全局CSS新增/改/删均0，最低SDK保持。

## 4. 逐文件清单与节点/性能

- 组件uvue：仅已证交互故障最小JS、原事件绑定与必要触摸CSS兼容；每个变化补旧→新/原因。新视觉规则独立候选，未授权不先落。
- `tools/uni-drag-cell/tests/interaction.test.cjs`（拟新增）：实际源码预处理、SDK真实Vuewatch/nextTick、可控计时与矩形回调；同套baseline失败/final通过。输入对象只验证handler逻辑，不宣称真实触摸。
- pages原测试只读起步：现有3项只覆盖model、click和snapshot，不能当拖动通过；必要补行为保护，不以setData改数组冒充拖动。
- 人工测试注意：更正B09实测结论/验证命令/未验边界。README预计只在普通模式真实用法或限制原文误导时最小改；不加实现、像素表或测试账。现有内部设计章节不因本轮重写。
- 模板节点增/删/替换目标均0；不flatten拖动/slot宿主。测量当前每次激活查询容器+全项一次，move仅缓存碰撞O(N)（网格轴O(列+行)），预览查找呈现O(N²)既有成本本轮不重构。取消/代次guard为常数；新增配置watch仅失效时O(N)源同步。不添加高频全局监听、observer、轮询。

## 5. 验证矩阵、顺序与交付

1. 冻结before；真实源码与实际Web分别普通/handle，不以旧一次鼠标失败定因。
2. handler回归覆盖普通按下→350ms→移动→释放，手柄即启、内容区不启；阈值/早松手/取消/另一指针/越界/首尾/空单项；删除移入移出；一次提交/父回写；model/column/handleMode/showClose改变、旧测量晚到/倒序/卸载，不让旧结果复活或写缓存。
3. 长按前页面滚动应取消pending，激活后拖动不滚页面；Web真实pointer由CUA可用原生输入完成，不dispatch假触摸。无法表达按住/移动时明确能力缺口，不把Node模拟当触摸通过。
4. 同数据320/390/1024、亮/隔离dark、流式/三列/单列/handle/append/delete、长slot，默认表面与业务slot区别；几何只以实际Web读数，不按prop推断。原生触摸/拍平/slot/固定删除栏与原生性能未连接时未验，不操作IDE或设备。
5. 最终合并PNG左7f01007右final，同viewport/状态；交互故障以绑定值/事件计数验收，静态图仅证明对应状态外观。效果目录仅最终PNG，临时单图/JSON即用即删；不新增截图README/重复报告。
6. 先复现并补证据→最小修复→同套失败/通过与既有225不退→真实输入/图→清理→主调度交叉review。新视觉候选、键盘新增行为需另行review，H04先保留有职责节点，无他组依赖。

## 6. 本轮进度与证据

初始记录：已完成当前源码/JSDoc/README/示例/台账核对和7f01007隔离冻结，当时正在构建真实Web before与真实Vue回归、生产尚未改；现已完成结果见第7–8节。阻碍/未验：尚未取得真实普通长按输入证据；native/touch未验。没有disabled公开prop，相关验收限定现有输入拒绝与配置失效。

### 6.1 已证事实与正在实施的最小路线

- 真实源码基线首20项3过17败；补足边界后28项结果以日志为准。环境使用SDK Vue实际watch/nextTick、实际预处理handler，可控timer/selector回调，不替换watch。普通end引用ambient event在无全局event环境抛ReferenceError；浏览器可能提供window.event，所以不将该单点直接当Web根因。
- 已证：pending移动>10未取消；早松手仍留timer；cancel提交预览；旧测量先写缓存；column/handleMode/showClose变化与卸载不失效；同长度外部列表不更新/拖动时新数据被旧预览覆盖；不同pointer可干预；每move重复capture；删除时id数组误取splice返回的被删除id。均在旧公开契约内最小修复。
- 实际Web390px CUA鼠标：手柄column1从首项拖到第三项，真实绑定顺序B/C/A/D、update=1/change=1；普通CUA即时drag一次松手后才出现scale1.12且位移0，另一次未激活。该输入没有明确350ms静止停留，不视为普通长按排序失败的充分证据；B09需继续区分，未借此宣称原算法全坏。
- 生产增量：所有原节点保留。WEB按下在原item/handle捕获一次指针并记录来源，原move只接受其id及index，pending也进入10px取消；松手使用实参，pending/有效提交都释放。pointer/touch cancel原绑定改专门回滚，WEB原节点补lostpointercapture取消监听（每item/handle各1，非全局）。复用touchVersion守住两个selector回调与激活，配置变化/取消/卸载递增；同长度外部源与数组顺序用浅数组watch同步，忽略与内部完全相同的正常父回写。删除仅splice去原id不赋回被删除id。无新公开API/节点/CSS/依赖/最低版本。
- H04：item-inner和slot-content保持；组件整体布局、任意slot自然尺寸、手柄定位与App删除proxy职责仍实际存在，不把“未flatten”直接认定性能bug。本轮新增/删除/替换节点均0，未宣称原生节点/性能通过。
- 需保留边界：WEB原touch-action:none使触摸起始就禁止页面原生pan，不能简单在激活时改none解决“长按前可滚动、激活后不可滚动”（浏览器手势的touch-action在开始时确定）。本轮未为此更换输入协议或写SDK；native touchmove在pending不preventDefault、active才preventDefault，实际触摸滚动仍待验。新的跨Web触摸滚动兼容若需要非被动touch监听，应单列契约与性能候选，不用假事件核销。

## 7. 最终实现、行为与验证结果

### 7.1 逐文件实际增量

|文件|实际变化|公开行为/API、节点与成本|
|---|---|---|
|`uni_modules/uni-drag-cell/components/uni-drag-cell/uni-drag-cell.uvue`|F01–06最小handler/代次/清理；原cancel改回滚，WEB每个原item/handle补lostpointercapture；删除id修正；源/配置watch|props/events/slots完整声明与最低SDK逐字不变，无新API。取消不再提交旧预览；源替换中止旧拖动并显示新数组；普通350ms/10px、手柄即时、scale1.12/1、正常提交事件参数和次数保持。完整CSS逐字不变，节点序列逐字对齐，无增删替换|
|`tools/uni-drag-cell/tests/interaction.test.cjs`新增|真实源码预处理+SDK Vue调度，30项失败/通过回归；支持旧源/平台参数|没有复制实现状态机，不mock watch；timer和selector回调受控，不伪装真实布局/触摸|
|`uni_modules/uni-drag-cell/人工测试注意.md`|替换旧一次鼠标失败结论；列明真实输入时序、验证命令/通过/未验|不以测试说明扩充产品能力|
|`uni_modules/uni-drag-cell/readme.md`|仅更正手柄内容区“可以滚动”的一条误导：触摸Web当前不能从item起原生页面滚动|必要使用限制，更正既有规则事实；无内部实现/像素/测试账|
|本专案、效果对比/DragCell三张最终合并PNG|完整方案、证据和边界，左7f01007右final|不新增截图README/重复报告|

真实pages示例与原3项页面自动化未改；现有页面测试不覆盖拖动，未声称已运行设备程序。uni-spec/common/SDK/配置/依赖/全局字体、Checkbox/CV等其他组件均未写。

### 7.2 成本、宿主与跨端边界

- 内置节点保持：常态2个容器+每item3个View（item/inner/slot-content），handle每项按需1个；append按需1个；删除条+文字2个；原App删除proxy按需2个且复用slot。slot调用者自有节点另计，不能声称这些就是实际原生节点数。H04不直接拍平，没有新增测量/层级；任意slot自然尺寸和handle绝对定位参照保持。
- 每次激活仍1次selector query，读取容器和全项各1组；两组回调先检查本手势version/卸载，再写缓存。没有新增move测量、observer、全局listener或轮询。复用version，新增unmounted和context输入id；WEB保留实际capture宿主与id两个标量。每原item/handle各增加1个lostpointercapture绑定；既有pointermove/touchmove数量保持。
- model监听由单length改浅slice（源变化时O(N)读取/比较，无对象deep遍历）；同步watch让同tick约束往返也废弃旧手势。**代价**：外部在原数组逐项就地sort/splice会每次触发同步watch，最坏有多次O(N)重建，使用者批量新数组替换更省；不宣称零成本。正常父v-model回写与内部顺序逐项相同时不重建id、不重复emit。config watch新增1个，只有column/handleMode/showClose/实际append可见性变化才清理；不提升SDK。
- 非WEB跟踪实际touch identifier，move寻找本次触点，changedTouches判断结束；原touchmove.stop保持，激活后才preventDefault。WEB使用公开PointerEvent/capture，右键/非主指针拒绝，一次捕获、来源匹配，取消/释放/卸载清理。没有SDK私有owner/data-v协议或触摸假事件。
- WEB触摸原生滚动是明确保留边界：现有touch-action:none禁止从item发起pan。候选A仅handle模式内容允许pan、handle保持none，可用局部CSS，但仍需真实Web触摸前后验收，不能顺便覆盖普通长按；候选B普通长按前允许pan、激活后阻止，涉及非被动touch监听/双输入协调及跨端行为，需要独立原型、测量监听成本和真实触摸门槛。当前均未实施，不用动态touch-action切换声称解决。

### 7.3 证据结论

- **本组30项**：同套在7f01007为4过26败，final30/30；App Android/微信预处理分别28过、2个WEB-only用例跳过。新增对象项、父回写id保持及外部原数组顺序/长度变化保护，真实watch执行，不把CSS字符串镜像当功能测试。
- **既有基线225/225**：git ls-tree7f01007确认23份跟踪工具测试，当前执行全部通过；日志`/private/tmp/drag-cell-7f01007-20261215/shared-tests.log`。未依赖其他窗口未完成新增测试计数。
- **真实Web**：320/390/1024×light/隔离dark的6对默认流式盒矩形/表面色/样式完全相同，无页面横向溢出；6对真实handle首项→第三项均绑定2/3/1/4、update1/change1；390删除前后均3项、各提交1次。最终浏览器无error/warn。before/after均官方5.42 Web Vapor构建成功；六平台SFC/TS/模板及App三平台CSS解析通过。
- **B09重新定性**：CUA native drag真实事件日志为isTrusted=true，down→up约80–150ms，第一步move约4–15ms已过10px；未满足350ms长按，三次前后即时drag均不排序是正常契约结果。一次松手后放大属于旧pending清理链疑点，未稳定重复，不单凭它认定普通排序根因。本轮独立修复的是已证handler故障。CUA click(durationMs=5000)保持按下后，move指令排队到up后才执行，不能表达长按后继续移动；没有dispatch假pointer/touch、raw CDP或exec浏览器自动化。**普通真实完整长按与触摸排序未核销**，需要人工后再决定是否关闭B09。
- **未验**：App/MP真实触摸、普通完整长按真实排序、长按前/后页面滚动、原生slot拍平/固定删除proxy、冷打开和连续拖动性能、图片选择/预览、系统主题；本窗口没有操作IDE/设备。不把静态/模拟输入替代这些验收。

### 7.4 合并图与交付

- [01 默认布局320/390亮暗保持](效果对比/DragCell/01-7f01007-默认布局亮暗.png)
- [02 真实手柄排序及删除](效果对比/DragCell/02-7f01007-手柄排序及删除.png)
- [03 1024宽屏默认与手柄亮暗](效果对比/DragCell/03-7f01007-宽屏默认与手柄亮暗.png)

图只是对应状态的真实运行外观；B09完整长按/异步取消的通过与否以以上明确边界及handler事件断言区分，不以静态图伪造成功。新视觉DC-V01–05仍待review，默认CSS没有实施重画。当前交互修复已稳定，可由主调度只读交叉review；没有要求用户重复授权。

## 8. 源码冻结、只读Forms复审与最终清理

### 8.1 冻结与B09门槛

2026-12-15主调度要求统一验收，本窗口不再扩展生产源码。CV/Checkbox等此前交付代码未写。DragCell最终SHA256=`5cedbeb064b8bb749f8df19214ebc445151356d8ae67083a27d502647c5af345`，30/30、Android/微信源码分支各28过2个Web-only跳过，原225已通过后不再重跑。第3节视觉候选仍未实施。

主调度明确授权检查已广告CUA cdp能力后，已读`CdpTabCapability.send/readEvents`文档并尝试本标签的`Input.dispatchMouseEvent`（仅浏览器工具、无外部CDP连接、无DOM dispatch）。该调用长时间无返回后以续接失效结束；恢复原标签后未取得trusted-input记录，后续send要求新会话重新加载cap文档。因此不将此尝试记为可信输入成功，也不反复扩大排障。已用正常CUA click释放可能残留按键并关闭本窗口标签。**B09完整静止长按后移动/早松手的真实Web证据门槛仍未完成**；已证pending/cancel/异步/数据同步故障独立交付，不称普通完整长按全修。根调度官方devices list无设备，实机不可核销。

### 8.2 Forms国际化只读复审

仅读取对方当前源/完整本轮diff/现有专案第19节；没有写其组件、工具、README、示例或方案。被审快照：Forms=`a58c18d478b3b13156d5b06485a86e150ded84a66333bdd13d5588e115decd98`，validation.ts=`b1b4ef0c2e9f266014f9c0d1f59e00060d0d0723f2fa16daeda44f682d2e2af9`，locale.ts=`065dff7a076daff17bb2670e2d759399e9a102d7b02fa2d6ae6e6d98d73ffff5`，packed validate.js=`1838d56ccfe191d5cdef03474a843d3944d363f8bb8e0b9dee27568c67c72ff9`。

- 实际运行对方API/locale/layout共31项通过。临时`/private/tmp/drag-cell-7f01007-20261215/forms-extra.test.cjs`追加5项通过：缓存法文实例在英文兄弟创建后恢复法文；两个异步法/英校验倒序结束各保留文案；旧法文异步结果晚到不覆盖较新英文规则错误；真实packed validateUpdate实例身份探针显示模型往返复用1个实例、换语言增加到2、规则/自定义业务文案替换增加到3；内部非法字段分支边界探测。首次计数探针试图覆写esbuild只读导出而计不到实例，已改为包装实际packed prototype.validateUpdate，仅记录this后委托原方法，不据失效计数断言产品故障。临时fixture不进入仓库。
- 正常路径：`RuleValidator`第123行构造时保留`this._message`，第149行validateRule用该实例表，未修改共享表内容；new表替换不会改旧实例。Forms第491–512行按当前语言表identity使缓存失效，规则/label原身份保护保持。业务errorMessage仍由原vendor优先选择，custom function/Schema文本原样保留。模型/schema异步代次未被本批重写，旧结果保护实测通过。
- **确定但限定为内部路径的边界**：packed`validate.js:441`的`_checkFieldInSchema`仍读`SchemaValidator.message.TAG/defaultInvalid`；`validation.ts:150`设置静态入口后，创建法文A，再创建英文B，直接对A调用`validateUpdate({unknown:''},{})`，实际返回英文`The submitted field ["unknown"] does not exist in the database`。此分支未实现完整实例隔离，不能笼统说packed所有分支均隔离。最小候选为将该分支改读构造时已有的`this._message`，无需API/节点/算法变化；**本窗口只读，不擅自改vendor或对方文件**。
- **公开Forms影响判断**：`getLegacyValidator`用pathKey(name)建立只含该字段的schema，`validation.ts:322–338`以同一个pathKey建立`{[key]:value}`再调用validateUpdate，不传任意模型字段。当前正常Forms/Item路径不会触发unknown-field分支；没有据内部直接调用探针认定用户公开表单校验串语言。该边界交主调度决定是否在本批作一行局部收敛或明确保留。其余已测路径未发现阻塞回归，原生/系统语言和正式页面完整行为仍沿对方未验清单。

### 8.3 清理与交付范围

本窗口独立IAB标签4已关闭，viewport reset，正常click已释放输入；自己的50324–50327服务session32247已停止，未动他人标签/服务/IDE/设备。实际图按组件区域裁取，并保留绑定值/事件计数；3张最终合并PNG已核查。临时shots单图、geometry/regions JSON合成核查后删除，不新增截图README或重复报告。冻结源码、构建/回归/Forms复审日志与临时验证源保留在`/private/tmp/drag-cell-7f01007-20261215`，不作为生产交付。

最终归属仅组件uvue、必要README一条限制更正、人工说明、新增tools回归、本方案和3张PNG。源码已冻结，等待主调度统一验收/窗口2只读review，不再扩展新代码；未暂存/提交/推送、切分支或修改公共台账。
