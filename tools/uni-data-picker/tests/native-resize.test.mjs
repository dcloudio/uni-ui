import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { vue, nativeScript, mountNativeSetup } from '../../uni-calendar-picker/tests/native-fixture.mjs'

const modelFile = new URL('../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker.ts', import.meta.url)
const model = stripTypeScriptTypes(fs.readFileSync(modelFile, 'utf8')).replace(/^import .*$/gm, '').replaceAll('export ', '')
const { useDataPicker, dataPickerProps } = new Function(...Object.keys(vue), model + '\nreturn {useDataPicker,dataPickerProps} ')(...Object.values(vue))

function picker(platform = 'app', uts = 'app-android') {
  let reads = 0
  const props = vue.reactive({ localdata: [], inDataPicker: true })
  const events = []
  const file = process.env.DATA_PICKER_PATH_SOURCE || new URL('../../../uni_modules/uni-data-picker-x/components/uni-data-picker-view/uni-data-picker-view.uvue', import.meta.url)
  const mounted = mountNativeSetup(nativeScript(file, platform, uts), {
    useDataPicker, dataPickerProps,
    defineProps: definitions => { for (const [key, value] of Object.entries(definitions)) if (!(key in props)) props[key] = value.default; return props },
    defineOptions() {}, defineExpose() {}, defineEmits: () => (...args) => events.push(args),
    // Actual App surface deliberately lacks global window resize subscriptions.
    uni: { getAppBaseInfo: () => ({ appLanguage: 'zh-Hans' }) }
  }, '({pathView,tabMaxWidth,activeTabId,syncPathWidth,dataPicker})')
  return { ...mounted.state, errors: mounted.errors, warnings: mounted.warnings, hookCount: mounted.hookCount, events,
    node(width, deferred) { return vue.markRaw({ getBoundingClientRectAsync() { reads++; return deferred ? deferred() : Promise.resolve({ width }) } }) },
    get reads() { return reads }, resize: () => mounted.resize({ size: { windowWidth: 375, windowHeight: 600 } }),
    unmount: mounted.unmount }
}
const flush = async () => { for (let i = 0; i < 6; i++) await vue.nextTick() }

for (const [platform, uts] of [['app', 'app-android'], ['app', 'app-ios'], ['app-harmony', 'app-harmony'], ['mp-weixin', 'mp-weixin'], ['mp-alipay', 'mp-alipay']]) {
  test(`${uts}: DataPickerView mounts/unmounts without unsupported window APIs`, async () => {
    const p = picker(platform, uts)
    p.unmount(); await flush()
    assert.deepEqual(p.errors, [])
    assert.deepEqual(p.warnings, [])
    assert.equal(p.hookCount, 1)
  })
}

test('page resize measures the current path and disposal rejects old async results', async () => {
  const p = picker()
  assert.deepEqual(p.errors, [])
  p.pathView.value = p.node(600); await flush()
  assert.equal(p.tabMaxWidth.value, 200)
  let finish
  p.pathView.value = p.node(160, () => new Promise(resolve => { finish = resolve })); await flush()
  const reads = p.reads
  p.resize(); await flush()
  assert.ok(p.reads > reads)
  finish({ width: 160 }); await flush()
  assert.equal(p.tabMaxWidth.value, 104)
  let late
  p.pathView.value = p.node(100, () => new Promise(resolve => { late = resolve })); await flush()
  p.unmount()
  const stoppedReads = p.reads
  p.resize(); p.syncPathWidth()
  late({ width: 100 }); await flush()
  assert.equal(p.reads, stoppedReads)
  assert.equal(p.tabMaxWidth.value, 104)
  assert.deepEqual(p.errors, [])
  assert.deepEqual(p.events, [])
})
