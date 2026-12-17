import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { manifestPath, normalizeSvg, readJson, svgDir, writeFileAtomic } from './lib.mjs'

try {
	const manifest = await readJson(manifestPath)
	let changed = 0
	for (const glyph of manifest.glyphs) {
		const filePath = path.join(svgDir, glyph.file)
		const source = await readFile(filePath, 'utf8')
		const normalized = normalizeSvg(source)
		if (source !== normalized) {
			await writeFileAtomic(filePath, normalized)
			changed += 1
		}
	}
	console.log(`Normalized ${manifest.glyphs.length} SVG files (${changed} changed).`)
} catch (error) {
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
}
