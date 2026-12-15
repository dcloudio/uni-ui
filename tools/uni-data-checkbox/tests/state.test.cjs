const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const file = process.env.DATA_CHECKBOX_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-data-checkbox-x/components/uni-data-checkbox/uni-data-checkbox.uvue')
const source = fs.readFileSync(file, 'utf8')
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
let code = preprocess(source, context, { type: 'js' }).match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
code = code.replace(/const emit = defineEmits<\{[\s\S]*?\}>\(\)/, 'const emit = recordEmit')
const setup = new Function('defineOptions', 'defineProps', 'defineExpose', 'uniCloud', 'uni', 'recordEmit', 'ref', 'reactive', 'computed', 'watch', stripTypeScriptTypes(code, { mode: 'strip' }) + '\nreturn {props,dataList,range,optionClick,onLabelClick,onOptionKeydown,change,currentValue,groupClass}')
const data = () => [{ text: '甲', value: 'a' }, { text: '乙', value: 'b' }, { text: '源禁用', value: 'c', disabled: true }]
function fixture(overrides = {}, cloud = {}) {
  const events = [], scope = vue.effectScope()
  let exposed
  const p = scope.run(() => setup(() => {}, defs => vue.reactive({ ...Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, typeof v.default === 'function' ? v.default() : v.default])), localdata: data(), multiple: true, modelValue: ['a'], min: 0, max: 3, ...overrides }), value => { exposed = value }, cloud, { getAppBaseInfo: () => ({ appLanguage: 'en' }) }, (...args) => events.push(args), vue.ref, vue.reactive, vue.computed, vue.watch))
  return { ...p, events, exposed, stop: () => scope.stop() }
}
const selected = p => p.dataList.value.filter(x => x.selected).map(x => x._v)
const item = (p, i) => p.dataList.value[i]
function using(t, ...args) { const p = fixture(...args); t.after(p.stop); return p }

test('B07 mode changes replace stale item classes without changing selection or emitting', async t => {
  const p = using(t)
  for (const mode of ['list', 'button', 'tag', 'default']) {
    p.props.mode = mode
    await vue.nextTick()
    assert.match(item(p, 0)._labelClass, new RegExp('label--' + mode + '( |$)'))
    assert.match(item(p, 0)._textClass, new RegExp('text--' + mode + '( |$)'))
    assert.deepEqual(selected(p), ['a'])
  }
  assert.equal(p.events.length, 0)
})
test('B07 icon left/right updates the layout class and respects unsupported button/tag modes', async t => {
  const p = using(t)
  p.props.icon = 'right'; await vue.nextTick()
  assert.match(item(p, 0)._labelClass, /label--right-icon/)
  p.props.icon = 'left'; await vue.nextTick()
  assert.doesNotMatch(item(p, 0)._labelClass, /label--right-icon/)
  p.props.icon = 'right'; p.props.mode = 'button'; await vue.nextTick()
  assert.doesNotMatch(item(p, 0)._labelClass, /label--right-icon/)
  assert.equal(p.events.length, 0)
})
test('B07 disabled updates all classes, blocks operation, retains selected values, then restores', async t => {
  const p = using(t, { modelValue: ['a', 'c'] })
  p.props.disabled = true; await vue.nextTick()
  for (const x of p.dataList.value) {
    assert.match(x._labelClass, /label--disabled/)
    assert.match(x._textClass, /text--disabled/)
    p.optionClick(x)
  }
  assert.deepEqual(selected(p), ['a', 'c']); assert.equal(p.events.length, 0)
  p.props.disabled = false; await vue.nextTick()
  assert.doesNotMatch(item(p, 0)._labelClass, /label--disabled/)
  assert.match(item(p, 2)._labelClass, /label--disabled/)
})
test('B07 raising min blocks cancellation without clipping or emitting the existing value', async t => {
  const p = using(t)
  p.props.min = 1; await vue.nextTick()
  assert.equal(item(p, 0).disabled, true)
  p.optionClick(item(p, 0))
  assert.deepEqual(selected(p), ['a']); assert.equal(p.events.length, 0)
})
test('B07 lowering max blocks additions without clipping or emitting', async t => {
  const p = using(t)
  p.props.max = 1; await vue.nextTick()
  assert.equal(item(p, 1).disabled, true)
  p.optionClick(item(p, 1))
  assert.deepEqual(selected(p), ['a']); assert.equal(p.events.length, 0)
})
test('B07 lowering min unlocks selected options', async t => {
  const p = using(t, { min: 1 })
  assert.equal(item(p, 0).disabled, true)
  p.props.min = 0; await vue.nextTick()
  assert.equal(item(p, 0).disabled, false)
  p.optionClick(item(p, 0))
  assert.deepEqual(selected(p), []); assert.equal(p.events.length, 2)
})
test('B07 raising max unlocks only derived disabled options and retains source disabled', async t => {
  const p = using(t, { max: 1 })
  assert.equal(item(p, 1).disabled, true)
  p.props.max = 3; await vue.nextTick()
  assert.equal(item(p, 1).disabled, false); assert.equal(item(p, 2).disabled, true)
  p.optionClick(item(p, 1))
  assert.deepEqual(selected(p), ['a', 'b'])
})
for (const [prop, value] of [['mode', 'tag'], ['icon', 'right'], ['disabled', true], ['min', 1], ['max', 1]]) {
  test(`source.selected survives ${prop} while the external model remains empty`, async t => {
    const p = using(t, { modelValue: [], localdata: [{ text: '甲', value: 'a', selected: true }, { text: '乙', value: 'b' }] })
    const list = p.dataList.value
    p.props[prop] = value; await vue.nextTick()
    assert.deepEqual(selected(p), ['a']); assert.deepEqual(p.currentValue.value, []); assert.equal(p.events.length, 0)
    assert.equal(p.dataList.value, list, 'pure display/constraint changes should retain normalized items')
  })
  test(`internal choice survives ${prop} without parent model feedback`, async t => {
    const p = using(t, { modelValue: [] })
    p.optionClick(item(p, 1))
    const count = p.events.length, list = p.dataList.value
    assert.deepEqual(selected(p), ['b'])
    p.props[prop] = value; await vue.nextTick()
    assert.deepEqual(selected(p), ['b']); assert.deepEqual(p.currentValue.value, [])
    assert.equal(p.events.length, count); assert.equal(p.dataList.value, list)
  })
}
test('batched config and external model updates derive constraints from the final model', async t => {
  const p = using(t)
  p.props.mode = 'list'; p.props.min = 1; p.props.max = 1; p.props.modelValue = ['b']
  await vue.nextTick()
  assert.deepEqual(selected(p), ['b']); assert.equal(item(p, 1).disabled, true); assert.equal(item(p, 0).disabled, true)
  assert.match(item(p, 1)._labelClass, /label--list/); assert.equal(p.events.length, 0)
})
test('initial over-limit values survive a stricter limit; cancellation remains available', async t => {
  const p = using(t, { modelValue: ['a', 'b'] })
  p.props.max = 1; await vue.nextTick()
  assert.deepEqual(selected(p), ['a', 'b']); assert.equal(p.events.length, 0)
  p.optionClick(item(p, 1)); assert.deepEqual(selected(p), ['a'])
})
test('single selection ignores min/max; valid mode-type switches follow external values', async t => {
  const p = using(t, { multiple: false, modelValue: 'b', min: 3, max: 0 })
  assert.deepEqual(selected(p), ['b']); assert.equal(item(p, 0).disabled, false)
  p.props.multiple = true; p.props.modelValue = ['a']; p.props.min = 0; p.props.max = 2
  await vue.nextTick(); assert.deepEqual(selected(p), ['a'])
  p.props.multiple = false; p.props.modelValue = 'b'
  await vue.nextTick(); assert.deepEqual(selected(p), ['b']); assert.equal(p.events.length, 0)
})
test('data arriving after the model and numeric zero retain their type', async t => {
  const raw = [{ text: '零', value: 0 }, { text: '一', value: 1 }]
  const p = using(t, { multiple: false, localdata: [], modelValue: 0 })
  p.props.localdata = raw; await vue.nextTick()
  assert.deepEqual(selected(p), ['0'])
  p.optionClick(item(p, 1))
  assert.equal(p.events[0][1], 1); assert.equal(p.events[1][1].detail.data, p.props.localdata[1])
})
test('external [] clears source defaults without reapplying them on a display change', async t => {
  const p = using(t, { modelValue: [], localdata: [{ text: '甲', value: 'a', selected: true }] })
  assert.deepEqual(selected(p), ['a'])
  p.props.modelValue = []; await vue.nextTick(); p.props.mode = 'tag'; await vue.nextTick()
  assert.deepEqual(selected(p), []); assert.equal(p.events.length, 0)
})
test('deep localdata and map updates rebuild text and source disabled without mutating raw data', async t => {
  const p = using(t, { localdata: [{ name: '原文', code: 0, label: '新文', id: 'new', disable: true }], map: { text: 'name', value: 'code' }, modelValue: [0] })
  p.props.localdata[0].disable = false; p.props.localdata[0].name = '更新'
  await vue.nextTick(); assert.equal(item(p, 0)._text, '更新'); assert.equal(item(p, 0).disabled, false)
  p.props.map.text = 'label'; p.props.map.value = 'id'; p.props.modelValue = ['new']
  await vue.nextTick(); assert.equal(item(p, 0)._text, '新文'); assert.deepEqual(selected(p), ['new'])
  assert.deepEqual(Object.keys(p.props.localdata[0]).sort(), ['name', 'code', 'label', 'id', 'disable'].sort())
})
test('compat value has existing precedence and only update:modelValue/change are emitted', t => {
  const p = using(t, { multiple: false, value: 'b', modelValue: 'a' })
  assert.deepEqual(selected(p), ['b'])
  p.optionClick(item(p, 0))
  assert.deepEqual(p.events.map(e => e[0]), ['update:modelValue', 'change'])
  assert.equal(p.events[0][1], 'a'); assert.equal(p.props.value, 'b')
})
test('multi change retains original numeric values, source order and raw detail objects', t => {
  const p = using(t, { localdata: [{ text: '零', value: 0 }, { text: '一', value: 1 }], modelValue: [1] })
  p.optionClick(item(p, 0))
  assert.deepEqual(p.events[0], ['update:modelValue', [0, 1]])
  assert.deepEqual(p.events[1][1].detail.data, p.props.localdata)
  assert.equal(p.events.length, 2)
})
test('keyboard, label-right and native group change retain their separate event routes', async t => {
  const p = using(t)
  p.onLabelClick(item(p, 1)); assert.equal(p.events.length, 0)
  p.change({ detail: { value: ['a', 'b'] } }); assert.equal(p.events.length, 2)
  p.props.icon = 'right'; await vue.nextTick()
  p.onLabelClick(item(p, 1)); assert.deepEqual(selected(p), ['a']); assert.equal(p.events.length, 4)
  let prevented = 0
  p.onOptionKeydown({ key: ' ', preventDefault() { prevented++ } }, item(p, 1))
  assert.deepEqual(selected(p), ['a', 'b']); assert.equal(p.events.length, 6); assert.equal(prevented, 1)
  p.onOptionKeydown({ key: 'Enter', preventDefault() { prevented++ } }, item(p, 2))
  assert.equal(p.events.length, 6); assert.equal(prevented, 1)
})
test('display and constraint updates do not query cloud again or alter public method delegation', async t => {
  const calls = []
  const datacom = vue.reactive({ loading: false, errorMessage: '', resData: [], easyGet: () => calls.push('load'), refresh: () => calls.push('refresh'), reset: () => calls.push('clear') })
  const p = using(t, { localdata: [], collection: 'test' }, { useDatacom: () => datacom })
  assert.deepEqual(calls, ['load'])
  datacom.resData = data(); await vue.nextTick()
  p.props.mode = 'tag'; p.props.icon = 'right'; p.props.min = 1; p.props.max = 2; p.props.disabled = true
  await vue.nextTick(); assert.deepEqual(calls, ['load'])
  p.exposed.loadData(); p.exposed.refresh(); p.exposed.clear()
  assert.deepEqual(calls, ['load', 'load', 'refresh', 'clear'])
})

test('native control keydown bubbles past the label without a second manual selection', t => {
  const p = using(t)
  const native = {}, label = {}
  let prevented = 0
  p.onOptionKeydown({ key: ' ', target: native, currentTarget: label, preventDefault() { prevented++ } }, item(p, 1))
  assert.equal(prevented, 0); assert.equal(p.events.length, 0)
  // The native group change is the only selection route for its own keyboard action.
  p.change({ detail: { value: ['a', 'b'] } })
  assert.equal(p.events.length, 2); assert.deepEqual(selected(p), ['a', 'b'])
  p.onOptionKeydown({ key: 'Enter', target: native, currentTarget: label, preventDefault() { prevented++ } }, item(p, 1))
  assert.equal(prevented, 1); assert.equal(p.events.length, 4); assert.deepEqual(selected(p), ['a'])
})
