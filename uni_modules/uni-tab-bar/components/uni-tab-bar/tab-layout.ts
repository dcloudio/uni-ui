export type TabRect = { left: number; top: number; width: number; height: number }

export type TabWindow = {
  windowWidth: number
  windowHeight: number
  windowTop?: number
  screenWidth?: number
  screenHeight?: number
  screenCornerMetrics?: { bottomLeft?: { centerY: number }; bottomRight?: { centerY: number } } | null
  safeAreaInsets?: { top?: number; right?: number; bottom?: number; left?: number }
  reservedRegions?: { type: string; rect: TabRect }[]
}

export type TabSide = {
  edge: 'left' | 'right'
  left: number
  top: number
  width: number
  height: number
  occupied: number
}

export const tabItemHeight = 50
const barPadding = 4
const edgeGap = 8

function usableRect(rect: TabRect): boolean {
  return rect != null && Number.isFinite(rect.left) && Number.isFinite(rect.top) &&
    Number.isFinite(rect.width) && Number.isFinite(rect.height) && rect.width > 0 && rect.height > 0
}

export function resolveTabSide(info: TabWindow, container: TabRect, count: number, navigation: TabRect[]): TabSide | null {
  const { windowWidth: width, windowHeight: height } = info
  if (!Number.isFinite(width) || !Number.isFinite(height) || !usableRect(container) || count < 1 ||
      Math.abs(container.left) > 2 || Math.abs(container.width - width) > 2 ||
      Math.abs(container.top + container.height - height) > 2) return null

  const insets = info.safeAreaInsets ?? {}
  const offsetY = info.windowTop ?? 0
  const regions = Array.isArray(info.reservedRegions) ? info.reservedRegions : []
  const barHeight = count * tabItemHeight + 2 * barPadding
  for (const region of regions) {
    const rect = region?.rect
    if (region?.type != 'occlusion' || !rect || !usableRect(rect) ||
        rect.width < 60 || width - rect.width < 68 || rect.height >= height / 2 ||
        rect.left < 0 || rect.left + rect.width > width + 1) continue
    const isLeft = rect.left <= 1
    if (!isLeft && Math.abs(rect.left + rect.width - width) > 1) continue
    const sideInset = (isLeft ? insets.left : insets.right) ?? 0
    const systemTop = rect.top - offsetY
    const systemBottom = systemTop + rect.height
    const atBottom = Math.abs(systemBottom - height) <= 12
    if ((systemTop > 12 && !atBottom) || (sideInset <= 0 && rect.height <= rect.width)) continue

    // 与导航按钮对齐时，优先使用系统单独提供的摄像头区域。
    let camera: TabRect | null = null
    for (const other of regions) {
      const cut = other?.rect
      if (other === region || other?.type != 'occlusion' || !cut || !usableRect(cut) ||
          cut.left < rect.left || cut.left + cut.width > rect.left + rect.width ||
          cut.top < rect.top || cut.top + cut.height > rect.top + rect.height ||
          cut.width >= rect.width || cut.height >= rect.height) continue
      if (camera == null || cut.width * cut.height < camera.width * camera.height) camera = cut
    }
    const anchor = camera ?? rect
    const barWidth = 50
    const left = Math.max(edgeGap, Math.min(width - barWidth - edgeGap, anchor.left + (anchor.width - barWidth) / 2))
    const upper = Math.max(container.top + edgeGap, (insets.top ?? 0) - offsetY + edgeGap,
      atBottom ? container.top + edgeGap : systemBottom + edgeGap)
    let bottom = Math.min(height - (insets.bottom ?? 0) - edgeGap, atBottom ? systemTop - edgeGap : height)
    if (info.screenWidth == width && info.screenHeight == height && offsetY == 0) {
      const corner = isLeft ? info.screenCornerMetrics?.bottomLeft : info.screenCornerMetrics?.bottomRight
      if (corner != null && Number.isFinite(corner.centerY)) bottom = Math.min(bottom, corner.centerY)
    }

    // 侧栏靠下，碰到保留区时整体上移，保留各标签的完整点击区域。
    const blockers = regions.map((entry) => entry?.rect).filter((entry): entry is TabRect => entry != null && usableRect(entry))
      .map((entry) => ({ ...entry, top: entry.top - offsetY }))
      .concat(navigation)
      .filter((entry) => entry.left < left + barWidth && entry.left + entry.width > left)
      .sort((a, b) => b.top - a.top)
    for (const blocker of blockers) {
      if (bottom > blocker.top - edgeGap && bottom - barHeight < blocker.top + blocker.height + edgeGap) {
        bottom = blocker.top - edgeGap
      }
    }
    if (bottom - barHeight < upper) continue

    return {
      edge: isLeft ? 'left' : 'right', left, top: bottom - barHeight - container.top, width: barWidth, height: barHeight,
      occupied: Math.max(sideInset, (isLeft ? left + barWidth : width - left) + edgeGap)
    }
  }
  return null
}
