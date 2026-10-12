# uni-icons 图标

适用于 uni-app x 的字体图标组件。组件只渲染一个 `text` 节点，通过 `icon-class` 自定义颜色、字号及其他文字样式。

## 基本用法

```html
<template>
	<uni-icons type="search" icon-class="icon-primary" />
</template>

<style>
.icon-primary {
	color: #007aff;
	font-size: 24px;
}
</style>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| type | String | `''` | 图标名称 |
| iconClass | String | `''` | 图标节点的 external class，对应模板属性 `icon-class` |

## 动态样式

`icon-class` 支持传入多个类名，可以直接切换图标状态：

```html
<template>
	<uni-icons
		type="heart-filled"
		:icon-class="active ? 'icon-base icon-active' : 'icon-base'"
	/>
</template>

<style>
.icon-base {
	color: #8a8f99;
	font-size: 28px;
}

.icon-active {
	color: #ff5a5f;
}
</style>
```

## 自定义字体

通过默认插槽传入字符，并在 `icon-class` 中设置自定义字体：

```html
<template>
	<uni-icons icon-class="custom-icon">&#xe601;</uni-icons>
</template>

<style>
@font-face {
	font-family: CustomFont;
	src: url('/static/custom.ttf');
}

.custom-icon {
	font-family: CustomFont;
	font-size: 24px;
}
</style>
```

## Slots

| 名称 | 说明 |
| --- | --- |
| default | 自定义图标字符；未传入时根据 `type` 渲染内置图标 |

## external class 说明

`icon-class` 基于 uni-app x 的 `externalClasses` 实现，需要 HBuilderX 5.0+。VDOM 模式项目需要在 `manifest.json` 中启用样式隔离策略 2.0：

```json
{
	"uni-app-x": {
		"styleIsolationVersion": "2"
	}
}
```

如果传入的类定义在全局 `App.uvue` 中，覆盖组件默认的 `color`、`font-size` 或 `font-family` 时可能需要使用 `!important`。
