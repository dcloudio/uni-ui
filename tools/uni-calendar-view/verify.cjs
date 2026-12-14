// Run: node tools/uni-calendar-view/verify.cjs [SDK node_modules path]
// Executes actual preprocessed component logic with lightweight Vue/uni mocks.
// This is not a browser or native rendering/performance test.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict')
const sdk = process.argv[2] || process.env.UNI_CALENDAR_TEST_SDK || path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const esbuild = require(path.join(sdk, 'esbuild'))
const file = path.resolve(__dirname, '../../uni_modules/uni-calendar-view/components/uni-calendar-view/uni-calendar-view.uvue')
const source = fs.readFileSync(file, 'utf8').match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42 }
const code = esbuild.transformSync(preprocess(source, context, { type: 'js' }), { loader: 'ts', target: 'es2020' }).code
function instance(input = {}) {
  const events = [], focused = []
  const document = {
    body: { id: '' }, activeElement: null,
    getElementById: id => ({
      id, isConnected: true,
      getAttribute: name => name === 'data-date' && /\d{4}-\d{2}-\d{2}$/.test(id) ? id.slice(-10) : null,
      focus() { focused.push(id); document.activeElement = this },
      blur() { document.activeElement = document.body }
    })
  }
  document.activeElement = document.body
  const env = {
    Date, Math, Map, Set, parseInt, isNaN, console,
    ref: value => ({ value }), computed: getter => ({ get value() { return getter() } }),
    watch() {},
    defineOptions() {}, defineProps: () => input, withDefaults: (p, defaults) => Object.assign({}, defaults, p),
    defineEmits: () => (...args) => events.push(args), defineExpose: value => { env.public = value },
    useSlots: () => ({}), nextTick: cb => cb(), getCurrentInstance: () => null,
    onMounted() {}, onBeforeUnmount() {},
    document,
    uni: { getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }) }
  }
  vm.createContext(env)
  vm.runInContext(code + '\nthis.test = {generateMonthDays, selectDate, activeDate, onDayKeydown, currentMonth, currentYear, swiperItems, swiperCurrent, props, syncActiveDate, onCalendarClick, calendarGridIdPrefix};', env)
  return { ...env.test, api: env.public, events, focused, document }
}
function key(c, name) {
  const target = c.document.getElementById(c.calendarGridIdPrefix + c.swiperCurrent.value + '-' + c.activeDate.value)
  c.document.activeElement = target
  c.onDayKeydown({ key: name, target, preventDefault() {} })
}
const c = instance({ modelValue: '2027-01-15', weekStart: 0 })
for (const [year, month, start] of [[2027, 1, 0], [2026, 3, 1], [2028, 2, 1], [2027, 12, 0]]) {
  c.props.weekStart = start
  const days = c.generateMonthDays(year, month)
  assert.equal(days.length, 42)
  const first = (new Date(year, month - 1, 1).getDay() - start + 7) % 7
  assert.equal(days[first].date, `${year}-${String(month).padStart(2, '0')}-01`)
  assert.equal(days.filter(d => d.day > 0).length, new Date(year, month, 0).getDate())
}
key(c, 'ArrowRight')
assert.equal(c.activeDate.value, '2027-01-16')
assert.equal(c.api.getSelectedDate(), '2027-01-15')
assert.equal(c.events.length, 0)
key(c, 'Enter')
assert.equal(c.api.getSelectedDate(), '2027-01-16')
assert.deepEqual(c.events, [['update:modelValue', '2027-01-16'], ['change', '2027-01-16']])
c.activeDate.value = '2027-01-31'; key(c, 'PageDown')
assert.equal(c.activeDate.value, '2027-02-28')
assert.equal(c.currentMonth.value, 2)
assert.match(c.focused.at(-1), /2027-02-28$/)
c.api.goToMonth(2027, 12); c.activeDate.value = '2027-12-31'; key(c, 'ArrowRight')
assert.equal(c.activeDate.value, '2028-01-01')
assert.equal(c.currentYear.value, 2028)
const disabled = instance({ date: '2027-01', minDate: '2027-02-01' })
assert.equal(disabled.activeDate.value, '')
disabled.selectDate('2027-01-15'); assert.equal(disabled.events.length, 0)
const r = instance({ range: true, date: '2027-01' })
r.selectDate('2027-01-08'); r.selectDate('2027-01-20')
assert.equal(r.api.getRange().start, '2027-01-08'); assert.equal(r.api.getRange().end, '2027-01-20')
assert.equal(r.generateMonthDays(2027, 1).filter(d => d.rangePos === 3).length, 11)
assert.equal(r.events.filter(e => e[0] === 'change').length, 0)
r.selectDate('2027-01-20'); assert.equal(r.api.getRange().end, '')
r.api.setRange('2027-12-29', '2028-01-03'); assert.equal(r.api.getRange().end, '2028-01-03')
r.api.clearRange(); assert.equal(r.api.getRange().start, '')
async function verifyHitGeometry() {
  for (const [year, month, start] of [[2027, 1, 0], [2026, 3, 1], [2028, 2, 1], [2027, 12, 0]]) {
    const c = instance({date: `${year}-${String(month).padStart(2, '0')}`, weekStart: start})
    const days = c.swiperItems.value[1].days
    // Deliberately offset and fractional width; test all 42 delegated cell centers.
    const rect = {left: 17, top: 31, width: 288.5, height: 216}
    for (let index = 0; index < 42; index++) {
      const previous = c.api.getSelectedDate()
      await c.onCalendarClick({currentTarget: {getBoundingClientRectAsync: async () => rect}, clientX: rect.left + (index % 7 + 0.5) * rect.width / 7, clientY: rect.top + (Math.floor(index / 7) + 0.5) * rect.height / 6})
      assert.equal(c.api.getSelectedDate(), days[index].day > 0 ? days[index].date : previous)
    }
  }
  const hidden = instance({date: '2027-01'})
  await hidden.onCalendarClick({currentTarget: {getBoundingClientRectAsync: async () => ({left: 0, top: 0, width: 288, height: 0})}, clientX: 10, clientY: 0})
  assert.equal(hidden.events.length, 0)
  console.log('PASS: synthetic delegated hit geometry for 168 cell centers (not real layout/hit testing)')
}
verifyHitGeometry().catch(error => {console.error(error); process.exitCode = 1})
console.log('PASS: 42 cells, leap/month/year boundaries, keyboard movement/focus and commit, disabled month, range state/events/methods')
