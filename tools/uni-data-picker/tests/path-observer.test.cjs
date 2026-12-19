const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const component = process.env.DATA_PICKER_PATH_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue')
const source = fs.readFileSync(component, 'utf8')
const block = source.slice(source.indexOf('  const pathView = '), source.indexOf('  function isNodeSelected('))
function webOnly(input) {
  const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
  return preprocess(input, context, { type: 'js' })
}
function fixture() {
  const observers = [], mounts = [], unmounts = [], scope = vue.effectScope()
  let reads = 0, stopped = false
  const env = { ref: vue.ref, watch: vue.watch, nextTick: vue.nextTick,
    dataPicker: { selectedIndex: 0, selectedNodes: [], mappingTextName: 'text' },
    onMounted: fn => mounts.push(fn), onUnmounted: fn => unmounts.push(fn),
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); this.bindings = 0; observers.push(this) }
      observe(node) { this.targets.add(node); this.bindings++ }
      disconnect() { this.targets.clear() }
    }
  }
  const state = scope.run(() => new Function(...Object.keys(env), stripTypeScriptTypes(webOnly(block), { mode: 'strip' }) +
    '\nreturn {pathView,tabMaxWidth,activeTabId,syncPathWidth}')(...Object.values(env)))
  function node(width, read) {
    return vue.markRaw({ width, getBoundingClientRectAsync() { reads++; return read ? read() : Promise.resolve({ width: this.width }) } })
  }
  return { ...state, node, observers, mount: () => mounts.forEach(fn => fn()),
    get reads() { return reads },
    resize(node, width) { node.width = width; for (const observer of observers) if (observer.targets.has(node)) observer.callback([{ target: node }]) },
    stop() { if (stopped) return; stopped = true; unmounts.forEach(fn => fn()); scope.stop() } }
}
const flush = async () => { for (let i = 0; i < 6; i++) await vue.nextTick() }

test('path ref appearing after cloud list mount binds its observer and resizes bounded tabs', async () => {
  const p = fixture()
  try {
    p.mount(); await flush()
    const bar = p.node(600)
    p.pathView.value = bar; await flush()
    assert.equal(p.observers.length, 1)
    assert.ok(p.observers[0].targets.has(bar))
    assert.equal(p.tabMaxWidth.value, 200)
    p.resize(bar, 160); await flush()
    assert.equal(p.tabMaxWidth.value, 104)
    assert.match(p.activeTabId.value, /-0$/)
  } finally { p.stop() }
})

test('replacing/removing the path ref disconnects obsolete bars without allocating another observer', async () => {
  const p = fixture()
  try {
    const first = p.node(600)
    p.pathView.value = first; p.mount(); await flush()
    const second = p.node(160)
    p.pathView.value = second; await flush()
    assert.equal(p.observers.length, 1)
    assert.deepEqual([...p.observers[0].targets], [second])
    const bindings = p.observers[0].bindings, reads = p.reads
    p.resize(first, 1000); await flush()
    assert.equal(p.reads, reads)
    p.syncPathWidth(); await flush()
    assert.equal(p.observers[0].bindings, bindings, 'ordinary measurements do not rebind')
    p.pathView.value = null; await flush()
    assert.equal(p.observers[0].targets.size, 0)
  } finally { p.stop() }
})

test('a removed path ref invalidates in-flight reads; disposal disconnects and cancels later writes', async () => {
  const p = fixture()
  let finish
  p.pathView.value = p.node(600, () => new Promise(resolve => { finish = resolve }))
  p.mount(); await flush()
  p.pathView.value = null; await flush()
  finish({ width: 600 }); await flush()
  assert.equal(p.tabMaxWidth.value, 0)
  p.pathView.value = p.node(160); await flush()
  const width = p.tabMaxWidth.value
  p.stop()
  assert.equal(p.observers[0].targets.size, 0)
  p.syncPathWidth(); await flush()
  assert.equal(p.tabMaxWidth.value, width)
})

test('rejected path measurements are handled and the next actual resize can recover', async () => {
  const p = fixture()
  const unhandled = [], onUnhandled = error => unhandled.push(error)
  process.on('unhandledRejection', onUnhandled)
  try {
    let failed = true
    const bar = p.node(160, () => failed ? Promise.reject(new Error('layout unavailable')) : Promise.resolve({ width: 160 }))
    p.pathView.value = bar; p.mount(); await flush()
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(unhandled, [])
    failed = false
    p.resize(bar, 160); await flush()
    assert.equal(p.tabMaxWidth.value, 104)
  } finally { p.stop(); process.removeListener('unhandledRejection', onUnhandled) }
})
