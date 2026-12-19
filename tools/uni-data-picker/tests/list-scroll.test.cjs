const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const file = process.env.DATA_PICKER_LIST_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue')
const source = fs.readFileSync(file, 'utf8')
function code(platform) {
  const context = { ...initScopedPreContext(platform === 'h5' ? 'h5' : 'app', undefined, platform, true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
  return preprocess(source, context, { type: 'js' })
}
function handler(platform) {
  const script = code(platform)
  const start = script.indexOf('  function onListScroll(')
  const end = script.indexOf('  dataPicker.onFinish = ', start)
  const listScrollTop = vue.ref(0)
  const onScroll = new Function('listScrollTop', stripTypeScriptTypes(script.slice(start, end), { mode: 'strip' }) + '\nreturn onListScroll')(listScrollTop)
  const getStart = script.indexOf('  function getScrollTop()')
  const getScrollTop = new Function('listScrollTop', stripTypeScriptTypes(script.slice(getStart, script.indexOf('  defineExpose(', getStart)), { mode: 'strip' }) + '\nreturn getScrollTop')(listScrollTop)
  return { onScroll, getScrollTop }
}
test('Web list native scroll event preserves the public getScrollTop value, including return to top', () => {
  const p = handler('h5')
  const host = { scrollTop: 123.5 }
  p.onScroll({ currentTarget: host })
  assert.equal(p.getScrollTop(), 123.5)
  host.scrollTop = 0
  p.onScroll({ currentTarget: host })
  assert.equal(p.getScrollTop(), 0)
})
test('non-Web list retains UniScrollEvent.detail semantics', () => {
  const p = handler('app-android')
  p.onScroll({ detail: { scrollTop: 84 } })
  assert.equal(p.getScrollTop(), 84)
})
test('path navigation still schedules list scrollTo only after actual Vue nextTick', async () => {
  const script = code('h5')
  const start = script.indexOf('  dataPicker.emitNodeClick = ')
  const block = script.slice(start, script.indexOf('  const onNodeClick = ', start))
  const calls = [], emitted = [], dataPicker = vue.reactive({ selectedNodes: [{ value: 'root' }, { value: 'leaf' }] })
  const listView = vue.shallowRef({ scrollTo: (...args) => calls.push(args) })
  new Function('dataPicker', 'listView', 'nextTick', 'emit', stripTypeScriptTypes(block, { mode: 'strip' }))(dataPicker, listView, vue.nextTick, (...args) => emitted.push(args))
  const node = { value: 'leaf' }
  dataPicker.emitNodeClick(node)
  assert.deepEqual(calls, [])
  assert.deepEqual(emitted, [['nodeclick', node]])
  await vue.nextTick()
  assert.deepEqual(calls, [[0, 0]])
})

function dragFixture() {
  const picker = fs.readFileSync(path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker.uvue'), 'utf8')
  const getter = picker.slice(picker.indexOf('  function getListScrollTop()'), picker.indexOf('  function isWideScreenPopup()'))
  const drag = picker.slice(picker.indexOf('  function handleDragMove('), picker.indexOf('  function onTitleTouchMove('))
  const scroll = handler('h5'), offsets = [], isWide = vue.ref(false)
  const pickerView = vue.shallowRef({ getScrollTop: scroll.getScrollTop })
  const setup = 'let animating=false,lastY2=0,lastY=0,dragging=false,hasStart=false,startY=0,curOffset=0;\n'
  const instance = new Function('pickerView', 'isWide', 'applyOffset', setup + stripTypeScriptTypes(getter + drag, { mode: 'strip' }) + '\nreturn {handleDragMove,getListScrollTop}')(
    pickerView, isWide, n => offsets.push(n))
  return { ...instance, scroll, offsets, isWide }
}
test('sheet body drag respects the current Web scrolling host; top and title drag remain available', () => {
  const p = dragFixture()
  p.scroll.onScroll({ currentTarget: { scrollTop: 120 } })
  p.handleDragMove(100, false)
  p.handleDragMove(180, false)
  assert.deepEqual(p.offsets, [], 'scrolling list must retain its body gesture')
  p.scroll.onScroll({ currentTarget: { scrollTop: 0 } })
  p.handleDragMove(100, false)
  p.handleDragMove(180, false)
  assert.deepEqual(p.offsets, [80])
  const title = dragFixture()
  title.scroll.onScroll({ currentTarget: { scrollTop: 120 } })
  title.handleDragMove(100, true)
  title.handleDragMove(180, true)
  assert.deepEqual(title.offsets, [80], 'title drag is independent of list position')
})
