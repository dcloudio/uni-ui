const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { createFormsFixture } = require('./fixture.cjs')

const required = { 'zh-Hans': 'Name必填', 'zh-Hant': 'Name必填', en: 'Name is required', fr: 'Name est obligatoire', la: 'Name requiritur', ja: 'Name is required' }
async function failure(c) {
  let issues
  try { await c.form.validate() } catch (value) { issues = value }
  assert.ok(Array.isArray(issues)); await c.flush()
  return issues[0].errorMessage
}
for (const [locale, expected] of Object.entries(required)) test(`registered Forms/FormItem defaults follow ${locale}`, async () => {
  const c = createFormsFixture(locale).mount({ rules: { name: { label: 'Name', rules: [{ required: true }] } } })
  try {
    assert.equal(await failure(c), expected)
    assert.equal(c.field.message, expected)
    assert.equal(c.events.filter(e => e[0] === 'validate').length, 1)
    c.form.setValue('name', 'valid'); await c.flush()
    assert.equal((await c.form.validate()).name, 'valid')
  } finally { c.unmount() }
})
test('cached field validator follows changed application language without changing rules', async () => {
  const f = createFormsFixture('en'), c = f.mount({ rules: { name: { label: 'Name', rules: [{ required: true }] } } })
  try {
    assert.equal(await failure(c), required.en)
    f.setLanguage('fr-CA'); assert.equal(await failure(c), required.fr)
    f.setLanguage('zh-TW'); assert.equal(await failure(c), required['zh-Hant'])
    f.setLanguage('unknown'); assert.equal(await failure(c), required.en)
  } finally { c.unmount() }
})
test('explicit business errorMessage and dynamic rule replacement stay authoritative', async () => {
  const c = createFormsFixture('fr').mount({ rules: { name: { label: 'Name', rules: [{ required: true, errorMessage: '业务文案 {label}' }] } } })
  try {
    assert.equal(await failure(c), '业务文案 Name')
    c.form.setRules({ name: { label: 'Name', rules: [{ required: true, errorMessage: 'Configured message' }] } })
    assert.equal(await failure(c), 'Configured message')
    c.form.setRules(null); assert.equal(await failure(c), '业务文案 Name')
  } finally { c.unmount() }
})
test('custom function and Standard Schema messages are not translated', async () => {
  const c = createFormsFixture('fr').mount({ rules: { name: { label: 'Name', rules: [{ validateFunction: async () => 'Server text' }] } } }, {}, { name: 'value' })
  try {
    assert.equal(await failure(c), 'Server text')
    c.form.setRules({ name: { label: 'Name', rules: [] } })
    c.formProps.schema = { '~standard': { version: 1, vendor: 'fixture', validate: () => ({ issues: [{ path: ['name'], message: 'Schema text' }] }) } }
    await c.flush(); assert.equal(await failure(c), 'Schema text')
  } finally { c.unmount() }
})

const ruleMessages = {
  'zh-Hans': ['Name类型无效', 'Name长度不能少于4', 'Name不能大于10', 'Name格式不匹配', 'Name超出范围'],
  'zh-Hant': ['Name類型無效', 'Name長度不能少於4', 'Name不能大於10', 'Name格式不符', 'Name超出範圍'],
  en: ['Name has an invalid type', 'Name must have a length of at least 4', 'Name must be at most 10', 'Name does not match the pattern', 'Name is outside the allowed range'],
  fr: ['Le type de Name est invalide', 'La longueur de Name doit être au moins 4', 'Name doit être au plus 10', 'Name ne correspond pas au modèle', 'Name est hors de la plage autorisée'],
  la: ['Typus Name invalidus est', 'Longitudo Name saltem 4 esse debet', 'Name ad summum 10 esse debet', 'Name formae non congruit', 'Name extra ambitum permissum est']
}
const ruleCases = [[{ format: 'email' }, 'bad'], [{ minLength: 4 }, 'abc'], [{ maximum: 10 }, 11], [{ pattern: '^UNI$' }, 'bad'], [{ range: ['a', 'b'] }, 'c']]
for (const [locale, expected] of Object.entries(ruleMessages)) test(`legacy rule categories retain algorithms and localized placeholders: ${locale}`, async () => {
  const f = createFormsFixture(locale)
  for (let i = 0; i < ruleCases.length; i++) {
    const [rule, value] = ruleCases[i], c = f.mount({ rules: { name: { label: 'Name', rules: [rule] } } }, {}, { name: value })
    try { assert.equal(await failure(c), expected[i]) } finally { c.unmount() }
  }
})
test('an in-flight validator keeps its own locale when another form changes language', async () => {
  const f = createFormsFixture('fr')
  let finish
  const c = f.mount({ rules: { name: { label: 'Name', rules: [{ validateFunction: () => new Promise(resolve => { finish = resolve }) }] } } }, {}, { name: 'value' })
  const pending = failure(c)
  await c.flush(); f.setLanguage('en')
  const other = f.mount({ rules: { name: { label: 'Name', rules: [{ required: true }] } } })
  try {
    assert.equal(await failure(other), required.en)
    finish(false); assert.equal(await pending, 'Échec de la validation')
  } finally { c.unmount(); other.unmount() }
})

test('localized factory captures its table without changing the vendor static default', async () => {
  const f = createFormsFixture('fr')
  const root = process.env.UNI_FORMS_TEST_ROOT || path.resolve(__dirname, '../../../uni_modules/uni-forms-x')
  const Vendor = f.load(path.join(root, 'components/uni-forms/validate.js')).default
  const { createLegacyValidator } = f.load(path.join(root, 'components/validation.ts'))
  const original = Vendor.message
  const rules = { name: { label: 'Name', rules: [{ required: true }] } }
  const localized = createLegacyValidator(rules)
  assert.equal(Vendor.message, original)
  assert.equal((await localized.validateUpdate({ name: '' })).errorMessage, 'Name est obligatoire')
  assert.equal((await new Vendor(rules).validateUpdate({ name: '' })).errorMessage, 'Name必填')
  assert.equal(Vendor.message, original)
})
