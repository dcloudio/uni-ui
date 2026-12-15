const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const test = require('node:test')
const assert = require('node:assert/strict')

const plugins = process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins'
const sdk = path.join(plugins, 'uniapp-cli-vite/node_modules')
const { ref, reactive, computed, watch, nextTick, effectScope } = require(require.resolve('vue', { paths: [sdk] }))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const source = process.env.NUMBER_BOX_REVIEW_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-number-box-x/components/uni-number-box/uni-number-box.uvue')
const script = fs.readFileSync(source, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
const compiled = stripTypeScriptTypes(preprocess(script, context, { type: 'js' }))

// Actual component setup and SDK Vue scheduling. CSS/host geometry is verified separately in Web.
function mount(overrides = {}) {
  const props = reactive({ ...overrides })
  const events = []
  const scope = effectScope()
  const bindings = {
    ref, computed, watch,
    defineProps: () => props,
    withDefaults: (value, defaults) => Object.assign(value, { ...defaults, ...value }),
    defineOptions: () => {},
    defineEmits: () => (...args) => events.push(args)
  }
  const instance = scope.run(() => new Function(...Object.keys(bindings), compiled + '\nreturn { inputValue, minusDisabled, plusDisabled, onMinus, onPlus, onBlur, onFocus, onInput: typeof onInput === "function" ? onInput : () => {}, onMinusKeydown, onPlusKeydown }')(...Object.values(bindings)))
  return { ...instance, props, events, dispose: () => scope.stop() }
}

test('keeps legacy initial value and model value precedence', () => {
  for (const [props, expected] of [[{}, '1'], [{ value: 7 }, '7'], [{ value: 7, modelValue: 2 }, '2'], [{ value: 7, modelValue: 1 }, '7'], [{ modelValue: 0 }, '0']]) {
    const instance = mount(props)
    assert.equal(instance.inputValue.value, expected)
    instance.dispose()
  }
})

test('real prop watcher updates visible value without emitting', async () => {
  const instance = mount({ step: 0.01 })
  instance.props.modelValue = 0.34
  await nextTick()
  assert.equal(instance.inputValue.value, '0.34')
  instance.props.modelValue = 0
  await nextTick()
  assert.equal(instance.inputValue.value, '0.00')
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('decimal steps keep number payload and one update/change pair', () => {
  const instance = mount({ modelValue: 0.2, step: 0.1 })
  instance.onPlus()
  assert.equal(instance.inputValue.value, '0.3')
  assert.deepEqual(instance.events, [['update:modelValue', 0.3], ['change', 0.3]])
  instance.onMinus()
  assert.equal(instance.inputValue.value, '0.2')
  assert.deepEqual(instance.events.slice(2), [['update:modelValue', 0.2], ['change', 0.2]])
  instance.dispose()
})

test('boundary and oversized steps are rejected without submission', () => {
  const instance = mount({ modelValue: 10, min: 0, max: 10, step: 3 })
  assert.equal(instance.plusDisabled.value, true)
  instance.onPlus()
  instance.inputValue.value = '0'
  assert.equal(instance.minusDisabled.value, true)
  instance.onMinus()
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('disabled blocks both click and keyboard submission', () => {
  const instance = mount({ disabled: true })
  instance.onPlus()
  instance.onMinus()
  instance.onPlusKeydown({ key: 'Enter', preventDefault() {} })
  instance.onMinusKeydown({ key: ' ', preventDefault() {} })
  assert.equal(instance.inputValue.value, '1')
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('Enter/Space each submit once and prevent default; other keys do nothing', () => {
  const instance = mount()
  let prevented = 0
  instance.onPlusKeydown({ key: 'Enter', preventDefault() { prevented++ } })
  instance.onMinusKeydown({ key: ' ', preventDefault() { prevented++ } })
  instance.onPlusKeydown({ key: 'ArrowRight', preventDefault() { prevented++ } })
  assert.equal(prevented, 2)
  assert.deepEqual(instance.events, [['update:modelValue', 2], ['change', 2], ['update:modelValue', 1], ['change', 1]])
  instance.dispose()
})

test('focus/blur retain native event references and clipping order', () => {
  const instance = mount({ max: 10 })
  const focus = { detail: { value: '1' } }
  const blur = { detail: { value: '25' } }
  instance.onFocus(focus)
  instance.onBlur(blur)
  assert.equal(instance.inputValue.value, '10')
  assert.deepEqual(instance.events, [['focus', focus], ['blur', blur], ['update:modelValue', 10], ['change', 10]])
  assert.equal(instance.events[1][1], blur)
  instance.dispose()
})

test('invalid blur keeps legacy value fallback and does not submit', () => {
  const instance = mount({ value: 7, modelValue: 2 })
  const blur = { detail: { value: '' } }
  instance.onBlur(blur)
  assert.equal(instance.inputValue.value, '7')
  assert.deepEqual(instance.events, [['blur', blur]])
  instance.dispose()
})

test('valid unchanged blur keeps existing change semantics', () => {
  const instance = mount()
  const blur = { detail: { value: '1' } }
  instance.onBlur(blur)
  assert.deepEqual(instance.events, [['blur', blur], ['update:modelValue', 1], ['change', 1]])
  instance.dispose()
})

test('dynamic min/max and disabled update computed availability without submission', async () => {
  const instance = mount({ modelValue: 5 })
  instance.props.max = 5
  instance.props.min = 5
  await nextTick()
  assert.equal(instance.plusDisabled.value, true)
  assert.equal(instance.minusDisabled.value, true)
  instance.props.min = 0
  instance.props.max = 10
  await nextTick()
  assert.equal(instance.plusDisabled.value, false)
  assert.equal(instance.minusDisabled.value, false)
  instance.props.disabled = true
  await nextTick()
  assert.equal(instance.plusDisabled.value, true)
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('focused pointer step survives blur carrying the pre-step input value', () => {
  for (const [handler, expected] of [['onPlus', 8], ['onMinus', 6]]) {
    const instance = mount()
    const focus = { detail: { value: '1' } }
    const blur = { detail: { value: '7' } }
    instance.onFocus(focus)
    instance.inputValue.value = '7'
    instance[handler]()
    instance.onBlur(blur)
    assert.equal(instance.inputValue.value, String(expected))
    assert.deepEqual(instance.events, [['focus', focus], ['update:modelValue', expected], ['change', expected], ['blur', blur]])
    assert.equal(instance.events.at(-1)[1], blur)
    instance.dispose()
  }
})

test('step blur protection consumes once and later focus/input still clips normally', () => {
  const instance = mount({ max: 10 })
  instance.onFocus({ detail: { value: '1' } })
  instance.inputValue.value = '7'
  instance.onPlus()
  instance.onBlur({ detail: { value: '7' } })
  instance.events.length = 0
  instance.onFocus({ detail: { value: '8' } })
  instance.inputValue.value = '25'
  instance.onInput()
  const blur = { detail: { value: '25' } }
  instance.onBlur(blur)
  assert.equal(instance.inputValue.value, '10')
  assert.deepEqual(instance.events.slice(1), [['blur', blur], ['update:modelValue', 10], ['change', 10]])
  instance.dispose()
})

test('editing after a focused step cancels only its stale blur protection', () => {
  const instance = mount()
  instance.onFocus({ detail: { value: '1' } })
  instance.inputValue.value = '7'
  instance.onPlus()
  instance.inputValue.value = '7'
  instance.onInput()
  instance.events.length = 0
  const blur = { detail: { value: '7' } }
  instance.onBlur(blur)
  assert.equal(instance.inputValue.value, '7')
  assert.deepEqual(instance.events, [['blur', blur], ['update:modelValue', 7], ['change', 7]])
  instance.dispose()
})

test('parent acknowledgement or external rewrite survives the old blur', async () => {
  const instance = mount()
  instance.onFocus({ detail: { value: '1' } })
  instance.inputValue.value = '7'
  instance.onPlus()
  instance.props.modelValue = 8
  await nextTick()
  instance.props.modelValue = 9
  await nextTick()
  const blur = { detail: { value: '7' } }
  instance.onBlur(blur)
  assert.equal(instance.inputValue.value, '9')
  assert.deepEqual(instance.events.filter(([name]) => name === 'update:modelValue'), [['update:modelValue', 8]])
  assert.equal(instance.events.at(-1)[1], blur)
  instance.dispose()
})

test('multiple accepted steps share the original pending blur; rejected step does not guard', () => {
  const instance = mount({ max: 10 })
  instance.onFocus({ detail: { value: '1' } })
  instance.inputValue.value = '7'
  instance.onPlus()
  instance.onPlus()
  instance.onBlur({ detail: { value: '7' } })
  assert.equal(instance.inputValue.value, '9')
  assert.deepEqual(instance.events.filter(([name]) => name === 'change'), [['change', 8], ['change', 9]])
  instance.onFocus({ detail: { value: '9' } })
  instance.inputValue.value = '25'
  instance.onPlus()
  instance.onBlur({ detail: { value: '25' } })
  assert.equal(instance.inputValue.value, '10')
  instance.dispose()
})
