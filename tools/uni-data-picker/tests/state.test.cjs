const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const sdk = path.join(process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins', 'uniapp-cli-vite/node_modules')
const { stripTypeScriptTypes } = require('node:module')
const vue = require(path.join(sdk, 'vue'))
const source = path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker.ts')
const output = stripTypeScriptTypes(fs.readFileSync(process.env.DATA_PICKER_SOURCE || source, 'utf8'), { mode: 'strip' }).replace(/import \{ ref, reactive, computed, watch, nextTick(?:, onScopeDispose)? \} from 'vue';?/, "const { ref, reactive, computed, watch, nextTick, onScopeDispose } = require('vue');").replaceAll('export ', '') + '\nmodule.exports = { useDataPicker, dataPickerProps }'
const mod = { exports: {} }
new Function('require', 'module', 'exports', output)(name => name === 'vue' ? vue : require(name), mod, mod.exports)
const { useDataPicker, dataPickerProps } = mod.exports
const tree = [{ text: '研发中心', value: 'root', children: [{ text: '组件组', value: 'leaf' }, { text: '测试组', value: 'other' }] }]
function setup(overrides, mode = 'view', autoLoad = true) {
  const props = vue.reactive(Object.fromEntries(Object.entries(dataPickerProps).map(([key, prop]) => [key, prop.default])))
  Object.assign(props, overrides)
  const scope = vue.effectScope()
  const picker = scope.run(() => useDataPicker(props, mode))
  if (autoLoad) picker.loadData()
  return { props, picker, stop: () => scope.stop() }
}
const values = picker => picker.selectedPaths.map(node => node.value)
const flush = async () => { await vue.nextTick(); await vue.nextTick() }
test('B08: strings resolve full local paths, preserve values, and keep the selected page', () => {
  const s = setup({ localdata: tree, modelValue: 'leaf' })
  assert.equal(s.picker.dataValue, 'leaf')
  assert.deepEqual(values(s.picker), ['root', 'leaf'])
  assert.equal(s.picker.selectedIndex, 1)
  assert.equal(s.picker.currentDataList.length, 2)
  s.stop()
})
test('B08: value before data, async model changes, invalid and cleared values', async () => {
  const s = setup({ localdata: [], modelValue: 'leaf' })
  assert.deepEqual(values(s.picker), [])
  s.props.localdata = tree
  await flush()
  assert.deepEqual(values(s.picker), ['root', 'leaf'])
  s.props.modelValue = 'other'
  await flush()
  assert.equal(s.picker.dataValue, 'other')
  assert.deepEqual(values(s.picker), ['root', 'other'])
  s.props.modelValue = 'missing'
  await flush()
  assert.equal(s.picker.dataValue, 'missing')
  assert.deepEqual(values(s.picker), [])
  assert.equal(s.picker.currentDataList.length, 1)
  s.props.modelValue = ''
  await flush()
  assert.deepEqual(values(s.picker), [])
  s.stop()
})
test('B08: late legacy value, explicit path, mapped fields, and repeated load do not duplicate pages', async () => {
  const s = setup({ localdata: tree })
  s.props.value = 'leaf'
  await flush()
  assert.deepEqual(values(s.picker), ['root', 'leaf'])
  s.picker.loadLocalData()
  assert.equal(s.picker.selectedPages.length, 2)
  s.stop()
  const p = setup({ localdata: tree, modelValue: [tree[0], tree[0].children[0]] })
  assert.deepEqual(values(p.picker), ['root', 'leaf'])
  p.stop()
  const m = setup({ localdata: [{name:'部门',id:'a',children:[{name:'小组',id:'b'}]}], modelValue:'b', defaultProps:{text:'name',value:'id'} })
  assert.deepEqual(m.picker.selectedPaths.map(n => n.id), ['a','b'])
  m.stop()
})

test('loaded state distinguishes initial, loading, failed and empty transport results (contract stub)', async () => {
  let resolveQuery, rejectQuery
  const query = { skip: () => query, limit: () => query, get: () => new Promise((resolve, reject) => { resolveQuery = resolve; rejectQuery = reject }) }
  global.uniCloud = { databaseForJQL: () => ({ collection: () => query }) }
  const s = setup({ collection: 'contract-fixture', localdata: [] })
  assert.equal(s.picker.loading, true)
  assert.equal(s.picker.loaded, false)
  rejectQuery({ errMsg: 'contract failure' })
  await flush()
  assert.equal(s.picker.error.errMsg, 'contract failure')
  assert.equal(s.picker.loading, false)
  s.picker.loadData()
  assert.equal(s.picker.error, null)
  assert.equal(s.picker.loaded, false)
  resolveQuery({ data: [] })
  await flush()
  assert.equal(s.picker.loaded, true)
  assert.equal(s.picker.loading, false)
  assert.equal(s.picker.currentDataList.length, 0)
  s.stop()
  delete global.uniCloud
})

test('local node events retain intermediate/leaf and disabled semantics', () => {
  const s = setup({ localdata: tree })
  let finishes = 0, nodes = 0
  s.picker.onFinish = () => { finishes++ }
  s.picker.emitNodeClick = () => { nodes++ }
  s.picker.onNodeClick({ text: 'blocked', value: 'blocked', disable: true })
  assert.equal(nodes, 0)
  s.picker.onNodeClick(tree[0])
  assert.equal(nodes, 1)
  assert.equal(finishes, 0)
  s.picker.onNodeClick(tree[0].children[0])
  assert.equal(nodes, 2)
  assert.equal(finishes, 1)
  assert.deepEqual(s.picker.getChangeNodes().map(n => n.value), ['root', 'leaf'])
  s.stop()
})

test('empty state uses all five languages and English fallback from actual component code', () => {
  const component = fs.readFileSync(path.resolve(__dirname, '../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue'), 'utf8')
  const fn = component.match(/function getEmptyText\(\) : string \{[\s\S]*?\n  \}/)[0]
  const body = stripTypeScriptTypes(fn, { mode: 'strip' }) + '\nreturn getEmptyText()'
  const render = language => new Function('language', body)(language)
  for (const [language, expected] of [['zh-cn','暂无数据'],['zh-hant','暫無資料'],['zh-tw','暫無資料'],['en','No data'],['fr-fr','Aucune donnée'],['la','Nulla data'],['de','No data']]) {
    assert.equal(render(language), expected)
  }
})


function cloudTransport() {
  const requests = []
  global.uniCloud = { databaseForJQL: () => ({ collection: () => {
    const query = { where: () => query, field: () => query, skip: () => query, limit: () => query,
      get: () => new Promise((resolve, reject) => { requests.push({ resolve, reject }) }) }
    return query
  } }) }
  return requests
}

test('R01: cloud v-model reflection preserves both picker and popup paths without re-querying', async () => {
  const requests = cloudTransport()
  const parent = setup({ collection: 'contract-fixture', modelValue: '' }, 'picker', false)
  const popup = setup({ collection: 'contract-fixture', modelValue: '' }, 'popup')
  const nodes = [{ text: 'A', value: 'a' }, { text: 'B', value: 'b' }]
  try {
    requests[0].resolve({ data: nodes })
    await flush()
    popup.picker.onFinish = () => {
      const paths = popup.picker.getChangeNodes()
      parent.picker.selectedPaths = paths
      const value = paths[paths.length - 1].value
      parent.props.modelValue = value
      popup.props.modelValue = value
    }
    popup.picker.onNodeClick(popup.picker.currentDataList[1])
    await flush()
    assert.deepEqual(values(parent.picker), ['b'])
    assert.deepEqual(values(popup.picker), ['b'])
    assert.deepEqual(popup.picker.selectedNodes.map(n => n.value), ['b'])
    assert.equal(requests.length, 1)
  } finally { parent.stop(); popup.stop(); delete global.uniCloud }
})

test('R01: an external cloud value waits for its path, ignores an older pending result, and then loads candidates', async () => {
  const requests = cloudTransport()
  const s = setup({ collection: 'contract-fixture', modelValue: '' })
  try {
    requests[0].resolve({ data: [{ text: 'A', value: 'a' }] })
    await flush()
    s.props.modelValue = 'b'
    await flush()
    assert.equal(requests.length, 2)
    s.props.modelValue = 'c'
    await flush()
    assert.equal(requests.length, 3, 'a pending value lookup must not block the newer value')
    requests[1].resolve({ data: [{ text: 'B', value: 'b' }] })
    await flush()
    assert.deepEqual(values(s.picker), [])
    assert.equal(requests.length, 3, 'obsolete results must not launch a second list request')
    requests[2].resolve({ data: [{ text: 'C', value: 'c' }] })
    await flush()
    assert.deepEqual(values(s.picker), ['c'])
    assert.equal(requests.length, 4)
    assert.equal(s.picker.loading, true)
    assert.equal(s.picker.loaded, false, 'path completion is not candidate completion')
    requests[3].resolve({ data: [{ text: 'C', value: 'c' }] })
    await flush()
    assert.deepEqual(s.picker.selectedNodes.map(n => n.value), ['c'])
    assert.equal(s.picker.loading, false)
    assert.equal(s.picker.loaded, true)
  } finally { s.stop(); delete global.uniCloud }
})

test('R01: cloud errors from an obsolete value and callbacks after disposal cannot overwrite current state', async () => {
  const requests = cloudTransport()
  const s = setup({ collection: 'contract-fixture' })
  try {
    s.props.modelValue = 'b'
    await flush()
    assert.equal(requests.length, 2)
    requests[0].reject({ errMsg: 'obsolete failure' })
    await flush()
    assert.equal(s.picker.error, null)
    assert.equal(s.picker.loading, true)
    s.stop()
    requests[1].resolve({ data: [{ text: 'B', value: 'b' }] })
    await flush()
    assert.equal(requests.length, 2)
    assert.deepEqual(values(s.picker), [])
  } finally { s.stop(); delete global.uniCloud }
})

test('R01: an open popup follows its parent external value/clear with one path lookup and one candidate load', async () => {
  const requests = cloudTransport()
  const parent = setup({ collection: 'contract-fixture', modelValue: '' }, 'picker', false)
  const popup = setup({ collection: 'contract-fixture', modelValue: '' }, 'popup')
  try {
    parent.picker.onDataLoaded = () => {
      popup.picker.resetData()
      popup.picker.selectedPaths = parent.picker.selectedPaths.slice(0)
      popup.picker.loadData()
    }
    requests[0].resolve({ data: [{ text: 'A', value: 'a' }] })
    await flush()
    parent.props.modelValue = 'b'
    popup.props.modelValue = 'b'
    await flush()
    assert.equal(requests.length, 2, 'only the parent resolves the external path')
    requests[1].resolve({ data: [{ text: 'B', value: 'b' }] })
    await flush()
    assert.deepEqual(values(parent.picker), ['b'])
    assert.deepEqual(values(popup.picker), ['b'])
    assert.equal(requests.length, 3, 'only the popup loads the candidate list')
    requests[2].resolve({ data: [{ text: 'B', value: 'b' }] })
    await flush()
    assert.deepEqual(popup.picker.selectedNodes.map(n => n.value), ['b'])
    parent.props.modelValue = ''
    popup.props.modelValue = ''
    await flush()
    assert.equal(requests.length, 4, 'clearing has no path lookup')
    assert.deepEqual(values(parent.picker), [])
    assert.deepEqual(values(popup.picker), [])
    requests[3].resolve({ data: [{ text: 'A', value: 'a' }] })
    await flush()
    assert.equal(popup.picker.currentDataList.length, 1)
    assert.deepEqual(popup.picker.selectedNodes.map(n => n.value), [''])
  } finally { parent.stop(); popup.stop(); delete global.uniCloud }
})
