const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const vue = require(path.join(sdk, 'vue'))
const root = process.env.DATA_PICKER_FIXTURE_ROOT || path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components')
const ts = fs.readFileSync(path.join(root, 'uni-data-picker-view/uni-data-picker.ts'), 'utf8')
const view = fs.readFileSync(path.join(root, 'uni-data-picker-view/uni-data-picker-view.uvue'), 'utf8')
const picker = fs.readFileSync(path.join(root, 'uni-data-picker/uni-data-picker.uvue'), 'utf8')
const js = stripTypeScriptTypes(ts, { mode: 'strip' }).replace(/import \{[^}]+\} from 'vue'/,
  "const {ref,reactive,computed,watch,nextTick,onScopeDispose}=require('vue')").replaceAll('export ', '') + '\nreturn {useDataPicker,dataPickerProps}'
const { useDataPicker, dataPickerProps } = new Function('require', js)(name => name === 'vue' ? vue : require(name))
const flush = async () => { for (let i = 0; i < 8; i++) await vue.nextTick() }
function setup(overrides, mode) {
  const props = vue.reactive(Object.fromEntries(Object.entries(dataPickerProps).map(([key, prop]) => [key, prop.default])))
  Object.assign(props, overrides)
  const scope = vue.effectScope(), state = scope.run(() => useDataPicker(props, mode))
  return { props, state, stop: () => scope.stop() }
}
function transport() {
  const requests = []
  global.uniCloud = { databaseForJQL: () => ({ collection: collection => {
    const options = { collection }, query = { where: where => (options.where = where, query), field: () => query,
      skip: n => (options.skip = n, query), limit: n => (options.limit = n, query),
      get: () => new Promise((resolve, reject) => requests.push({ ...options, resolve, reject })) }
    return query
  } }) }
  return requests
}
function publicReload(state, inDataPicker = false) {
  const start = view.indexOf('  const loadData = function (selectedPaths: any')
  return new Function('dataPicker', 'props', stripTypeScriptTypes(view.slice(start, view.indexOf('  /**', start)), { mode: 'strip' }) + '\nreturn loadData')(state, { inDataPicker })
}
const paths = state => state.selectedPaths.map(node => node[state.mappingValueName])
function pair(overrides = {}) {
  const parent = setup({ collection: 'items', modelValue: '', ...overrides }, 'picker')
  const child = setup({ collection: 'items', modelValue: '', ...overrides }, 'popup')
  const reload = publicReload(child.state, true), isOpened = { value: true }, closing = { value: false }, events = []
  const pickerView = { value: { loadData: reload } }
  const openStart = picker.indexOf('  function openPickerView()')
  const openEnd = picker.indexOf('  // 弹层打开后自动聚焦', openStart)
  const openPickerView = new Function('dataPicker', 'pickerView', stripTypeScriptTypes(picker.slice(openStart, openEnd), { mode: 'strip' }) + '\nreturn openPickerView')(parent.state, pickerView)
  const callbackStart = picker.indexOf('  dataPicker.onDataLoaded = ')
  new Function('dataPicker', 'isOpened', 'closing', 'openPickerView', stripTypeScriptTypes(picker.slice(callbackStart, picker.indexOf('  load()', callbackStart)), { mode: 'strip' }))(parent.state, isOpened, closing, openPickerView)
  const emit = (name, event) => { events.push([name, event]); if (name === 'update:modelValue') { parent.props.modelValue = event; child.props.modelValue = event } }
  const finishStart = picker.indexOf('  const onpickerviewchange = ')
  const finish = new Function('dataPicker', 'closing', 'emit', 'hide', stripTypeScriptTypes(picker.slice(finishStart, picker.indexOf('  const onpickerviewnodeclick', finishStart)), { mode: 'strip' }) + '\nreturn onpickerviewchange')(parent.state, closing, emit, () => { closing.value = true; isOpened.value = false })
  child.state.onFinish = () => finish({ detail: { value: child.state.getChangeNodes() } })
  const blockedStart = view.indexOf('  function isInteractionBlocked()')
  const isSelectable = new Function('dataPicker', stripTypeScriptTypes(view.slice(blockedStart, view.indexOf('  function onTabClick(', blockedStart)), { mode: 'strip' }) + '\nreturn isNodeSelectable')(child.state)
  return { parent, child, reload, openPickerView, events, isSelectable, isOpened, closing,
    set(values) { Object.assign(parent.props, values); Object.assign(child.props, values) },
    stop() { parent.stop(); child.stop() } }
}

test('R2-01: external collection/value invalidates pending popup data before it can overwrite the new value', async () => {
  const requests = transport(), p = pair()
  try {
    p.openPickerView(); requests[0].resolve({ data: [{ text: 'Old', value: 'old' }] }); await flush()
    const stale = p.child.state.currentDataList[0]
    p.set({ collection: 'new-items', modelValue: 'new' })
    await flush()
    assert.equal(p.isSelectable(stale), false)
    assert.equal(p.child.state.currentDataList.length, 0)
    assert.equal(requests.length, 2, 'only the parent starts a new path lookup')
    if (p.isSelectable(stale)) p.child.state.onNodeClick(stale)
    requests[1].resolve({ data: [{ text: 'New', value: 'new' }] }); await flush()
    assert.deepEqual(paths(p.parent.state), ['new'])
    assert.equal(p.parent.state.dataValue, 'new')
    requests[2].resolve({ data: [{ text: 'New', value: 'new' }] }); await flush()
    assert.equal(p.isSelectable(p.child.state.currentDataList[0]), true)
    assert.equal(p.events.length, 0)
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-01: changed config discards an old popup response and exposes parent lookup failure, then recovers', async () => {
  const requests = transport(), p = pair()
  try {
    p.openPickerView()
    p.set({ where: 'active == true', modelValue: 'new' }); await flush()
    requests[0].resolve({ data: [{ text: 'Old late', value: 'old' }] }); await flush()
    assert.equal(p.child.state.currentDataList.length, 0)
    assert.equal(p.child.state.loading, true)
    requests[1].reject({ errMsg: 'path lookup failed' }); await flush()
    assert.equal(p.child.state.loading, false)
    assert.equal(p.child.state.error.errMsg, 'path lookup failed')
    p.parent.state.onPropsChange(); await flush()
    requests[2].resolve({ data: [{ text: 'New', value: 'new' }] }); await flush()
    requests[3].resolve({ data: [{ text: 'New', value: 'new' }] }); await flush()
    assert.equal(p.child.state.error, null)
    assert.deepEqual(paths(p.child.state), ['new'])
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-02: popup list queries always use the latest paging after parent synchronization', async () => {
  const requests = transport(), p = pair({ pageSize: 20, pageCurrent: 1 })
  try {
    p.openPickerView(); requests[0].resolve({ data: [] }); await flush()
    p.set({ pageSize: 5, pageCurrent: 3 }); await flush()
    assert.equal(requests.length, 2)
    assert.equal(requests[1].skip, 10)
    assert.equal(requests[1].limit, 5)
    requests[1].resolve({ data: [] }); await flush()
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-03: public reload([]) preserves a known cloud path while an internal parent clear removes it', async () => {
  const requests = transport(), s = setup({ collection: 'items', modelValue: 'a' }, 'view')
  try {
    const reload = publicReload(s.state)
    s.state.selectedPaths = [{ text: 'A', value: 'a' }]
    reload([]); requests[0].resolve({ data: [{ text: 'A', value: 'a' }] }); await flush()
    assert.deepEqual(paths(s.state), ['a'])
    assert.equal(s.state.selectedNodes[0].value, 'a')
    s.props.modelValue = ''; await flush()
    requests[1].resolve({ data: [{ text: 'A', value: 'a' }] }); await flush()
    assert.deepEqual(paths(s.state), [])
  } finally { s.stop(); delete global.uniCloud }
})

test('R2-03: public reload([]) restores an unknown cloud path, supports explicit paths/mapping, and cancels old reloads', async () => {
  const requests = transport(), s = setup({ collection: 'items', modelValue: 'a', defaultProps: { text: 'name', value: 'id' } }, 'view')
  try {
    const reload = publicReload(s.state)
    reload([])
    requests[0].resolve({ data: [{ name: 'A', id: 'a' }] }); await flush()
    assert.deepEqual(paths(s.state), ['a'])
    assert.equal(requests.length, 2, 'path lookup must be followed by candidates')
    reload([{ name: 'B', id: 'b' }])
    requests[1].resolve({ data: [{ name: 'A', id: 'a' }] }); await flush()
    assert.equal(s.state.currentDataList.length, 0)
    requests[2].resolve({ data: [{ name: 'B', id: 'b' }] }); await flush()
    assert.deepEqual(paths(s.state), ['b'])
    assert.equal(s.state.selectedNodes[0].id, 'b')
  } finally { s.stop(); delete global.uniCloud }
})

test('R2-01: closing/reopening during parent lookup waits for the current value; clearing and disposal stay final', async () => {
  const requests = transport(), p = pair()
  try {
    p.openPickerView(); requests[0].resolve({ data: [] }); await flush()
    p.set({ modelValue: 'new' }); await flush()
    p.isOpened.value = false
    p.isOpened.value = true
    p.openPickerView()
    assert.equal(requests.length, 2, 'reopening must not query candidates before their parent path is ready')
    assert.equal(p.child.state.loading, true)
    p.set({ modelValue: '' }); await flush()
    assert.equal(requests.length, 3)
    requests[1].resolve({ data: [{ text: 'Old lookup', value: 'new' }] }); await flush()
    assert.deepEqual(paths(p.parent.state), [])
    assert.deepEqual(paths(p.child.state), [])
    p.stop(); requests[2].resolve({ data: [{ text: 'Late list', value: 'late' }] }); await flush()
    assert.equal(p.child.state.currentDataList.length, 0)
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-01: local data/mapping and explicit path arrays invalidate synchronously, then use current mapped nodes', async () => {
  const p = pair({ localdata: [{ text: 'A', value: 'a' }], modelValue: 'a' })
  try {
    p.parent.state.loadLocalData(); p.openPickerView()
    const stale = p.child.state.currentDataList[0]
    const root = { name: '部门', id: 'root', children: [{ name: '小组', id: 'leaf' }] }
    p.set({ defaultProps: { text: 'name', value: 'id' }, localdata: [root], modelValue: [root, root.children[0]] })
    assert.equal(p.isSelectable(stale), false, 'prop changes block synchronously, before nextTick')
    assert.equal(p.child.state.currentDataList.length, 0)
    await flush()
    assert.deepEqual(paths(p.parent.state), ['root', 'leaf'])
    assert.deepEqual(paths(p.child.state), ['root', 'leaf'])
    assert.equal(p.child.state.currentDataList[0].name, '小组')
    assert.equal(p.isSelectable(p.child.state.currentDataList[0]), true)
    p.set({ localdata: [] }); await flush()
    assert.deepEqual(paths(p.child.state), [])
  } finally { p.stop() }
})

test('R2-03: public Array reload keeps local known/explicit/mapped/invalid/cleared value contracts and returns undefined', async () => {
  const tree = [{ name: '部门', id: 'root', children: [{ name: 'A', id: 'a' }, { name: 'B', id: 'b' }] }]
  const s = setup({ collection: '', localdata: tree, modelValue: 'a', defaultProps: { text: 'name', value: 'id' } }, 'view')
  try {
    const reload = publicReload(s.state)
    assert.equal(reload([]), undefined)
    assert.deepEqual(paths(s.state), ['root', 'a'])
    assert.equal(reload([tree[0], tree[0].children[1]]), undefined)
    assert.deepEqual(paths(s.state), ['root', 'b'])
    // [] follows the current bound value, rather than keeping an explicitly loaded different value.
    reload([])
    assert.deepEqual(paths(s.state), ['root', 'a'])
    s.props.modelValue = 'missing'; await flush()
    reload([])
    assert.equal(s.state.dataValue, 'missing')
    assert.deepEqual(paths(s.state), [])
    assert.equal(s.state.currentDataList.length, 1)
    s.props.modelValue = ''; await flush()
    reload([])
    assert.deepEqual(paths(s.state), [])
    // Ordinary public Views never consume the parent's internal state argument.
    reload([tree[0]], { pending: true, error: { errMsg: 'internal-only' } })
    assert.equal(s.state.loading, false)
    assert.equal(s.state.error, null)
    assert.deepEqual(paths(s.state), ['root'])
  } finally { s.stop() }
})

test('R2-03: public cloud reload handles invalid paths, failures/retry and explicit paths without changing the bound value', async () => {
  const requests = transport(), s = setup({ collection: 'items', modelValue: 'missing' }, 'view')
  try {
    const reload = publicReload(s.state)
    assert.equal(reload([]), undefined)
    requests[0].resolve({ data: [] }); await flush()
    requests[1].resolve({ data: [{ text: 'A', value: 'a' }] }); await flush()
    assert.equal(s.state.dataValue, 'missing')
    assert.deepEqual(paths(s.state), [])
    reload([]); requests[2].reject({ errMsg: 'reload path failed' }); await flush()
    assert.equal(s.state.error.errMsg, 'reload path failed')
    reload([{ text: 'A', value: 'a' }]); requests[3].resolve({ data: [{ text: 'A', value: 'a' }] }); await flush()
    assert.equal(s.state.error, null)
    assert.equal(s.state.dataValue, 'missing')
    assert.deepEqual(paths(s.state), ['a'])
  } finally { s.stop(); delete global.uniCloud }
})

test('R2-01: a completed cloud selection still reflects the same leaf without re-querying either instance', async () => {
  const requests = transport(), p = pair()
  try {
    p.openPickerView(); requests[0].resolve({ data: [{ text: 'A', value: 'a' }] }); await flush()
    p.child.state.onNodeClick(p.child.state.currentDataList[0]); await flush()
    assert.equal(requests.length, 1)
    assert.deepEqual(paths(p.parent.state), ['a'])
    assert.deepEqual(paths(p.child.state), ['a'])
    assert.equal(p.events.filter(([name]) => name === 'change').length, 1)
    assert.equal(p.events.filter(([name]) => name === 'update:modelValue').length, 1)
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-01: cloud tree node requests become obsolete when a new external leaf path is selected', async () => {
  const requests = transport(), p = pair({ selfField: 'code', parentField: 'parent_code' })
  try {
    p.openPickerView(); requests[0].resolve({ data: [{ text: 'Old root', value: 'old-root' }] }); await flush()
    p.child.state.onNodeClick(p.child.state.currentDataList[0])
    assert.equal(requests.length, 2, 'an unknown node loads children')
    p.set({ modelValue: 'new-leaf', where: 'enabled == true' }); await flush()
    assert.equal(requests.length, 3, 'a batch config/value update starts one parent lookup')
    requests[1].resolve({ data: [] }); await flush()
    assert.equal(p.events.length, 0, 'the obsolete empty node result must not finish the old selection')
    assert.equal(p.child.state.currentDataList.length, 0)
    const leaf = { text: 'New leaf', value: 'new-leaf', isleaf: true }
    const root = { text: 'New root', value: 'new-root', children: [leaf] }
    requests[2].resolve({ data: [root] }); await flush()
    assert.deepEqual(paths(p.parent.state), ['new-root', 'new-leaf'])
    requests[3].resolve({ data: [root] }); await flush()
    assert.deepEqual(paths(p.child.state), ['new-root', 'new-leaf'])
    assert.equal(p.child.state.selectedIndex, 1)
    assert.equal(p.child.state.currentDataList[0].value, 'new-leaf')
    p.child.state.onNodeClick(p.child.state.currentDataList[0]); await flush()
    assert.equal(requests.length, 4, 'normal reflection does not re-query the tree')
    assert.equal(p.events.filter(([name]) => name === 'change').length, 1)
  } finally { p.stop(); delete global.uniCloud }
})

test('R2-01: clearing a failed external lookup removes errors and restores current empty-value candidates', async () => {
  const requests = transport(), p = pair()
  try {
    p.openPickerView(); requests[0].resolve({ data: [{ text: 'Old', value: 'old' }] }); await flush()
    p.set({ modelValue: 'new' }); await flush()
    requests[1].reject({ errMsg: 'unavailable' }); await flush()
    assert.equal(p.child.state.error.errMsg, 'unavailable')
    p.set({ modelValue: '' }); await flush()
    assert.equal(requests.length, 3)
    assert.equal(p.child.state.error, null)
    assert.equal(p.child.state.loading, true)
    requests[2].resolve({ data: [{ text: 'Current', value: 'current' }] }); await flush()
    assert.equal(p.child.state.error, null)
    assert.equal(p.child.state.loading, false)
    assert.deepEqual(paths(p.child.state), [])
    assert.equal(p.isSelectable(p.child.state.currentDataList[0]), true)
    assert.equal(p.events.length, 0)
  } finally { p.stop(); delete global.uniCloud }
})
