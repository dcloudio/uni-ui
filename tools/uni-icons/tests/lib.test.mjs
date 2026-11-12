import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import {
	baselinePath,
	collectMappings,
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

function clone(value) {
	return JSON.parse(JSON.stringify(value))
}

test('current manifest preserves the compatibility baseline', async () => {
	await assert.doesNotReject(validateManifest(clone(manifest), clone(baseline), { readSvg: false }))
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

test('generated Web/MP pseudo classes live in a separate conditional stylesheet', async () => {
	const source = await readFile('uni_modules/uni-icons-x/components/uni-icons/uni-icons.uvue', 'utf8')
	const css = await readFile(outputPaths.iconCss, 'utf8')
	assert.match(source, /\/\* #ifdef WEB \|\| MP \*\/\s+@import '\.\/uni-icons\.css';\s+\/\* #endif \*\//)
	assert.doesNotMatch(source, /\.uni-icon-[a-z]/)
	for (const mapping of collectMappings(manifest)) {
		assert.match(css, new RegExp(`\\.uni-icon-${mapping.name}::before \\{`))
	}
})

test('the active profile removes all and only the legacy reduction mappings', () => {
	const activeMappings = new Map(collectMappings(manifest).map(({ name, codepoint }) => [name, codepoint]))
	const fullMappings = new Map(collectMappings(fullCheckpoint.state.manifest).map(({ name, codepoint }) => [name, codepoint]))
	const removedMappings = Object.entries(legacyReduction.mappings)
	assert.equal(removedMappings.length, 85)
	for (const [name, codepoint] of fullMappings) {
		if (manifest.profile === 'reduced' && legacyReduction.mappings[name] === codepoint) {
			assert.equal(activeMappings.has(name), false, `${name} must remain removed`)
			assert.ok(baseline.retiredCodepoints.includes(codepoint), `U+${codepoint} must remain retired`)
		} else {
			assert.equal(activeMappings.get(name), codepoint, `${name} must remain available at U+${codepoint}`)
		}
	}
	if (manifest.profile === 'reduced') {
		assert.ok(manifest.glyphs.length >= 80)
		assert.ok(activeMappings.size >= 82)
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
