import { isEmptyValue, normalizePath, pathKey } from './common'
import type {
	UniFormIssue,
	UniFormPath,
	UniFormPathToken,
	UniFormRule,
	UniFormRuleGroup,
	UniFormTrigger
} from './common'

const emailPattern = /^\S+?@\S+?\.\S+?$/
const urlPattern = /^(?:(?:https?|ftp):\/\/|\/\/)[^\s]+$/i

const defaultMessages: Record<string, string> = {
	required: '{label}必填',
	enum: '{label}超出范围',
	typeError: '{label}类型无效',
	pattern: '{label}格式不匹配',
	minimum: '{label}不能小于{minimum}',
	maximum: '{label}不能大于{maximum}',
	minLength: '{label}长度不能少于{minLength}',
	maxLength: '{label}长度不能超过{maxLength}',
	default: '验证错误'
}

function getMessage(rule: UniFormRule, fallback: string, label: string): string {
	let message = rule.errorMessage || rule.message || fallback
	if (message == '') {
		message = defaultMessages.default
	}
	const values: Record<string, any> = {
		label,
		minimum: rule.minimum,
		maximum: rule.maximum,
		minLength: rule.minLength,
		maxLength: rule.maxLength,
		value: ''
	}
	for (const key in values) {
		message = message.replace(new RegExp('\\{' + key + '\\}', 'g'), values[key] == null ? '' : values[key].toString())
	}
	return message
}

function typeMatches(value: any, format: string): boolean {
	if (format == 'int' || format == 'integer') {
		return typeof value == 'number' && isFinite(value) && Math.floor(value) == value
	}
	if (format == 'double' || format == 'number' || format == 'long') {
		return typeof value == 'number' && isFinite(value)
	}
	if (format == 'float') {
		return typeof value == 'number' && isFinite(value) && Math.floor(value) != value
	}
	if (format == 'bool' || format == 'boolean') {
		return typeof value == 'boolean'
	}
	if (format == 'string' || format == 'password') {
		return typeof value == 'string'
	}
	if (format == 'array') {
		return Array.isArray(value)
	}
	if (format == 'object') {
		return typeof value == 'object' && value != null && !Array.isArray(value)
	}
	if (format == 'email') {
		return typeof value == 'string' && emailPattern.test(value) && value.length < 255
	}
	if (format == 'url') {
		return typeof value == 'string' && urlPattern.test(value)
	}
	if (format == 'url-https') {
		return typeof value == 'string' && value.indexOf('https://') == 0 && urlPattern.test(value)
	}
	if (format == 'url-scheme') {
		return typeof value == 'string' && value.indexOf('://') == 0
	}
	if (format == 'url-web') {
		return false
	}
	if (format == 'file') {
		return typeof value == 'object' && value != null && typeof value.url == 'string'
	}
	if (format == 'idcard') {
		return typeof value == 'string' && /^[1-9]\d{5}(18|19|20|21|22|23)\d{2}((0[1-9])|(10|11|12))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(value)
	}
	if (format == 'timestamp') {
		return typeof value == 'number' && isFinite(value) && Math.floor(value) == value && Math.abs(value).toString().length <= 16
	}
	if (format == 'date') {
		return value instanceof Date
	}
	return true
}

function ruleTrigger(rule: UniFormRule): UniFormTrigger | null {
	return rule.validateTrigger || rule.trigger || null
}

function matchesTrigger(rule: UniFormRule, trigger: UniFormTrigger): boolean {
	if (trigger == 'submit') {
		return true
	}
	const configured = ruleTrigger(rule)
	return configured == null || configured == trigger
}

export function hasLegacyRulesForTrigger(
	group: UniFormRuleGroup | UniFormRule[] | null | undefined,
	trigger: UniFormTrigger
): boolean {
	const rules = groupRules(group)
	if (trigger == 'submit') {
		return rules.length > 0
	}
	return rules.some((rule: UniFormRule): boolean => matchesTrigger(rule, trigger))
}

async function validateRule(rule: UniFormRule, value: any, allData: any, label: string): Promise<string | null> {
	if (rule.required && isEmptyValue(value, rule.format)) {
		return getMessage(rule, defaultMessages.required, label)
	}
	if (!rule.required && isEmptyValue(value, rule.format)) {
		return null
	}

	if (rule.range != null) {
		const allowed = rule.range.map((item: any): any => {
			return item != null && typeof item == 'object' && item.value !== undefined ? item.value : item
		})
		const valid = Array.isArray(value)
			? value.every((item: any): boolean => allowed.indexOf(item) >= 0)
			: allowed.indexOf(value) >= 0
		if (!valid) {
			return getMessage(rule, defaultMessages.enum, label)
		}
	}

	if (rule.format != null && !typeMatches(value, rule.format)) {
		return getMessage(rule, defaultMessages.typeError, label)
	}
	if (rule.arrayType != null) {
		const validArray = Array.isArray(value) && value.every((item: any): boolean => typeMatches(item, rule.arrayType as string))
		if (!validArray) {
			return getMessage(rule, defaultMessages.typeError, label)
		}
	}

	if (rule.pattern != null) {
		let expression: RegExp
		try {
			expression = rule.pattern instanceof RegExp ? rule.pattern : new RegExp(rule.pattern.toString())
		} catch (error) {
			return getMessage(rule, defaultMessages.pattern, label)
		}
		if (!expression.test(value == null ? '' : value.toString())) {
			return getMessage(rule, defaultMessages.pattern, label)
		}
	}

	if (rule.minimum !== undefined && (typeof value != 'number' || (rule.exclusiveMinimum == true ? value <= rule.minimum : value < rule.minimum))) {
		return getMessage(rule, defaultMessages.minimum, label)
	}
	if (rule.maximum !== undefined && (typeof value != 'number' || (rule.exclusiveMaximum == true ? value >= rule.maximum : value > rule.maximum))) {
		return getMessage(rule, defaultMessages.maximum, label)
	}

	if (rule.minLength !== undefined || rule.maxLength !== undefined) {
		if (!Array.isArray(value) && typeof value != 'string') {
			return getMessage(rule, defaultMessages.typeError, label)
		}
		if (rule.minLength !== undefined && value.length < rule.minLength) {
			return getMessage(rule, defaultMessages.minLength, label)
		}
		if (rule.maxLength !== undefined && value.length > rule.maxLength) {
			return getMessage(rule, defaultMessages.maxLength, label)
		}
	}

	if (rule.validateExpr != null) {
		try {
			const expressionResult = await rule.validateExpr(value, allData, Date.now())
			if (expressionResult === false || typeof expressionResult == 'string') {
				return getMessage(rule, expressionResult === false ? defaultMessages.default : expressionResult, label)
			}
		} catch (error) {
			const errorValue = error as any
			return getMessage(rule, errorValue != null && errorValue.message != null ? errorValue.message.toString() : defaultMessages.default, label)
		}
	}

	if (rule.validateFunction != null) {
		try {
			let callbackMessage: any = null
			const result = await rule.validateFunction(rule, value, allData, (message: any): void => {
				callbackMessage = message
			})
			if (callbackMessage != null && callbackMessage !== '') {
				return getMessage(rule, callbackMessage.toString(), label)
			}
			if (result === false || typeof result == 'string') {
				return getMessage(rule, result === false ? defaultMessages.default : result, label)
			}
		} catch (error) {
			const errorValue = error as any
			return getMessage(rule, errorValue != null && errorValue.message != null ? errorValue.message.toString() : defaultMessages.default, label)
		}
	}

	return null
}

function groupRules(group: UniFormRuleGroup | UniFormRule[] | null | undefined): UniFormRule[] {
	if (Array.isArray(group)) {
		return group
	}
	return group?.rules ?? []
}

export async function validateLegacyRules(
	value: any,
	group: UniFormRuleGroup | UniFormRule[] | null | undefined,
	trigger: UniFormTrigger,
	allData: any,
	defaultLabel: string,
	name: UniFormPath
): Promise<UniFormIssue | null> {
	const rules = groupRules(group)
	if (rules.length == 0) {
		return null
	}
	const label = (!Array.isArray(group) && group?.label) ? group.label : defaultLabel
	for (const rule of rules) {
		if (!matchesTrigger(rule, trigger)) {
			continue
		}
		const message = await validateRule(rule, value, allData, label)
		if (message != null) {
			return {
				key: pathKey(name),
				path: normalizePath(name),
				errorMessage: message,
				source: 'legacy'
			}
		}
	}
	return null
}

function standardIssuePath(issue: any): UniFormPathToken[] {
	if (!Array.isArray(issue?.path)) {
		return []
	}
	return issue.path.map((item: any): UniFormPathToken => {
		if (item != null && typeof item == 'object' && item.key !== undefined) {
			return typeof item.key == 'number' ? item.key : item.key.toString()
		}
		return typeof item == 'number' ? item : item.toString()
	})
}

export async function validateStandardSchema(schema: any, value: any): Promise<UniFormIssue[]> {
	if (schema == null || schema['~standard'] == null || typeof schema['~standard'].validate != 'function') {
		return []
	}
	let result: any
	try {
		result = await schema['~standard'].validate(value)
	} catch (error) {
		const errorValue = error as any
		return [{
			key: '',
			path: [],
			errorMessage: errorValue != null && errorValue.message != null ? errorValue.message.toString() : defaultMessages.default,
			source: 'standard'
		}]
	}
	if (result == null || !Array.isArray(result.issues)) {
		return []
	}
	return result.issues.map((issue: any): UniFormIssue => {
		const path = standardIssuePath(issue)
		return {
			key: pathKey(path),
			path,
			errorMessage: issue.message || defaultMessages.default,
			source: 'standard'
		}
	})
}
