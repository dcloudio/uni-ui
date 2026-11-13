import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import {
	baselinePath,
	collectMappings,
	collectRenderMappings,
	generateAssets,
	manifestPath,
	normalizeSvg,
	outputPaths,
	readJson,
	validateManifest
} from '../scripts/lib.mjs'
import { createHistoryId, historyFilesToDelete } from '../scripts/history.mjs'

const manifest = await readJson(manifestPath)
const baseline = await readJson(baselinePath)
const legacyReduction = await readJson('tools/uni-icons/legacy-reduction.json')
const fullCheckpoint = await readJson('tools/uni-icons/history/20261111-191721-646_checkpoint_full-icons.json')
const deepSeekCandidates = await readJson('tools/uni-icons/candidates/deepseek-harness/icons.json')

function clone(value) {
	return JSON.parse(JSON.stringify(value))
}

test('current manifest preserves the compatibility baseline', async () => {
	await assert.doesNotReject(validateManifest(clone(manifest), clone(baseline), { readSvg: false }))
})

test('DeepSeek MIT candidates stay separate, attributed, and safe to preview', async () => {
	assert.equal(deepSeekCandidates.source.commit, '2d463af8d22d067cdb5a349d21045d305f15f7d2')
	assert.equal(deepSeekCandidates.license.spdx, 'MIT')
	assert.equal(deepSeekCandidates.icons.length, 101)
	assert.equal(new Set(deepSeekCandidates.icons.map(({ name }) => name)).size, deepSeekCandidates.icons.length)
	assert.deepEqual(
		deepSeekCandidates.icons.reduce((counts, { difficulty }) => {
			counts[difficulty.level] += 1
			return counts
		}, { low: 0, medium: 0, high: 0 }),
		{ low: 70, medium: 28, high: 3 }
	)
	for (const icon of deepSeekCandidates.icons) {
		assert.match(icon.name, /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
		assert.ok(['low', 'medium', 'high'].includes(icon.difficulty.level))
		for (const svg of Object.values(icon.svg)) {
			assert.match(svg, /^<svg\b[^>]*>[\s\S]*<\/svg>$/)
			assert.doesNotMatch(svg, /<(?:script|foreignObject|image|iframe|audio|video)\b/i)
			assert.doesNotMatch(svg, /\bon[a-z]+\s*=/i)
		}
	}
	const license = await readFile('tools/uni-icons/candidates/deepseek-harness/LICENSE', 'utf8')
	assert.match(license, /^MIT License/)
	assert.match(license, /Copyright \(c\) 2026 DeepSeek/)
	assert.equal(manifest.glyphs.some(({ name }) => name === 'panel-left-outline'), false)
})

test('approved icon refresh remains compatible and font-ready', async () => {
	const approvedNames = [
		'checkmarkempty', 'eye-slash', 'eye-slash-filled', 'first-page', 'last-page', 'home', 'trash',
		'scan', 'eye', 'eye-filled', 'sidebar', 'copy', 'share', 'sound-slash', 'sound-slash-filled', 'logout'
	]
	const expectedMappings = {
		checkmarkempty: 'E65C',
		'first-page': 'E777',
		'skip-left-line': 'E777',
		'last-page': 'E778',
		'skip-right-line': 'E778',
		sidebar: 'E81C',
		copy: 'E81D',
		share: 'E81E',
		'sound-slash': 'E81F',
		'sound-slash-filled': 'E820',
		logout: 'E821'
	}
	const activeMappings = new Map(collectMappings(manifest).map(({ name, codepoint }) => [name, codepoint]))
	for (const [name, codepoint] of Object.entries(expectedMappings)) {
		assert.equal(activeMappings.get(name), codepoint)
		assert.equal(baseline.mappings[name], codepoint)
	}
	assert.equal(manifest.glyphs.find(({ name }) => name === 'first-page').aliases.includes('skip-left-line'), true)
	assert.equal(manifest.glyphs.find(({ name }) => name === 'last-page').aliases.includes('skip-right-line'), true)
	assert.deepEqual(manifest.demo.hiddenNames, ['skip-left-line', 'skip-right-line', 'weixin', 'up', 'down'])
	assert.equal(baseline.retiredCodepoints.includes('E65C'), false)
	const checkpointCheckmark = fullCheckpoint.state.svgSources['checkmarkempty.svg'].trim()
	const currentCheckmark = (await readFile('tools/uni-icons/svg/checkmarkempty.svg', 'utf8')).trim()
	assert.equal(currentCheckmark, checkpointCheckmark)
	const eyeOutline = await readFile('tools/uni-icons/svg/eye.svg', 'utf8')
	const eyeFilled = await readFile('tools/uni-icons/svg/eye-filled.svg', 'utf8')
	const pathContours = (source) => (source.match(/<path d="([^"]+)"/)?.[1].match(/M[^M]+/g) || []).map((contour) => contour.trim())
	assert.equal(eyeFilled.match(/viewBox="([^"]+)"/)?.[1], eyeOutline.match(/viewBox="([^"]+)"/)?.[1])
	assert.equal(pathContours(eyeFilled)[0], pathContours(eyeOutline)[0])
	assert.match(eyeOutline, /M111 512Q265 205 512 205 759 205 913 512/)
	assert.match(eyeFilled, /M678 512Q678 346 512 346 346 346 346 512/)
	assert.match(eyeFilled, /M602 512Q602 602 512 602 422 602 422 512/)
	const soundOutline = await readFile('tools/uni-icons/svg/sound-slash.svg', 'utf8')
	const soundFilled = await readFile('tools/uni-icons/svg/sound-slash-filled.svg', 'utf8')
	const currentSound = await readFile('tools/uni-icons/svg/sound.svg', 'utf8')
	const currentSoundFilled = await readFile('tools/uni-icons/svg/sound-filled.svg', 'utf8')
	assert.equal(soundFilled.match(/viewBox="([^"]+)"/)?.[1], soundOutline.match(/viewBox="([^"]+)"/)?.[1])
	assert.equal(pathContours(soundOutline)[0], pathContours(currentSound)[0])
	assert.equal(pathContours(soundOutline)[1], pathContours(currentSound)[2])
	assert.equal(pathContours(soundFilled)[0], pathContours(currentSoundFilled)[0])
	assert.equal(pathContours(soundOutline).at(-1), pathContours(soundFilled).at(-1))
	assert.match(soundOutline, /M620 452L660 412 720 472 780 412 820 452/)
	const trash = await readFile('tools/uni-icons/svg/trash.svg', 'utf8')
	assert.match(trash, /M884\.364 279\.273C903\.541 279\.128/)
	assert.match(trash, /M633\.716 93\.091H390\.284/)
	const home = await readFile('tools/uni-icons/svg/home.svg', 'utf8')
	assert.match(home, /M512 96Q526 96 537 105L919 426Q933 438 931 455/)
	assert.match(home, /M384 832V592Q384 560 416 560H608Q640 560 640 592V832/)
	const sidebar = await readFile('tools/uni-icons/svg/sidebar.svg', 'utf8')
	const copy = await readFile('tools/uni-icons/svg/copy.svg', 'utf8')
	assert.match(sidebar, /M136 96H888Q928 96 928 136V888Q928 928 888 928/)
	assert.match(sidebar, /M352 160H416V864H352/)
	assert.match(copy, /M360 96H872Q928 96 928 152V656Q928 712 872 712/)
	assert.match(copy, /M192 320Q160 320 160 352V832Q160 864 192 864/)
	for (const name of approvedNames) {
		const official = manifest.glyphs.find((item) => item.name === name)
		assert.ok(official, `${name} must exist in the formal manifest`)
		const source = await readFile(`tools/uni-icons/svg/${official.file}`, 'utf8')
		assert.equal(normalizeSvg(source), source)
		assert.doesNotMatch(source, /\bstroke=/)
	}
	assert.equal(
		await readFile('tools/uni-icons/svg/eye-slash.svg', 'utf8'),
		await readFile('tools/uni-icons/svg/eye-slash-filled.svg', 'utf8')
	)
	for (const name of ['home', 'trash', 'scan', 'sidebar', 'copy', 'sound-slash', 'sound-slash-filled', 'logout']) {
		const source = await readFile(`tools/uni-icons/svg/${name}.svg`, 'utf8')
		const pathData = source.match(/<path d="([^"]+)"/)?.[1] || ''
		assert.ok(pathData.length < 5_000, `${name} must use clean, non-expanded font contours`)
		assert.ok((pathData.match(/M/g) || []).length <= 8, `${name} must keep a small number of closed contours`)
	}
	const leftPath = (await readFile('tools/uni-icons/svg/left.svg', 'utf8')).match(/<path d="([^"]+)"/)?.[1]
	const rightPath = (await readFile('tools/uni-icons/svg/right.svg', 'utf8')).match(/<path d="([^"]+)"/)?.[1]
	const firstPage = await readFile('tools/uni-icons/svg/first-page.svg', 'utf8')
	const lastPage = await readFile('tools/uni-icons/svg/last-page.svg', 'utf8')
	assert.ok(firstPage.includes(leftPath))
	assert.ok(lastPage.includes(rightPath))
	assert.match(firstPage, /M220 157C241 157 258 174 258 195V827C258 848 241 865 220 865 199 865 182 848 182 827/)
	assert.match(lastPage, /M804 157C825 157 842 174 842 195V827C842 848 825 865 804 865 783 865 766 848 766 827/)
	const demoTypes = await readFile(outputPaths.demoTypes, 'utf8')
	assert.match(demoTypes, /export const builtinIconList/)
	assert.match(demoTypes, /export const transformIconList/)
	assert.match(demoTypes, /export const extensionIconList/)
	assert.doesNotMatch(demoTypes, /fallback(?:Transform|Extension)IconList/)
	assert.match(demoTypes, /font_class: 'first-page'/)
	assert.match(demoTypes, /font_class: 'last-page'/)
	assert.doesNotMatch(demoTypes, /font_class: 'skip-(?:left|right)-line'/)
	assert.doesNotMatch(demoTypes, /font_class: 'weixin'/)
})

test('runtime mappings prefer builtins and reuse transform bases without deleting glyphs', () => {
	const appMappings = new Map(collectRenderMappings(manifest, 'app').map((mapping) => [mapping.name, mapping]))
	const webMappings = new Map(collectRenderMappings(manifest, 'web-mp').map((mapping) => [mapping.name, mapping]))
	const expected = {
		left: ['E601', 'builtin', 'left', 0],
		up: ['E601', 'builtin', 'left', 90],
		right: ['E601', 'builtin', 'left', 180],
		down: ['E601', 'builtin', 'left', -90],
		plusempty: ['E650', 'builtin', 'closeempty', 45],
		plus: ['EA0B', 'builtin', 'close', 45],
		'plus-filled': ['EA14', 'builtin', 'clear', 45],
		'arrow-up': ['E6BC', 'custom', 'arrow-left', 90],
		'arrow-right': ['E6BC', 'custom', 'arrow-left', 180],
		'arrow-down': ['E6BC', 'custom', 'arrow-left', -90],
		'last-page': ['E777', 'custom', 'first-page', 180],
		'eye-slash': ['E6B4', 'custom', 'eye-slash-filled', 0]
	}
	for (const [name, values] of Object.entries(expected)) {
		const mapping = appMappings.get(name)
		assert.deepEqual([mapping.codepoint, mapping.provider, mapping.target, mapping.rotate], values)
	}
	assert.equal(webMappings.get('left').provider, 'builtin')
	assert.equal(webMappings.get('checkmarkempty').provider, 'builtin')
	assert.equal(webMappings.get('search').provider, 'builtin')
	assert.equal(webMappings.get('checkbox').provider, 'custom')
	assert.equal(webMappings.get('plus').codepoint, 'E673')
	assert.equal(webMappings.get('plus').target, 'close')
	assert.equal(webMappings.get('plus').rotate, 45)
	assert.equal(manifest.demo.transformExamples.includes('eye-slash'), false)
	assert.equal(manifest.demo.transformExamples.includes('eye-slash-filled'), false)
	assert.equal(manifest.demo.hiddenNames.includes('up'), true)
	assert.equal(manifest.demo.hiddenNames.includes('down'), true)
	assert.equal(manifest.demo.transformExamples.includes('top'), true)
	assert.equal(manifest.demo.transformExamples.includes('bottom'), true)
	assert.equal(manifest.demo.transformExamples.includes('up'), false)
	assert.equal(manifest.demo.transformExamples.includes('down'), false)
	assert.equal(manifest.glyphs.length, 87)
})

test('runtime mappings reject unknown targets and unsupported platforms', async () => {
	const unknownTarget = clone(manifest)
	unknownTarget.rendering.mappings.plus.customTarget = 'missing-base'
	await assert.rejects(
		validateManifest(unknownTarget, clone(baseline), { readSvg: false }),
		/unknown custom target missing-base/
	)
	const unsupportedPlatform = clone(manifest)
	unsupportedPlatform.rendering.mappings.search.builtin.platforms.push('desktop')
	await assert.rejects(
		validateManifest(unsupportedPlatform, clone(baseline), { readSvg: false }),
		/invalid or duplicate platforms/
	)
})

test('removing a public alias is rejected', async () => {
	const changed = clone(manifest)
	changed.glyphs.find(({ name }) => name === 'down').aliases = []
	await assert.rejects(
		validateManifest(changed, clone(baseline), { readSvg: false }),
		/public name bottom was removed/
	)
})

test('changing an existing codepoint is rejected', async () => {
	const changed = clone(manifest)
	changed.glyphs.find(({ name }) => name === 'bars').codepoint = 'E700'
	await assert.rejects(
		validateManifest(changed, clone(baseline), { readSvg: false }),
		/bars changed from U\+E627 to U\+E700/
	)
})

test('removing an existing glyph is rejected', async () => {
	const changed = clone(manifest)
	changed.glyphs = changed.glyphs.filter(({ name }) => name !== 'bars')
	await assert.rejects(
		validateManifest(changed, clone(baseline), { readSvg: false }),
		/public name bars was removed/
	)
})

test('a new glyph remains removable until the compatibility baseline is locked', async () => {
	const changed = clone(manifest)
	const codepoint = changed.allocation.nextCodepoint
	changed.glyphs.push({
		name: 'new-unlocked-icon',
		codepoint,
		file: 'new-unlocked-icon.svg',
		advanceWidth: 1024,
		aliases: []
	})
	changed.allocation.nextCodepoint = (Number.parseInt(codepoint, 16) + 1).toString(16).toUpperCase()
	await assert.doesNotReject(validateManifest(changed, clone(baseline), { readSvg: false }))
})

test('a retired legacy codepoint cannot become a glyph', async () => {
	const changed = clone(manifest)
	changed.glyphs.push({
		name: 'reserved-collision',
		codepoint: 'E6D1',
		file: 'reserved-collision.svg',
		advanceWidth: 1024,
		aliases: []
	})
	await assert.rejects(
		validateManifest(changed, clone(baseline), { readSvg: false }),
		/retired codepoint U\+E6D1 was reused/
	)
})

test('normalization produces one stable 1024-unit path', () => {
	const source = '<svg viewBox="0 0 24 24"><g transform="translate(1 2)"><rect x="2" y="3" width="5" height="6"/></g></svg>'
	const normalized = normalizeSvg(source)
	assert.match(normalized, /viewBox="0 0 1024 1024"/)
	assert.equal(normalizeSvg(normalized), normalized)
})

test('unsafe or stroked SVG is rejected', () => {
	assert.throws(
		() => normalizeSvg('<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h1v1z"/></svg>'),
		/cannot contain scripts/
	)
	assert.throws(
		() => normalizeSvg('<svg viewBox="0 0 24 24"><path stroke="black" d="M0 0h1"/></svg>'),
		/Strokes must be converted/
	)
	assert.throws(
		() => normalizeSvg('<svg viewBox="0 0 24 24"><path d="M0 0h10"/></svg>'),
		/visible area/
	)
})

test('generated platform CSS owns font selection and transforms while Unicode stays direct', async () => {
	const source = await readFile('uni_modules/uni-icons-x/components/uni-icons/uni-icons.uvue', 'utf8')
	const iconsSource = await readFile(outputPaths.iconsTs, 'utf8')
	const demoSource = await readFile('pages/uni-ui/icons/icons.uvue', 'utf8')
	const css = await readFile(outputPaths.iconCss, 'utf8')
	assert.match(source, /<text :class="iconClass">\{\{ iconText \}\}<\/text>/)
	assert.match(source, /<style>\s+@import '\.\/uni-icons\.css';/)
	assert.doesNotMatch(source, /\.uni-icon-[a-z]/)
	for (const mapping of collectRenderMappings(manifest, 'app').filter(({ rotate }) => rotate !== 0)) {
		assert.match(css, new RegExp(`\\.uni-icon-${mapping.name}(?:,| \\{)`))
	}
	assert.match(css, /\.uni-icons \{\s+font-family: UniIconsFontFamily;/)
	assert.match(css, /\/\* #ifdef APP \*\/[\s\S]*?\.uni-icon-checkbox,[\s\S]*?font-family: uni-icon;/)
	assert.match(css, /\/\* #ifdef WEB \|\| MP \*\/[\s\S]*?\.uni-icon-left,[\s\S]*?font-family: uni-icon;/)
	assert.match(css, /\.uni-icon-arrow-up(?:,| \{)[\s\S]*?transform: rotate\(90deg\);/)
	assert.match(css, /\.uni-icon-plus(?:,| \{)[\s\S]*?transform: rotate\(45deg\);/)
	assert.doesNotMatch(css, /::before|content:/)
	assert.doesNotMatch(css, /fallback/)
	assert.match(source, /uniIconsWebMap/)
	assert.match(source, /"web": \{"unixVer": "5\.36"\}/)
	assert.doesNotMatch(iconsSource, /uniIconsFontFamilyMap|uniIconsRotateMap|uniIconsWebProviderMap|uniIconsWebFallbackMap/)
	assert.doesNotMatch(source, /iconStyle|shouldUseWebBuiltin|webIconText|webIconClass|document\.fonts|onMounted/)
	assert.doesNotMatch(demoSource, /builtinFontAvailable|fallback(?:Transform|Extension)IconList|document\.fonts/)
})

test('the active profile removes all and only the legacy reduction mappings', () => {
	const activeMappings = new Map(collectMappings(manifest).map(({ name, codepoint }) => [name, codepoint]))
	const fullMappings = new Map(collectMappings(fullCheckpoint.state.manifest).map(({ name, codepoint }) => [name, codepoint]))
	const removedMappings = Object.entries(legacyReduction.mappings)
	const restoredMappings = legacyReduction.restoredMappings || {}
	assert.equal(removedMappings.length, 85)
	for (const [name, codepoint] of fullMappings) {
		if (manifest.profile === 'reduced' && legacyReduction.mappings[name] === codepoint && restoredMappings[name] !== codepoint) {
			assert.equal(activeMappings.has(name), false, `${name} must remain removed`)
			assert.ok(baseline.retiredCodepoints.includes(codepoint), `U+${codepoint} must remain retired`)
		} else {
			assert.equal(activeMappings.get(name), codepoint, `${name} must remain available at U+${codepoint}`)
		}
	}
	for (const [name, codepoint] of Object.entries(restoredMappings)) {
		assert.equal(legacyReduction.mappings[name], codepoint)
		assert.equal(activeMappings.get(name), codepoint)
		assert.equal(baseline.retiredCodepoints.includes(codepoint), false)
	}
	if (manifest.profile === 'reduced') {
		assert.ok(manifest.glyphs.length >= 87)
		assert.ok(activeMappings.size >= 91)
	} else {
		assert.ok(manifest.glyphs.length >= 164)
		assert.ok(activeMappings.size >= 167)
	}
})

test('the full-font checkpoint is complete and its preview font is reproducible', async () => {
	const { manifest: checkpointManifest, baseline: checkpointBaseline, svgSources, fontWoff2 } = fullCheckpoint.state
	assert.equal(checkpointManifest.profile, 'full')
	assert.equal(checkpointManifest.glyphs.length, 164)
	assert.equal(collectMappings(checkpointManifest).length, 167)
	await assert.doesNotReject(validateManifest(checkpointManifest, checkpointBaseline, { readSvg: false }))
	const assets = await generateAssets(checkpointManifest, checkpointBaseline, { svgSources })
	assert.deepEqual(assets[outputPaths.woff2], Buffer.from(fontWoff2, 'base64'))
})

test('an in-memory draft generates the same preview font without writing sources', async () => {
	const svgSources = {}
	for (const glyph of manifest.glyphs) {
		svgSources[glyph.file] = await readFile(`tools/uni-icons/svg/${glyph.file}`, 'utf8')
	}
	const assets = await generateAssets(clone(manifest), clone(baseline), { svgSources })
	assert.deepEqual(assets[outputPaths.woff2], await readFile(outputPaths.woff2))
})

test('history snapshot filenames include local time, operation, and icon name', () => {
	const date = new Date(2026, 10, 11, 14, 30, 52, 127)
	assert.equal(
		createHistoryId(date, { type: 'replace', iconName: 'home' }),
		'20261111-143052-127_replace_home'
	)
})

test('history snapshots sort newest first for five-version retention', () => {
	const files = [
		'20261111-100000-000_replace_one.json',
		'notes.txt',
		'20261111-100004-000_replace-five.json',
		'20261111-100002-000_replace-three.json',
		'20261111-100005-000_replace-six.json',
		'20261111-100001-000_replace-two.json',
		'20261111-100003-000_replace-four.json'
	]
	assert.deepEqual(historyFilesToDelete(files), [
		'20261111-100000-000_replace_one.json'
	])
})

test('the full-font migration checkpoint is not removed by recent-history retention', () => {
	const files = [
		'20261111-090000-000_checkpoint_full-icons.json',
		...Array.from({ length: 6 }, (_, index) => `20261111-10000${index}-000_generate_change-${index}.json`)
	]
	assert.deepEqual(historyFilesToDelete(files), ['20261111-100000-000_generate_change-0.json'])
})
