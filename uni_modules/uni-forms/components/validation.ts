import LegacyValidator from './uni-forms/validate.js'
import { normalizePath, pathKey } from './common'
import type {
	UniFormIssue,
	UniFormPath,
	UniFormPathToken,
	UniFormRule,
	UniFormRuleGroup,
	UniFormTrigger
} from './common'

const defaultMessage = '验证错误'

function isUnsafeRuleKey(key: string): boolean {
	return key == '__proto__' || key == 'prototype' || key == 'constructor'
}

function groupRules(group: UniFormRuleGroup | UniFormRule[] | null | undefined): UniFormRule[] {
	if (Array.isArray(group)) {
		return group
	}
	return group?.rules ?? []
}

function cloneLegacyRule(rule: UniFormRule): UniFormRule {
	const result: any = {}
	if (rule == null || typeof rule != 'object') {
		return result as UniFormRule
	}
	Object.keys(rule).forEach((key: string) => {
		if (!isUnsafeRuleKey(key)) {
			result[key] = (rule as any)[key]
		}
	})
	return result as UniFormRule
}

function cloneLegacyGroup(group: UniFormRuleGroup | UniFormRule[] | null | undefined): UniFormRuleGroup | UniFormRule[] {
	if (Array.isArray(group)) {
		return group.map((rule: UniFormRule): UniFormRule => cloneLegacyRule(rule))
	}
	const result: any = {}
	if (group != null && typeof group == 'object') {
		Object.keys(group).forEach((key: string) => {
			if (isUnsafeRuleKey(key) || key == 'rules') {
				return
			}
			result[key] = (group as any)[key]
		})
	}
	result.rules = groupRules(group).map((rule: UniFormRule): UniFormRule => cloneLegacyRule(rule))
	return result as UniFormRuleGroup
}

export function normalizeLegacyValue(value: any, group: UniFormRuleGroup | UniFormRule[] | null | undefined): any {
	const rules = groupRules(group)
	const numericRule = rules.find((rule: UniFormRule): boolean =>
		rule.format == 'int' || rule.format == 'double' || rule.format == 'number' || rule.format == 'timestamp'
	)
	if (numericRule != null) {
		if (!value && value !== 0) {
			value = null
		} else {
			const numberValue = Number(value)
			if (!isNaN(numberValue)) {
				value = numberValue
			}
		}
	}
	const booleanRule = rules.find((rule: UniFormRule): boolean => rule.format == 'boolean' || rule.format == 'bool')
	if (booleanRule != null && typeof value != 'boolean') {
		value = false
	}
	return value
}

function triggerForRule(rule: UniFormRule): UniFormTrigger | null {
	return rule.validateTrigger || rule.trigger || null
}

function groupForTrigger(
	group: UniFormRuleGroup | UniFormRule[] | null | undefined,
	trigger: UniFormTrigger
): UniFormRuleGroup | UniFormRule[] {
	const rules = groupRules(group)
	if (trigger == 'submit') {
		return group ?? []
	}
	const filtered = rules.filter((rule: UniFormRule): boolean => {
		const configured = triggerForRule(rule)
		return configured == null || configured == trigger
	})
	if (Array.isArray(group)) {
		return filtered
	}
	const result: any = {}
	if (group != null && !Array.isArray(group)) {
		Object.keys(group).forEach((key: string) => {
			if (!isUnsafeRuleKey(key)) {
				result[key] = group[key]
			}
		})
	}
	result.rules = filtered
	return result
}

export function hasLegacyRulesForTrigger(
	group: UniFormRuleGroup | UniFormRule[] | null | undefined,
	trigger: UniFormTrigger
): boolean {
	return groupRules(groupForTrigger(group, trigger)).length > 0
}

export function createLegacyValidator(
	rules: Record<string, UniFormRuleGroup | UniFormRule[]>
): any {
	const Constructor: any = LegacyValidator as any
	const safeRules: Record<string, UniFormRuleGroup | UniFormRule[]> = Object.create(null) as Record<string, UniFormRuleGroup | UniFormRule[]>
	Object.keys(rules ?? {}).forEach((key: string) => {
		if (!isUnsafeRuleKey(key)) {
			safeRules[key] = cloneLegacyGroup(rules[key])
		}
	})
	return new Constructor(safeRules)
}

function issueFromLegacyResult(result: any, name: UniFormPath): UniFormIssue | null {
	if (result == null || result.errorMessage == null) {
		return null
	}
	return {
		key: pathKey(name),
		path: normalizePath(name),
		errorMessage: result.errorMessage.toString() || defaultMessage,
		source: 'legacy'
	}
}

export async function validateLegacyRules(
	value: any,
	group: UniFormRuleGroup | UniFormRule[] | null | undefined,
	trigger: UniFormTrigger,
	allData: any,
	defaultLabel: string,
	name: UniFormPath,
	validator?: any
): Promise<UniFormIssue | null> {
	const activeGroup = groupForTrigger(group, trigger)
	const rules = groupRules(activeGroup)
	const key = pathKey(name)
	if (rules.length == 0 || key == '') {
		return null
	}
	const schema: Record<string, UniFormRuleGroup | UniFormRule[]> = Object.create(null) as Record<string, UniFormRuleGroup | UniFormRule[]>
	const safeGroup = cloneLegacyGroup(activeGroup)
	if (Array.isArray(safeGroup)) {
		schema[key] = { label: defaultLabel, rules: safeGroup }
	} else {
		if (safeGroup.label == null) {
			safeGroup.label = defaultLabel
		}
		schema[key] = safeGroup
	}
	const fieldValidator = validator != null && trigger == 'submit'
		? validator
		: createLegacyValidator(schema)
	try {
		const result = await fieldValidator.validateUpdate({ [key]: value }, allData)
		return issueFromLegacyResult(result, name)
	} catch (error) {
		const errorValue = error as any
		return {
			key,
			path: normalizePath(name),
			errorMessage: errorValue != null && errorValue.message != null
				? errorValue.message.toString()
				: defaultMessage,
			source: 'legacy'
		}
	}
}

function standardIssuePath(issue: any): UniFormPathToken[] {
	if (!Array.isArray(issue?.path)) {
		return []
	}
	return issue.path.map((item: any): UniFormPathToken => {
		if (item == null) {
			return ''
		}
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
			errorMessage: errorValue != null && errorValue.message != null
				? errorValue.message.toString()
				: defaultMessage,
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
			errorMessage: issue.message == null ? defaultMessage : issue.message.toString(),
			source: 'standard'
		}
	})
}
