# uni-icons 图标

适用于 uni-app x 的字体图标组件。组件只渲染一个 `text` 根节点，可以直接在组件上设置 `class` 或 `style`，自定义颜色、字号及其他文字样式。

## 基本用法

```html
<template>
	<uni-icons type="search" class="icon-primary" />
	<uni-icons type="heart-filled" style="color: #ff5a5f; font-size: 28px;" />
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

## 动态样式

通过 `class` 可以直接切换图标状态：

```html
<template>
	<uni-icons
		type="heart-filled"
		:class="active ? 'icon-base icon-active' : 'icon-base'"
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

通过默认插槽传入字符，并使用 `class` 设置自定义字体：

```html
<template>
	<uni-icons class="custom-icon">&#xe601;</uni-icons>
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

## 样式说明

组件标签上的 `class` 和 `style` 会直接作用于内部唯一的 `text` 根节点。通过 `style` 设置的内联样式会覆盖组件默认样式；使用全局 class 覆盖 `font-family` 时，可能需要使用 `!important`。
