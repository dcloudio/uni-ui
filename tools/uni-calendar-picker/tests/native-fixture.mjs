import fs from 'node:fs'
import path from 'node:path'
import { createRequire, stripTypeScriptTypes } from 'node:module'
import { canFitCalendarPair, getCalendarPopupPlacement } from '../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker-layout.ts'

const require = createRequire(import.meta.url)
export const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
export const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))

export function nativeScript(file, platform = 'app', uts = 'app-android') {
  const script = fs.readFileSync(file, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
  const context = { ...initScopedPreContext(platform, undefined, uts, true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
  return stripTypeScriptTypes(preprocess(script, context, { type: 'js' }).replace(/^\s*import .* from .*$/gm, ''))
}

// Real SDK Vue mount/unmount and watchers. This host delivers page events; it
// intentionally keeps callbacks after unmount to exercise queued-event guards.
// Async rectangles are explicit test data, not native UI or layout evidence.
export function mountNativeSetup(script, bindings, exports) {
  const errors = [], warnings = [], resizeHooks = []
  let state
  const renderer = vue.createRenderer({
    createElement: () => ({ children: [] }), createText: text => ({ text }), createComment: text => ({ text }),
    insert(node, parent) { node.parent = parent; parent.children.push(node) },
    remove(node) { if (node.parent) node.parent.children = node.parent.children.filter(child => child !== node) },
    setText(node, text) { node.text = text }, setElementText(node, text) { node.text = text },
    parentNode: node => node.parent, nextSibling: () => null, patchProp() {}
  })
  const env = { ...vue, onResize: hook => resizeHooks.push(hook), onBackPress() {}, ...bindings }
  const app = renderer.createApp({ setup() {
    state = new Function(...Object.keys(env), script + '\nreturn ' + exports)(...Object.values(env))
    return () => null
  } })
  app.config.errorHandler = error => errors.push(error)
  app.config.warnHandler = message => warnings.push(message)
  app.mount({ children: [] })
  return { state, errors, warnings, hookCount: resizeHooks.length,
    resize: event => resizeHooks.forEach(hook => hook(event)),
    unmount: () => app.unmount() }
}

export function picker(options = {}, platform = 'app', uts = 'app-android', withGeometry = true) {
  let clock = 0, nextId = 0, reads = 0, windowReads = 0, stopped = false
  let windowWidth = 375, windowHeight = 900, bottom = 0
  let webResize, contentResize
  const web = platform === 'h5'
  const browser = web ? {
    window: {
      matchMedia: () => ({ matches: true }),
      addEventListener(name, listener) { if (name === 'resize') webResize = listener },
      removeEventListener(name) { if (name === 'resize') webResize = undefined }
    },
    document: { addEventListener() {}, removeEventListener() {} },
    ResizeObserver: class {
      constructor(callback) { this.callback = callback }
      observe() { contentResize = this.callback }
      disconnect() { contentResize = undefined }
    }
  } : {}
  const timers = new Map(), events = []
  const props = vue.reactive({ modelValue: '2027-01-18', ...options })
  const file = process.env.CALENDAR_PICKER_REVIEW_SOURCE || new URL('../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue', import.meta.url)
  const mounted = mountNativeSetup(nativeScript(file, platform, uts), {
    ...browser, canFitCalendarPair, getCalendarPopupPlacement,
    defineProps: () => props,
    withDefaults: (value, defaults) => Object.assign(value, { ...defaults, ...value }),
    defineOptions() {}, defineSlots() {}, defineExpose() {}, useSlots: () => ({}),
    defineEmits: () => (...args) => events.push(args),
    // Intentionally no uni.onWindowResize/offWindowResize: App does not have them.
    uni: { getWindowInfo: () => { windowReads++; return { windowWidth, windowHeight, safeAreaInsets: { bottom } } }, getLocale: () => 'zh-Hans' },
    setTimeout: (fn, delay) => { const id = ++nextId; timers.set(id, { fn, at: clock + delay }); return id },
    clearTimeout: id => timers.delete(id)
  }, `({open,close,onConfirmClick,onViewModelValueUpdate,onViewRangeStartUpdate,onViewRangeEndUpdate,onRangeChange,
    contentRef,popupRef,bodyRef,
    read:()=>({header:hasHeader(),opened:isOpened.value,active:active.value,animating,selected:selectedDate.value,start:rangeStart.value,end:rangeEnd.value,
      scroll:scrollStyle.value,height:measuredContentHeight,chrome:measuredChromeHeight,compact:compactMode.value,wide:isWideLayout.value,popup:popupStyle.value})})`)
  const state = mounted.state
  const rectangle = { width: 359, height: 600 }
  if (withGeometry) {
    state.contentRef.value = vue.markRaw({ getBoundingClientRectAsync() { reads++; return Promise.resolve({ ...rectangle }) } })
    state.popupRef.value = vue.markRaw({ getBoundingClientRectAsync() { reads++; return Promise.resolve({ height: 765 }) }, contains: () => false })
    state.bodyRef.value = vue.markRaw({ getBoundingClientRectAsync() { reads++; return Promise.resolve({ height: 700 }) } })
  }
  const flush = async () => { for (let i = 0; i < 4; i++) await vue.nextTick() }
  return { ...state, props, events, errors: mounted.errors, warnings: mounted.warnings, hookCount: mounted.hookCount,
    rectangle, get reads() { return reads }, get windowReads() { return windowReads },
    async tick(ms = 0) {
      await flush()
      const end = clock + ms
      let count = 0
      while (true) {
        const due = [...timers].filter(([, value]) => value.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        if (++count > 100) throw new Error('unexpected unbounded resize work')
        const [id, value] = due; timers.delete(id); clock = value.at; value.fn(); await flush()
      }
      clock = end; await flush()
    },
    get observing() { return !!contentResize },
    notifyContentResize() { contentResize?.() },
    resize(width, height, safeBottom = 0) {
      windowWidth = width; windowHeight = height; bottom = safeBottom
      webResize?.()
      mounted.resize({ size: { windowWidth: width, windowHeight: height } })
    },
    unmount() { if (!stopped) { stopped = true; mounted.unmount() } },
    pending: () => timers.size
  }
}
