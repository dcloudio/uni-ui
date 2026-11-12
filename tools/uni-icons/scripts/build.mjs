import { buildAssets } from './lib.mjs'

try {
	const result = await buildAssets()
	console.log(
		`Built ${result.glyphCount} glyphs and ${result.mappingCount} public mappings.\n` +
		`TTF  ${result.ttfSha256}\nWOFF2 ${result.woff2Sha256}`
	)
} catch (error) {
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
}
