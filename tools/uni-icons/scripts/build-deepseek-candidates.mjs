import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'

import { toolsDir } from './lib.mjs'

const candidateDir = path.join(toolsDir, 'candidates', 'deepseek-harness')
const sourcePath = path.join(candidateDir, 'upstream', 'artwork.ts')
const outputPath = path.join(candidateDir, 'icons.json')
const checkOnly = process.argv.includes('--check')

const source = await readFile(sourcePath, 'utf8')
const objectMarker = 'export const ICON_ARTWORK = '
const endMarker = '\n} satisfies Record<string, IconArtwork>'
const markerIndex = source.indexOf(objectMarker)
const objectStart = source.indexOf('{', markerIndex)
const objectEnd = source.indexOf(endMarker, objectStart)

assert.notEqual(markerIndex, -1, 'DeepSeek artwork source no longer contains ICON_ARTWORK.')
assert.notEqual(objectStart, -1, 'DeepSeek artwork object start was not found.')
assert.notEqual(objectEnd, -1, 'DeepSeek artwork object end was not found.')

const objectSource = source.slice(objectStart, objectEnd + 2)
const artwork = vm.runInNewContext(`(${objectSource})`, {
	ICON_REGULAR_STROKE: 1,
	ICON_MEDIUM_STROKE: 1.3
})

function validateCandidateSvg(name, weight, svg) {
	assert.match(svg, /^<svg\b[^>]*>[\s\S]*<\/svg>$/, `${name}/${weight} must be a complete SVG document.`)
	assert.doesNotMatch(svg, /<(?:script|foreignObject|image|iframe|audio|video)\b/i, `${name}/${weight} contains an unsafe element.`)
	assert.doesNotMatch(svg, /\bon[a-z]+\s*=/i, `${name}/${weight} contains an event handler.`)
	assert.doesNotMatch(svg, /\b(?:href|xlink:href)\s*=\s*["'](?:https?:|\/\/)/i, `${name}/${weight} contains an external reference.`)
}

function comparableSvg(svg) {
	return svg
		.replace(/stroke-width="(?:1|1\.3)"/g, 'stroke-width="WEIGHT"')
		.replace(/-(?:regular|medium)-mask/g, '-WEIGHT-mask')
}

function analyzeDifficulty(regular, medium) {
	const geometryCount = (regular.match(/<(?:path|rect|circle|ellipse|line|polyline|polygon)\b/g) || []).length
	const complexStructure = /<(?:mask|clipPath|filter|pattern|linearGradient|radialGradient)\b/.test(regular)
	const mixedFillAndStroke = /fill="currentColor"/.test(regular) && /stroke="currentColor"/.test(regular)
	const variantGeometry = comparableSvg(regular) !== comparableSvg(medium)
	const hasOpacity = /\bopacity=/.test(regular)

	let level = 'low'
	if (complexStructure || hasOpacity) level = 'high'
	else if (mixedFillAndStroke || variantGeometry || geometryCount >= 5) level = 'medium'

	return {
		level,
		geometryCount,
		complexStructure,
		mixedFillAndStroke,
		variantGeometry
	}
}

const icons = Object.entries(artwork).map(([name, definition]) => {
	const regular = definition.svg(1)
	const medium = definition.svg(1.3)
	validateCandidateSvg(name, 'regular', regular)
	validateCandidateSvg(name, 'medium', medium)
	return {
		name,
		size: definition.size,
		aspect: definition.aspect || [1, 1],
		difficulty: analyzeDifficulty(regular, medium),
		svg: { regular, medium }
	}
})

const manifest = {
	schemaVersion: 1,
	collection: 'DeepSeek Harness product icons',
	description: 'Decision-only candidate library. These icons are not part of uni-icons until explicitly selected and converted.',
	source: {
		repository: 'https://github.com/deepseek-ai/deepseek-harness',
		file: 'packages/client/ui-primitives/src/icons/artwork.ts',
		commit: '2d463af8d22d067cdb5a349d21045d305f15f7d2',
		commitDate: '2026-11-06T16:56:13Z'
	},
	license: {
		spdx: 'MIT',
		copyright: 'Copyright (c) 2026 DeepSeek',
		file: 'LICENSE'
	},
	weights: {
		regular: 1,
		medium: 1.3
	},
	icons
}

const serialized = `${JSON.stringify(manifest, null, 2)}\n`
if (checkOnly) {
	assert.equal(await readFile(outputPath, 'utf8'), serialized, 'DeepSeek candidate data is stale. Run npm run icons:candidates:build.')
	console.log(`DeepSeek candidates are consistent: ${icons.length} icons at a pinned MIT source revision.`)
} else {
	await writeFile(outputPath, serialized)
	console.log(`Generated ${icons.length} DeepSeek candidate icons at ${outputPath}.`)
}
