import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveNavLayout } from '../../../uni_modules/uni-nav-bar-x/components/uni-nav-bar/nav-layout.ts'

const region = (left, top, width, height, type = 'occlusion') => ({ type, rect: { left, top, width, height } })
const windowInfo = (width, height, insets, regions) => ({
  windowWidth: width, windowHeight: height, screenWidth: width, screenHeight: height,
  windowTop: 0, statusBarHeight: 0, safeAreaInsets: insets, reservedRegions: regions
})
// 数据来自 Duo 折叠、展开及旋转后的窗口日志。
const folded = windowInfo(466, 678, { right: 84, bottom: 34 }, [
  region(382, 0, 84, 174), region(399.6666666666667, 29.3333333333333, 37, 37)
])
const expanded = windowInfo(951, 669, { right: 84, bottom: 34 }, [
  region(867, 0, 84, 124), region(884.5, 29.5, 37, 37)
])
const rotated = windowInfo(678, 466, { right: 84, bottom: 34 }, [
  region(594, 384, 84, 82), region(611.6666666666666, 399.6666666666667, 37, 37)
])
const portrait = windowInfo(669, 951, { top: 82, bottom: 34 }, [region(525, 0, 144, 82)])
const center = layout => layout.railLeft + layout.railWidth / 2
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`)

test('折叠态的按钮与独立摄像头中心对齐', () => {
  const layout = resolveNavLayout(folded, true, 44, 88)
  assert.equal(layout.placement, 'right')
  near(center(layout), 418.1666666666667)
  assert.ok(layout.railTop >= 174)
  assert.ok(layout.railTop + 44 + 12 + 88 <= layout.railBottom)
})

test('首次展开进入直接使用原生补值，无需先访问折叠态', () => {
  const layout = resolveNavLayout(expanded, true, 44, 88)
  assert.equal(layout.placement, 'right')
  near(center(layout), 903)
  const before = JSON.stringify(expanded)
  resolveNavLayout(folded, true, 44, 88)
  assert.deepEqual(resolveNavLayout(expanded, true, 44, 88), layout)
  assert.equal(JSON.stringify(expanded), before)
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
  const layout = resolveNavLayout(windowInfo(466, 678, { top: 82 }, [region(322, 0, 144, 82)]), true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.ok(layout.titleLeft + layout.titleRight < 466)
  assert.ok(466 - layout.titleRight <= 466 - layout.rightInset - 88 - 8)
})

test('顶部安全区为 44px 时，控件完整位于这 44px 内', () => {
  const layout = resolveNavLayout(windowInfo(669, 951, { top: 44 }, [region(525, 0, 144, 44)]), true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.equal(layout.minHeaderHeight, 44)
  assert.equal(layout.headerTop, 0)
})

test('镜像到左侧后，上下角区域及顶部共用行均正确避让', () => {
  for (const info of [folded, rotated]) {
    const mirrored = { ...info, safeAreaInsets: { left: 84, bottom: 34 }, reservedRegions: info.reservedRegions.map(r =>
      region(info.windowWidth - r.rect.left - r.rect.width, r.rect.top, r.rect.width, r.rect.height)) }
    const layout = resolveNavLayout(mirrored, true, 44, 88)
    assert.equal(layout.placement, 'left')
    near(center(layout), 47.8333333333333)
  }
  const layout = resolveNavLayout({ ...portrait, reservedRegions: [region(0, 0, 144, 82)] }, true, 44, 88)
  assert.equal(layout.sharedTopRow, true)
  assert.ok(layout.leftInset >= 144 + 8)
})

test('普通 iPhone 的居中刘海继续保留顶部安全区', () => {
  const layout = resolveNavLayout(windowInfo(390, 844, { top: 59, bottom: 34 }, [region(135, 0, 120, 37)]), true, 44, 88)
  assert.equal(layout.placement, 'top')
  assert.equal(layout.sharedTopRow, false)
  assert.equal(layout.hasDuoLayout, false)
  assert.equal(layout.headerTop, 59)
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
  assert.equal(resolveNavLayout(windowInfo(466, 180, { right: 84, bottom: 34 }, [region(382, 0, 84, 82)]), true, 44, 88).placement, 'top')
  assert.equal(resolveNavLayout({ ...folded, reservedRegions: [region(382, 0, 84, 174, 'division')] }, true, 44, 88).placement, 'top')
})

test('空或无效区域不触发侧栏', () => {
  const invalid = [null, {}, region(NaN, 0, 84, 124), region(0, 0, -1, 124), region(0, 0, 0, 0)]
  assert.equal(resolveNavLayout({ ...folded, reservedRegions: invalid }, true, 44, 88).placement, 'top')
})
