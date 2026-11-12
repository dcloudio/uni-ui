import { createHash } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { DOMParser } from '@xmldom/xmldom'
import svg2ttf from 'svg2ttf'
import svgpath from 'svgpath'
import { optimize } from 'svgo'
import { encode, init } from 'woff2-encode-wasm'

const require = createRequire(import.meta.url)
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))

export const toolsDir = path.resolve(SCRIPT_DIR, '..')
export const rootDir = path.resolve(toolsDir, '..', '..')
export const svgDir = path.join(toolsDir, 'svg')
export const manifestPath = path.join(toolsDir, 'manifest.json')
export const baselinePath = path.join(toolsDir, 'compatibility-baseline.json')
export const componentDir = path.join(rootDir, 'uni_modules', 'uni-icons-x', 'components', 'uni-icons')
export const outputPaths = {
	ttf: path.join(componentDir, 'uniicons.ttf'),
	woff2: path.join(componentDir, 'uniicons.woff2'),
	iconsTs: path.join(componentDir, 'icons.ts'),
	iconCss: path.join(componentDir, 'uni-icons.css'),
	component: path.join(componentDir, 'uni-icons.uvue'),
	demoTypes: path.join(rootDir, 'pages', 'uni-ui', 'icons', 'icons_type.uts')
}

export const ICON_NAME_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const CODEPOINT_RE = /^[0-9A-F]{4,6}$/
const GENERATED_START = '\t/* @uni-icons-generated-start */'
const GENERATED_END = '\t/* @uni-icons-generated-end */'
const FONT_TIMESTAMP = 1609459200
const WOFF2_WASM_PATH = require.resolve('woff2-encode-wasm/encoder.wasm')

let woff2Ready

export async function readJson(filePath) {
	return JSON.parse(await readFile(filePath, 'utf8'))
}

export async function writeJsonAtomic(filePath, value) {
	await writeFileAtomic(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

export async function writeFileAtomic(filePath, value) {
	const temporaryPath = `${filePath}.tmp-${process.pid}`
	await writeFile(temporaryPath, value)
	await rename(temporaryPath, filePath)
}

export function sha256(value) {
	return createHash('sha256').update(value).digest('hex')
}

function parseCodepoint(value, label) {
	if (typeof value !== 'string' || !CODEPOINT_RE.test(value)) {
		throw new Error(`${label} must be an uppercase hexadecimal codepoint.`)
	}
	const codepoint = Number.parseInt(value, 16)
	if (codepoint < 0xe000 || codepoint > 0xf8ff) {
		throw new Error(`${label} must be in the Unicode private-use range E000-F8FF.`)
	}
	return codepoint
}

function assertIconName(name, label) {
	if (typeof name !== 'string' || !ICON_NAME_RE.test(name)) {
		throw new Error(`${label} must use lowercase kebab-case.`)
	}
}

export function collectMappings(manifest) {
	const mappings = []
	for (const glyph of manifest.glyphs) {
		mappings.push({ name: glyph.name, codepoint: glyph.codepoint, target: glyph.name })
		for (const alias of glyph.aliases) {
			mappings.push({ name: alias, codepoint: glyph.codepoint, target: glyph.name })
		}
	}
	for (const mapping of manifest.reservedMappings) {
		mappings.push({ ...mapping, target: null })
	}
	return mappings.sort((left, right) => left.name.localeCompare(right.name, 'en'))
}

export async function validateManifest(manifest, baseline, options = {}) {
	if (manifest.schemaVersion !== 1 || baseline.schemaVersion !== 1) {
		throw new Error('Unsupported uni-icons manifest or compatibility schema version.')
	}
	if (manifest.profile !== 'reduced' && manifest.profile !== 'full') {
		throw new Error('Manifest profile must be reduced or full.')
	}
	if (!Array.isArray(manifest.glyphs) || !Array.isArray(manifest.reservedMappings)) {
		throw new Error('Manifest glyphs and reservedMappings must be arrays.')
	}
	if (manifest.font.unitsPerEm !== 1024) {
		throw new Error('uni-icons currently requires a 1024-unit em square.')
	}
	if (!Number.isInteger(manifest.font.ascent) || !Number.isInteger(manifest.font.descent)) {
		throw new Error('Font ascent and descent must be integers.')
	}

	const names = new Map()
	const codepoints = new Map()
	const files = new Set()
	for (const glyph of manifest.glyphs) {
		assertIconName(glyph.name, 'Glyph name')
		const codepoint = parseCodepoint(glyph.codepoint, `Codepoint for ${glyph.name}`)
		if (names.has(glyph.name)) throw new Error(`Duplicate public icon name: ${glyph.name}`)
		if (codepoints.has(codepoint)) throw new Error(`Duplicate glyph codepoint U+${glyph.codepoint}: ${glyph.name}`)
		if (glyph.file !== `${glyph.name}.svg` || path.basename(glyph.file) !== glyph.file) {
			throw new Error(`Glyph ${glyph.name} must use svg/${glyph.name}.svg.`)
		}
		if (files.has(glyph.file)) throw new Error(`Duplicate SVG source: ${glyph.file}`)
		if (!Number.isInteger(glyph.advanceWidth) || glyph.advanceWidth <= 0) {
			throw new Error(`Glyph ${glyph.name} has an invalid advanceWidth.`)
		}
		if (!Array.isArray(glyph.aliases)) throw new Error(`Glyph ${glyph.name} aliases must be an array.`)
		names.set(glyph.name, glyph.codepoint)
		codepoints.set(codepoint, glyph.name)
		files.add(glyph.file)
		for (const alias of glyph.aliases) {
			assertIconName(alias, `Alias for ${glyph.name}`)
			if (names.has(alias)) throw new Error(`Duplicate public icon name: ${alias}`)
			names.set(alias, glyph.codepoint)
		}
	}

	for (const mapping of manifest.reservedMappings) {
		assertIconName(mapping.name, 'Reserved mapping name')
		const codepoint = parseCodepoint(mapping.codepoint, `Reserved codepoint for ${mapping.name}`)
		if (names.has(mapping.name)) throw new Error(`Duplicate public icon name: ${mapping.name}`)
		if (codepoints.has(codepoint)) {
			throw new Error(`Reserved mapping ${mapping.name} cannot reuse a glyph codepoint.`)
		}
		names.set(mapping.name, mapping.codepoint)
	}

	for (const [name, codepoint] of Object.entries(baseline.mappings)) {
		if (!names.has(name)) throw new Error(`Compatibility violation: public name ${name} was removed.`)
		if (names.get(name) !== codepoint) {
			throw new Error(`Compatibility violation: ${name} changed from U+${codepoint} to U+${names.get(name)}.`)
		}
	}
	for (const codepoint of baseline.glyphCodepoints) {
		if (!codepoints.has(Number.parseInt(codepoint, 16))) {
			throw new Error(`Compatibility violation: glyph U+${codepoint} was removed.`)
		}
	}
	for (const codepoint of baseline.retiredCodepoints) {
		if (codepoints.has(Number.parseInt(codepoint, 16))) {
			throw new Error(`Compatibility violation: retired codepoint U+${codepoint} was reused.`)
		}
	}

	const demoHiddenNames = manifest.demo?.hiddenNames || []
	if (!Array.isArray(demoHiddenNames)) {
		throw new Error('Manifest demo.hiddenNames must be an array.')
	}
	const hiddenNames = new Set()
	for (const name of demoHiddenNames) {
		assertIconName(name, 'Demo hidden name')
		if (!names.has(name)) throw new Error(`Demo hidden name ${name} is not a public icon name.`)
		if (hiddenNames.has(name)) throw new Error(`Duplicate demo hidden name: ${name}`)
		hiddenNames.add(name)
	}
	const demoOrder = manifest.demo?.order || []
	if (!Array.isArray(demoOrder)) {
		throw new Error('Manifest demo.order must be an array.')
	}
	const orderedNames = new Set()
	for (const name of demoOrder) {
		assertIconName(name, 'Demo ordered name')
		if (!names.has(name)) throw new Error(`Demo ordered name ${name} is not a public icon name.`)
		if (hiddenNames.has(name)) throw new Error(`Demo ordered name ${name} is also hidden.`)
		if (orderedNames.has(name)) throw new Error(`Duplicate demo ordered name: ${name}`)
		orderedNames.add(name)
	}

	const nextCodepoint = parseCodepoint(manifest.allocation.nextCodepoint, 'allocation.nextCodepoint')
	if (codepoints.has(nextCodepoint)) throw new Error('allocation.nextCodepoint is already in use.')

	if (options.readSvg !== false) {
		for (const glyph of manifest.glyphs) {
			const source = await readFile(path.join(svgDir, glyph.file), 'utf8')
			const normalized = normalizeSvg(source)
			if (normalized !== source) {
				throw new Error(`SVG source ${glyph.file} is not normalized. Replace it through the studio before building.`)
			}
		}
	}
	return { names, codepoints }
}

function parseSvg(source) {
	const parseErrors = []
	const document = new DOMParser({
		onError: (level, message) => {
			if (level !== 'warning') parseErrors.push(message)
		}
	}).parseFromString(source, 'image/svg+xml')
	if (parseErrors.length > 0 || document.documentElement.tagName !== 'svg') {
		throw new Error('The uploaded file is not valid SVG.')
	}
	return document
}

function getPathDataFromNormalizedSvg(source) {
	const document = parseSvg(source)
	const root = document.documentElement
	if (root.getAttribute('viewBox') !== '0 0 1024 1024') {
		throw new Error('Normalized SVG must use viewBox="0 0 1024 1024".')
	}
	const paths = Array.from(document.getElementsByTagName('path'))
	if (paths.length !== 1) throw new Error('Normalized SVG must contain one merged path.')
	const pathData = paths[0].getAttribute('d')
	if (!pathData) throw new Error('SVG path data is empty.')
	return pathData
}

function validatePathGeometry(pathData) {
	const xValues = []
	const yValues = []
	svgpath(pathData).abs().unshort().unarc().iterate((segment, _index, x, y) => {
		const command = segment[0]
		if (command === 'Z') return
		if (command === 'H') {
			xValues.push(segment[1])
			yValues.push(y)
			return
		}
		if (command === 'V') {
			xValues.push(x)
			yValues.push(segment[1])
			return
		}
		for (let offset = 1; offset + 1 < segment.length; offset += 2) {
			xValues.push(segment[offset])
			yValues.push(segment[offset + 1])
		}
	})
	if (xValues.length === 0 || yValues.length === 0) throw new Error('SVG outline has no coordinates.')
	const minX = Math.min(...xValues)
	const maxX = Math.max(...xValues)
	const minY = Math.min(...yValues)
	const maxY = Math.max(...yValues)
	if (maxX - minX <= 1 || maxY - minY <= 1) {
		throw new Error('SVG outline has no visible area.')
	}
	if (minX < -0.01 || minY < -0.01 || maxX > 1024.01 || maxY > 1024.01) {
		throw new Error('SVG outline must stay inside its viewBox.')
	}
}

export function normalizeSvg(source) {
	if (typeof source !== 'string' || source.length === 0 || source.length > 1024 * 1024) {
		throw new Error('SVG source must be between 1 byte and 1 MB.')
	}
	if (
		/<(?:script|foreignObject|image|use|style)\b/i.test(source) ||
		/(?:href|xlink:href)\s*=/i.test(source) ||
		/url\s*\(/i.test(source)
	) {
		throw new Error('SVG cannot contain scripts, embedded content, references, styles, or external URLs.')
	}

	const optimized = optimize(source, {
		multipass: true,
		plugins: [
			{ name: 'preset-default', params: { overrides: { removeViewBox: false, cleanupIds: true } } },
			'convertShapeToPath',
			'convertTransform',
			'mergePaths',
			'removeDimensions'
		]
	}).data
	const document = parseSvg(optimized)
	const root = document.documentElement
	const viewBox = root.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number)
	if (viewBox.length !== 4 || viewBox.some((value) => !Number.isFinite(value))) {
		throw new Error('SVG must define a numeric viewBox.')
	}
	const [minX, minY, width, height] = viewBox
	if (width <= 0 || height <= 0) throw new Error('SVG viewBox width and height must be positive.')

	const paths = Array.from(document.getElementsByTagName('path'))
	if (paths.length === 0) throw new Error('SVG must contain at least one visible path.')
	const pathParts = []
	for (const element of paths) {
		for (const attribute of [
			'transform', 'style', 'clip-path', 'mask', 'filter', 'opacity',
			'fill-opacity', 'stroke-opacity', 'fill-rule', 'clip-rule'
		]) {
			if (element.hasAttribute(attribute)) {
				throw new Error(`SVG path attribute ${attribute} cannot be represented safely in an icon font.`)
			}
		}
		const stroke = element.getAttribute('stroke')
		if (stroke && stroke !== 'none') throw new Error('Strokes must be converted to filled outlines before import.')
		if (element.getAttribute('fill') === 'none') {
			throw new Error('Paths with fill="none" cannot be represented in an icon font.')
		}
		const pathData = element.getAttribute('d')
		if (pathData) pathParts.push(pathData)
	}
	if (pathParts.length === 0) throw new Error('SVG path data is empty.')

	const scale = 1024 / Math.max(width, height)
	const offsetX = (1024 - width * scale) / 2
	const offsetY = (1024 - height * scale) / 2
	const normalizedPath = svgpath(pathParts.join(' '))
		.translate(-minX, -minY)
		.scale(scale)
		.translate(offsetX, offsetY)
		.abs()
		.unshort()
		.unarc()
		.round(3)
		.toString()
	if (!normalizedPath) throw new Error('SVG path normalization produced an empty outline.')
	validatePathGeometry(normalizedPath)
	return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">\n' +
		`  <path d="${normalizedPath}"/>\n` + '</svg>\n'
}

function escapeXml(value) {
	return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

async function createSvgFont(manifest, svgSources) {
	const { font } = manifest
	const glyphLines = []
	for (const glyph of manifest.glyphs) {
		const source = svgSources
			? svgSources[glyph.file]
			: await readFile(path.join(svgDir, glyph.file), 'utf8')
		if (typeof source !== 'string') throw new Error(`SVG source ${glyph.file} is missing.`)
		const svgPath = getPathDataFromNormalizedSvg(source)
		const fontPath = svgpath(svgPath).scale(1, -1).translate(0, font.ascent).round(3).toString()
		glyphLines.push(
			`      <glyph glyph-name="${escapeXml(glyph.name)}" unicode="&#x${glyph.codepoint};" ` +
			`horiz-adv-x="${glyph.advanceWidth}" d="${escapeXml(fontPath)}"/>`
		)
	}
	return [
		'<?xml version="1.0" standalone="no"?>',
		'<svg xmlns="http://www.w3.org/2000/svg">',
		'  <metadata>uni-icons open source font</metadata>',
		'  <defs>',
		`    <font id="${escapeXml(font.fileName)}" horiz-adv-x="${font.defaultAdvanceWidth}">`,
		`      <font-face font-family="${escapeXml(font.family)}" font-style="normal" font-weight="400" ` +
			`units-per-em="${font.unitsPerEm}" ascent="${font.ascent}" descent="${font.descent}" ` +
			'underline-position="10" underline-thickness="0"/>',
		`      <missing-glyph horiz-adv-x="${font.defaultAdvanceWidth}"/>`,
		...glyphLines,
		'    </font>',
		'  </defs>',
		'</svg>',
		''
	].join('\n')
}

function tableChecksum(buffer, offset, length) {
	let sum = 0
	for (let index = 0; index < Math.ceil(length / 4); index += 1) {
		const position = offset + index * 4
		let value = 0
		for (let byte = 0; byte < 4; byte += 1) {
			value = (value << 8) >>> 0
			if (position + byte < offset + length) value = (value + buffer[position + byte]) >>> 0
		}
		sum = (sum + value) >>> 0
	}
	return sum >>> 0
}

function patchFontMetrics(ttfBytes, manifest) {
	const buffer = Buffer.from(ttfBytes)
	const tableCount = buffer.readUInt16BE(4)
	const tables = new Map()
	for (let index = 0; index < tableCount; index += 1) {
		const recordOffset = 12 + index * 16
		const tag = buffer.toString('ascii', recordOffset, recordOffset + 4)
		tables.set(tag, {
			recordOffset,
			offset: buffer.readUInt32BE(recordOffset + 8),
			length: buffer.readUInt32BE(recordOffset + 12)
		})
	}
	for (const required of ['head', 'hhea', 'OS/2']) {
		if (!tables.has(required)) throw new Error(`Generated font is missing ${required}.`)
	}
	const head = tables.get('head')
	const hhea = tables.get('hhea')
	const os2 = tables.get('OS/2')
	buffer.writeInt16BE(manifest.font.lineGap, hhea.offset + 8)
	buffer.writeInt16BE(0, os2.offset + 72)
	buffer.writeUInt32BE(0, head.offset + 8)
	for (const table of tables.values()) {
		buffer.writeUInt32BE(tableChecksum(buffer, table.offset, table.length), table.recordOffset + 4)
	}
	let fontChecksum = 0
	for (let offset = 0; offset < buffer.length; offset += 4) {
		let value = 0
		for (let byte = 0; byte < 4; byte += 1) {
			value = (value << 8) >>> 0
			if (offset + byte < buffer.length) value = (value + buffer[offset + byte]) >>> 0
		}
		fontChecksum = (fontChecksum + value) >>> 0
	}
	buffer.writeUInt32BE((0xb1b0afba - fontChecksum) >>> 0, head.offset + 8)
	return buffer
}

const WOFF2_KNOWN_TAGS = [
	'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca',
	'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea',
	'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL',
	'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar',
	'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat',
	'Gloc', 'Feat', 'Sill'
]

function normalizeWoff2Padding(input) {
	const buffer = Buffer.from(input)
	if (buffer.length < 48 || buffer.toString('ascii', 0, 4) !== 'wOF2') {
		throw new Error('Generated WOFF2 has an invalid header.')
	}
	let offset = 48
	const readBase128 = () => {
		let value = 0
		for (let index = 0; index < 5; index += 1) {
			if (offset >= buffer.length) throw new Error('Generated WOFF2 has a truncated table directory.')
			const byte = buffer[offset++]
			value = value * 128 + (byte & 0x7f)
			if ((byte & 0x80) === 0) return value
		}
		throw new Error('Generated WOFF2 has an invalid UIntBase128 value.')
	}
	const tableCount = buffer.readUInt16BE(12)
	for (let index = 0; index < tableCount; index += 1) {
		if (offset >= buffer.length) throw new Error('Generated WOFF2 has a truncated table directory.')
		const flags = buffer[offset++]
		const tagIndex = flags & 0x3f
		let tag = WOFF2_KNOWN_TAGS[tagIndex]
		if (tagIndex === 0x3f) {
			if (offset + 4 > buffer.length) throw new Error('Generated WOFF2 has a truncated custom table tag.')
			tag = buffer.toString('ascii', offset, offset + 4)
			offset += 4
		}
		readBase128()
		const transformVersion = flags >> 6
		const transformed = tag === 'glyf' || tag === 'loca' ? transformVersion === 0 : transformVersion !== 0
		if (transformed) readBase128()
	}
	const compressedEnd = offset + buffer.readUInt32BE(20)
	const metadataOffset = buffer.readUInt32BE(28)
	const privateOffset = buffer.readUInt32BE(40)
	const nextBlockOffset = metadataOffset || privateOffset || buffer.length
	const paddingLength = nextBlockOffset - compressedEnd
	if (paddingLength < 0 || paddingLength > 3) {
		throw new Error('Generated WOFF2 has an invalid compressed-data boundary.')
	}
	buffer.fill(0, compressedEnd, nextBlockOffset)
	return buffer
}

function generateIconsTs(mappings) {
	const lines = [
		'/**',
		' * uni-icons name-to-Unicode map.',
		' * @generated by `npm run icons:build`; edit tools/uni-icons/manifest.json instead.',
		' */',
		'export const uniIconsMap = {'
	]
	for (const mapping of mappings) lines.push(`\t'${mapping.name}': '\\u${mapping.codepoint.toLowerCase()}',`)
	lines.push('}', '')
	lines.push(`export type IconsType = ${mappings.map(({ name }) => `'${name}'`).join(' | ')}`, '')
	return lines.join('\n')
}

function generateCss(mappings) {
	const lines = [
		'/**',
		' * uni-icons Web and mini-program pseudo classes.',
		' * @generated by `npm run icons:build`; edit tools/uni-icons/manifest.json instead.',
		' */'
	]
	for (const mapping of mappings) {
		lines.push(`.uni-icon-${mapping.name}::before {`)
		lines.push(`\tcontent: "\\${mapping.codepoint.toLowerCase()}";`)
		lines.push('}')
	}
	lines.push('')
	return lines.join('\n')
}

function updateComponentCss(componentSource) {
	let source = componentSource
	const markerStart = source.indexOf(GENERATED_START)
	const markerEnd = source.indexOf(GENERATED_END)
	if ((markerStart >= 0) !== (markerEnd >= 0) || markerEnd < markerStart) {
		throw new Error('uni-icons.uvue contains an incomplete legacy generated CSS block.')
	}
	if (markerStart >= 0) {
		const conditionalStart = source.lastIndexOf('\t/* #ifdef WEB || MP */', markerStart)
		const conditionalEnd = source.indexOf('\t/* #endif */', markerEnd) + '\t/* #endif */'.length
		if (conditionalStart < 0 || conditionalEnd < markerEnd) {
			throw new Error('Could not locate the legacy Web/MP icon CSS condition in uni-icons.uvue.')
		}
		source = `${source.slice(0, conditionalStart)}${source.slice(conditionalEnd)}`
	}
	const styleStart = source.lastIndexOf('<style>')
	if (styleStart < 0) throw new Error('Could not locate the style block in uni-icons.uvue.')
	const importBlock = "\t/* #ifdef WEB || MP */\n\t@import './uni-icons.css';\n\t/* #endif */"
	if (!source.includes("@import './uni-icons.css';")) {
		const insertionPoint = styleStart + '<style>'.length
		source = `${source.slice(0, insertionPoint)}\n${importBlock}${source.slice(insertionPoint)}`
	}
	return source.replace(/\n{3,}<\/style>/, '\n</style>')
}

function validateGeneratedComponent(componentSource) {
	const fontFaceStart = componentSource.indexOf('\t@font-face {')
	const fontFaceEnd = componentSource.indexOf('\n\t}', fontFaceStart)
	const importStart = componentSource.indexOf("\t@import './uni-icons.css';")
	if (
		fontFaceStart < 0 ||
		fontFaceEnd < 0 ||
		importStart < 0 ||
		importStart > fontFaceStart ||
		componentSource.includes(GENERATED_START) ||
		componentSource.includes(GENERATED_END) ||
		componentSource.includes('.uni-icon-arrow-') ||
		!componentSource.includes("src: url('./uniicons.woff2') format('woff2');") ||
		!componentSource.includes("src: url('./uniicons.ttf');")
	) {
		throw new Error('Generated uni-icons.uvue has an invalid font-face or pseudo-class structure.')
	}
}

function generateDemoTypes(mappings, manifest) {
	const hiddenNames = new Set(manifest.demo?.hiddenNames || [])
	const order = new Map((manifest.demo?.order || []).map((name, index) => [name, index]))
	const items = mappings
		.filter(({ name }) => !hiddenNames.has(name))
		.sort((left, right) => {
			const leftIndex = order.get(left.name)
			const rightIndex = order.get(right.name)
			if (leftIndex !== undefined && rightIndex !== undefined) return leftIndex - rightIndex
			if (leftIndex !== undefined) return -1
			if (rightIndex !== undefined) return 1
			return left.name.localeCompare(right.name, 'en')
		})
		.map(({ name, codepoint }) => ({ font_class: name, unicode: codepoint.toLowerCase() }))
	return [
		'/**',
		' * uni-icons demo data.',
		' * @generated by `npm run icons:build`; edit tools/uni-icons/manifest.json instead.',
		' */',
		'export type iconType = {',
		'\tfont_class : string',
		'\tunicode : string',
		'}',
		'',
		`export const iconlist = ${JSON.stringify(items, null, 2)}`,
		''
	].join('\n')
}

export async function generateAssets(manifest, baseline, { svgSources } = {}) {
	await validateManifest(manifest, baseline, { readSvg: !svgSources })
	if (svgSources) {
		for (const glyph of manifest.glyphs) {
			const source = svgSources[glyph.file]
			if (typeof source !== 'string' || normalizeSvg(source) !== source) {
				throw new Error(`SVG source ${glyph.file} is missing or is not normalized.`)
			}
		}
	}
	const mappings = collectMappings(manifest)
	const svgFont = await createSvgFont(manifest, svgSources)
	const rawTtf = svg2ttf(svgFont, {
		id: manifest.font.fileName,
		familyname: manifest.font.family,
		fullname: manifest.font.family,
		subfamilyname: 'Regular',
		copyright: 'Open source font distributed with uni-ui-x.',
		description: 'uni-icons font generated from repository SVG sources.',
		url: 'https://gitcode.com/dcloud/uni-ui-x',
		version: '1.0',
		ts: FONT_TIMESTAMP
	})
	const ttf = patchFontMetrics(rawTtf.buffer, manifest)
	if (!woff2Ready) woff2Ready = init(await readFile(WOFF2_WASM_PATH))
	await woff2Ready
	const woff2 = normalizeWoff2Padding(await encode(new Uint8Array(ttf)))
	const componentSource = await readFile(outputPaths.component, 'utf8')
	const generatedComponent = updateComponentCss(componentSource)
	validateGeneratedComponent(generatedComponent)
	return {
		[outputPaths.ttf]: ttf,
		[outputPaths.woff2]: woff2,
		[outputPaths.iconsTs]: generateIconsTs(mappings),
		[outputPaths.iconCss]: generateCss(mappings),
		[outputPaths.component]: generatedComponent,
		[outputPaths.demoTypes]: generateDemoTypes(mappings, manifest)
	}
}

export async function buildAssets({ check = false } = {}) {
	const manifest = await readJson(manifestPath)
	const baseline = await readJson(baselinePath)
	const assets = await generateAssets(manifest, baseline)
	const mismatches = []
	for (const [filePath, generated] of Object.entries(assets)) {
		if (check) {
			const current = await readFile(filePath)
			const expected = Buffer.isBuffer(generated) ? generated : Buffer.from(generated)
			if (!current.equals(expected)) mismatches.push(path.relative(rootDir, filePath))
		} else {
			await writeFileAtomic(filePath, generated)
		}
	}
	if (mismatches.length > 0) {
		throw new Error(
			`Generated icon assets are stale:\n${mismatches.map((file) => `- ${file}`).join('\n')}\n` +
			'Run `npm run icons:build` and commit the result.'
		)
	}
	return {
		glyphCount: manifest.glyphs.length,
		mappingCount: collectMappings(manifest).length,
		ttfSha256: sha256(assets[outputPaths.ttf]),
		woff2Sha256: sha256(assets[outputPaths.woff2])
	}
}

export function allocateCodepoint(manifest, baseline) {
	const used = new Set([
		...manifest.glyphs.map(({ codepoint }) => Number.parseInt(codepoint, 16)),
		...manifest.reservedMappings.map(({ codepoint }) => Number.parseInt(codepoint, 16)),
		...baseline.retiredCodepoints.map((codepoint) => Number.parseInt(codepoint, 16))
	])
	let next = Number.parseInt(manifest.allocation.nextCodepoint, 16)
	while (used.has(next) && next <= 0xf8ff) next += 1
	if (next > 0xf8ff) throw new Error('No private-use codepoints remain.')
	let following = next + 1
	while (used.has(following) && following <= 0xf8ff) following += 1
	if (following > 0xf8ff) throw new Error('No codepoint remains for the next allocation.')
	return {
		codepoint: next.toString(16).toUpperCase(),
		nextCodepoint: following.toString(16).toUpperCase()
	}
}
