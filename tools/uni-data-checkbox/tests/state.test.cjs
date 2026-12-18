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
  p.onOptionKeydown({ key: 'Enter', preventDefault() { prevented++ } }, item(p, 1))
  assert.deepEqual(selected(p), ['a', 'b']); assert.equal(p.events.length, 6); assert.equal(prevented, 1)
  p.onOptionKeydown({ key: 'Enter', preventDefault() { prevented++ } }, item(p, 2))
  assert.equal(p.events.length, 6); assert.equal(prevented, 1)
})

test('Space in label modes is committed by the host once; Enter still selects directly', t => {
  for (const mode of ['default', 'list']) for (const icon of ['left', 'right']) {
    const p = using(t, { mode, icon })
    let prevented = 0
    p.onOptionKeydown({ key: ' ', preventDefault() { prevented++ } }, item(p, 1))
    assert.deepEqual(selected(p), ['a'])
    assert.equal(prevented, 0)
    assert.equal(p.events.length, 0)
    // Label keyup activates its native control, or its click handler for right icons.
    if (icon === 'left') p.change({ detail: { value: ['a', 'b'] } })
    else p.onLabelClick(item(p, 1))
    assert.deepEqual(selected(p), ['a', 'b'])
    assert.deepEqual(p.events.map(e => e[0]), ['update:modelValue', 'change'])
    p.onOptionKeydown({ key: 'Enter', preventDefault() { prevented++ } }, item(p, 1))
    assert.deepEqual(selected(p), ['a'])
    assert.equal(prevented, 1)
  }
})

test('button and tag modes continue selecting on Space without a native label', t => {
  for (const mode of ['button', 'tag']) {
    const p = using(t, { mode })
    let prevented = 0
    p.onOptionKeydown({ key: ' ', preventDefault() { prevented++ } }, item(p, 1))
    assert.deepEqual(selected(p), ['a', 'b'])
    assert.equal(prevented, 1)
    assert.deepEqual(p.events.map(e => e[0]), ['update:modelValue', 'change'])
  }
})

test('initial four-mode classes keep visual roles without a new props watcher', t => {
  for (const mode of ['default', 'list', 'button', 'tag']) {
    const p = using(t, { mode, icon: 'right' })
    assert.match(item(p, 0)._labelClass, new RegExp('label--' + mode + '( |$)'))
    assert.match(item(p, 0)._textClass, new RegExp('text--' + mode + '( |$)'))
    assert.equal(item(p, 0)._labelClass.includes('label--right-icon'), mode === 'default' || mode === 'list')
    assert.deepEqual(selected(p), ['a'])
    assert.deepEqual(p.events, [])
  }
})
test('modifier combinations pass through the option handler unchanged', t => {
  const p = using(t)
  let prevented = 0
  for (const flag of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey']) {
    for (const key of ['Enter', ' ']) p.onOptionKeydown({ key, [flag]: true, preventDefault() { prevented++ } }, item(p, 1))
  }
  assert.deepEqual(selected(p), ['a'])
  assert.deepEqual(p.events, [])
  assert.equal(prevented, 0)
})
