const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const root = path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components')
const picker = fs.readFileSync(path.join(root, 'uni-data-picker/uni-data-picker.uvue'), 'utf8')
const view = fs.readFileSync(path.join(root, 'uni-data-picker-view/uni-data-picker-view.uvue'), 'utf8')

// Run the actual closing->reopen handler, with DOM updates queued as nextTick.
function reopen() {
  const source = picker.slice(picker.indexOf('  function show()'), picker.indexOf('  // 关闭即停止选择'))
  const ticks = []
  let focusCount = 0
  const env = { props: { disabled: false }, isOpened: { value: true }, closing: { value: true },
    active: { value: false }, popupCycle: 1, animating: true, isWide: { value: true },
    clearPopupTimers: () => {}, startResizeWatch: () => {}, startScrollFollow: () => {}, startWideOutside: () => {},
    focusDialog: () => { assert.equal(env.closing.value, false); focusCount++ }, nextTick: fn => ticks.push(fn) }
  new Function(...Object.keys(env), stripTypeScriptTypes(source, { mode: 'strip' }) + '\nshow()')(...Object.values(env))
  return { env, tick: () => ticks.splice(0).forEach(fn => fn()), focused: () => focusCount }
}

test('R04: reopening during exit restores popup focus after removing inert', () => {
  const p = reopen()
  assert.equal(p.focused(), 0, 'focus must wait until the inert binding has updated')
  p.tick()
  assert.equal(p.env.active.value, true)
  assert.equal(p.focused(), 1)
})

test('R04: a subsequent close cancels the queued focus restoration', () => {
  const p = reopen()
  p.env.closing.value = true
  p.tick()
  assert.equal(p.focused(), 0)
})

// Test async sizing/cancellation from the actual View setup. Browser/native layout
// remains a separate integration check; these tests do not emulate scroll-view.
function pathSizing() {
  const start = view.indexOf('  const pathView = ')
  const end = view.indexOf('  // #ifdef WEB\n  let pathResizeObserver', start)
  assert.ok(start >= 0 && end > start)
  const env = { ref: value => ({ value }), nextTick: fn => Promise.resolve().then(fn), watch: () => {},
    dataPicker: { selectedIndex: 2 } }
  return new Function(...Object.keys(env), stripTypeScriptTypes(view.slice(start, end), { mode: 'strip' }) +
    '\nreturn {pathView, tabMaxWidth, activeTabId, syncPathWidth}')(...Object.values(env))
}
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

test('long path tabs stay bounded by their own available bar, including container resize', async () => {
  const p = pathSizing()
  for (const width of [80, 160, 240, 280, 320, 375, 700, 1024]) {
    p.pathView.value = { getBoundingClientRectAsync: () => Promise.resolve({ width }) }
    p.syncPathWidth()
    await flush()
    assert.ok(p.tabMaxWidth.value > 0 && p.tabMaxWidth.value < width)
    assert.ok(p.tabMaxWidth.value <= 200)
    assert.match(p.activeTabId.value, /-2$/)
  }
})

test('an older path bar measurement cannot restore a stale wide tab after resize', async () => {
  const p = pathSizing()
  let resolveOld
  p.pathView.value = { getBoundingClientRectAsync: () => new Promise(resolve => { resolveOld = resolve }) }
  p.syncPathWidth()
  p.pathView.value = { getBoundingClientRectAsync: () => Promise.resolve({ width: 160 }) }
  p.syncPathWidth()
  await flush()
  const current = p.tabMaxWidth.value
  resolveOld({ width: 1024 })
  await flush()
  assert.equal(p.tabMaxWidth.value, current)
})
