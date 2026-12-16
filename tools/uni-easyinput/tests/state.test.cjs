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
const source = process.env.EASYINPUT_REVIEW_SOURCE || path.resolve(__dirname, '../../../uni_modules/uni-easyinput-x/components/uni-easyinput/uni-easyinput.uvue')
const script = fs.readFileSync(source, 'utf8').split('<script setup lang="ts">')[1].split('</script>')[0]
const context = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
// The Props import is compile-time only; keep the actual component handlers/watchers.
const compiled = stripTypeScriptTypes(preprocess(script, context, { type: 'js' }).replace(/^\s*import \{ UniEasyinputProps \} from '\.\/types\.uts'\s*$/m, ''))

function mount(overrides = {}) {
  const props = reactive({ ...overrides })
  const events = []
  const scope = effectScope()
  const bindings = {
    ref, computed, watch, nextTick,
    defineProps: () => props,
    defineOptions: () => {}, defineSlots: () => {}, defineExpose: () => {},
    defineEmits: () => (...args) => events.push(args)
  }
  const instance = scope.run(() => new Function(...Object.keys(bindings), compiled + '\nreturn { currentValue, inputFocus, passwordVisible, showEyeIcon, showClearIcon, inputType, textareaConfirmType, onInput, onFocus, onBlur, onConfirm, onClear, onEyes, onEyeKeydown, onClearKeydown, onKeyboardHeightChange, focusInput, blurInput }')(...Object.values(bindings)))
  return { ...instance, props, events, dispose: () => scope.stop() }
}

test('normalizes zero/null and preserves explicit model precedence', () => {
  for (const [props, expected] of [[{}, ''], [{ value: 7 }, '7'], [{ modelValue: 0 }, '0'], [{ value: 'legacy', modelValue: null }, ''], [{ value: 'legacy', modelValue: 'model' }, 'model']]) {
    const instance = mount(props)
    assert.equal(instance.currentValue.value, expected)
    instance.dispose()
  }
})

test('SDK Vue prop watcher synchronizes values without input events', async () => {
  const instance = mount({ modelValue: 'first' })
  instance.props.modelValue = 0
  await nextTick()
  assert.equal(instance.currentValue.value, '0')
  instance.props.modelValue = null
  await nextTick()
  assert.equal(instance.currentValue.value, '')
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('input keeps whitespace and emits one string update/input pair', () => {
  const instance = mount()
  assert.equal(instance.onInput({ detail: { value: '  内容  ' } }), '  内容  ')
  assert.deepEqual(instance.events, [['update:modelValue', '  内容  '], ['input', '  内容  ']])
  instance.dispose()
})

test('confirm then blur preserves parameters and deduplicates change', () => {
  const instance = mount({ modelValue: 'old' })
  const focus = { detail: { value: 'old' } }
  const blur = { detail: { value: 'new' } }
  instance.onFocus(focus)
  instance.onConfirm({ detail: { value: 'new' } })
  instance.onBlur(blur)
  assert.deepEqual(instance.events, [['focus', focus], ['update:modelValue', 'new'], ['input', 'new'], ['confirm', 'new'], ['change', 'new'], ['blur', blur]])
  assert.equal(instance.events.at(-1)[1], blur)
  instance.dispose()
})

test('focused clear survives a later native blur carrying the old value', () => {
  const instance = mount({ modelValue: 'old', clearable: true })
  instance.onFocus({ detail: { value: 'old' } })
  instance.events.length = 0
  instance.onClear()
  const blur = { detail: { value: 'old' } }
  instance.onBlur(blur)
  assert.equal(instance.currentValue.value, '')
  assert.equal(blur.detail.value, '')
  assert.deepEqual(instance.events, [['update:modelValue', ''], ['input', ''], ['clear'], ['blur', blur]])
  instance.dispose()
})

test('unfocused clear requests focus through real nextTick', async () => {
  const instance = mount({ modelValue: 'text', clearable: true })
  instance.onClear()
  assert.equal(instance.inputFocus.value, false)
  await nextTick()
  assert.equal(instance.inputFocus.value, true)
  assert.deepEqual(instance.events, [['update:modelValue', ''], ['input', ''], ['clear']])
  instance.dispose()
})

test('disabled blocks input, confirm, clear, eyes and public focus', async () => {
  const instance = mount({ disabled: true, modelValue: 'text', type: 'password', passwordIcon: true, clearable: true })
  instance.onInput({ detail: { value: 'edited' } })
  instance.onConfirm({ detail: { value: 'edited' } })
  instance.onClear()
  instance.onEyes()
  instance.focusInput()
  await nextTick()
  assert.equal(instance.currentValue.value, 'text')
  assert.equal(instance.inputFocus.value, false)
  assert.equal(instance.showEyeIcon.value, false)
  assert.equal(instance.showClearIcon.value, false)
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('hiding a visible password action resets eyes exactly once', async () => {
  const instance = mount({ modelValue: 'secret', type: 'password', passwordIcon: true })
  instance.onEyes()
  instance.props.disabled = true
  await nextTick()
  assert.equal(instance.passwordVisible.value, false)
  assert.deepEqual(instance.events, [['eyes', true], ['eyes', false]])
  instance.dispose()
})

test('dynamic type and flags preserve textarea and action semantics', async () => {
  const instance = mount({ modelValue: 'text', clearable: true })
  assert.equal(instance.showClearIcon.value, true)
  instance.props.type = 'textarea'
  await nextTick()
  assert.equal(instance.showClearIcon.value, false)
  assert.equal(instance.textareaConfirmType.value, 'return')
  instance.props.confirmType = 'send'
  instance.props.type = 'password'
  instance.props.passwordIcon = true
  await nextTick()
  assert.equal(instance.showEyeIcon.value, true)
  assert.equal(instance.inputType.value, 'text')
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('keyboard actions prevent default and do not emit duplicate clear/eyes', async () => {
  const instance = mount({ modelValue: 'secret', type: 'password', passwordIcon: true, clearable: true })
  let prevented = 0
  instance.onEyeKeydown({ key: 'Enter', preventDefault() { prevented++ } })
  instance.onEyeKeydown({ key: 'ArrowRight', preventDefault() { prevented++ } })
  instance.onClearKeydown({ key: ' ', preventDefault() { prevented++ } })
  await nextTick()
  assert.equal(prevented, 2)
  assert.deepEqual(instance.events, [['eyes', true], ['update:modelValue', ''], ['input', ''], ['clear'], ['eyes', false]])
  instance.dispose()
})

test('focus prop and public methods keep the existing scheduling', async () => {
  const instance = mount()
  instance.props.focus = true
  await nextTick()
  assert.equal(instance.inputFocus.value, true)
  instance.blurInput()
  assert.equal(instance.inputFocus.value, false)
  instance.focusInput()
  await nextTick()
  assert.equal(instance.inputFocus.value, true)
  assert.deepEqual(instance.events, [])
  instance.dispose()
})

test('keyboard height event is forwarded without replacing the native payload', () => {
  const instance = mount()
  const event = { detail: { height: 240, duration: 250 } }
  instance.onKeyboardHeightChange(event)
  assert.equal(instance.events[0][0], 'keyboardheightchange')
  assert.equal(instance.events[0][1], event)
  instance.dispose()
})

// Explicit user requirement; no new keyboard action is introduced.
test('modifier combinations do not clear, toggle password or prevent default', async () => {
  const instance = mount({ modelValue: 'secret', type: 'password', passwordIcon: true, clearable: true })
  let prevented = 0
  for (const flag of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey']) {
    for (const key of ['Enter', ' ']) {
      instance.onEyeKeydown({ key, [flag]: true, preventDefault() { prevented++ } })
      instance.onClearKeydown({ key, [flag]: true, preventDefault() { prevented++ } })
    }
  }
  await nextTick()
  assert.equal(instance.currentValue.value, 'secret')
  assert.equal(instance.passwordVisible.value, false)
  assert.deepEqual(instance.events, [])
  assert.equal(prevented, 0)
  instance.dispose()
})
