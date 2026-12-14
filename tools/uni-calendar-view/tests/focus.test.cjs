// Real Vue scheduling/reactivity with a small focus/DOM model; not a browser test.
// Run: node --test tools/uni-calendar-view/tests/focus.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const sdk = process.env.UNI_CALENDAR_TEST_SDK || path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const esbuild = require(path.join(sdk, 'esbuild'))
const file = path.resolve(__dirname, '../../../uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue')
const script = fs.readFileSync(file, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42 }
const code = esbuild.transformSync(preprocess(script, context, { type: 'js' }), { loader: 'ts', target: 'es2020' }).code

function calendar(input = {}) {
  const events = [], focused = [], mounted = [], unmounts = [], nodes = new Map()
  const document = { body: { id: 'body' }, activeElement: null, getElementById: id => nodes.get(id) || null }
  document.activeElement = document.body
  const scope = vue.effectScope()
  let component
  function node(id, date = null) {
    return {
      id, isConnected: true,
      getAttribute: name => name === 'data-date' ? date : null,
      focus() {
        const previous = document.activeElement
        if (previous === this) return
        document.activeElement = this
        if (previous !== document.body) component.onDayBlur?.({ target: previous, relatedTarget: this })
        focused.push(id)
        if (id.startsWith(component.calendarGridIdPrefix)) component.onDayFocus({ target: this })
      },
      blur() {
        if (document.activeElement !== this) return
        document.activeElement = document.body
        component.onDayBlur?.({ target: this, relatedTarget: null })
      }
    }
  }
  const env = {
    ...vue, Date, Math, Map, Set, parseInt, isNaN, console, document,
    defineOptions() {}, defineProps: () => input,
    withDefaults: (props, defaults) => vue.reactive({ ...defaults, ...props }),
    defineEmits: () => (...args) => events.push(args), defineExpose: value => { env.api = value },
    useSlots: () => ({}), getCurrentInstance: () => null,
    onMounted: callback => mounted.push(callback), onBeforeUnmount: callback => unmounts.push(callback),
    ResizeObserver: class { observe() {} disconnect() {} },
    uni: { getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }) }
  }
  vm.createContext(env)
  scope.run(() => {
    vm.runInContext(code + '\nthis.component = { props, activeDate, onDayFocus, onDayKeydown, onDayBlur: typeof onDayBlur === "function" ? onDayBlur : null, swiperItems, swiperCurrent, currentMonth, hasCellLayout, calendarGridIdPrefix };', env)
    component = env.component
    let stamp = ''
    function render() {
      const next = component.swiperItems.value.map(item => item.key).join(',') + component.hasCellLayout.value
      if (next === stamp) return
      stamp = next
      for (const old of nodes.values()) old.isConnected = false
      if (document.activeElement !== document.body && document.activeElement.id.startsWith(component.calendarGridIdPrefix)) document.activeElement = document.body
      nodes.clear()
      component.swiperItems.value.forEach((item, index) => {
        nodes.set(component.calendarGridIdPrefix + index, node(component.calendarGridIdPrefix + index))
        for (const day of item.days) if (day.day > 0) {
          const id = component.calendarGridIdPrefix + index + '-' + day.date
          nodes.set(id, node(id, day.date))
        }
      })
    }
    render()
    vue.watch(() => [component.swiperItems.value.map(item => item.key).join(','), component.hasCellLayout.value], render, { flush: 'post' })
  })
  mounted.forEach(callback => callback())
  function day(date) { return nodes.get(component.calendarGridIdPrefix + component.swiperCurrent.value + '-' + date) }
  return {
    ...component, api: env.api, events, focused, document, day,
    outside: () => node('outside-input'),
    focus(date) { day(date).focus(); focused.length = 0 },
    key(key, target = document.activeElement) { component.onDayKeydown({ key, target, preventDefault() {} }) },
    async settle() { await vue.nextTick(); await vue.nextTick(); await vue.nextTick() },
    unmount() { unmounts.forEach(callback => callback()); scope.stop() }
  }
}

test('min/max changes move an owned focus to an enabled date without committing', async () => {
  const c = calendar({ modelValue: '2027-01-15' })
  c.focus('2027-01-15')
  const old = c.document.activeElement
  c.props.minDate = '2027-01-20'
  await vue.nextTick()
  c.key('Enter', old)
  c.key(' ', old)
  assert.equal(c.events.length, 0, 'disabled target must not submit while focus restoration is pending')
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-01-20'))
  assert.equal(c.events.length, 0)
  c.key('Enter', old)
  c.key(' ', old)
  assert.equal(c.events.length, 0, 'stale disabled target must not submit the new active date')
  c.key('Enter')
  assert.equal(c.api.getSelectedDate(), '2027-01-20')
  assert.equal(c.events.filter(event => event[0] === 'change').length, 1)
  c.props.minDate = ''
  c.props.maxDate = '2027-01-10'
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-01-01'))
  c.unmount()
})

test('outside focus and explicit blur cancel pending restoration', async () => {
  const c = calendar({ modelValue: '2027-01-15' })
  c.focus('2027-01-15')
  c.props.minDate = '2027-01-20'
  await vue.nextTick()
  const outside = c.outside()
  outside.focus()
  await c.settle()
  assert.equal(c.document.activeElement, outside)
  assert.deepEqual(c.focused, ['outside-input'])
  c.props.minDate = ''
  await c.settle()
  c.focus('2027-01-20')
  c.props.minDate = '2027-01-22'
  await vue.nextTick()
  c.document.activeElement.blur()
  await c.settle()
  assert.equal(c.document.activeElement, c.document.body)
  assert.equal(c.focused.length, 0)
  c.unmount()
})

test('a fully disabled month is safe and re-enabling it does not steal outside focus', async () => {
  const c = calendar({ modelValue: '2027-01-15' })
  c.focus('2027-01-15')
  const old = c.document.activeElement
  c.props.minDate = '2027-02-01'
  await c.settle()
  assert.equal(c.activeDate.value, '')
  assert.equal(c.document.activeElement, c.document.body)
  c.key('Enter', old)
  assert.equal(c.events.length, 0)
  const outside = c.outside()
  outside.focus()
  c.props.minDate = ''
  await c.settle()
  assert.equal(c.document.activeElement, outside)
  c.unmount()
})

test('focusin uses the actual date target and ignores nested slot controls', () => {
  const c = calendar({ modelValue: '2027-01-15' })
  c.focus('2027-01-18')
  assert.equal(c.activeDate.value, '2027-01-18')
  c.outside().focus()
  c.onDayFocus({ target: c.document.activeElement })
  assert.equal(c.activeDate.value, '2027-01-18')
  c.key('Enter')
  assert.equal(c.events.length, 0)
  c.unmount()
})

test('range mode, compact and layout replacement preserve the owned focus', async () => {
  const c = calendar({ range: true, rangeStart: '2027-01-15', rangeEnd: '2027-01-25', date: '2027-01' })
  c.focus('2027-01-15')
  c.props.minDate = '2027-01-20'
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-01-20'))
  c.props.compact = 2
  c.props.dayExtras = [{ date: '2027-01-20', top: 'extra' }]
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-01-20'))
  const outside = c.outside()
  outside.focus()
  c.props.dayExtras = []
  await c.settle()
  assert.equal(c.document.activeElement, outside)
  c.unmount()
})

test('keyboard movement keeps focus and only confirms its actual target', async () => {
  const c = calendar({ modelValue: '2027-01-31' })
  c.focus('2027-01-31')
  c.key('PageDown')
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-02-28'))
  assert.equal(c.api.getSelectedDate(), '2027-01-31')
  c.key(' ')
  assert.equal(c.api.getSelectedDate(), '2027-02-28')
  c.unmount()
})

test('rapid month changes retain only the latest focus and unmount cancels pending work', async () => {
  const c = calendar({ modelValue: '2027-01-15' })
  c.focus('2027-01-15')
  c.api.nextMonth()
  c.api.nextMonth()
  await c.settle()
  assert.equal(c.document.activeElement, c.day('2027-03-01'))
  assert.equal(c.focused.length, 1)
  c.focused.length = 0
  c.key('ArrowRight')
  c.api.goToMonth(2027, 4)
  c.unmount()
  await c.settle()
  assert.equal(c.focused.length, 0)
})
