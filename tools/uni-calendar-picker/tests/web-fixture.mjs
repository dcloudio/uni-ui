import fs from 'node:fs'
import path from 'node:path'
import { createRequire, stripTypeScriptTypes } from 'node:module'
import { canFitCalendarPair, getCalendarPopupPlacement } from '../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker-layout.ts'

// Actual setup + SDK Vue watchers/scheduler; fake geometry/DOM/ResizeObserver.
// This fixture checks state and bounded work, not CSS or native/browser rendering.
const require = createRequire(import.meta.url)
const sdkPlugins = process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins'
const { ref, reactive, computed, watch, nextTick, effectScope, markRaw } = require(require.resolve('vue', {
  paths: [path.join(sdkPlugins, 'uniapp-cli-vite/node_modules')]
}))
const sourceFile = process.env.CALENDAR_PICKER_REVIEW_SOURCE || new URL('../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue', import.meta.url)
const script = fs.readFileSync(sourceFile, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const stack = [true]
const webScript = stripTypeScriptTypes(script.split('\n').filter(line => {
  const condition = line.match(/^\s*\/\/ #(ifdef|ifndef) (.+)$/)
  if (condition) {
    const enabled = condition[2] === 'WEB'
    stack.push(stack.at(-1) && (condition[1] === 'ifdef' ? enabled : !enabled))
    return false
  }
  if (/^\s*\/\/ #endif/.test(line)) { stack.pop(); return false }
  return stack.at(-1)
}).join('\n').replace(/^import .* from .*$/m, ''))

export function picker(options = {}) {
  let clock = 0, nextId = 0, reads = 0, instance, disposed = false, nextContentRead = null, nextAnchorRead = null
  let { border = 1, padding = 0, mouse = true, windowWidth = 1024, windowHeight = 900 } = options
  const sizes = { header: 45, footer: 44, month: null }
  const timers = new Map(), mounted = [], unmounts = [], observers = [], events = [], focusLog = []
  const documentListeners = new Map()
  const vueScope = effectScope()
  const props = reactive({ range: true, modelValue: '', rangeStart: '2026-12-28', rangeEnd: '2027-01-04', ...options.props })
  const slots = {}
  let doc
  class FakeNode {
    constructor(name, parent = null) { this.name = name; this.parent = parent; this.isConnected = true; markRaw(this) }
    contains(node) { for (; node != null; node = node.parent) if (node === this) return true; return false }
    focus() { doc.activeElement = this; focusLog.push(this.name); dispatch('focusin', { target: this }) }
    querySelector() { return entry }
    querySelectorAll() { return [entry] }
    getClientRects() { return [{}] }
  }
  const body = new FakeNode('body'), root = new FakeNode('html')
  doc = {
    activeElement: null, body, documentElement: root,
    addEventListener(type, fn) { if (!documentListeners.has(type)) documentListeners.set(type, new Set()); documentListeners.get(type).add(fn) },
    removeEventListener(type, fn) { documentListeners.get(type)?.delete(fn) }
  }
  function dispatch(type, event) { for (const fn of documentListeners.get(type) || []) fn({ type, ...event }) }
  const anchor = new FakeNode('anchor'), popup = new FakeNode('popup'), entry = new FakeNode('entry', popup)
  doc.activeElement = anchor
  const isAnchored = () => windowWidth > 700
  const hasHeader = () => !isAnchored() || props.confirm || props.title?.length > 0 || slots.title != null
  // Use the width actually emitted by the setup. Inferring it from range hides stale-width regressions.
  const outerWidth = () => isAnchored() ? parseFloat(instance.read().popup.match(/(?:^|;)\s*width:\s*([0-9.]+)px/)?.[1] || '0') : windowWidth
  const contentHeight = () => {
    const month = sizes.month ?? (mouse ? 248 : 312)
    return month * (props.range && !instance.read().wide ? 2 : 1) + (props.range && !instance.read().wide ? 16 : 0) + 16
  }
  const chromeHeight = () => border * 2 + padding * 2 + (hasHeader() ? sizes.header : 0) + (props.confirm ? sizes.footer : 0)
  const popupHeight = () => isAnchored() ? Math.min(parseFloat(instance.read().popup.match(/max-height:\s*([0-9.]+)px/)?.[1] || '520'), contentHeight() + chromeHeight()) : windowHeight * 0.85
  const bodyHeight = () => Math.max(0, popupHeight() - chromeHeight())
  const bindings = {
    canFitCalendarPair, getCalendarPopupPlacement, ref, reactive, computed, watch, nextTick,
    defineProps: () => props, withDefaults: (value, defaults) => Object.assign(value, { ...defaults, ...value }),
    defineOptions: () => {}, defineSlots: () => {}, defineExpose: () => {}, defineEmits: () => (...args) => events.push(args), useSlots: () => slots,
    onMounted: fn => mounted.push(fn), onUnmounted: fn => unmounts.push(fn),
    uni: { getWindowInfo: () => ({ windowWidth, windowHeight }), getLocale: () => 'zh-Hans' },
    window: { matchMedia: query => ({ matches: query === '(hover: hover) and (pointer: fine)' && mouse }), addEventListener: () => {}, removeEventListener: () => {} },
    document: doc, Node: FakeNode, Element: FakeNode, CSS: { supports: () => false },
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); this.bindings = 0; observers.push(this) }
      observe(node) { this.targets.add(node); this.bindings++ }
      disconnect() { this.targets.clear() }
    },
    setTimeout: (fn, delay) => { const id = ++nextId; timers.set(id, { fn, at: clock + delay }); return id },
    clearTimeout: id => timers.delete(id)
  }
  instance = vueScope.run(() => new Function(...Object.keys(bindings), webScript + `
    return { open, close, requestClose, onConfirmClick, onViewModelValueUpdate,
      onViewRangeStartUpdate, onViewRangeEndUpdate, onRangeChange, onWindowResize,
      contentRef, popupRef, bodyRef, anchorRef, headerRef, footerRef,
      read: () => ({ wide: isWideLayout.value, height: measuredContentHeight,
        chrome: measuredChromeHeight, scroll: scrollStyle.value, popup: popupStyle.value,
        opened: isOpened.value, active: active.value, compact: compactMode.value }) }
  `)(...Object.values(bindings)))
  anchor.getBoundingClientRectAsync = () => {
    if (nextAnchorRead != null) { const result = nextAnchorRead; nextAnchorRead = null; return result }
    return Promise.resolve({ left: 20, top: 30, bottom: 62, width: 300, height: 32 })
  }
  popup.getBoundingClientRectAsync = () => Promise.resolve({ height: popupHeight() })
  instance.anchorRef.value = anchor
  instance.popupRef.value = popup
  instance.bodyRef.value = Object.assign(new FakeNode('body inside popup', popup), { getBoundingClientRectAsync: () => Promise.resolve({ height: bodyHeight() }) })
  instance.contentRef.value = Object.assign(new FakeNode('content', popup), {
    getBoundingClientRectAsync: () => {
      reads++
      if (nextContentRead != null) { const result = nextContentRead; nextContentRead = null; return result }
      return Promise.resolve({ width: outerWidth() - border * 2 - padding * 2, height: contentHeight() })
    }
  })
  function syncNodes() {
    for (const [key, required] of [['header', hasHeader()], ['footer', props.confirm]]) {
      const reference = instance[`${key}Ref`]
      if (required && reference.value == null) reference.value = new FakeNode(key, popup)
      else if (!required && reference.value != null) { reference.value.isConnected = false; reference.value = null }
    }
  }
  // Model the browser resize notification only after the actual emitted width changes.
  vueScope.run(() => watch(outerWidth, () => notify(instance.contentRef.value), { flush: 'post' }))
  syncNodes()
  mounted.forEach(fn => fn())
  async function flush() { for (let i = 0; i < 4; i++) await nextTick() }
  function notify(node) { for (const observer of observers) if (observer.targets.has(node)) observer.callback([{ target: node }]) }
  return {
    ...instance, props, slots, doc, events, focusLog, observers, anchor, entry,
    get reads() { return reads },
    get bodyHeight() { return bodyHeight() },
    observed: () => [...(observers.at(-1)?.targets || [])],
    syncNodes, notify,
    deferNextAnchor() { let finish; nextAnchorRead = new Promise(resolve => { finish = resolve }); return finish },
    deferNextContent() { let finish; nextContentRead = new Promise(resolve => { finish = resolve }); return finish },
    grow(key, height) { sizes[key] = height; notify(instance[`${key}Ref`]?.value || instance.contentRef.value) },
    focusOutside() { const input = new FakeNode('outside'); input.focus(); return input },
    pointerOutside() { dispatch('pointerdown', { target: new FakeNode('outside') }) },
    key(key) { const event = { key, preventDefault() {}, shiftKey: false }; dispatch('keydown', event) },
    resize(width, height = windowHeight, finePointer = mouse) { windowWidth = width; windowHeight = height; mouse = finePointer; syncNodes(); instance.onWindowResize() },
    async tick(ms = 0) {
      await flush()
      const end = clock + ms
      let work = 0
      while (true) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (due == null) break
        if (++work > 500) throw new Error('Layout did not converge')
        const [id, timer] = due
        timers.delete(id); clock = timer.at; timer.fn()
        await flush()
      }
      clock = end
      await flush()
    },
    dispose() { if (disposed) return; disposed = true; unmounts.forEach(fn => fn()); vueScope.stop() },
    pending: () => timers.size
  }
}
