const elements = {
	summary: document.querySelector('#summary'),
	status: document.querySelector('#status'),
	search: document.querySelector('#search-input'),
	grid: document.querySelector('#icon-grid'),
	visibleCount: document.querySelector('#visible-count'),
	buildButton: document.querySelector('#build-button'),
	discardButton: document.querySelector('#discard-button'),
	addButton: document.querySelector('#add-button'),
	historyButton: document.querySelector('#history-button'),
	draftBar: document.querySelector('#draft-bar'),
	draftSummary: document.querySelector('#draft-summary'),
	detailDialog: document.querySelector('#detail-dialog'),
	detailName: document.querySelector('#detail-name'),
	detailCodepoint: document.querySelector('#detail-codepoint'),
	detailContent: document.querySelector('#detail-content'),
	addDialog: document.querySelector('#add-dialog'),
	replaceDialog: document.querySelector('#replace-dialog'),
	renameDialog: document.querySelector('#rename-dialog'),
	deleteDialog: document.querySelector('#delete-dialog'),
	deleteMessage: document.querySelector('#delete-message'),
	deleteConfirmButton: document.querySelector('#delete-confirm-button'),
	discardDialog: document.querySelector('#discard-dialog'),
	discardMessage: document.querySelector('#discard-message'),
	historyDialog: document.querySelector('#history-dialog'),
	historyList: document.querySelector('#history-list'),
	historyPreviewDialog: document.querySelector('#history-preview-dialog'),
	historyPreviewTitle: document.querySelector('#history-preview-title'),
	historyPreviewTime: document.querySelector('#history-preview-time'),
	historyPreviewNote: document.querySelector('#history-preview-note'),
	historyPreviewGrid: document.querySelector('#history-preview-grid'),
	restoreHistoryButton: document.querySelector('#restore-history-button'),
	addForm: document.querySelector('#add-form'),
	replaceForm: document.querySelector('#replace-form'),
	renameForm: document.querySelector('#rename-form'),
	deleteForm: document.querySelector('#delete-form'),
	discardForm: document.querySelector('#discard-form')
}

let state = null
let selectedName = null
let selectedHistoryId = null
let suppressDraftUnload = false

const draftActionLabels = {
	add: '新增草稿',
	replace: '替换草稿',
	rename: '改名草稿'
}

function setStatus(message, kind = '') {
	elements.status.textContent = message
	elements.status.className = `status ${kind}`
}

async function request(url, options = {}) {
	const response = await fetch(url, {
		...options,
		headers: options.body ? { 'Content-Type': 'application/json' } : undefined
	})
	const result = await response.json()
	if (!response.ok) throw new Error(result.error || '操作失败')
	return result
}

function installFont(hash) {
	let style = document.querySelector('#preview-font-style')
	if (!style) {
		style = document.createElement('style')
		style.id = 'preview-font-style'
		document.head.append(style)
	}
	style.textContent = `@font-face{font-family:"UniIconsPreview";src:url("/font/uniicons.woff2?v=${hash}") format("woff2");font-display:block}`
}

function historyFamily(id) {
	return `History-${id}`
}

function installHistoryFont(id, hash) {
	const styleId = `history-font-${id}`
	if (document.getElementById(styleId)) return
	const style = document.createElement('style')
	style.id = styleId
	style.textContent = `@font-face{font-family:"${historyFamily(id)}";src:url("/api/history/${encodeURIComponent(id)}/font?v=${hash}") format("woff2");font-display:block}`
	document.head.append(style)
}

function glyphCharacter(glyph) {
	return String.fromCodePoint(Number.parseInt(glyph.codepoint, 16))
}

function closeDialog(dialog) {
	if (dialog.open) dialog.close()
}

function filteredGlyphs() {
	const query = elements.search.value.trim().toLowerCase()
	if (!query) return state.glyphs
	return state.glyphs.filter((glyph) =>
		glyph.name.includes(query) ||
		glyph.codepoint.toLowerCase().includes(query.replace(/^u\+/, '')) ||
		glyph.aliases.some((alias) => alias.includes(query))
	)
}

function createGlyphCard(glyph, options = {}) {
	const button = document.createElement('button')
	button.type = 'button'
	button.className = options.readonly ? 'glyph-card readonly' : 'glyph-card'
	button.setAttribute('aria-label', `${glyph.name}, U+${glyph.codepoint}`)
	const preview = document.createElement('span')
	preview.className = 'glyph-card-preview'
	preview.textContent = glyphCharacter(glyph)
	if (options.fontFamily) preview.style.fontFamily = `"${options.fontFamily}"`
	const name = document.createElement('strong')
	name.textContent = glyph.name
	const codepoint = document.createElement('small')
	const draftLabel = !options.readonly && glyph.draftAction ? ` · ${draftActionLabels[glyph.draftAction] || '草稿'}` : ''
	codepoint.textContent = `U+${glyph.codepoint}${glyph.aliases.length ? ` · ${glyph.aliases.length} 个别名` : ''}${draftLabel}`
	if (glyph.draftAction && !options.readonly) button.classList.add('draft-changed')
	button.append(preview, name, codepoint)
	if (options.onClick) button.addEventListener('click', options.onClick)
	else button.tabIndex = -1
	return button
}

function renderGrid() {
	const glyphs = filteredGlyphs()
	elements.visibleCount.textContent = `显示 ${glyphs.length} / ${state.glyphs.length}`
	elements.grid.replaceChildren(...glyphs.map((glyph) => createGlyphCard(glyph, {
		onClick: () => openDetail(glyph.name)
	})))
	if (glyphs.length === 0) {
		const empty = document.createElement('p')
		empty.className = 'gallery-empty'
		empty.textContent = '没有匹配的图标'
		elements.grid.append(empty)
	}
}

function openActionDialog(dialog) {
	closeDialog(elements.detailDialog)
	dialog.showModal()
}

function openDeleteDialog(glyph) {
	elements.deleteMessage.replaceChildren()
	const name = document.createElement('code')
	name.textContent = glyph.name
	const message = document.createElement('p')
	if (glyph.locked) {
		message.append('图标 ', name, ' 已进入公开兼容基线，禁止删除。可以替换轮廓或改名，但旧名称和码位必须继续可用。')
		elements.deleteConfirmButton.hidden = true
	} else {
		message.append('图标 ', name, ' 尚未锁定。确认后只从当前草稿移除，点击“保存并生成”后才会写入正式文件。')
		elements.deleteConfirmButton.hidden = false
	}
	elements.deleteMessage.append(message)
	openActionDialog(elements.deleteDialog)
}

function openRenameDialog(glyph) {
	elements.renameForm.elements.newName.value = glyph.name
	openActionDialog(elements.renameDialog)
	requestAnimationFrame(() => {
		const input = elements.renameForm.elements.newName
		input.focus()
		input.select()
	})
}

function openDetail(name) {
	const glyph = state.glyphs.find((item) => item.name === name)
	if (!glyph) return
	selectedName = name
	elements.detailName.textContent = glyph.name
	elements.detailCodepoint.textContent = `U+${glyph.codepoint}`
	const aliases = glyph.aliases.length
		? glyph.aliases.map((alias) => `<code>${alias}</code>`).join('')
		: '<span class="muted">无</span>'
	const sampleSizes = [12, 16, 20, 24, 32, 48]
	const appRender = state.renderMappings.app[glyph.name]
	const webRender = state.renderMappings.webMp[glyph.name]
	const renderLabel = (mapping) => {
		const provider = mapping.provider === 'builtin' ? '内置字体' : '扩展字体'
		const target = mapping.provider === 'custom' && mapping.target !== glyph.name ? ` · ${mapping.target}` : ''
		const rotate = mapping.rotate === 0 ? '' : ` · rotate(${mapping.rotate}deg)`
		return `${provider} · ${mapping.fontFamily} · U+${mapping.codepoint}${target}${rotate}`
	}
	elements.detailContent.innerHTML = `
		<div class="detail-actions">
			<button id="delete-button" class="button button-danger-quiet" type="button">删除</button>
			<button id="rename-button" class="button button-secondary" type="button">改名</button>
			<button id="replace-button" class="button button-primary" type="button">替换 SVG</button>
		</div>
		<div class="primary-preview" aria-label="${glyph.name} 预览">${glyphCharacter(glyph)}</div>
		<section class="preview-band">
			<h3>实际尺寸</h3>
			<div class="size-previews">
				${sampleSizes.map((size) => `<div><span style="font-size:${size}px">${glyphCharacter(glyph)}</span><small>${size}px</small></div>`).join('')}
			</div>
		</section>
		<dl class="metadata">
			<div><dt>公开名称</dt><dd><code>${glyph.name}</code></dd></div>
			<div><dt>Unicode</dt><dd><code>U+${glyph.codepoint}</code></dd></div>
			<div><dt>源文件</dt><dd><code>svg/${glyph.file}</code></dd></div>
			<div><dt>兼容别名</dt><dd class="alias-list">${aliases}</dd></div>
			<div><dt>App 渲染</dt><dd>${renderLabel(appRender)}</dd></div>
			<div><dt>Web/小程序渲染</dt><dd>${renderLabel(webRender)}</dd></div>
		</dl>
		<div class="compatibility-note ${glyph.locked ? '' : 'unlocked'}">
			<strong>${glyph.locked ? '已锁定公开兼容性' : '尚未锁定，可删除'}</strong>
			<p>${glyph.locked
					? '替换和改名会先进入草稿；保存并生成后才写入正式文件。删除操作会被工具拒绝。'
					: '草稿确认并保存生成后，再运行 npm run icons:lock；锁定后将永久禁止删除和改码位。'}</p>
		</div>
	`
	elements.detailContent.querySelector('#replace-button').addEventListener('click', () => {
		elements.replaceForm.reset()
		openActionDialog(elements.replaceDialog)
	})
	elements.detailContent.querySelector('#rename-button').addEventListener('click', () => openRenameDialog(glyph))
	elements.detailContent.querySelector('#delete-button').addEventListener('click', () => openDeleteDialog(glyph))
	if (!elements.detailDialog.open) elements.detailDialog.showModal()
}

async function refresh() {
	state = await request('/api/state')
	installFont(state.fontHash)
	const unlocked = state.unlockedCount ? ` · ${state.unlockedCount} 个待锁定` : ''
	elements.summary.textContent = `${state.glyphs.length} 个字形 · ${state.mappingCount} 个公开名称 · ${state.reservedMappings.length} 个历史保留映射${unlocked}`
	const draftActive = state.draft.active
	elements.buildButton.disabled = !draftActive
	elements.discardButton.hidden = !draftActive
	elements.draftBar.hidden = !draftActive
	elements.draftSummary.textContent = draftActive ? formatChangeSummary(state.draft.summary) : ''
	renderGrid()
}

async function readSvgFile(input) {
	const file = input.files[0]
	if (!file) throw new Error('请选择 SVG 文件')
	return file.text()
}

async function runOperation(message, operation, successMessage = '操作成功') {
	setStatus(message, 'working')
	document.body.classList.add('busy')
	try {
		const result = await operation()
		setStatus(successMessage, 'success')
		return result
	} catch (error) {
		setStatus(error.message, 'error')
		throw error
	} finally {
		document.body.classList.remove('busy')
	}
}

function formatChangeSummary(summary) {
	const parts = [
		['add', '新增'],
		['replace', '替换'],
		['rename', '改名'],
		['delete', '删除']
	].filter(([type]) => summary[type] > 0).map(([type, label]) => `${label} ${summary[type]} 个`)
	return `共 ${summary.total} 项修改${parts.length ? `：${parts.join(' · ')}` : ''}`
}

function formatHistoryTime(value) {
	return new Intl.DateTimeFormat('zh-CN', {
		year: 'numeric', month: '2-digit', day: '2-digit',
		hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
	}).format(new Date(value))
}

function historyActionLabel(action) {
	switch (action.type) {
		case 'checkpoint': return action.label || '精简前完整字体'
		case 'add': return `新增 ${action.iconName} 前`
		case 'replace': return `替换 ${action.iconName} 前`
		case 'rename': return `${action.previousName} 改名为 ${action.iconName} 前`
		case 'delete': return `删除 ${action.iconName} 前`
		case 'generate': return `保存 ${action.summary?.total || 0} 项修改前`
		case 'restore': return '恢复历史版本前'
		default: return '图标修改前'
	}
}

function createHistoryRow(item) {
	installHistoryFont(item.id, item.fontHash)
	const row = document.createElement('article')
	row.className = 'history-row'
	const preview = document.createElement('span')
	preview.className = 'history-row-preview'
	preview.style.fontFamily = `"${historyFamily(item.id)}"`
	preview.textContent = item.previewGlyph ? glyphCharacter(item.previewGlyph) : '+'
	const copy = document.createElement('div')
	copy.className = 'history-row-copy'
	const title = document.createElement('strong')
	title.textContent = historyActionLabel(item.action)
	const time = document.createElement('small')
	const batch = item.action.summary ? ` · ${formatChangeSummary(item.action.summary)}` : ''
	const pinned = item.pinned ? ' · 固定检查点' : ''
	time.textContent = `${formatHistoryTime(item.createdAt)} · ${item.glyphCount} 个字形${batch}${pinned}`
	const filename = document.createElement('code')
	filename.textContent = `${item.id}.json`
	copy.append(title, time, filename)
	const actions = document.createElement('div')
	actions.className = 'history-row-actions'
	const previewButton = document.createElement('button')
	previewButton.type = 'button'
	previewButton.className = 'button button-secondary'
	previewButton.textContent = '预览版本'
	previewButton.addEventListener('click', () => openHistoryPreview(item.id))
	const restoreButton = document.createElement('button')
	restoreButton.type = 'button'
	restoreButton.className = 'button button-primary'
	restoreButton.textContent = '一键恢复'
	restoreButton.disabled = !item.restorable || state.draft.active
	if (state.draft.active) restoreButton.title = '请先保存或放弃当前草稿'
	else if (item.restoreError) restoreButton.title = item.restoreError
	restoreButton.addEventListener('click', () => restoreHistory(item.id))
	actions.append(previewButton, restoreButton)
	row.append(preview, copy, actions)
	return row
}

async function loadHistory() {
	const result = await request('/api/history')
	elements.historyList.replaceChildren(...result.history.map(createHistoryRow))
	if (result.history.length === 0) {
		const empty = document.createElement('p')
		empty.className = 'history-empty'
		empty.textContent = '还没有修改记录'
		elements.historyList.append(empty)
	}
}

async function openHistoryPreview(id) {
	try {
		setStatus('正在读取历史版本...', 'working')
		const snapshot = await request(`/api/history/${encodeURIComponent(id)}`)
		selectedHistoryId = id
		installHistoryFont(snapshot.id, snapshot.fontHash)
		elements.historyPreviewTitle.textContent = historyActionLabel(snapshot.action)
		elements.historyPreviewTime.textContent = formatHistoryTime(snapshot.createdAt)
		const canRestore = snapshot.restorable && !state.draft.active
		elements.historyPreviewNote.textContent = canRestore
			? `${snapshot.glyphCount} 个字形 · ${snapshot.mappingCount} 个公开名称`
			: state.draft.active
				? '请先保存或放弃当前草稿，再恢复历史版本。'
			: `当前兼容基线禁止恢复：${snapshot.restoreError}`
		elements.restoreHistoryButton.disabled = !canRestore
		elements.historyPreviewGrid.replaceChildren(...snapshot.glyphs.map((glyph) => createGlyphCard(glyph, {
			readonly: true,
			fontFamily: historyFamily(snapshot.id)
		})))
		closeDialog(elements.historyDialog)
		elements.historyPreviewDialog.showModal()
		setStatus('就绪')
	} catch (error) {
		setStatus(error.message, 'error')
	}
}

async function restoreHistory(id) {
	try {
		await runOperation('正在恢复历史版本...', () => request(`/api/history/${encodeURIComponent(id)}/restore`, {
			method: 'POST'
		}), '历史版本已恢复并重新生成')
		closeDialog(elements.historyDialog)
		closeDialog(elements.historyPreviewDialog)
		selectedHistoryId = null
		selectedName = null
		await refresh()
	} catch {}
}

elements.search.addEventListener('input', renderGrid)
elements.addButton.addEventListener('click', () => {
	elements.addForm.reset()
	elements.addDialog.showModal()
})
elements.historyButton.addEventListener('click', async () => {
	try {
		await loadHistory()
		elements.historyDialog.showModal()
	} catch (error) {
		setStatus(error.message, 'error')
	}
})
elements.restoreHistoryButton.addEventListener('click', () => {
	if (selectedHistoryId) restoreHistory(selectedHistoryId)
})
elements.buildButton.addEventListener('click', async () => {
	try {
		await runOperation('正在保存草稿并生成...', () => request('/api/draft/save', { method: 'POST' }), '已保存并生成，历史版本已记录')
		await refresh()
	} catch {}
})
elements.discardButton.addEventListener('click', () => {
	elements.discardMessage.textContent = `${formatChangeSummary(state.draft.summary)}。放弃后不会修改任何正式文件，也不会产生历史记录。`
	elements.discardDialog.showModal()
})

document.querySelectorAll('[data-close]').forEach((button) => {
	button.addEventListener('click', () => document.querySelector(`#${button.dataset.close}`).close())
})

elements.addForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	try {
		const name = elements.addForm.elements.name.value.trim()
		const svg = await readSvgFile(elements.addForm.elements.file)
		await runOperation('正在生成草稿预览...', () => request('/api/icons/add', {
			method: 'POST', body: JSON.stringify({ name, svg })
		}), '已加入草稿，尚未保存')
		elements.addDialog.close()
		await refresh()
		openDetail(name)
	} catch {}
})

elements.replaceForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	try {
		const name = selectedName
		const svg = await readSvgFile(elements.replaceForm.elements.file)
		await runOperation('正在生成草稿预览...', () => request('/api/icons/replace', {
			method: 'POST', body: JSON.stringify({ name, svg })
		}), '已加入草稿，尚未保存')
		elements.replaceDialog.close()
		elements.replaceForm.reset()
		await refresh()
		openDetail(name)
	} catch {}
})

elements.renameForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	try {
		const oldName = selectedName
		const newName = elements.renameForm.elements.newName.value.trim()
		await runOperation('正在生成草稿预览...', () => request('/api/icons/rename', {
			method: 'POST', body: JSON.stringify({ name: oldName, newName })
		}), '已加入草稿，尚未保存')
		elements.renameDialog.close()
		selectedName = newName
		await refresh()
		openDetail(newName)
	} catch {}
})

elements.deleteForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	const glyph = state.glyphs.find(({ name }) => name === selectedName)
	if (!glyph || glyph.locked) return
	try {
		await runOperation('正在更新草稿预览...', () => request('/api/icons/delete', {
			method: 'POST', body: JSON.stringify({ name: glyph.name })
		}), '已加入草稿，尚未保存')
		elements.deleteDialog.close()
		selectedName = null
		await refresh()
	} catch {}
})

elements.discardForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	try {
		await runOperation('正在放弃草稿...', () => request('/api/draft/discard', { method: 'POST' }), '草稿已放弃，正式文件未修改')
		elements.discardDialog.close()
		selectedName = null
		await refresh()
	} catch {}
})

window.addEventListener('beforeunload', (event) => {
	if (!state?.draft.active || suppressDraftUnload) return
	event.preventDefault()
	event.returnValue = ''
})

window.addEventListener('pagehide', () => {
	if (!state?.draft.active || suppressDraftUnload) return
	navigator.sendBeacon('/api/draft/discard')
})

refresh().then(() => setStatus('就绪')).catch((error) => setStatus(error.message, 'error'))
