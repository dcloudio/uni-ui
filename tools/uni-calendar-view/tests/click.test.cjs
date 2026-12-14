// Actual component handler + SDK Vue scheduling; controlled rectangle reads, no DOM geometry claims.
// UNI_CALENDAR_TEST_SOURCE can point to a read-only baseline component for before/after regression.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const sdk = process.env.UNI_CALENDAR_TEST_SDK || path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const { stripTypeScriptTypes } = require('node:module')
const source = process.env.UNI_CALENDAR_TEST_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue')
const script = fs.readFileSync(source, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const targetPlatform = process.env.UNI_CALENDAR_TEST_PLATFORM || 'h5'
const context = { ...initScopedPreContext(targetPlatform === 'app-android' || targetPlatform === 'app-ios' ? 'app' : targetPlatform, undefined, targetPlatform, true).preUVueContext, uniVersion: 5.42 }
const code = stripTypeScriptTypes(preprocess(script, context, { type: 'js' }))
const rect = { left: 17, top: 29, width: 287, height: 216 }
function calendar(input = {}, bind = false) {
  const parent = vue.reactive({ modelValue: input.modelValue || '', rangeStart: input.rangeStart || '', rangeEnd: input.rangeEnd || '' })
  const events = [], unmounts = [], pending = []
  const scope = vue.effectScope()
  const env = {
    ...vue, Date, Math, Map, Set, parseInt, isNaN, console,
    defineOptions() {}, defineProps: () => input,
    withDefaults: (props, defaults) => vue.reactive({ ...defaults, ...props }),
    defineEmits: () => (...args) => {
      events.push(args)
      if (bind && args[0].startsWith('update:')) parent[args[0].slice(7)] = args[1]
    }, defineExpose: api => { env.api = api },
    useSlots: () => ({}), getCurrentInstance: () => null, onMounted() {},
    onBeforeUnmount: callback => unmounts.push(callback),
    document: { body: {}, activeElement: null, getElementById: () => null },
    uni: { getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }) }
  }
  vm.createContext(env)
  scope.run(() => vm.runInContext(code + '\nthis.state = {props, onCalendarClick, onSwiperChange, onPickerChange, swiperItems, swiperCurrent, currentMonth};', env))
  const state = env.state
  scope.run(() => {
    if (bind) for (const field of ['modelValue', 'rangeStart', 'rangeEnd']) vue.watch(() => parent[field], value => { state.props[field] = value })
  })
  return {
    ...state, api: env.api, events,
    click(date, read) {
      const item = state.swiperItems.value[state.swiperCurrent.value]
      const index = item.days.findIndex(day => day.date === date)
      assert.ok(index >= 0, `date ${date} must be in the visible source month`)
      const target = { getBoundingClientRectAsync: read || (() => new Promise((resolve, reject) => pending.push({ resolve, reject }))) }
      return state.onCalendarClick({ currentTarget: target, clientX: rect.left + (index % 7 + 0.5) * rect.width / 7, clientY: rect.top + (Math.floor(index / 7) + 0.5) * rect.height / 6 })
    },
    resolve(index = 0) { pending[index].resolve(rect) },
    reject(index = 0) { pending[index].reject(new Error('measurement unavailable')) },
    async settle() { await vue.nextTick(); await vue.nextTick(); await vue.nextTick() },
    unmount() { unmounts.forEach(callback => callback()); scope.stop() }
  }
}
const options = { modelValue: '2027-01-15', weekStart: 0 }
for (const [name, change] of [
  ['arrow month', c => c.api.nextMonth()],
  ['jump month', c => c.api.goToMonth(2027, 3)],
  ['month picker', c => c.onPickerChange({ detail: { value: '2027-03' } })],
  ['swiper', c => c.onSwiperChange({ detail: { current: 2 } })],
  ['month away and back', c => { c.api.nextMonth(); c.api.prevMonth() }]
]) test(`pending click cannot submit after ${name}`, async () => {
  const c = calendar(options)
  const click = c.click('2027-01-16')
  change(c)
  await c.settle()
  c.resolve(); await click
  assert.equal(c.api.getSelectedDate(), options.modelValue)
  assert.equal(c.events.filter(e => e[0] === 'change').length, 0)
  c.unmount()
})
for (const range of [false, true]) for (const reversed of [false, true]) {
  test(`${range ? 'range' : 'single'} overlapping clicks preserve intent with ${reversed ? 'reversed' : 'ordered'} rectangle replies`, async () => {
    const c = calendar(range ? { range: true, date: '2027-01', weekStart: 0 } : options)
    const first = c.click('2027-01-16'), second = c.click('2027-01-20')
    if (reversed) {
      c.resolve(1); await c.settle()
      c.resolve(0)
    } else {
      c.resolve(0); await first; c.resolve(1)
    }
    await Promise.all([first, second])
    if (range) {
      assert.equal(c.api.getRange().start, '2027-01-16')
      assert.equal(c.api.getRange().end, '2027-01-20')
      assert.deepEqual(c.events.filter(e => e[0] === 'range-change'), [['range-change', '2027-01-16', ''], ['range-change', '2027-01-16', '2027-01-20']])
    } else {
      assert.equal(c.api.getSelectedDate(), '2027-01-20')
      assert.deepEqual(c.events, [['update:modelValue', '2027-01-16'], ['change', '2027-01-16'], ['update:modelValue', '2027-01-20'], ['change', '2027-01-20']])
    }
    c.unmount()
  })
}
test('normal sequential clicks preserve values and event counts', async () => {
  const c = calendar(options)
  await c.click('2027-01-16', async () => rect)
  await c.click('2027-01-17', async () => rect)
  await c.click('2027-01-17', async () => rect)
  assert.equal(c.api.getSelectedDate(), '2027-01-17')
  assert.equal(c.events.filter(e => e[0] === 'change').length, 2)
  c.unmount()
})
test('same-tick disable and re-enable round trip invalidate pending clicks', async () => {
  const c = calendar(options)
  const first = c.click('2027-01-16')
  c.props.minDate = '2027-01-20'
  c.resolve(); await first
  assert.equal(c.api.getSelectedDate(), options.modelValue)
  c.props.minDate = ''; await c.settle()
  const second = c.click('2027-01-16')
  c.props.maxDate = '2027-01-10'; await c.settle()
  c.props.maxDate = ''; await c.settle()
  c.resolve(1); await second
  assert.equal(c.events.filter(e => e[0] === 'change').length, 0)
  c.unmount()
})
test('range pending click must not start a selection in the next month', async () => {
  const c = calendar({ range: true, date: '2027-01', weekStart: 0 })
  const click = c.click('2027-01-16')
  c.api.nextMonth(); await c.settle(); c.resolve(); await click
  assert.equal(c.api.getRange().start, '')
  assert.equal(c.events.filter(e => e[0] === 'range-change').length, 0)
  c.unmount()
})
test('range sequential clicks retain the original state machine and event counts', async () => {
  const c = calendar({ range: true, date: '2027-01', weekStart: 0 })
  for (const date of ['2027-01-08', '2027-01-20', '2027-01-20', '2027-01-22']) await c.click(date, async () => rect)
  assert.equal(c.api.getRange().start, '2027-01-08'); assert.equal(c.api.getRange().end, '2027-01-22')
  assert.equal(c.events.filter(e => e[0] === 'range-change').length, 4)
  assert.equal(c.events.filter(e => e[0] === 'change').length, 0)
  c.unmount()
})
for (const [name, update] of [
  ['selection mode', c => { c.props.range = true }],
  ['weekday order', c => { c.props.weekStart = 1 }],
  ['compact layout', c => { c.props.compact = 1 }],
  ['extras layout', c => { c.props.dayExtras = [{ date: '2027-01-16', top: 'extra' }] }]
]) test(`pending click is discarded after changing ${name}`, async () => {
  const c = calendar(options); const click = c.click('2027-01-16')
  update(c); await c.settle(); c.resolve(); await click
  assert.equal(c.events.filter(e => ['change', 'range-change'].includes(e[0])).length, 0)
  c.unmount()
})
test('unmount cancels pending click without emission', async () => {
  const c = calendar(options); const click = c.click('2027-01-16')
  c.unmount(); c.resolve(); await click
  assert.equal(c.events.length, 0)
})
test('failed rectangle read is ignored and later clicks still work', async () => {
  const c = calendar(options); const click = c.click('2027-01-16')
  c.reject(); await assert.doesNotReject(click)
  await c.click('2027-01-17', async () => rect)
  assert.equal(c.api.getSelectedDate(), '2027-01-17')
  c.unmount()
})

test('a pending old-month read never blocks a new-month click', async () => {
  const c = calendar(options)
  const old = c.click('2027-01-16')
  c.api.nextMonth(); await c.settle()
  await c.click('2027-02-20', async () => rect)
  assert.equal(c.api.getSelectedDate(), '2027-02-20')
  c.resolve(); await old
  assert.equal(c.events.filter(e => e[0] === 'change').length, 1)
  c.unmount()
})

test('a rejected first overlapping read does not discard the second range click', async () => {
  const c = calendar({ range: true, date: '2027-01', weekStart: 0 })
  const first = c.click('2027-01-16'), second = c.click('2027-01-20')
  c.resolve(1); c.reject(0)
  await Promise.all([first, second])
  assert.equal(c.api.getRange().start, '2027-01-20')
  assert.equal(c.events.filter(e => e[0] === 'range-change').length, 1)
  c.unmount()
})

for (const range of [false, true]) test(`${range ? 'range' : 'single'} overlapping clicks survive Vue-scheduled parent v-model feedback`, async () => {
  const c = calendar(range ? { range: true, date: '2027-01', weekStart: 0 } : options, true)
  const first = c.click('2027-01-16'), second = c.click('2027-01-20')
  c.resolve(1); await c.settle(); c.resolve(0)
  await Promise.all([first, second]); await c.settle()
  if (range) {
    assert.equal(c.props.rangeStart, '2027-01-16'); assert.equal(c.props.rangeEnd, '2027-01-20')
    assert.equal(c.events.filter(e => e[0] === 'range-change').length, 2)
  } else {
    assert.equal(c.props.modelValue, '2027-01-20')
    assert.equal(c.events.filter(e => e[0] === 'change').length, 2)
  }
  c.unmount()
})
