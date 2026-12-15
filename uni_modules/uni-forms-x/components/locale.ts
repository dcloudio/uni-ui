export type UniFormLocaleType = 'zh-Hans' | 'zh-Hant' | 'en' | 'fr' | 'la'

export type UniFormLocaleMessages = {
	modalTitle: string,
	validationErrorMessage: string
}

/**
 * 解析应用语言的地区/语言标识。
 * @param language appLanguage 原始值
 * @returns 支持的语言类型，无法识别时返回英文
 */
function resolveLocaleType(language : string) : UniFormLocaleType {
	const value = (language ?? '').toLowerCase()
	if (
		value.indexOf('zh-hant') == 0 ||
		value.indexOf('zh-tw') == 0 ||
		value.indexOf('zh-hk') == 0 ||
		value.indexOf('zh-mo') == 0
	) {
		return 'zh-Hant'
	}
	if (value.indexOf('zh') == 0) {
		return 'zh-Hans'
	}
	if (value.indexOf('fr') == 0) {
		return 'fr'
	}
	if (value.indexOf('la') == 0 || value.indexOf('lat') == 0) {
		return 'la'
	}
	return 'en'
}

/**
 * 取当前应用语言对应的内置文案。
 * @returns 组件内部使用的国际化文案
 */
export function getUniFormLocaleMessages() : UniFormLocaleMessages {
	const localeType = resolveLocaleType(uni.getAppBaseInfo().appLanguage)

	if (localeType == 'zh-Hans') {
		return {
			modalTitle: '提示',
			validationErrorMessage: '验证错误'
		}
	}

	if (localeType == 'zh-Hant') {
		return {
			modalTitle: '提示',
			validationErrorMessage: '驗證錯誤'
		}
	}

	if (localeType == 'fr') {
		return {
			modalTitle: 'Avertissement',
			validationErrorMessage: 'Erreur de validation'
		}
	}

	if (localeType == 'la') {
		return {
			modalTitle: 'Monitum',
			validationErrorMessage: 'Error validationis'
		}
	}

	return {
		modalTitle: 'Notice',
		validationErrorMessage: 'Validation error'
	}
}

// Stable per-locale tables also identify the language of cached legacy validators.
// Keep the legacy formatter's keys/placeholders; business rule messages win there.
const legacyMessages : Record<UniFormLocaleType, any> = {
	'zh-Hans': {
		TAG: '', default: '验证错误', defaultInvalid: '提交的字段{field}在数据库中并不存在',
		validateFunction: '验证无效', required: '{label}必填', enum: '{label}超出范围',
		timestamp: '{label}格式无效', whitespace: '{label}不能为空', typeError: '{label}类型无效',
		date: { format: '{label}日期{value}格式无效', parse: '{label}日期无法解析,{value}无效', invalid: '{label}日期{value}无效' },
		length: { minLength: '{label}长度不能少于{minLength}', maxLength: '{label}长度不能超过{maxLength}', range: '{label}必须介于{minLength}和{maxLength}之间' },
		number: { minimum: '{label}不能小于{minimum}', maximum: '{label}不能大于{maximum}', exclusiveMinimum: '{label}不能小于等于{minimum}', exclusiveMaximum: '{label}不能大于等于{maximum}', range: '{label}必须介于{minimum}and{maximum}之间' },
		pattern: { mismatch: '{label}格式不匹配' }
	},
	'zh-Hant': {
		TAG: '', default: '驗證錯誤', defaultInvalid: '提交的欄位{field}在資料庫中並不存在',
		validateFunction: '驗證無效', required: '{label}必填', enum: '{label}超出範圍',
		timestamp: '{label}格式無效', whitespace: '{label}不能為空', typeError: '{label}類型無效',
		date: { format: '{label}日期{value}格式無效', parse: '{label}日期無法解析，{value}無效', invalid: '{label}日期{value}無效' },
		length: { minLength: '{label}長度不能少於{minLength}', maxLength: '{label}長度不能超過{maxLength}', range: '{label}必須介於{minLength}和{maxLength}之間' },
		number: { minimum: '{label}不能小於{minimum}', maximum: '{label}不能大於{maximum}', exclusiveMinimum: '{label}不能小於等於{minimum}', exclusiveMaximum: '{label}不能大於等於{maximum}', range: '{label}必須介於{minimum}和{maximum}之間' },
		pattern: { mismatch: '{label}格式不符' }
	},
	en: {
		TAG: '', default: 'Validation error', defaultInvalid: 'The submitted field {field} does not exist in the database',
		validateFunction: 'Validation failed', required: '{label} is required', enum: '{label} is outside the allowed range',
		timestamp: '{label} has an invalid format', whitespace: '{label} cannot be empty', typeError: '{label} has an invalid type',
		date: { format: '{label}: invalid date format for {value}', parse: '{label}: cannot parse date {value}', invalid: '{label}: invalid date {value}' },
		length: { minLength: '{label} must have a length of at least {minLength}', maxLength: '{label} must have a length of at most {maxLength}', range: '{label} must have a length between {minLength} and {maxLength}' },
		number: { minimum: '{label} must be at least {minimum}', maximum: '{label} must be at most {maximum}', exclusiveMinimum: '{label} must be greater than {minimum}', exclusiveMaximum: '{label} must be less than {maximum}', range: '{label} must be between {minimum} and {maximum}' },
		pattern: { mismatch: '{label} does not match the pattern' }
	},
	fr: {
		TAG: '', default: 'Erreur de validation', defaultInvalid: 'Le champ soumis {field} n’existe pas dans la base de données',
		validateFunction: 'Échec de la validation', required: '{label} est obligatoire', enum: '{label} est hors de la plage autorisée',
		timestamp: 'Le format de {label} est invalide', whitespace: '{label} ne peut pas être vide', typeError: 'Le type de {label} est invalide',
		date: { format: '{label} : format de date invalide pour {value}', parse: '{label} : impossible d’analyser la date {value}', invalid: '{label} : date {value} invalide' },
		length: { minLength: 'La longueur de {label} doit être au moins {minLength}', maxLength: 'La longueur de {label} doit être au plus {maxLength}', range: 'La longueur de {label} doit être comprise entre {minLength} et {maxLength}' },
		number: { minimum: '{label} doit être au moins {minimum}', maximum: '{label} doit être au plus {maximum}', exclusiveMinimum: '{label} doit être supérieur à {minimum}', exclusiveMaximum: '{label} doit être inférieur à {maximum}', range: '{label} doit être compris entre {minimum} et {maximum}' },
		pattern: { mismatch: '{label} ne correspond pas au modèle' }
	},
	la: {
		TAG: '', default: 'Error validationis', defaultInvalid: 'Campus missus {field} in basi datorum non exstat',
		validateFunction: 'Validatio non successit', required: '{label} requiritur', enum: '{label} extra ambitum permissum est',
		timestamp: 'Forma {label} invalida est', whitespace: '{label} vacuum esse non potest', typeError: 'Typus {label} invalidus est',
		date: { format: '{label}: forma diei {value} invalida est', parse: '{label}: dies {value} interpretari non potest', invalid: '{label}: dies {value} invalidus est' },
		length: { minLength: 'Longitudo {label} saltem {minLength} esse debet', maxLength: 'Longitudo {label} ad summum {maxLength} esse debet', range: 'Longitudo {label} inter {minLength} et {maxLength} esse debet' },
		number: { minimum: '{label} saltem {minimum} esse debet', maximum: '{label} ad summum {maximum} esse debet', exclusiveMinimum: '{label} maius quam {minimum} esse debet', exclusiveMaximum: '{label} minus quam {maximum} esse debet', range: '{label} inter {minimum} et {maximum} esse debet' },
		pattern: { mismatch: '{label} formae non congruit' }
	}
}

/**
 * 通过旧校验器现有 message 入口提供当前应用语言的内置规则文案。
 * @returns 稳定的语言表；未知语言使用英文，使用者提供的文案不翻译
 */
export function getUniFormLegacyMessages() : any {
	return legacyMessages[resolveLocaleType(uni.getAppBaseInfo().appLanguage)]
}
