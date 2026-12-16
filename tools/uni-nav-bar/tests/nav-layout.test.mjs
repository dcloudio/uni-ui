import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveNavLayout } from '../../../uni_modules/uni-nav-bar-x/components/uni-nav-bar/nav-layout.ts'
import { resolveTabSide } from '../../../uni_modules/uni-tab-bar/components/uni-tab-bar/tab-layout.ts'

const region = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height })
const windowInfo = (width, height, insets, iosOcclusion, cutoutArea = []) => ({
  windowWidth: width, windowHeight: height, screenWidth: width, screenHeight: height,
  windowTop: 0, statusBarHeight: 0, safeAreaInsets: insets, iosOcclusion, cutoutArea
})
const occlusion = (left, top, width, height, alignedWidth = null) => ({
  ...region(left, top, width, height), alignedWidth
})
// 数据来自 Duo 折叠、展开及旋转后的窗口日志。
const folded = windowInfo(466, 678, { right: 84, bottom: 34 },
  occlusion(382, 0, 84, 174, 72.3333333333334), [region(399.6666666666667, 29.3333333333333, 37, 37)])
const expanded = windowInfo(951, 669, { right: 84, bottom: 34 }, occlusion(867, 0, 84, 124, 72))
const rotated = windowInfo(678, 466, { right: 84, bottom: 34 },
  occlusion(594, 384, 84, 82, 72.3333333333332), [region(611.6666666666666, 399.6666666666667, 37, 37)])
const portrait = windowInfo(669, 951, { top: 82, bottom: 34 }, occlusion(525, 0, 144, 82))
const mirrorWindow = info => {
  const mirror = r => region(info.windowWidth - r.right, r.top, r.right - r.left, r.bottom - r.top)
  return { ...info, safeAreaInsets: { left: 84, bottom: 34 },
    cutoutArea: info.cutoutArea.map(mirror),
    iosOcclusion: { ...mirror(info.iosOcclusion), alignedWidth: info.iosOcclusion.alignedWidth } }
}
const center = layout => layout.railLeft + layout.railWidth / 2
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`)

test('折叠态的按钮与独立摄像头中心对齐', () => {
  const layout = resolveNavLayout(folded, true, 44, 88)
  assert.equal(layout.placement, 'right')
  assert.equal(layout.minHeaderHeight, 82)
  near(center(layout), 418.1666666666667)
  assert.ok(layout.railTop >= 174)
  assert.ok(layout.railTop + 44 + 12 + 88 <= layout.railBottom)
})

test('展开内屏无摄像头矩形时仍按系统保留区提供的中心对齐', () => {
  const layout = resolveNavLayout(expanded, true, 44, 88)
  assert.equal(layout.placement, 'right')
  assert.equal(layout.minHeaderHeight, 82)
  assert.equal(layout.railLeft, 867)
  assert.equal(layout.railWidth, 72)
  near(center(layout), 903)
  const before = JSON.stringify(expanded)
  resolveNavLayout(folded, true, 44, 88)
  assert.deepEqual(resolveNavLayout(expanded, true, 44, 88), layout)
  assert.equal(JSON.stringify(expanded), before)
})

test('Duo 内外屏使用同一规则消费标题对齐高度', () => {
  const cases = [
    [folded, 68 + 1 / 3, 47 + 5 / 6],
    [expanded, 68, 48],
    [portrait, 68, 48]
  ]
  for (const [info, alignedHeight, expectedCenter] of cases) {
    const layout = resolveNavLayout({ ...info, iosOcclusion: { ...info.iosOcclusion, alignedHeight } }, true, 44, 88)
    assert.equal(layout.minHeaderHeight, 82)
    near(layout.titleTop + 22, expectedCenter)
  }
})

test('Duo 侧边模式使用窗口返回的导航栏高度，并兼容旧基座', () => {
  for (const navigationBarHeight of [undefined, 44, 82]) {
    const layout = resolveNavLayout({ ...expanded, navigationBarHeight }, true, 44, 88)
    assert.equal(layout.placement, 'right')
    assert.equal(layout.minHeaderHeight, 82)
  }

  const info = {
    ...expanded,
    safeAreaInsets: { ...expanded.safeAreaInsets, top: 6 },
    navigationBarHeight: 84,
    iosOcclusion: { ...expanded.iosOcclusion, alignedHeight: 68 }
  }
  const layout = resolveNavLayout(info, true, 44, 88)
  assert.equal(layout.minHeaderHeight, 90)
  near(layout.titleTop + 22, 56)

  const shared = resolveNavLayout({ ...portrait, navigationBarHeight: 0 }, true, 44, 88)
  assert.equal(shared.sharedTopRow, true)
  assert.equal(shared.minHeaderHeight, 82)
})

test('旧基座或无效标题对齐高度沿用原布局', () => {
  for (const info of [folded, expanded, portrait, rotated]) {
    const original = resolveNavLayout(info, true, 44, 88)
    assert.equal(original.titleTop, null)
    for (const alignedHeight of [null, 0, 20, 83, Infinity]) {
      assert.deepEqual(resolveNavLayout({ ...info, iosOcclusion: { ...info.iosOcclusion, alignedHeight } }, true, 44, 88), original)
    }
  }
})

test('摄像头旋转到右下角时，按钮仍在同侧并避开下方区域', () => {
  const layout = resolveNavLayout(rotated, true, 44, 88)
  assert.equal(layout.placement, 'right')
  near(center(layout), 630.1666666666666)
  assert.ok(layout.railTop >= 72)
  assert.ok(layout.railTop + 44 + 12 + 88 <= layout.railBottom)
  assert.ok(layout.railBottom <= 384 - 12)
})

test('展开竖屏与顶部系统图标共用安全区一行，操作区不覆盖系统区域', () => {
  const layout = resolveNavLayout(portrait, true, 44, 88)
  assert.equal(layout.placement, 'top')
  assert.equal(layout.sharedTopRow, true)
  assert.equal(layout.minHeaderHeight, 82)
  assert.equal(layout.headerTop, 27)
  assert.ok(layout.headerTop + 44 <= layout.minHeaderHeight)
  const actionsRight = portrait.windowWidth - layout.rightInset
  assert.ok(actionsRight <= 525 - 8)
  assert.ok(portrait.windowWidth - layout.titleRight <= actionsRight - 88 - 8)
  assert.equal(layout.titleLeft, layout.titleRight)
})

test('较窄的顶部共用行仍给标题保留可用空间', () => {
  const layout = resolveNavLayout(windowInfo(466, 678, { top: 82 }, occlusion(322, 0, 144, 82)), true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.ok(layout.titleLeft + layout.titleRight < 466)
  assert.ok(466 - layout.titleRight <= 466 - layout.rightInset - 88 - 8)
})

test('顶部安全区为 44px 时，控件完整位于这 44px 内', () => {
  const layout = resolveNavLayout(windowInfo(669, 951, { top: 44 }, occlusion(525, 0, 144, 44)), true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.equal(layout.minHeaderHeight, 44)
  assert.equal(layout.headerTop, 0)
})

test('镜像到左侧后，上下角区域及顶部共用行均正确避让', () => {
  for (const info of [folded, expanded, rotated]) {
    const mirrored = mirrorWindow(info)
    const layout = resolveNavLayout(mirrored, true, 44, 88)
    assert.equal(layout.placement, 'left')
    near(layout.railLeft + layout.railWidth, mirrored.iosOcclusion.right)
    near(layout.railWidth, mirrored.iosOcclusion.alignedWidth)
    near(center(layout), info.windowWidth - center(resolveNavLayout(info, true, 44, 88)))
  }
  const layout = resolveNavLayout({ ...portrait, iosOcclusion: occlusion(0, 0, 144, 82) }, true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.ok(layout.leftInset >= 144 + 8)
})

test('普通 iPhone 的整条顶部保留区继续使用顶部安全区', () => {
  const layout = resolveNavLayout(windowInfo(440, 956, { top: 62, bottom: 34 }, occlusion(0, 0, 440, 54)), true, 44, 88)
  assert.equal(layout.placement, 'top')
  assert.equal(layout.sharedTopRow, false)
  assert.equal(layout.hasDuoLayout, false)
  assert.equal(layout.headerTop, 62)
})

test('Duo 强制顶部布局时，按钮保留与系统区域之间的边距', () => {
  const info = { ...folded, safeAreaInsets: { bottom: 34 } }
  const adaptive = resolveNavLayout(info, true, 44, 88)
  assert.equal(adaptive.hasDuoLayout, true)
  const layout = resolveNavLayout(info, false, 44, 88)
  assert.equal(layout.placement, 'top')
  assert.equal(info.windowWidth - layout.rightInset, 382 - 6)
  assert.ok(info.windowWidth - layout.titleRight <= 382 - 6 - 88 - 2)
  const bottom = resolveNavLayout({ ...rotated, safeAreaInsets: { bottom: 34 } }, false, 44, 88)
  assert.equal(bottom.rightInset, 6)
})

test('非 iOS 或强制顶部模式不进入 Duo 自适应分支', () => {
  for (const info of [folded, rotated, portrait]) {
    const layout = resolveNavLayout(info, false, 44, 88)
    assert.equal(layout.placement, 'top')
    assert.equal(layout.sharedTopRow, false)
  }
})

test('侧栏空间不足时回退顶部，分区区域不冒充系统侧栏', () => {
  assert.equal(resolveNavLayout(windowInfo(466, 180, { right: 84, bottom: 34 }, occlusion(382, 0, 84, 82, 72)), true, 44, 88).placement, 'top')
  assert.equal(resolveNavLayout({ ...folded, iosOcclusion: null, cutoutArea: [], division: [{ left: 382, top: 0, width: 84, height: 174 }] }, true, 44, 88).placement, 'top')
})

test('空或无效区域不触发侧栏', () => {
  const invalid = [null, {}, occlusion(NaN, 0, 84, 124, 72), occlusion(0, 0, -1, 124, 418),
    occlusion(0, 0, 0, 0), occlusion(382, 0, 84, 174), occlusion(382, 0, 84, 174, 85),
    occlusion(382, 0, 84, 174, 43), occlusion(382, 0, 84, 174, Infinity)]
  for (const iosOcclusion of invalid) {
    assert.equal(resolveNavLayout({ ...folded, iosOcclusion }, true, 44, 88).placement, 'top')
    assert.equal(resolveTabSide({ ...folded, iosOcclusion },
      { left: 0, top: 0, width: folded.windowWidth, height: folded.windowHeight }, 3, []), null)
  }
})

test('TabBar 按同一中心线对齐，系统栏横排时保留底栏', () => {
  for (const info of [folded, expanded, rotated]) {
    for (const [window, edge] of [[info, 'right'], [mirrorWindow(info), 'left']]) {
      const container = { left: 0, top: 0, width: window.windowWidth, height: window.windowHeight }
      const tab = resolveTabSide(window, container, 3, [])
      assert.equal(tab.edge, edge)
      const system = window.iosOcclusion
      const navCenter = center(resolveNavLayout(window, true, 44, 88))
      near(tab.left + tab.width / 2, navCenter)
      near(tab.expandedLeft + tab.expandedWidth / 2, navCenter)
      near(tab.expandedWidth, system.alignedWidth)
      if (edge == 'right') near(tab.expandedLeft, system.left)
      else near(tab.expandedLeft + tab.expandedWidth, system.right)
      assert.ok(tab.top >= system.bottom || tab.top + tab.height <= system.top)
    }
  }
  const container = { left: 0, top: 0, width: portrait.windowWidth, height: portrait.windowHeight }
  assert.equal(resolveTabSide(portrait, container, 3, []), null)
})
