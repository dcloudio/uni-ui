import { buildAssets } from './lib.mjs'

try {
	const result = await buildAssets({ check: true })
	console.log(
		`uni-icons is consistent: ${result.glyphCount} glyphs, ` +
		`${result.mappingCount} public mappings, compatibility baseline intact.`
	)
} catch (error) {
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
}
