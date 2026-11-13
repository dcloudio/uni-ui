import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import {
	ICON_NAME_RE,
	allocateCodepoint,
	baselinePath,
	collectMappings,
	collectRenderMappings,
	componentDir,
	generateAssets,
	manifestPath,
	normalizeSvg,
	outputPaths,
	readJson,
	sha256,
	svgDir,
	toolsDir,
	validateManifest
} from './lib.mjs'
import {
	commitSourceState,
	getHistoryFont,
	getHistoryPreview,
	listHistorySnapshots,
	restoreHistorySnapshot
} from './history.mjs'

const HOST = '127.0.0.1'
const PORT = Number.parseInt(process.env.UNI_ICONS_PORT || '4178', 10)
const STUDIO_DIR = path.join(toolsDir, 'studio')
const DEEPSEEK_CANDIDATE_DIR = path.join(toolsDir, 'candidates', 'deepseek-harness')
const JSON_LIMIT = 1_100_000
const MIME_TYPES = new Map([
	['.html', 'text/html; charset=utf-8'],
	['.css', 'text/css; charset=utf-8'],
	['.js', 'text/javascript; charset=utf-8'],
	['.json', 'application/json; charset=utf-8'],
	['.md', 'text/markdown; charset=utf-8'],
	['.txt', 'text/plain; charset=utf-8'],
	['.svg', 'image/svg+xml; charset=utf-8'],
	['.woff2', 'font/woff2']
])

let draft = null
let mutationInProgress = false

if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) {
	throw new Error('UNI_ICONS_PORT must be an integer between 1024 and 65535.')
}

function send(response, statusCode, body, contentType = 'application/json; charset=utf-8') {
	response.writeHead(statusCode, {
		'Content-Type': contentType,
		'Cache-Control': 'no-store',
		'X-Content-Type-Options': 'nosniff',
		'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; script-src 'self'; connect-src 'self'"
	})
	response.end(body)
}

function sendJson(response, statusCode, value) {
	send(response, statusCode, JSON.stringify(value))
}

async function readJsonBody(request) {
	const chunks = []
	let length = 0
	for await (const chunk of request) {
		length += chunk.length
		if (length > JSON_LIMIT) throw new Error('Request is larger than 1.1 MB.')
		chunks.push(chunk)
	}
	try {
		return JSON.parse(Buffer.concat(chunks).toString('utf8'))
	} catch {
		throw new Error('Request body must be valid JSON.')
	}
}

function requireName(name, label = 'Icon name') {
	if (typeof name !== 'string' || !ICON_NAME_RE.test(name)) {
		throw new Error(`${label} must use lowercase kebab-case.`)
	}
}

function summarizeChanges(changes) {
	const summary = { total: changes.length, add: 0, replace: 0, rename: 0, delete: 0 }
	for (const change of changes) summary[change.type] += 1
	return summary
}

function draftActionForGlyph(name, changes) {
	for (let index = changes.length - 1; index >= 0; index -= 1) {
		const change = changes[index]
		if ((change.type === 'rename' && change.to === name) || change.name === name) return change.type
	}
	return null
}

async function readOfficialSourceState() {
	const manifest = await readJson(manifestPath)
	const baseline = await readJson(baselinePath)
	const svgSources = {}
	for (const glyph of manifest.glyphs) {
		svgSources[glyph.file] = await readFile(path.join(svgDir, glyph.file), 'utf8')
	}
	return { manifest, baseline, svgSources }
}

function cloneDraft(source) {
	return {
		manifest: structuredClone(source.manifest),
		baseline: structuredClone(source.baseline),
		svgSources: { ...source.svgSources },
		changes: source.changes.map((change) => ({ ...change })),
		previewFont: source.previewFont,
		fontHash: source.fontHash
	}
}

async function createDraft() {
	return {
		...await readOfficialSourceState(),
		changes: [],
		previewFont: null,
		fontHash: null
	}
}

async function updateDraftPreview(workingDraft) {
	const assets = await generateAssets(workingDraft.manifest, workingDraft.baseline, {
		svgSources: workingDraft.svgSources
	})
	workingDraft.previewFont = assets[outputPaths.woff2]
	workingDraft.fontHash = sha256(workingDraft.previewFont).slice(0, 12)
}

async function mutateDraft(mutator) {
	const workingDraft = draft ? cloneDraft(draft) : await createDraft()
	const result = await mutator(workingDraft)
	await updateDraftPreview(workingDraft)
	draft = workingDraft
	return result
}

async function runExclusive(operation) {
	if (mutationInProgress) throw new Error('Another icon operation is still running.')
	mutationInProgress = true
	try {
		return await operation()
	} finally {
		mutationInProgress = false
	}
}

async function loadState() {
	let manifest
	let baseline
	let font
	let changes = []
	if (draft) {
		manifest = draft.manifest
		baseline = draft.baseline
		font = draft.previewFont
		changes = draft.changes
	} else {
		manifest = await readJson(manifestPath)
		baseline = await readJson(baselinePath)
		await validateManifest(manifest, baseline)
		font = await readFile(path.join(componentDir, 'uniicons.woff2'))
	}
	const lockedCodepoints = new Set(baseline.glyphCodepoints)
	const renderMappings = {
		app: Object.fromEntries(collectRenderMappings(manifest, 'app').map((mapping) => [mapping.name, mapping])),
		webMp: Object.fromEntries(collectRenderMappings(manifest, 'web-mp').map((mapping) => [mapping.name, mapping]))
	}
	return {
		glyphs: manifest.glyphs.map((glyph) => ({
			...glyph,
			locked: lockedCodepoints.has(glyph.codepoint),
			draftAction: draftActionForGlyph(glyph.name, changes)
		})),
		reservedMappings: manifest.reservedMappings,
		renderMappings,
		mappingCount: collectMappings(manifest).length,
		unlockedCount: manifest.glyphs.filter(({ codepoint }) => !lockedCodepoints.has(codepoint)).length,
		fontHash: sha256(font).slice(0, 12),
		draft: {
			active: changes.length > 0,
			changes,
			summary: summarizeChanges(changes)
		}
	}
}

async function addIcon(body) {
	requireName(body.name)
	return mutateDraft(async (workingDraft) => {
		const { manifest, baseline, svgSources, changes } = workingDraft
		const names = new Set(collectMappings(manifest).map(({ name }) => name))
		if (names.has(body.name)) throw new Error(`Icon name ${body.name} already exists.`)
		const svg = normalizeSvg(body.svg)
		const allocation = allocateCodepoint(manifest, baseline)
		manifest.glyphs.push({
			name: body.name,
			codepoint: allocation.codepoint,
			file: `${body.name}.svg`,
			advanceWidth: manifest.font.defaultAdvanceWidth,
			aliases: []
		})
		manifest.glyphs.sort((left, right) => Number.parseInt(left.codepoint, 16) - Number.parseInt(right.codepoint, 16))
		manifest.allocation.nextCodepoint = allocation.nextCodepoint
		svgSources[`${body.name}.svg`] = svg
		changes.push({ type: 'add', name: body.name, codepoint: allocation.codepoint })
		return { name: body.name, codepoint: allocation.codepoint }
	})
}

async function replaceIcon(body) {
	requireName(body.name)
	return mutateDraft(async (workingDraft) => {
		const glyph = workingDraft.manifest.glyphs.find(({ name }) => name === body.name)
		if (!glyph) throw new Error('Only a canonical icon can be replaced.')
		workingDraft.svgSources[glyph.file] = normalizeSvg(body.svg)
		workingDraft.changes.push({ type: 'replace', name: glyph.name, codepoint: glyph.codepoint })
		return { name: glyph.name, codepoint: glyph.codepoint }
	})
}

async function renameIcon(body) {
	requireName(body.name)
	requireName(body.newName, 'New icon name')
	if (body.name === body.newName) throw new Error('The new name must be different.')
	return mutateDraft(async (workingDraft) => {
		const { manifest, svgSources, changes } = workingDraft
		const names = new Set(collectMappings(manifest).map(({ name }) => name))
		if (names.has(body.newName)) throw new Error(`Icon name ${body.newName} already exists.`)
		const glyph = manifest.glyphs.find(({ name }) => name === body.name)
		if (!glyph) throw new Error('Only a canonical icon can be renamed.')
		const oldName = glyph.name
		const oldFile = glyph.file
		glyph.name = body.newName
		glyph.file = `${body.newName}.svg`
		glyph.aliases = [...new Set([...glyph.aliases, oldName])].sort((left, right) => left.localeCompare(right, 'en'))
		const renderMappings = manifest.rendering?.mappings || {}
		if (renderMappings[oldName]) renderMappings[glyph.name] = structuredClone(renderMappings[oldName])
		for (const config of Object.values(renderMappings)) {
			if (config.customTarget === oldName) config.customTarget = glyph.name
		}
		svgSources[glyph.file] = svgSources[oldFile]
		delete svgSources[oldFile]
		changes.push({ type: 'rename', from: oldName, to: glyph.name, codepoint: glyph.codepoint })
		return { name: glyph.name, codepoint: glyph.codepoint, alias: oldName }
	})
}

async function deleteIcon(body) {
	requireName(body.name)
	return mutateDraft(async (workingDraft) => {
		const { manifest, baseline, svgSources, changes } = workingDraft
		const glyphIndex = manifest.glyphs.findIndex(({ name }) => name === body.name)
		if (glyphIndex < 0) throw new Error('Only a canonical icon can be deleted.')
		const glyph = manifest.glyphs[glyphIndex]
		if (baseline.glyphCodepoints.includes(glyph.codepoint)) {
			throw new Error(`${glyph.name} is locked by the compatibility baseline and cannot be deleted.`)
		}
		const renderMappings = manifest.rendering?.mappings || {}
		const dependent = Object.entries(renderMappings).find(([name, config]) => name !== glyph.name && config.customTarget === glyph.name)
		if (dependent) throw new Error(`${glyph.name} is the custom render target for ${dependent[0]} and cannot be deleted.`)
		manifest.glyphs.splice(glyphIndex, 1)
		delete renderMappings[glyph.name]
		baseline.retiredCodepoints = [...new Set([...baseline.retiredCodepoints, glyph.codepoint])]
			.sort((left, right) => Number.parseInt(left, 16) - Number.parseInt(right, 16))
		delete svgSources[glyph.file]
		changes.push({ type: 'delete', name: glyph.name, codepoint: glyph.codepoint })
		return { name: glyph.name, codepoint: glyph.codepoint }
	})
}

async function saveDraft() {
	if (!draft || draft.changes.length === 0) throw new Error('There are no draft changes to save.')
	const pendingDraft = draft
	const summary = summarizeChanges(pendingDraft.changes)
	const result = await commitSourceState({
		manifest: pendingDraft.manifest,
		baseline: pendingDraft.baseline,
		svgSources: pendingDraft.svgSources
	}, {
		type: 'generate',
		iconName: `${summary.total}-changes`,
		summary,
		changes: pendingDraft.changes
	})
	draft = null
	return result
}

function discardDraft() {
	const discarded = draft?.changes.length || 0
	draft = null
	return { discarded }
}

async function serveStatic(response, baseDirectory, relativePath) {
	const filePath = path.resolve(baseDirectory, relativePath)
	if (filePath !== baseDirectory && !filePath.startsWith(`${baseDirectory}${path.sep}`)) {
		sendJson(response, 404, { error: 'Not found.' })
		return
	}
	try {
		const contents = await readFile(filePath)
		send(response, 200, contents, MIME_TYPES.get(path.extname(filePath)) || 'application/octet-stream')
	} catch (error) {
		if (error.code === 'ENOENT') sendJson(response, 404, { error: 'Not found.' })
		else throw error
	}
}

const server = createServer(async (request, response) => {
	try {
		const url = new URL(request.url, `http://${HOST}:${PORT}`)
		if (request.method === 'GET' && url.pathname === '/api/state') {
			sendJson(response, 200, await loadState())
			return
		}
		if (request.method === 'POST' && (url.pathname === '/api/draft/save' || url.pathname === '/api/build')) {
			sendJson(response, 200, { ok: true, ...await runExclusive(saveDraft) })
			return
		}
		if (request.method === 'POST' && url.pathname === '/api/draft/discard') {
			sendJson(response, 200, { ok: true, ...await runExclusive(discardDraft) })
			return
		}
		if (request.method === 'GET' && url.pathname === '/api/history') {
			sendJson(response, 200, { history: await listHistorySnapshots() })
			return
		}
		const historyMatch = url.pathname.match(/^\/api\/history\/([^/]+)(?:\/(font|restore))?$/)
		if (historyMatch) {
			const id = decodeURIComponent(historyMatch[1])
			const action = historyMatch[2]
			if (request.method === 'GET' && action === 'font') {
				send(response, 200, await getHistoryFont(id), 'font/woff2')
				return
			}
			if (request.method === 'GET' && !action) {
				sendJson(response, 200, await getHistoryPreview(id))
				return
			}
			if (request.method === 'POST' && action === 'restore') {
				if (draft) throw new Error('Save or discard the current draft before restoring history.')
				sendJson(response, 200, { ok: true, ...await runExclusive(() => restoreHistorySnapshot(id)) })
				return
			}
		}
		if (request.method === 'POST' && url.pathname.startsWith('/api/icons/')) {
			const body = await readJsonBody(request)
			const action = url.pathname.slice('/api/icons/'.length)
			const handlers = { add: addIcon, replace: replaceIcon, rename: renameIcon, delete: deleteIcon }
			if (!handlers[action]) throw new Error('Unsupported icon operation.')
			sendJson(response, 200, { ok: true, icon: await runExclusive(() => handlers[action](body)) })
			return
		}
		if (request.method === 'GET' && url.pathname === '/font/uniicons.woff2') {
			if (draft?.previewFont) send(response, 200, draft.previewFont, 'font/woff2')
			else await serveStatic(response, componentDir, 'uniicons.woff2')
			return
		}
		if (request.method === 'GET' && url.pathname.startsWith('/svg/')) {
			const file = decodeURIComponent(url.pathname.slice('/svg/'.length))
			if (draft && Object.hasOwn(draft.svgSources, file)) send(response, 200, draft.svgSources[file], 'image/svg+xml; charset=utf-8')
			else await serveStatic(response, svgDir, file)
			return
		}
		if (request.method === 'GET' && url.pathname.startsWith('/candidates/deepseek-harness/')) {
			const relativePath = decodeURIComponent(url.pathname.slice('/candidates/deepseek-harness/'.length))
			if (relativePath === 'LICENSE') {
				send(response, 200, await readFile(path.join(DEEPSEEK_CANDIDATE_DIR, 'LICENSE')), 'text/plain; charset=utf-8')
			} else {
				await serveStatic(response, DEEPSEEK_CANDIDATE_DIR, relativePath)
			}
			return
		}
		if (request.method === 'GET') {
			const relativePath = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1))
			await serveStatic(response, STUDIO_DIR, relativePath)
			return
		}
		sendJson(response, 404, { error: 'Not found.' })
	} catch (error) {
		console.error(error)
		sendJson(response, 400, { error: error instanceof Error ? error.message : String(error) })
	}
})

server.listen(PORT, HOST, () => {
	console.log(`uni-icons studio: http://${HOST}:${PORT}`)
	console.log('The server is local-only. Press Ctrl+C to stop it.')
})

server.on('error', (error) => {
	if (error.code === 'EADDRINUSE') {
		console.error(`Port ${PORT} is already in use. Set UNI_ICONS_PORT to another port.`)
		process.exitCode = 1
		return
	}
	throw error
})
