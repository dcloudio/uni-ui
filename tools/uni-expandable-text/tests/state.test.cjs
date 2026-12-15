const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const test = require('node:test')
const assert = require('node:assert/strict')

const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const file = process.env.EXPANDABLE_TEXT_REVIEW_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-expandable-text/components/uni-expandable-text/uni-expandable-text.uvue')
const script = fs.readFileSync(file, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
const compiled = stripTypeScriptTypes(preprocess(script, context, { type: 'js' }))

// Execute the component's actual setup, lifecycle and reactive scheduling.
// No editor geometry is invented here; browser checks cover focus and layout.
function mount(overrides = {}, language = 'en') {
  const props = vue.reactive({ text: 'A long example', ...overrides })
  const events = [], errors = [], methods = {}
  let state
  const renderer = vue.createRenderer({
    createElement: () => ({ children: [] }), createText: text => ({ text }), createComment: text => ({ text }),
    insert(node, parent) { node.parent = parent; parent.children.push(node) },
    remove(node) { if (node.parent) node.parent.children = node.parent.children.filter(child => child !== node) },
    setText(node, text) { node.text = text }, setElementText(node, text) { node.text = text },
    parentNode: node => node.parent, nextSibling: () => null, patchProp() {}
  })
  const env = {
    ...vue,
    defineProps: () => props,
    withDefaults: (value, defaults) => Object.assign(value, { ...defaults, ...value }),
    defineOptions() {}, defineExpose: value => Object.assign(methods, value),
    defineEmits: () => (...args) => events.push(args),
    uni: { getAppBaseInfo: () => ({ appLanguage: language }) }
  }
  const app = renderer.createApp({ setup() {
    state = new Function(...Object.keys(env), compiled + `
      return { isExpanded, showTrigger, expandText, collapseText, checkOverflow,
        onTriggerKeydown: typeof onTriggerKeydown === 'function' ? onTriggerKeydown : () => {} }`
    )(...Object.values(env))
    return () => null
  } })
  app.config.errorHandler = error => errors.push(error)
  app.mount({ children: [] })
  assert.deepEqual(errors, [])
  return { ...state, props, events, methods, errors, dispose: () => app.unmount() }
}

test('Enter and Space each toggle once and prevent their default action', async () => {
  const p = mount()
  try {
    await vue.nextTick()
    let prevented = 0
    p.onTriggerKeydown({ key: 'Enter', repeat: false, preventDefault() { prevented++ } })
    assert.equal(p.isExpanded.value, true)
    p.onTriggerKeydown({ key: ' ', repeat: false, preventDefault() { prevented++ } })
    assert.equal(p.isExpanded.value, false)
    assert.equal(prevented, 2)
    assert.deepEqual(p.events, [['change', true], ['update:expanded', true], ['change', false], ['update:expanded', false]])
  } finally { p.dispose() }
})

test('held toggle keys do not repeat state changes; unrelated keys remain untouched', () => {
  const p = mount()
  try {
    let prevented = 0
    const event = key => ({ key, repeat: true, preventDefault() { prevented++ } })
    p.onTriggerKeydown(event('Enter'))
    p.onTriggerKeydown(event(' '))
    p.onTriggerKeydown(event('ArrowDown'))
    assert.equal(p.isExpanded.value, false)
    assert.equal(prevented, 2)
    assert.deepEqual(p.events, [])
  } finally { p.dispose() }
})

test('existing public methods keep idempotence and event order', () => {
  const p = mount()
  try {
    p.methods.expand(); p.methods.expand()
    p.methods.collapse(); p.methods.collapse()
    p.methods.toggle()
    assert.equal(p.isExpanded.value, true)
    assert.deepEqual(p.events, [['change', true], ['update:expanded', true], ['change', false], ['update:expanded', false], ['change', true], ['update:expanded', true]])
  } finally { p.dispose() }
})

test('initial layout checks preserve expansion while later text/line changes collapse once', async () => {
  const p = mount()
  try {
    await vue.nextTick()
    p.methods.expand()
    p.checkOverflow('init'); await vue.nextTick()
    assert.equal(p.isExpanded.value, true)
    p.props.lines = 2; await vue.nextTick()
    assert.equal(p.isExpanded.value, false)
    assert.deepEqual(p.events.slice(-2), [['change', false], ['update:expanded', false]])
    const count = p.events.length
    p.props.text = 'Changed'; await vue.nextTick()
    assert.equal(p.events.length, count)
  } finally { p.dispose() }
})

test('empty content hides the trigger without emitting changes', async () => {
  const p = mount({ text: '' })
  try {
    await vue.nextTick()
    assert.equal(p.showTrigger.value, false)
    assert.deepEqual(p.events, [])
  } finally { p.dispose() }
})

test('five existing locales, English fallback and explicit labels retain precedence', () => {
  for (const [language, expand, collapse] of [
    ['zh-Hans', '全文', '收起'], ['zh-TW', '全文', '收起'], ['en', 'Show more', 'Show less'],
    ['fr', 'Lire la suite', 'Réduire'], ['la', 'Plura', 'Contrahere'], ['de', 'Show more', 'Show less']
  ]) {
    const p = mount({}, language)
    try {
      assert.equal(p.expandText.value, expand)
      assert.equal(p.collapseText.value, collapse)
      p.props.expandText = ''; p.props.collapseText = 'Custom'
      assert.equal(p.expandText.value, '')
      assert.equal(p.collapseText.value, 'Custom')
    } finally { p.dispose() }
  }
})
