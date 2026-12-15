// Actual SFC setup functions and SDK Vue renderer/scheduling. No DOM geometry is
// inferred here; real Web screenshots/measurements cover the CSS layout.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const root = process.env.UNI_FORMS_TEST_ROOT || path.resolve(__dirname, '../../../uni_modules/uni-forms-x')
require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/hbx/alias')).initWebVaporAliases()
const vue = require(path.join(sdk, 'vue'))
const sfc = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/dom2/web/@vue/compiler-sfc'))
const esbuild = require(path.join(sdk, 'esbuild'))
const cache = new Map()
function load(file) {
  if (!path.extname(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.js'
  if (cache.has(file)) return cache.get(file).exports
  let source = fs.readFileSync(file, 'utf8')
  if (file.endsWith('.uvue')) {
    const parsed = sfc.parse(source, { filename: file })
    assert.deepEqual(parsed.errors, [])
    source = sfc.compileScript(parsed.descriptor, { id: 'forms-regression', fs: { fileExists: fs.existsSync, readFile: f => fs.readFileSync(f, 'utf8') } }).content
  }
  const code = esbuild.transformSync(source, { loader: file.endsWith('.js') ? 'js' : 'ts', format: 'cjs', target: 'es2022' }).code
  const module = { exports: {} }; cache.set(file, module)
  const env = { ...vue, module, exports: module.exports, console, setTimeout, clearTimeout,
    uni: { getLocale: () => 'zh-Hans', getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }), showToast() {}, showModal() {} },
    require: id => id === 'vue' ? vue : id.startsWith('.') ? load(path.resolve(path.dirname(file), id)) : require(id)
  }
  vm.runInNewContext(code, env, { filename: file })
  return module.exports
}
const OriginalForm = load(path.join(root, 'components/uni-forms/uni-forms.uvue')).default
const OriginalItem = load(path.join(root, 'components/uni-forms-item/uni-forms-item.uvue')).default
const renderer = vue.createRenderer({
  createElement: tag => ({ tag, children: [] }), createText: text => ({ text }), createComment: text => ({ text }),
  insert(node, parent) { node.parent = parent; parent.children.push(node) },
  remove(node) { if (node.parent) node.parent.children = node.parent.children.filter(n => n !== node) },
  setElementText(node, text) { node.text = text }, setText(node, text) { node.text = text },
  parentNode: node => node.parent, nextSibling: () => null, patchProp() {}
})
function mounted(formInput = {}, itemInput = {}, modelInput = { name: '' }) {
  const model = vue.ref(modelInput), formProps = vue.reactive(formInput), itemProps = vue.reactive(itemInput)
  const state = {}, events = [], warnings = []
  function capture(original, key) {
    return { ...original,
      setup(props, context) { state[key] = vue.getCurrentInstance(); return original.setup(props, context) },
      render() { return vue.h('view', null, state[key].slots.default?.()) }
    }
  }
  const Form = capture(OriginalForm, 'form'), Item = capture(OriginalItem, 'item')
  const app = renderer.createApp({ setup() { return () => vue.h(Form, {
    ...formProps, modelValue: model.value, 'onUpdate:modelValue': value => { events.push(['model', value]); model.value = value },
    onValidate: issue => events.push(['validate', issue]), onSubmit: value => events.push(['submit', value])
  }, { default: () => vue.h(Item, { name: 'name', label: '姓名', ...itemProps }, { default: () => vue.h('input') }) }) } })
  app.config.warnHandler = message => warnings.push(message)
  app.mount({ children: [] })
  return { model, formProps, itemProps, events,
    get form() { return state.form.exposed }, get item() { return state.item.exposed },
    get layout() { return state.item.setupState },
    async flush() { await vue.nextTick(); await vue.nextTick() }, unmount() { app.unmount(); assert.deepEqual(warnings, []) }
  }
}
for (const [name, formWidth, itemWidth, expected] of [
  ['numeric zero with no inherited width', '', 0, '0px'],
  ['numeric zero overrides parent 80', 80, 0, '0px'],
  ['numeric parent zero is inherited', 0, '', '0px'],
  ['string zero remains explicit', 80, '0', '0px'],
  ['numeric explicit width', '', 120, '120px'],
  ['percentage width remains CSS', 80, '25%', '25%'],
  ['auto remains independent', 80, 'auto', 'auto'],
  ['empty width remains natural', '', '', '']
]) test(name, () => {
  const c = mounted({ labelWidth: formWidth }, { labelWidth: itemWidth })
  try { assert.equal(c.layout.labelWidthValue, expected) } finally { c.unmount() }
})
test('dynamic width, position and alignment preserve explicit precedence', async () => {
  const c = mounted({ labelWidth: 80, labelPosition: 'left', labelAlign: 'right' })
  try {
    c.itemProps.labelWidth = 0; c.itemProps.labelPosition = 'top'; c.itemProps.labelAlign = 'center'; await c.flush()
    assert.equal(c.layout.labelWidthValue, '0px'); assert.equal(c.layout.isTop, true); assert.equal(c.layout.horizontalAlign, 'center')
    c.itemProps.labelWidth = ''; c.itemProps.labelPosition = ''; c.itemProps.labelAlign = ''; c.formProps.labelWidth = 0; await c.flush()
    assert.equal(c.layout.labelWidthValue, '0px'); assert.equal(c.layout.isTop, false); assert.equal(c.layout.horizontalAlign, 'right')
    assert.equal(c.events.length, 0)
  } finally { c.unmount() }
})
test('real registration, validation, clear and reset retain model and event behavior', async () => {
  const c = mounted({ errShowType: 'undertext', rules: { name: { rules: [{ required: true, errorMessage: '请输入姓名' }] } } })
  try {
    await assert.rejects(c.form.validate(), errors => errors[0].errorMessage === '请输入姓名')
    await c.flush(); assert.equal(c.layout.message, '请输入姓名')
    assert.equal(c.events.filter(e => e[0] === 'validate').length, 1)
    c.itemProps.labelPosition = 'top'; c.itemProps.labelWidth = 0; await c.flush()
    assert.equal(c.layout.message, '请输入姓名'); assert.equal(c.events.length, 1)
    c.form.clearValidate(); await c.flush(); assert.equal(c.layout.message, '')
    c.form.setValue('name', '已填写'); await c.flush(); assert.equal(c.model.value.name, '已填写')
    const result = await c.form.validate(); assert.equal(result.name, '已填写')
    c.form.resetFields(); await c.flush(); assert.equal(c.model.value.name, '')
    assert.equal(c.layout.message, '')
  } finally { c.unmount() }
})
test('explicit errorMessage false hides text while validation still rejects', async () => {
  const c = mounted({ errShowType: 'undertext', rules: { name: { rules: [{ required: true, errorMessage: 'required' }] } } }, { errorMessage: false })
  try {
    await assert.rejects(c.form.validate()); await c.flush(); assert.equal(c.layout.message, '')
    c.itemProps.errorMessage = '业务错误'; await c.flush(); assert.equal(c.layout.message, '业务错误')
  } finally { c.unmount() }
})
test('layout changes do not cancel pending schema validation or change field registration', async () => {
  let resolve, calls = 0
  const schema = { '~standard': { version: 1, vendor: 'regression', validate: value => {
    calls++; return new Promise(done => { resolve = () => done({ issues: [{ message: '异步错误', path: ['name'] }] }) })
  } } }
  const c = mounted({ errShowType: 'undertext', schema })
  try {
    const pending = c.form.validate(); await c.flush(); assert.equal(calls, 1)
    c.itemProps.label = '更长标签'; c.itemProps.labelPosition = 'top'; c.itemProps.labelWidth = 0; await c.flush()
    assert.equal(calls, 1); resolve(); await assert.rejects(pending, errors => errors[0].errorMessage === '异步错误')
    await c.flush(); assert.equal(c.layout.message, '异步错误'); assert.equal(c.events.filter(e => e[0] === 'validate').length, 1)
  } finally { c.unmount() }
})
