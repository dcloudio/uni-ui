const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const plugins = process.env.UNI_HBUILDERX_PLUGINS || '/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins'
const { ref, reactive, computed } = require(path.join(plugins, 'uniapp-cli-vite/node_modules/vue'))

test('allform keeps edits across disabling and restores example values on reset', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../../pages/index/allform.uvue'), 'utf8')
  const script = source.split('<script setup lang="ts">')[1].split('</script>')[0]
  const setup = new Function('ref', 'reactive', 'computed', stripTypeScriptTypes(script) +
    '\nreturn { data, isDisabled, submittedText, onDisabledChange, onFormSubmit, onFormReset }')
  const form = setup(ref, reactive, computed)
  const { data } = form
  assert.deepEqual(data.loves, ['0', '1'])
  data.loves.pop()
  data.numberBox = 9
  data.easyInput = 'edited'
  form.onDisabledChange({ detail: { value: ['disabled'] } })
  assert.equal(form.isDisabled.value, true)
  form.onDisabledChange({ detail: { value: [] } })
  assert.equal(form.isDisabled.value, false)
  assert.equal(data.numberBox, 9)
  assert.equal(data.easyInput, 'edited')
  form.onFormSubmit({ type: 'submit', detail: { value: { loves: data.loves } } })
  assert.notEqual(form.submittedText.value, '')
  form.onFormReset({ type: 'reset' })
  assert.equal(form.submittedText.value, '')
  assert.deepEqual(data.loves, ['0', '1'])
  assert.equal(data.numberBox, 3)
  assert.equal(data.easyInput, '示例输入内容')
})
