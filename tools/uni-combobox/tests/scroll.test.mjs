import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { getComboboxContentHeight, getComboboxPopupHeight, getComboboxPopupPlacement } from '../../../uni_modules/uni-combobox/components/uni-combobox/uni-combobox-layout.ts'

// Actual component handlers + SDK Vue scheduler; DOM rectangles model only the
// scroll contract. The scoped external-class fix also requires real Web proof.
const require = createRequire(import.meta.url)
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const esbuild = require(path.join(sdk, 'esbuild'))
const sourceFile = process.env.COMBOBOX_REVIEW_SOURCE || new URL('../../../uni_modules/uni-combobox/components/uni-combobox/uni-combobox.uvue', import.meta.url)
const script = fs.readFileSync(sourceFile, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42 }
function compile(ctx) {
  return esbuild.transformSync(preprocess(script, ctx, { type: 'js' }).replace(/^import .*$/gm, ''), { loader: 'ts', target: 'es2020' }).code
}
const webCode = compile(context)
const androidCode = compile({ ...initScopedPreContext('app', undefined, 'app-android', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true })

function combo(input = {}, { border = 2, anchorCSS = false, inputMode = false, android = false, windowHeight = 800 } = {}) {
  const code = android ? androidCode : webCode
  let clock = 0, id = 0, scrollTop = 0, c
  const timers = new Map(), events = [], unmounts = [], listeners = new Map()
  const scope = vue.effectScope()
  const props = vue.reactive({ ...input })
  class Node {
    constructor(parent = null) { this.parent = parent; vue.markRaw(this) }
    contains(node) { for (; node; node = node.parent) if (node === this) return true; return false }
  }
  const anchor = new Node(), popup = new Node()
  const rect = () => ({ left: 20, top: 100, bottom: 132, width: 320, height: 32 })
  anchor.getBoundingClientRect = rect
  anchor.getBoundingClientRectAsync = () => Promise.resolve(rect())
  popup.getBoundingClientRect = () => ({ top: c.read().top, bottom: c.read().top + c.read().height, height: c.read().height })
  popup.scrollTo = (_, top) => { popup.scrollTop = top }
  Object.defineProperties(popup, {
    clientTop: { get: () => border }, clientHeight: { get: () => c.read().height - border * 2 },
    scrollTop: { get: () => scrollTop, set: value => { scrollTop = Math.max(0, Math.min(value, c.read().visible.length * 32 + 8 - popup.clientHeight)) } }
  })
  const bindings = {
    ...vue, getComboboxContentHeight, getComboboxPopupHeight, getComboboxPopupPlacement,
    defineProps: () => props, withDefaults: (p, defaults) => Object.assign(p, { ...defaults, ...p }),
    defineOptions() {}, defineExpose() {}, defineSlots() {}, defineEmits: () => (...args) => events.push(args),
    useSlots: () => inputMode ? { input() {} } : {}, getCurrentInstance: () => ({ uid: 1, proxy: { $page: {} } }),
    onBeforeUnmount: fn => unmounts.push(fn), onHide() {}, onResize() {}, onBackPress() {},
    activatePopup() {}, deactivatePopup() {}, listenToPopupPage() {}, onMounted() {}, onUnmounted() {},
    CSS: { supports: () => anchorCSS }, Node,
    uni: { getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }), getWindowInfo: () => ({ windowWidth: 1024, windowHeight }) },
    window: {
      innerHeight: 800, matchMedia: query => ({ matches: query.includes('pointer: fine') }),
      getComputedStyle: () => ({ borderTopWidth: String(border), borderBottomWidth: String(border) }),
      requestAnimationFrame: fn => bindings.setTimeout(fn, 16), cancelAnimationFrame: id => timers.delete(id)
    },
    document: {
      addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn) },
      removeEventListener(type, fn) { listeners.get(type)?.delete(fn) },
      getElementById(targetId) {
        const index = Number(targetId.slice(targetId.lastIndexOf('_') + 1))
        if (index < 0 || index >= c.read().visible.length) return null
        return Object.assign(new Node(popup), { getBoundingClientRect: () => ({ top: c.read().top + border + 4 + index * 32 - scrollTop, bottom: c.read().top + border + 4 + (index + 1) * 32 - scrollTop }) })
      }
    },
    setTimeout(fn, delay) { const token = ++id; timers.set(token, { fn, at: clock + delay }); return token },
    clearTimeout: token => timers.delete(token)
  }
  c = scope.run(() => new Function(...Object.keys(bindings), code + `
    return { openOptions, closeOptions, onInput, ${android ? 'scrollIntoViewId' : 'onInputKeydown'}, anchorRef, popupRef,
      read: () => ({ height: popupHeight.value, top: popupTop.value, style: optionsStyle.value,
        visible: visibleOptions.value, index: highlightedIndex.value, ready: popupReady.value,
        opened: opened.value, value: currentValue.value }) }
  `)(...Object.values(bindings)))
  c.anchorRef.value = anchor; c.popupRef.value = popup
  const flush = async () => { for (let i = 0; i < 4; i++) await vue.nextTick() }
  return {
    ...c, props, popup, events,
    key(key, isComposing = false) { c.onInputKeydown({ key, isComposing, preventDefault() {} }) },
    async tick(ms = 0) {
      await flush(); const end = clock + ms
      while (true) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        timers.delete(due[0]); clock = due[1].at; due[1].fn(); await flush()
      }
      clock = end; await flush()
    },
    dispose() { unmounts.forEach(fn => fn()); scope.stop() }, pending: () => timers.size
  }
}

const options = Array.from({ length: 120 }, (_, i) => `item ${i + 1}`)
test('Android keeps a fully visible selection highlighted without scrolling on open or reopen', async () => {
  for (const [count, selected] of [[1, 1], [3, 2], [3, 3], [6, 6]]) {
    const p = combo({ options: options.slice(0, count), modelValue: options[selected - 1] }, { android: true, border: 1 })
    try {
      for (let i = 0; i < 2; i++) {
        p.openOptions(); await p.tick()
        assert.equal(p.read().index, selected - 1)
        assert.equal(p.scrollIntoViewId.value, '')
        p.closeOptions(); await p.tick()
      }
    } finally { p.dispose() }
  }
})

test('Android still targets the last option when the list or a short viewport requires scrolling', async () => {
  for (const [count, windowHeight] of [[7, 800], [120, 800], [3, 200]]) {
    const p = combo({ options: options.slice(0, count), modelValue: options[count - 1] }, { android: true, windowHeight, border: 1 })
    try {
      p.openOptions(); await p.tick()
      assert.ok(p.scrollIntoViewId.value.endsWith('_' + (count - 1)))
    } finally { p.dispose() }
  }
})

test('Android clears the previous offset when the options shrink to fit', async () => {
  const p = combo({ options, modelValue: options[119] }, { android: true, border: 1 })
  try {
    p.openOptions(); await p.tick()
    p.popup.scrollTop = 3600
    assert.ok(p.popup.scrollTop > 0)
    p.props.options = options.slice(-3)
    await p.tick()
    assert.equal(p.read().index, 2)
    assert.equal(p.scrollIntoViewId.value, '')
    assert.equal(p.popup.scrollTop, 0)
  } finally { p.dispose() }
})

for (const anchorCSS of [false, true]) {
  test(`selected and keyboard items stay in the same scrolling shell, CSS anchor=${anchorCSS}`, async () => {
    const p = combo({ options, modelValue: 'item 120' }, { anchorCSS })
    try {
      p.openOptions(); await p.tick(200)
      assert.equal(p.read().height, 212)
      assert.ok(p.popup.scrollTop > 3600, 'selected last item must be scrolled into view')
      for (let i = 0; i < 119; i++) { p.key('ArrowUp'); await p.tick() }
      assert.equal(p.popup.scrollTop, 4)
      assert.equal(p.read().value, 'item 120')
      assert.deepEqual(p.events, [])
      p.key('Enter'); await p.tick(200)
      assert.deepEqual(p.events, [['update:modelValue', 'item 1'], ['selectchange', 'item 1'], ['selectChange', 'item 1']])
      assert.equal(p.read().ready, false)
    } finally { p.dispose() }
  })
}

test('disabled and unmount retain dev popup behavior with no selection', async () => {
  const p = combo({ options })
  p.openOptions(); await p.tick(200)
  p.props.disabled = true; await p.tick(200)
  p.key('Enter'); assert.deepEqual(p.events, [])
  p.props.disabled = false; p.openOptions(); p.dispose(); await p.tick(300)
  assert.equal(p.read().ready, false)
  assert.equal(p.pending(), 0)
})
