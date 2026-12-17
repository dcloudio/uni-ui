import {
	baselinePath,
	collectMappings,
	manifestPath,
	readJson,
	validateManifest,
	writeJsonAtomic
} from './lib.mjs'

try {
	const manifest = await readJson(manifestPath)
	const baseline = await readJson(baselinePath)
	const mappings = collectMappings(manifest)
	for (const mapping of mappings) baseline.mappings[mapping.name] = mapping.codepoint
	baseline.mappings = Object.fromEntries(
		Object.entries(baseline.mappings).sort(([left], [right]) => left.localeCompare(right, 'en'))
	)
	baseline.glyphCodepoints = [...new Set([
		...baseline.glyphCodepoints,
		...manifest.glyphs.map(({ codepoint }) => codepoint)
	])].sort((left, right) => Number.parseInt(left, 16) - Number.parseInt(right, 16))
	await validateManifest(manifest, baseline)
	await writeJsonAtomic(baselinePath, baseline)
	console.log(
		`Locked ${baseline.glyphCodepoints.length} glyph codepoints and ` +
		`${Object.keys(baseline.mappings).length} public names.`
	)
} catch (error) {
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
}
