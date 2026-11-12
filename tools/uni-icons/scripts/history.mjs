import { access, mkdir, readFile, readdir, unlink } from 'node:fs/promises'
import path from 'node:path'

import {
	baselinePath,
	buildAssets,
	collectMappings,
	componentDir,
	manifestPath,
	normalizeSvg,
	readJson,
	sha256,
	svgDir,
	toolsDir,
	validateManifest,
	writeFileAtomic,
	writeJsonAtomic
} from './lib.mjs'

const HISTORY_SCHEMA_VERSION = 1
const HISTORY_LIMIT = 5
const HISTORY_ID_RE = /^\d{8}-\d{6}-\d{3}_[a-z]+_[a-z0-9-]+(?:_\d+)?$/
const PINNED_CHECKPOINT_SUFFIX = '_checkpoint_full-icons.json'

export const historyDir = path.join(toolsDir, 'history')

function safeToken(value, fallback) {
	const token = String(value || '')
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/^-+|-+$/g, '')
	return token || fallback
}

export function createHistoryId(date, action) {
	const pad = (value, length = 2) => String(value).padStart(length, '0')
	const stamp = [
		date.getFullYear(),
		pad(date.getMonth() + 1),
		pad(date.getDate()),
		'-',
		pad(date.getHours()),
		pad(date.getMinutes()),
		pad(date.getSeconds()),
		'-',
		pad(date.getMilliseconds(), 3)
	].join('')
	return `${stamp}_${safeToken(action.type, 'change')}_${safeToken(action.iconName, 'font')}`
}

function requireHistoryId(id) {
	if (typeof id !== 'string' || !HISTORY_ID_RE.test(id)) throw new Error('Invalid history snapshot id.')
}

function historyPath(id) {
	requireHistoryId(id)
	return path.join(historyDir, `${id}.json`)
}

async function captureSourceState() {
	const manifest = await readJson(manifestPath)
	const baseline = await readJson(baselinePath)
	const svgSources = {}
	for (const glyph of manifest.glyphs) {
		svgSources[glyph.file] = await readFile(path.join(svgDir, glyph.file), 'utf8')
	}
	const font = await readFile(path.join(componentDir, 'uniicons.woff2'))
	return {
		manifest,
		baseline,
		svgSources,
		fontWoff2: font.toString('base64')
	}
}

async function readSnapshot(id) {
	const snapshot = await readJson(historyPath(id))
	if (snapshot.schemaVersion !== HISTORY_SCHEMA_VERSION || snapshot.id !== id || !snapshot.state) {
		throw new Error('Unsupported or damaged history snapshot.')
	}
	return snapshot
}

async function uniqueHistoryId(action) {
	const base = createHistoryId(new Date(), action)
	for (let suffix = 0; suffix < 100; suffix += 1) {
		const id = suffix === 0 ? base : `${base}_${suffix + 1}`
		try {
			await access(historyPath(id))
		} catch (error) {
			if (error.code === 'ENOENT') return id
			throw error
		}
	}
	throw new Error('Could not allocate a history snapshot filename.')
}

export async function createHistorySnapshot(action) {
	await mkdir(historyDir, { recursive: true })
	const id = await uniqueHistoryId(action)
	const snapshot = {
		schemaVersion: HISTORY_SCHEMA_VERSION,
		id,
		createdAt: new Date().toISOString(),
		action,
		state: await captureSourceState()
	}
	await writeJsonAtomic(historyPath(id), snapshot)
	return snapshot
}

export async function discardHistorySnapshot(id) {
	try {
		await unlink(historyPath(id))
	} catch (error) {
		if (error.code !== 'ENOENT') throw error
	}
}

async function snapshotFiles() {
	await mkdir(historyDir, { recursive: true })
	return sortHistoryFiles(await readdir(historyDir))
}

export function sortHistoryFiles(files) {
	return files
		.filter((file) => file.endsWith('.json'))
		.sort((left, right) => right.localeCompare(left, 'en'))
}

export function historyFilesToDelete(files, limit = HISTORY_LIMIT) {
	return sortHistoryFiles(files)
		.filter((file) => !file.endsWith(PINNED_CHECKPOINT_SUFFIX))
		.slice(limit)
}

export async function finalizeHistorySnapshot() {
	const files = await snapshotFiles()
	await Promise.all(historyFilesToDelete(files).map((file) => unlink(path.join(historyDir, file))))
}

async function prepareRestoreState(snapshot) {
	const { manifest, baseline, svgSources } = snapshot.state
	await validateSourceState({ manifest, baseline, svgSources }, 'History snapshot')
	return { manifest, baseline, svgSources }
}

async function validateSourceState({ manifest, baseline, svgSources }, label = 'Draft') {
	if (!manifest || !baseline || !svgSources || typeof svgSources !== 'object') {
		throw new Error(`${label} source data is incomplete.`)
	}
	for (const glyph of manifest.glyphs) {
		const source = svgSources[glyph.file]
		if (typeof source !== 'string' || normalizeSvg(source) !== source) {
			throw new Error(`${label} SVG ${glyph.file} is missing or invalid.`)
		}
	}
	await validateManifest(manifest, baseline, { readSvg: false })
}

async function applySourceState(state) {
	const targetFiles = new Set(Object.keys(state.svgSources))
	const currentFiles = (await readdir(svgDir)).filter((file) => file.endsWith('.svg'))
	for (const file of currentFiles) {
		if (!targetFiles.has(file)) await unlink(path.join(svgDir, file))
	}
	for (const [file, source] of Object.entries(state.svgSources)) {
		await writeFileAtomic(path.join(svgDir, file), source)
	}
	await writeJsonAtomic(manifestPath, state.manifest)
	await writeJsonAtomic(baselinePath, state.baseline)
}

function snapshotSummary(snapshot) {
	const { manifest, fontWoff2 } = snapshot.state
	const previewNames = [
		snapshot.action.iconName,
		snapshot.action.previousName,
		...(snapshot.action.changes || []).flatMap((change) => [change.name, change.from, change.to])
	].filter(Boolean)
	const glyph = previewNames.map((name) => manifest.glyphs.find((item) => item.name === name)).find(Boolean) || manifest.glyphs[0]
	return {
		id: snapshot.id,
		createdAt: snapshot.createdAt,
		action: snapshot.action,
		pinned: snapshot.action.type === 'checkpoint',
		glyphCount: manifest.glyphs.length,
		mappingCount: collectMappings(manifest).length,
		previewGlyph: glyph ? { name: glyph.name, codepoint: glyph.codepoint } : null,
		fontHash: sha256(Buffer.from(fontWoff2, 'base64')).slice(0, 12)
	}
}

async function restoreAvailability(snapshot) {
	try {
		await prepareRestoreState(snapshot)
		return { restorable: true, restoreError: null }
	} catch (error) {
		return { restorable: false, restoreError: error instanceof Error ? error.message : String(error) }
	}
}

export async function listHistorySnapshots() {
	const snapshots = await Promise.all((await snapshotFiles()).map(async (file) => {
		const id = file.slice(0, -'.json'.length)
		try {
			const snapshot = await readSnapshot(id)
			return { ...snapshotSummary(snapshot), ...await restoreAvailability(snapshot) }
		} catch {
			return null
		}
	}))
	return snapshots.filter(Boolean).sort((left, right) => {
		if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
		return right.id.localeCompare(left.id, 'en')
	})
}

export async function getHistoryPreview(id) {
	const snapshot = await readSnapshot(id)
	const lockedCodepoints = new Set(snapshot.state.baseline.glyphCodepoints)
	return {
		...snapshotSummary(snapshot),
		...await restoreAvailability(snapshot),
		glyphs: snapshot.state.manifest.glyphs.map((glyph) => ({
			...glyph,
			locked: lockedCodepoints.has(glyph.codepoint)
		}))
	}
}

export async function getHistoryFont(id) {
	const snapshot = await readSnapshot(id)
	return Buffer.from(snapshot.state.fontWoff2, 'base64')
}

export async function commitSourceState(state, action) {
	await validateSourceState(state)
	const undoSnapshot = await createHistorySnapshot(action)
	try {
		await applySourceState(state)
		const result = await buildAssets()
		await finalizeHistorySnapshot()
		return { ...result, historySnapshot: undoSnapshot.id }
	} catch (error) {
		await applySourceState(undoSnapshot.state)
		await buildAssets()
		await discardHistorySnapshot(undoSnapshot.id)
		throw error
	}
}

export async function restoreHistorySnapshot(id) {
	const targetSnapshot = await readSnapshot(id)
	const targetState = await prepareRestoreState(targetSnapshot)
	const undoSnapshot = await createHistorySnapshot({
		type: 'restore',
		iconName: targetSnapshot.action.iconName || 'font',
		sourceId: id
	})
	const currentState = undoSnapshot.state
	try {
		await applySourceState(targetState)
		await buildAssets()
		await finalizeHistorySnapshot()
	} catch (error) {
		await applySourceState(currentState)
		await buildAssets()
		await discardHistorySnapshot(undoSnapshot.id)
		throw error
	}
	return { restoredFrom: id, undoSnapshot: undoSnapshot.id }
}
