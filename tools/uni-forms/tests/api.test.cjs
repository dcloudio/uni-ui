const test = require('node:test')
const assert = require('node:assert/strict')
const { createFormsFixture } = require('./fixture.cjs')

test('validate keepItem and field callback preserve data/result/event contracts', async () => {
  const c = createFormsFixture().mount({}, {}, { name: 'Ada', id: 7, excluded: 'hidden' })
  try {
    const data = await c.form.validate(['id'])
    assert.deepEqual(Object.keys(data).sort(), ['id', 'name']); assert.equal(data.id, 7)
    let result
    const returned = c.form.validateField('name', (errors, value) => { result = [errors, value] })
    assert.equal(returned, null)
    await c.flush(); await new Promise(resolve => setImmediate(resolve))
    assert.equal(result[0], null); assert.equal(result[1].name, 'Ada')
    assert.equal(c.events.filter(e => e[0] === 'validate').length, 2)
  } finally { c.unmount() }
})
test('named clear/reset retain unregistered data and reset alias retains its behavior', async () => {
  const c = createFormsFixture().mount({ rules: { name: { rules: [{ required: true }] } } }, {}, { name: '', id: 7 })
  try {
    await assert.rejects(c.form.validate())
    c.form.clearValidate(['other']); await c.flush(); assert.notEqual(c.field.message, '')
    c.form.clearValidate(['name']); await c.flush(); assert.equal(c.field.message, '')
    await c.form.setValue('name', 'Ada'); c.form.resetFields(['other']); await c.flush(); assert.equal(c.model.value.name, 'Ada')
    c.form.reset(['name']); await c.flush(); assert.equal(c.model.value.name, ''); assert.equal(c.model.value.id, 7)
  } finally { c.unmount() }
})
test('item rules, setRules(null), input/blur and errorMessage false remain independent', async () => {
  const c = createFormsFixture().mount({ validateTrigger: 'submit' }, { rules: [{ required: true, errorMessage: 'Required' }], validateTrigger: 'blur' })
  try {
    assert.equal(await c.item.onFieldChange(''), null); await c.flush(); assert.equal(c.field.message, '')
    assert.equal((await c.item.onFieldBlur('')).errorMessage, 'Required'); await c.flush()
    c.itemProps.errorMessage = false; await c.flush(); assert.equal(c.field.message, '')
    c.itemProps.errorMessage = 'Server message'; await c.flush(); assert.equal(c.field.message, 'Server message')
    c.itemProps.errorMessage = ''; c.item.setRules([{ minLength: 5, errorMessage: 'Five' }]); c.item.setValue('Ada'); await c.flush()
    assert.equal((await c.item.validate('submit', true)).errorMessage, 'Five')
    c.item.clearValidate(); await c.flush(); assert.equal(c.field.message, '')
    c.item.setRules(null); assert.equal(await c.item.validate('submit', true), null)
  } finally { c.unmount() }
})
test('bind validation and deprecated value/model/submit compatibility remain covered without demo buttons', async () => {
  const f = createFormsFixture(), c = f.mount({ validateTrigger: 'bind', rules: { name: { rules: [{ minLength: 4, errorMessage: 'Four' }] } } }, {}, { name: 'valid' })
  try { c.model.value.name = 'a'; await c.flush(); await new Promise(resolve => setImmediate(resolve)); assert.equal(c.field.message, 'Four') } finally { c.unmount() }
  for (const prop of ['value', 'model']) {
    const legacy = f.mount({ [prop]: { name: 'legacy' } }, {}, {}, { bindModel: false })
    try {
      assert.equal((await legacy.form.validate()).name, 'legacy')
      assert.equal((await legacy.form.submit([], undefined, 'compat')).name, 'legacy')
      assert.equal(legacy.events.filter(e => e[0] === 'submit').length, 1)
    } finally { legacy.unmount() }
  }
})
