import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { canFitCalendarPair, getCalendarPopupPlacement } from '../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker-layout.ts'

// Exercise the real setup handlers with a deterministic scheduler. This tests
// transactions and cancellation; it does not claim browser/native layout coverage.
const source = fs.readFileSync(new URL('../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue', import.meta.url), 'utf8')
const script = source.split('<script setup lang="ts">')[1].split('</script>')[0]
function nativeScript(input) {
  const stack = [true]
  return input.split('\n').filter(line => {
    const condition = line.match(/^\s*\/\/ #(ifdef|ifndef) (.+)$/)
    if (condition) { const enabled = condition[2] !== 'WEB'; stack.push(stack.at(-1) && (condition[1] === 'ifdef' ? enabled : !enabled)); return false }
    if (/^\s*\/\/ #endif/.test(line)) { stack.pop(); return false }
    return stack.at(-1)
  }).join('\n').replace(/^import .* from .*$/m, '')
}
const setupScript = stripTypeScriptTypes(nativeScript(script))

function picker(options = {}) {
  let clock = 0, nextId = 0
  const timers = new Map(), events = [], unmounts = []
  const props = { modelValue: '2027-01-18', ...options }
  const scope = {
    canFitCalendarPair, getCalendarPopupPlacement,
    defineProps: () => props,
    withDefaults: (value, defaults) => Object.assign(value, { ...defaults, ...value }),
    defineOptions: () => {}, defineSlots: () => {}, defineExpose: () => {},
    defineEmits: () => (name, ...values) => events.push([name, ...values]),
    useSlots: () => ({}), ref: value => ({ value }),
    computed: fn => ({ get value() { return fn() } }),
    nextTick: fn => queueMicrotask(fn), watch: () => {},
    onMounted: () => {}, onUnmounted: fn => unmounts.push(fn), onBackPress: () => {},
    uni: { getWindowInfo: () => ({ windowWidth: 375, windowHeight: 900 }), getLocale: () => 'zh-Hans', onWindowResize: () => {}, offWindowResize: () => {} },
    setTimeout: (fn, ms) => { const id = ++nextId; timers.set(id, { fn, at: clock + ms }); return id },
    clearTimeout: id => timers.delete(id)
  }
  const result = new Function(...Object.keys(scope), setupScript + '\nreturn {open,close,onConfirmClick,onViewModelValueUpdate,onViewRangeStartUpdate,onViewRangeEndUpdate,onRangeChange,measurePopupContent,contentRef,popupRef,bodyRef,read:()=>({opened:isOpened.value,active:active.value,selected:selectedDate.value,start:rangeStart.value,end:rangeEnd.value,height:measuredContentHeight})}')(...Object.values(scope))
  return {
    ...result, events,
    async tick(ms = 0) {
      await Promise.resolve()
      const end = clock + ms
      while (true) {
        const due = [...timers].filter(([, value]) => value.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        const [id, value] = due; timers.delete(id); clock = value.at; value.fn(); await Promise.resolve()
      }
      clock = end; await Promise.resolve()
    },
    unmount() { unmounts.forEach(fn => fn()) },
    pending: () => timers.size
  }
}

test('confirm keeps draft private, cancel restores it, and repeated confirm submits once', async () => {
  const p = picker({ confirm: true })
  p.open(); await p.tick(40)
  p.onViewModelValueUpdate('2027-01-31')
  assert.equal(p.events.filter(e => e[0] === 'change').length, 0)
  p.close(); await p.tick(250)
  assert.equal(p.read().selected, '2027-01-18')
  p.open(); await p.tick(40)
  p.onViewModelValueUpdate('2027-01-31'); p.onConfirmClick(); p.onConfirmClick()
  await p.tick(250)
  assert.deepEqual(p.events.filter(e => e[0] === 'change'), [['change', '2027-01-31']])
  assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 2)
  assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 2)
  assert.equal(p.pending(), 0)
})

test('range confirmation retains endpoint payloads and ignores selection during close', async () => {
  const p = picker({ range: true, confirm: true, rangeStart: '2026-12-28', rangeEnd: '2027-01-04' })
  p.open(); await p.tick(40)
  p.onViewRangeStartUpdate('2026-12-30'); p.onViewRangeEndUpdate('2027-01-31')
  assert.equal(p.events.filter(e => e[0].startsWith('update:')).length, 0)
  p.onConfirmClick(); p.onViewRangeEndUpdate('2027-02-01'); p.onRangeChange('2026-12-30', '2027-02-01')
  await p.tick(250)
  assert.deepEqual(p.events.filter(e => e[0] === 'change'), [['change', { start: '2026-12-30', end: '2027-01-31' }]])
  assert.deepEqual(p.events.filter(e => e[0].startsWith('update:')), [['update:rangeStart', '2026-12-30'], ['update:rangeEnd', '2027-01-31']])
})

test('closing discards pending content reads and unmount cancels delayed work', async () => {
  const p = picker()
  p.open(); await p.tick(40)
  let finish
  p.contentRef.value = { getBoundingClientRectAsync: () => new Promise(resolve => { finish = resolve }) }
  p.popupRef.value = { getBoundingClientRectAsync: () => Promise.resolve({ height: 500 }) }
  p.bodyRef.value = { getBoundingClientRectAsync: () => Promise.resolve({ height: 400 }) }
  p.measurePopupContent(); p.close()
  finish({ width: 375, height: 800 }); await Promise.resolve(); await Promise.resolve()
  assert.equal(p.read().height, 0)
  p.unmount(); await p.tick(1000)
  assert.equal(p.pending(), 0)
})

test('open then immediate close emits one complete lifecycle and leaves no activation', async () => {
  const p = picker()
  p.open(); await p.tick()
  p.close(); await p.tick(1000)
  assert.equal(p.read().opened, false)
  assert.equal(p.read().active, false)
  assert.deepEqual(p.events, [['popupopened'], ['popupclosed']])
  assert.equal(p.pending(), 0)
})
