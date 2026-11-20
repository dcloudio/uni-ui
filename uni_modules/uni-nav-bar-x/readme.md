# uni-nav-bar 自定义导航栏组件

## 用途和场景

在页面 `pages.json` 中关闭原生导航栏后（即 `"style": {"navigationStyle": "custom"}`），使用本组件实现自定义导航栏。

## 使用方式（职责分工）

- 组件内部负责：渲染导航条并适配安全区；根据窗口的系统保留区域决定操作区位于顶部还是侧边，标题始终保留在顶部。导航内容高度为 44px，iOS 玻璃模式另有上下间距。布局 left、mid、right 3 个区域。
  - left 区域默认显示一个返回箭头，大小为 44*44px，可通过属性 `hideDefaultBack` 隐藏，也可以传入 `slot name="left"` 替代，可通过 `left-class` 修饰样式；返回箭头在 web 端支持鼠标点击与键盘 Enter/Space 触发返回。
  - mid 区域默认显示 `title` 属性设置的标题，也可以传入 `slot name="mid"` 替代，其默认宽度为屏幕宽度减去两边默认边距与 left、right 区域默认宽度，可通过 `mid-class` 修饰样式。
  - right 区域默认不显示内容，可以传入 `slot name="right"` 显示自定义内容，默认宽度也是 44px，可通过 `right-class` 修饰样式。
  - 左右两边默认各让出 6px 边距，可通过 `left-class`、`right-class` 自定义。
- 使用者负责：
  - 在 `pages.json` 中设置页面 `navigationStyle: custom` 与 `disableScroll: true`。
  - 需要背景色时通过组件的 class 自行设置（本组件默认无背景色、透明）。
  - 需要自定义左右内容时通过 left/right 插槽填充，并自行处理插槽内容的样式与交互。

## 基本用法

```html
<template>
	<uni-nav-bar title="标题"></uni-nav-bar>

	<uni-nav-bar title="右边有按钮">
		<template #right>
			<text class="txt-button" @click="clickButton">⋯</text>
		</template>
	</uni-nav-bar>
</template>

<script setup lang="ts">
	function clickButton() {
		uni.showToast({ title: '点击了按钮' })
	}
</script>

<style>
	.txt-button {
		width: 44px;
		height: 44px;
		line-height: 44px;
		text-align: center;
	}
</style>
```

## 注意事项

- 需在 `pages.json` 中配置页面 `disableScroll: true` 禁止页面滚动，此时只有 uni-nav-bar 组件的下方才可以滚动；否则页面的回弹 bounce 效果会把自定义导航栏也拉下来。
- 导航栏根容器默认透明，可通过组件 class 设置背景色；iOS 的返回按钮、标题和操作区另有玻璃材质背景。
- 如果遇到顶部安全区避让失效的问题，可升级到 HBuilderX 5.25 版本。
- 在小程序端，如果需要规避右上角胶囊按钮，可以通过 `right-class` 设置 margin-right 让出胶囊按钮的宽度和右侧间距：

```html
<template>
	<uni-nav-bar title="标题" right-class="nav-right">
		<template #right>
			<view :style="{ transform: 'translateX(-' + rightMargin + 'px)' }">
				<text class="txt-button">right</text>
			</view>
		</template>
	</uni-nav-bar>
</template>

<script setup lang="ts">
	const rightMargin = ref(0)
	onMounted(() => {
		// #ifdef MP-WEIXIN
		const menuButtonInfo = uni.getMenuButtonBoundingClientRect()
		const windowInfo = uni.getWindowInfo()
		// 预留胶囊按钮宽度和右侧间距，让右侧插槽显示在胶囊按钮左边
		rightMargin.value = windowInfo.windowWidth - menuButtonInfo.right + menuButtonInfo.width
		// #endif
	})
</script>

<style>
	.nav-right {
		overflow: visible;
	}

	.txt-button {
		width: 44px;
		height: 44px;
		line-height: 44px;
		text-align: center;
	}
</style>
```

- 示例页面路径：`/pages/uni-ui/nav-bar/nav-bar.uvue`。

## 窗口自适应与玻璃材质

默认使用 `placement="auto"`。组件根据 `uni.getWindowInfo()` 的窗口尺寸、`safeAreaInsets`、`reservedRegions` 和 `screenCornerMetrics` 布局，不判断设备型号，也不单凭横屏或窗口宽度切换侧栏。

- 普通 iPhone、Android、Harmony、Web，以及没有返回新窗口字段的 Runtime，保持顶部布局。
- iOS 上，当系统返回纵向侧边遮挡，并且下方有足够空间时，将返回区和操作区移到该侧；标题位于顶部的完整可用区域，不跨越系统保留区域。右上角的横向状态区域不触发侧栏。Android、Harmony 和 Web 保持顶部布局。
- 组件只移动导航操作，不移动系统状态栏；`safeAreaInsets` 的原始含义不变。
- iOS 使用 `glass-effect-view` 承载返回按钮、标题和操作区，旧系统使用该组件的毛玻璃降级。其他平台使用普通透明容器。
- 页面显示和 resize 时重新读取窗口信息，节点移除后停止处理。窗口宽高未变化但系统区域变化时，依赖 Runtime 派发 resize 通知。

页面顶部的导航栏应放在 template 根部，使用 `navigationStyle: custom` 和 `disableScroll: true`，可滚动内容放在它后面的 `scroll-view`。侧边操作区只覆盖自身控件范围，不创建全屏透明遮罩。

滚动区域中的演示导航条、局部导航或必须固定顶部的页面，使用 `placement="top"`，避免多个实例各自生成悬浮侧栏。

### 多按钮插槽

组件将整个插槽区域迁移，不解析、拆分插槽内部的按钮。三个插槽均提供 `placement`（`top` / `left` / `right`）和 `direction`（`row` / `column`），多个按钮可按方向排列：

```vue
<uni-nav-bar title="详情">
  <template #right="{ direction }">
    <view :style="{ flexDirection: direction }">
      <text class="nav-action" @click="showMore">⋯</text>
      <text class="nav-action" @click="addItem">＋</text>
    </view>
  </template>
</uni-nav-bar>
```

上述例子中的 `nav-action` 可通过页面 CSS 设置为 `44px × 44px`，居中显示。单个操作使用圆形玻璃背景，多个操作共用一个胶囊背景。自定义插槽应自行保持可点击区域、可读性以及 Web 的鼠标和键盘交互；固定横向宽度的旧插槽需配合 `direction` 调整，组件不会擅自改写其内部样式。

窗口区域为系统窗口坐标；本组件用于关闭原生导航栏的页面顶部，不应放在有 transform 的祖先容器内充当悬浮侧栏。新字段未透传时会安全回退顶部，需使用与适配 Runtime 配套的窗口信息 UTS 插件。

全屏适配页面需清除 `page` 的 padding，正文内边距设置在滚动容器内，避免页面自身边距使控件的窗口坐标偏移。

系统栏位于侧边时，按钮使用该侧避开系统区域的可用竖向区间；展开后若系统栏变为顶部横向布局，按钮恢复顶部。布局依据实际保留区域形状和侧边安全区，不单凭窗口宽高判断。侧栏有独立摄像头区域时与其中心对齐。标题使用顶部剩余空间；导航栏占位至少覆盖顶部安全区。页面正文也需为侧边操作区留白，示例使用同一布局计算取得侧栏边界。

折叠设备旋转后，若摄像头和系统区域位于下方角落，按钮仍位于同侧，排列在标题区下方、系统区域上方的可用空间内，避开摄像头。可用高度不足以容纳操作区时才回退顶部布局。

自动布局下，Duo 顶部右侧为横向系统区域时，返回、标题和操作按钮与系统图标共用顶部一行，导航栏总高度直接取顶部安全区高度，不再额外叠加 44px。操作按钮位于系统区域左侧，标题优先相对页面居中，空间不足时在剩余区域内避让。普通 iPhone 仍使用原有顶部安全区加导航内容的布局。

独立摄像头区域由 Runtime 统一提供：系统数据优先；确认是折叠设备的纵向系统栏、且缺少独立区域时，原生在现有保留区域内部补充默认小区域（中心距对应屏幕侧边及顶边各 48px，尺寸 37px × 37px）。系统已有的区域保持原样，页面安全区不变。JS 不设置设备默认坐标，也不依赖先折叠再展开的历史数据。

Duo 自适应布局的标题区使用整条透明材质背景。需要滚动渐显时，先通过组件 ref 调用 `setScrollTop(0)` 初始化，再在滚动回调中调用 `setScrollTop(event.detail.scrollTop)`。标题及背景在顶部完全透明，离开顶部的前 80px 内逐渐显示，回到顶部时淡出。返回和操作按钮保持显示。未接入滚动时标题默认显示。示例将正文滚动区域铺到标题区后方，以显示透明材质效果。

示例页面：`/pages/uni-ui/nav-bar/nav-bar-adaptive`，覆盖自动／强制顶部、长标题、隐藏返回、多按钮、区域标记、正文滚动和点击。

布局计算的自动化回归可在项目根目录执行 `npm run nav-bar:test`，覆盖折叠、展开、旋转到下角、顶部共用行、普通设备和无效区域数据。原生玻璃材质、点击及滚动效果仍需运行示例验证。
