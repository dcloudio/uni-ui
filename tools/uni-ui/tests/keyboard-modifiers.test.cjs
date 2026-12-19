// Exercise actual Web key handlers: modifier shortcuts must leave component logic
// before reading state, committing a value or consuming the browser event.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const parser = require(path.join(sdk, '@babel/parser'))
const { preprocess } = require(path.join(sdk, '@dcloudio/uni-cli-shared/lib/preprocess'))
const { initScopedPreContext } = require(path.join(sdk, '@dcloudio/uni-cli-shared/dist/preprocess/context'))
const root = path.resolve(__dirname, '../../..')
const ctx = { ...initScopedPreContext('h5', undefined, 'h5', true).preUVueContext, uniVersion: 5.42, VUE3_VAPOR: true }
let handlers = 0
for (const file of fs.readdirSync(path.join(root, 'uni_modules'), { recursive: true }).filter(f => f.endsWith('.uvue') && f.includes('/components/'))) {
  const source = fs.readFileSync(path.join(root, 'uni_modules', file), 'utf8')
  const template = preprocess(source.slice(source.indexOf('<template>') + 10, source.lastIndexOf('</template>')), ctx, { type: 'html' })
  const bindings = [...template.matchAll(/@keydown((?:\.[\w-]+)*)="([^"]+)"/g)]
  if (!bindings.length) continue
  const script = preprocess(source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1], ctx, { type: 'js' })
  const ast = parser.parse(script, { sourceType: 'module', plugins: ['typescript'] })
  const functions = new Map()
  function walk(node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'FunctionDeclaration' && node.id) functions.set(node.id.name, node)
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && ['ArrowFunctionExpression', 'FunctionExpression'].includes(node.init?.type)) functions.set(node.id.name, node.init)
    for (const [key, value] of Object.entries(node)) if (!['loc', 'start', 'end', 'comments'].includes(key)) {
      if (Array.isArray(value)) value.forEach(walk)
      else if (value && typeof value === 'object') walk(value)
    }
  }
  walk(ast.program)
  for (const name of new Set([...bindings.map(b => b[2].match(/^\s*([\w$]+)/)?.[1]), ...[...functions.keys()].filter(name => /keydown$/i.test(name))])) {
    handlers++
    test(`${file}: ${name} preserves Ctrl/Alt/Shift/Meta shortcuts`, () => {
      for (const binding of bindings.filter(b => b[2].trim().startsWith(name))) assert.doesNotMatch(binding[1], /\.(prevent|stop)\b/, 'template must not consume shortcuts before the handler')
      const fn = functions.get(name)
      assert.ok(fn, 'bound handler must exist')
      const compiled = stripTypeScriptTypes('const actualHandler = ' + script.slice(fn.start, fn.end), { mode: 'strip' })
      const actual = new Function(compiled + '\nreturn actualHandler')()
      for (const modifier of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey']) for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape', 'Tab', 'Home', 'End']) {
        // CalendarPicker 的 Shift+Tab 是弹层内反向导航，需要由下面的焦点循环回归覆盖。
        if (file.startsWith('uni-calendar-picker/') && name === 'onDocumentKeydown' && modifier === 'shiftKey' && key === 'Tab') continue
        let consumed = 0
        const event = { key, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, [modifier]: true, preventDefault() { consumed++ }, stopPropagation() { consumed++ } }
        assert.doesNotThrow(() => actual(event, 0, {}), modifier + '+' + key + ' entered component logic')
        assert.equal(consumed, 0, modifier + '+' + key + ' was consumed')
      }
    })
  }
}
test('the audit finds real component keyboard entry points', () => assert.ok(handlers >= 10))

test('BackArrow activates once on plain Enter/Space and leaves every modifier combination untouched', () => {
  const source = fs.readFileSync(path.join(root, 'uni_modules/uni-backarrow-circle/components/uni-backarrow-circle/uni-backarrow-circle.uvue'), 'utf8')
  const script = preprocess(source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1], ctx, { type: 'js' })
  const body = parser.parse(script, { sourceType: 'module', plugins: ['typescript'] }).program.body
  const keydown = body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'onKeydown')
  const click = body.find(n => n.type === 'VariableDeclaration' && n.declarations.some(d => d.id.name === 'handleClick'))
  const code = stripTypeScriptTypes(script.slice(click.start, click.end) + '\n' + script.slice(keydown.start, keydown.end))
  for (const autoBack of [false, true]) {
    const calls = []
    const actual = new Function('props', 'emit', 'uni', code + '\nreturn onKeydown')(
      { autoBack }, name => calls.push(name), { navigateBack: () => calls.push('navigateBack') })
    for (const key of ['Enter', ' ']) {
      for (let mask = 1; mask < 16; mask++) {
        actual({ key, ctrlKey: (mask & 1) !== 0, altKey: (mask & 2) !== 0, shiftKey: (mask & 4) !== 0, metaKey: (mask & 8) !== 0,
          preventDefault: () => calls.push('preventDefault'), stopPropagation: () => calls.push('stopPropagation') })
        assert.deepEqual(calls, [], `autoBack=${autoBack}, key=${key}, modifiers=${mask}`)
      }
      actual({ key, preventDefault: () => calls.push('preventDefault') })
      assert.deepEqual(calls, autoBack ? ['preventDefault', 'click', 'navigateBack'] : ['preventDefault', 'click'])
      calls.length = 0
    }
    actual({ key: 'Tab', preventDefault: () => calls.push('preventDefault') })
    assert.deepEqual(calls, [])
  }
})

test('CalendarPicker keeps forward/backward Tab inside the popup and preserves browser shortcuts', () => {
  const source = fs.readFileSync(path.join(root, 'uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker.uvue'), 'utf8')
  const script = preprocess(source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1], ctx, { type: 'js' })
  const fn = parser.parse(script, { sourceType: 'module', plugins: ['typescript'] }).program.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'onDocumentKeydown')
  const compiled = stripTypeScriptTypes('const actualHandler = ' + script.slice(fn.start, fn.end), { mode: 'strip' })
  const document = { activeElement: {} }, isOpened = { value: true }
  const item = (options = {}) => ({ tabIndex: 0, matches: () => false, getClientRects: () => [{}], focus() { document.activeElement = this }, ...options })
  const cancel = item(), confirm = item(), disabled = item({ matches: () => true }), hidden = item({ getClientRects: () => [] })
  let items = [cancel, disabled, hidden, confirm]
  const popup = { querySelectorAll: () => items, focus() { document.activeElement = this } }
  let closed = 0
  const actual = new Function('document', 'isOpened', 'popupRef', 'getComputedStyle', 'close', compiled + '\nreturn actualHandler')(document, isOpened, { value: popup }, () => ({ visibility: 'visible' }), () => closed++)
  const key = (key, modifiers = {}) => {
    let prevented = false
    actual({ key, ...modifiers, preventDefault() { prevented = true } })
    return prevented
  }
  assert.equal(key('Tab'), true)
  assert.equal(document.activeElement, cancel)
  key('Tab', { shiftKey: true }); assert.equal(document.activeElement, confirm)
  key('Tab'); assert.equal(document.activeElement, cancel)
  key('Tab'); assert.equal(document.activeElement, confirm)
  key('Tab', { shiftKey: true }); assert.equal(document.activeElement, cancel)
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) assert.equal(key('Tab', { [modifier]: true }), false)
  assert.equal(document.activeElement, cancel)
  items = []; key('Tab'); assert.equal(document.activeElement, popup)
  key('Escape'); assert.equal(closed, 1)
  isOpened.value = false
  assert.equal(key('Tab', { shiftKey: true }), false)
})

test('DataPicker close returns focus to its own trigger without stealing focus outside', () => {
  const source = fs.readFileSync(path.join(root, 'uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker.uvue'), 'utf8')
  const script = preprocess(source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1], ctx, { type: 'js' })
  const fn = parser.parse(script, { sourceType: 'module', plugins: ['typescript'] }).program.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'hide')
  const compiled = stripTypeScriptTypes('const actualHide = ' + script.slice(fn.start, fn.end), { mode: 'strip' })
  for (const wide of [false, true]) for (const focusLeaves of [false, true]) {
    const inside = {}, outside = {}, document = { activeElement: inside }
    const isOpened = { value: true }, active = { value: true }
    let finish, focused = 0, closed = 0
    const noop = () => {}
    const anchor = { focus(options) { assert.equal(options.preventScroll, true); focused++; document.activeElement = anchor } }
    const popup = { contains: element => element === inside }
    const actual = new Function('document', 'isOpened', 'active', 'isWide', 'dialogRef', 'anchorRef', 'setTimeout', 'clearDragStyle', 'resetDrag', 'stopResizeWatch', 'stopScrollFollow', 'stopWideOutside', 'emit', `
      let positionRequestId = 0, animating = false, wideReady = true
      const POPUP_DURATION = 250, dialogStyle = { value: '' }, anchorStyle = { value: '' }
      ${compiled}
      return actualHide
    `)(document, isOpened, active, { value: wide }, { value: popup }, { value: anchor }, callback => { finish = callback }, noop, noop, noop, noop, noop, name => { assert.equal(name, 'popupclosed'); closed++ })
    actual()
    assert.equal(isOpened.value, true)
    if (focusLeaves) document.activeElement = outside
    finish()
    assert.equal(focused, focusLeaves ? 0 : 1)
    assert.equal(document.activeElement, focusLeaves ? outside : anchor)
    assert.equal(isOpened.value, false)
    assert.equal(closed, 1)
  }
})
