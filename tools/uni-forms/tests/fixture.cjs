// Actual SFC setup, registration and SDK Vue scheduling. This renderer does not
// render component templates or claim DOM geometry; Web evidence covers those.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const assert = require('node:assert/strict')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/hbx/alias')).initWebVaporAliases()
const vue = require(path.join(sdk, 'vue'))
const sfc = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/dom2/web/@vue/compiler-sfc'))
const esbuild = require(path.join(sdk, 'esbuild'))

function createFormsFixture(language = 'en') {
  const root = process.env.UNI_FORMS_TEST_ROOT || path.resolve(__dirname, '../../../uni_modules/uni-forms-x')
  const cache = new Map(), popups = []
  const uni = { getAppBaseInfo: () => ({ appLanguage: language }), showToast: value => popups.push(['toast', value]), showModal: value => popups.push(['modal', value]) }
  function load(file) {
    if (!path.extname(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.js'
    if (cache.has(file)) return cache.get(file).exports
    let source = fs.readFileSync(file, 'utf8')
    if (file.endsWith('.uvue')) {
      const parsed = sfc.parse(source, { filename: file }); assert.deepEqual(parsed.errors, [])
      source = sfc.compileScript(parsed.descriptor, { id: 'forms-locale', fs: { fileExists: fs.existsSync, readFile: f => fs.readFileSync(f, 'utf8') } }).content
    }
    const code = esbuild.transformSync(source, { loader: file.endsWith('.js') ? 'js' : 'ts', format: 'cjs', target: 'es2022' }).code
    const module = { exports: {} }; cache.set(file, module)
    vm.runInNewContext(code, { ...vue, module, exports: module.exports, console, setTimeout, clearTimeout, uni,
      require: id => id === 'vue' ? vue : id.startsWith('.') ? load(path.resolve(path.dirname(file), id)) : require(id)
    }, { filename: file })
    return module.exports
  }
  const Form = load(path.join(root, 'components/uni-forms/uni-forms.uvue')).default
  const Item = load(path.join(root, 'components/uni-forms-item/uni-forms-item.uvue')).default
  const renderer = vue.createRenderer({
    createElement: tag => ({ tag, children: [] }), createText: text => ({ text }), createComment: text => ({ text }),
    insert(node, parent) { node.parent = parent; parent.children.push(node) },
    remove(node) { if (node.parent) node.parent.children = node.parent.children.filter(n => n !== node) },
    setElementText(node, text) { node.text = text }, setText(node, text) { node.text = text },
    parentNode: node => node.parent, nextSibling: () => null, patchProp() {}
  })
  function mount(formInput = {}, itemInput = {}, initial = { name: '' }, options = {}) {
    const model = vue.ref(initial), formProps = vue.reactive({ errShowType: 'undertext', ...formInput }), itemProps = vue.reactive(itemInput)
    const state = {}, events = [], warnings = [], errors = []
    const capture = (component, key) => ({ ...component,
      setup(props, context) { state[key] = vue.getCurrentInstance(); return component.setup(props, context) },
      render() { return vue.h('view', null, state[key].slots.default?.()) }
    })
    const F = capture(Form, 'form'), I = capture(Item, 'item')
    const modelBinding = options.bindModel === false ? {} : {
      modelValue: model.value, 'onUpdate:modelValue': value => { model.value = value; events.push(['model', value]) }
    }
    const app = renderer.createApp({ setup() { return () => vue.h(F, {
      ...formProps, ...(options.bindModel === false ? {} : { ...modelBinding, modelValue: model.value }),
      onValidate: value => events.push(['validate', value]), onSubmit: value => events.push(['submit', value])
    }, { default: () => vue.h(I, { name: 'name', label: 'Name', ...itemProps }, { default: () => vue.h('input') }) }) } })
    app.config.warnHandler = value => warnings.push(value); app.config.errorHandler = value => errors.push(value)
    app.mount({ children: [] })
    return { model, formProps, itemProps, events, popups,
      get form() { return state.form.exposed }, get item() { return state.item.exposed }, get field() { return state.item.setupState },
      async flush() { await vue.nextTick(); await vue.nextTick() },
      unmount() { app.unmount(); assert.deepEqual(warnings, []); assert.deepEqual(errors, []) }
    }
  }
  return { mount, setLanguage(value) { language = value }, load }
}
module.exports = { createFormsFixture, vue }
