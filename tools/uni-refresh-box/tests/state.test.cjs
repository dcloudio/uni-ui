const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const assert = require('node:assert/strict')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const file = process.env.REFRESH_BOX_REVIEW_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-refresh-box/components/uni-refresh-box/uni-refresh-box.uvue')
const source = fs.readFileSync(file, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const ctx = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
const script = stripTypeScriptTypes(preprocess(source, ctx, { type: 'js' }))

// Actual setup and SDK Vue mount/unmount/watch/nextTick; minimal render host.
// The clock is controlled. State tests intentionally make no gesture claims.
function mount(overrides = {}, language = 'zh-Hans') {
  let clock = 0, id = 0, instance, disposed = false
  const timers = new Map(), transforms = [], errors = []
  const props = vue.reactive({ ...overrides })
  const env = { ...vue,
    defineProps(definitions) { for (const [key, value] of Object.entries(definitions)) if (!(key in props)) props[key] = value.default; return props },
    defineExpose() {}, defineOptions() {},
    uni: { getAppBaseInfo: () => ({ appLanguage: language }) },
    setTimeout(fn, ms) { const next = ++id; timers.set(next, { fn, at: clock + ms }); return next },
    clearTimeout(key) { timers.delete(key) }
  }
  const renderer = vue.createRenderer({
    createElement: () => ({ children: [] }), createText: text => ({ text }), createComment: text => ({ text }),
    insert(node, parent) { node.parent = parent; parent.children.push(node) },
    remove(node) { if (node.parent) node.parent.children = node.parent.children.filter(child => child !== node) },
    setText(node, text) { node.text = text }, setElementText(node, text) { node.text = text },
    parentNode: node => node.parent, nextSibling: () => null, patchProp() {}
  })
  const app = renderer.createApp({ setup() {
    instance = new Function(...Object.keys(env), script + '\nreturn {currentState,tipText,loadingRef}')(...Object.values(env))
    return () => null
  } })
  app.config.errorHandler = error => errors.push(error)
  app.mount({ children: [] })
  assert.deepEqual(errors, [], 'real setup and mounted hooks must not fail')
  instance.loadingRef.value = vue.markRaw({ style: { setProperty(key, value) { transforms.push([key, value]) } } })
  return { ...instance, props, transforms,
    async tick(ms = 0) {
      await vue.nextTick()
      clock += ms
      for (const [key, timer] of timers) if (timer.at <= clock) { timers.delete(key); timer.fn() }
      await vue.nextTick()
    },
    dispose() { if (!disposed) { disposed = true; app.unmount() }; assert.deepEqual(errors, []) },
    pending: () => timers.size
  }
}

test('initial state is a pull hint, not a started refresh; threshold equality is retained', async () => {
  const p = mount()
  assert.equal(p.currentState.value, 0)
  assert.equal(p.tipText.value, '下拉刷新')
  p.props.pullingDistance = 45; await p.tick()
  assert.equal(p.currentState.value, 0)
  p.props.pullingDistance = 46; await p.tick()
  assert.equal(p.currentState.value, 1)
  assert.equal(p.tipText.value, '松手刷新')
  p.props.threshold = 80; await p.tick()
  assert.equal(p.currentState.value, 0)
  p.dispose()
})

test('refresh complete/restore/next pull use actual watched props', async () => {
  const p = mount({ completeText: '已完成', pullingDistance: 60 })
  p.props.refreshing = true; await p.tick()
  assert.equal(p.currentState.value, 2)
  assert.equal(p.tipText.value, '正在刷新')
  p.props.refreshing = false; await p.tick()
  assert.equal(p.currentState.value, 3)
  assert.equal(p.tipText.value, '已完成')
  await p.tick(300)
  assert.equal(p.currentState.value, 4)
  assert.equal(p.tipText.value, '')
  p.props.pullingDistance = 0; await p.tick()
  assert.equal(p.currentState.value, 0)
  p.props.pullingDistance = 60; await p.tick()
  assert.equal(p.currentState.value, 1)
  p.dispose()
})

test('explicit custom text and explicit empty text remain distinct from omitted defaults', async () => {
  const p = mount({ pullingText: '', loosingText: '释放更新', loadingText: '' })
  assert.equal(p.tipText.value, '')
  p.props.pullingDistance = 60; await p.tick()
  assert.equal(p.tipText.value, '释放更新')
  p.props.refreshing = true; await p.tick()
  assert.equal(p.tipText.value, '')
  p.dispose()
})

test('locale fallback keeps Simplified/Traditional/English/French/Latin contracts', () => {
  for (const [language, expected] of [['zh-Hans', '下拉刷新'], ['zh-HK', '下拉重新整理'], ['en', 'Pull to refresh'], ['fr', 'Tirer pour actualiser'], ['la', 'Trahe ad renovandum'], ['ja', 'Pull to refresh']]) {
    const p = mount({}, language)
    assert.equal(p.tipText.value, expected)
    p.dispose()
  }
})

test('pull rotates fallback once per change, caps at 540deg, and pauses writes while refreshing', async () => {
  const p = mount()
  p.props.pullingDistance = 100; await p.tick()
  assert.deepEqual(p.transforms, [['transform', 'rotate(270deg)']])
  p.props.pullingDistance = 500; await p.tick()
  assert.deepEqual(p.transforms.at(-1), ['transform', 'rotate(540deg)'])
  p.props.refreshing = true; await p.tick()
  p.props.pullingDistance = 120; await p.tick()
  assert.equal(p.transforms.length, 2)
  p.dispose()
})

test('custom loading slot may leave no fallback ref without breaking state updates', async () => {
  const p = mount()
  p.loadingRef.value = null
  p.props.pullingDistance = 80; await p.tick()
  assert.equal(p.currentState.value, 1)
  assert.deepEqual(p.transforms, [])
  p.dispose()
})

test('RF06: restarting during completion immediately restores loading and cancels the old deadline', async () => {
  const p = mount({ pullingDistance: 60, completeText: '完成' })
  try {
    p.props.refreshing = true; await p.tick()
    p.props.refreshing = false; await p.tick()
    assert.equal(p.currentState.value, 3)
    assert.equal(p.pending(), 1)
    await p.tick(100)
    p.props.refreshing = true; await p.tick()
    assert.equal(p.currentState.value, 2)
    assert.equal(p.tipText.value, '正在刷新')
    assert.equal(p.pending(), 0)
    p.props.refreshing = false; await p.tick()
    assert.equal(p.pending(), 1)
    await p.tick(200) // The first completion deadline must not end the new completion.
    assert.equal(p.currentState.value, 3)
    assert.equal(p.pending(), 1)
    await p.tick(100)
    assert.equal(p.currentState.value, 4)
    assert.equal(p.pending(), 0)
    p.props.pullingDistance = 0; await p.tick()
    assert.equal(p.currentState.value, 0)
  } finally { p.dispose() }
})

test('RF06: actual Vue unmount clears the pending completion without later state writes', async () => {
  const p = mount({ pullingDistance: 60 })
  p.props.refreshing = true; await p.tick()
  p.props.refreshing = false; await p.tick()
  assert.equal(p.currentState.value, 3)
  assert.equal(p.pending(), 1)
  p.dispose()
  assert.equal(p.pending(), 0)
  await p.tick(1000)
  assert.equal(p.currentState.value, 3)
  p.props.refreshing = true; await p.tick()
  assert.equal(p.pending(), 0)
})
