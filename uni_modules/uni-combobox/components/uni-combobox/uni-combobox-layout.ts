// 组件内部几何；列表内容、内留白和边框分别计高，避免状态/密度变化裁切末项。
export function getComboboxPopupHeight(optionCount : number, optionHeight : number, borderHeight : number) : number {
	const contentHeight = optionCount > 0 ? optionCount * optionHeight : 44
	return Math.min(200, contentHeight) + 8 + Math.max(0, borderHeight)
}

export type ComboboxPopupPlacement = {
	top : number,
	height : number
}

export function getComboboxPopupPlacement(anchorTop : number, anchorBottom : number, viewportHeight : number, expectedHeight : number) : ComboboxPopupPlacement {
	const height = Math.max(0, viewportHeight)
	const edge = Math.min(8, height / 2)
	const viewportBottom = Math.max(edge, height - edge)
	const belowTop = Math.max(edge, Math.min(anchorBottom + 4, viewportBottom))
	const aboveBottom = Math.max(edge, Math.min(anchorTop - 4, viewportBottom))
	const belowSpace = viewportBottom - belowTop
	const aboveSpace = aboveBottom - edge
	const above = belowSpace < expectedHeight && aboveSpace > belowSpace
	const popupHeight = Math.max(0, Math.min(expectedHeight, above ? aboveSpace : belowSpace))
	return { top: above ? aboveBottom - popupHeight : belowTop, height: popupHeight }
}
