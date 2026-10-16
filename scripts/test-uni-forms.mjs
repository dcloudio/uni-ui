import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import * as v from '../pages/uni-ui/forms/valibot-local.mjs'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryDirectory = resolve(scriptDirectory, '..')
const validatorPath = resolve(repositoryDirectory, 'uni_modules/uni-forms/components/uni-forms/validate.js')
const validatorSource = await readFile(validatorPath, 'utf8')
const validatorHash = createHash('sha256').update(validatorSource).digest('hex')

assert.equal(
	validatorHash,
	'1838d56ccfe191d5cdef03474a843d3944d363f8bb8e0b9dee27568c67c72ff9',
	'legacy validate.js changed; update it only with an explicit compatibility review'
)

const module = { exports: {} }
runInNewContext(validatorSource.replace('export default SchemaValidator', 'module.exports = SchemaValidator'), {
	module,
	exports: module.exports,
	Promise,
	RegExp,
	Set,
	Date,
	Array,
	Object,
	Number,
	String,
	Boolean,
	Math,
	JSON,
	isNaN
})

const Validator = module.exports

async function validate(rules, value, allData = { field: value }) {
	const validator = new Validator({ field: rules })
	return validator.validateUpdate({ field: value }, allData)
}

assert.equal((await validate({ label: '姓名', rules: [{ required: true }] }, '')).errorMessage, '姓名必填')
assert.equal(await validate({ label: '年龄', rules: [{ format: 'int' }] }, 0), null)
assert.equal(await validate({ label: '启用', rules: [{ format: 'bool' }] }, false), null)

let receivedData = null
assert.equal(await validate({
	label: '邮箱',
	rules: [{
		validateFunction: async (rule, value, allData) => {
			receivedData = allData
			return value == 'ok' ? null : 'invalid'
		}
	}]
}, 'ok', { field: 'ok', other: 1 }), null)
assert.deepEqual(receivedData, { field: 'ok', other: 1 })

const profileSchema = v.object({
	name: v.pipe(v.string(), v.minLength(2)),
	age: v.pipe(v.number(), v.integer(), v.minValue(18)),
	termsAccepted: v.literal(true)
})
const standardPass = await profileSchema['~standard'].validate({ name: 'Li', age: 20, termsAccepted: true })
assert.equal(standardPass.issues, undefined)
assert.equal(standardPass.value.name, 'Li')

const standardFail = await profileSchema['~standard'].validate({ name: 'L', age: 17, termsAccepted: false })
assert.ok(Array.isArray(standardFail.issues))
assert.ok(standardFail.issues.length >= 3)

const asyncSchema = v.pipeAsync(
	v.object({ username: v.string() }),
	v.checkAsync(async ({ username }) => username != 'taken', 'username is already used')
)
const asyncFail = await asyncSchema['~standard'].validate({ username: 'taken' })
assert.ok(Array.isArray(asyncFail.issues))
assert.equal(asyncFail.issues[0].message, 'username is already used')

console.log('uni-forms legacy and Valibot Standard Schema regression checks passed')
