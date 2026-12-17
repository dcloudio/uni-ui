const STORAGE_KEY = 'uni-icons.deepseek-harness-selection.v1'
const difficultyLabels = { low: '低', medium: '中', high: '高' }
const difficultyDescriptions = {
	low: '简单轮廓，通常只需描边转轮廓、缩放和居中。',
	medium: '包含混合结构、较多几何元素或不同字重轮廓，需要人工合并和对齐。',
	high: '包含蒙版、裁剪或透明度等复合结构，需要重建为单一填充轮廓。'
}

const elements = {
	summary: document.querySelector('#candidate-summary'),
	status: document.querySelector('#candidate-status'),
	search: document.querySelector('#candidate-search'),
	difficulty: document.querySelector('#difficulty-filter'),
	visibleCount: document.querySelector('#candidate-visible-count'),
	grid: document.querySelector('#candidate-grid'),
	selectedCount: document.querySelector('#selected-count'),
	clearSelection: document.querySelector('#clear-selection'),
	copySelection: document.querySelector('#copy-selection'),
	detailDialog: document.querySelector('#candidate-detail-dialog'),
	detailDifficulty: document.querySelector('#candidate-detail-difficulty'),
	detailName: document.querySelector('#candidate-detail-name'),
	detailContent: document.querySelector('#candidate-detail-content')
}

let library = null
let previewWeight = 'regular'
let selected = loadSelection()

function loadSelection() {
	try {
		const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
		return new Set(Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [])
	} catch {
		return new Set()
	}
}

function saveSelection() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected].sort()))
}

function setStatus(message, kind = '') {
	elements.status.textContent = message
	elements.status.className = `status ${kind}`
}

function createSvg(source, label) {
	const documentNode = new DOMParser().parseFromString(source, 'image/svg+xml')
	const svg = documentNode.documentElement
	if (svg.nodeName !== 'svg' || documentNode.querySelector('parsererror')) throw new Error(`候选图标 ${label} 的 SVG 无法解析`)
	svg.setAttribute('aria-hidden', 'true')
	svg.setAttribute('focusable', 'false')
	return document.importNode(svg, true)
}

function filteredIcons() {
	const query = elements.search.value.trim().toLowerCase()
	const difficulty = elements.difficulty.value
	return library.icons.filter((icon) =>
		(!query || icon.name.includes(query)) &&
		(difficulty === 'all' || icon.difficulty.level === difficulty)
	)
}

function updateSelectionBar() {
	const count = selected.size
	elements.selectedCount.textContent = `已选 ${count} 个`
	elements.clearSelection.disabled = count === 0
	elements.copySelection.disabled = count === 0
}

function toggleSelection(name, checked) {
	if (checked) selected.add(name)
	else selected.delete(name)
	saveSelection()
	updateSelectionBar()
}

function createCandidateCard(icon) {
	const card = document.createElement('article')
	card.className = 'candidate-card'
	if (selected.has(icon.name)) card.classList.add('selected')

	const previewButton = document.createElement('button')
	previewButton.type = 'button'
	previewButton.className = 'candidate-preview-button'
	previewButton.setAttribute('aria-label', `查看 ${icon.name} 详情`)
	const preview = document.createElement('span')
	preview.className = 'candidate-icon-preview'
	preview.append(createSvg(icon.svg[previewWeight], icon.name))
	const name = document.createElement('strong')
	name.textContent = icon.name
	const difficulty = document.createElement('small')
	difficulty.className = `difficulty-badge ${icon.difficulty.level}`
	difficulty.textContent = `转换难度 ${difficultyLabels[icon.difficulty.level]}`
	previewButton.append(preview, name, difficulty)
	previewButton.addEventListener('click', () => openDetail(icon))

	const selection = document.createElement('label')
	selection.className = 'candidate-select'
	const checkbox = document.createElement('input')
	checkbox.type = 'checkbox'
	checkbox.checked = selected.has(icon.name)
	checkbox.addEventListener('change', () => {
		toggleSelection(icon.name, checkbox.checked)
		card.classList.toggle('selected', checkbox.checked)
	})
	selection.append(checkbox, document.createTextNode('列入候选'))
	card.append(previewButton, selection)
	return card
}

function renderGrid() {
	const icons = filteredIcons()
	elements.visibleCount.textContent = `显示 ${icons.length} / ${library.icons.length}`
	elements.grid.replaceChildren(...icons.map(createCandidateCard))
	if (icons.length === 0) {
		const empty = document.createElement('p')
		empty.className = 'gallery-empty'
		empty.textContent = '没有匹配的候选图标'
		elements.grid.append(empty)
	}
	updateSelectionBar()
}

function createDetailPreview(icon, weight) {
	const item = document.createElement('div')
	item.className = 'candidate-weight-preview'
	const preview = document.createElement('div')
	preview.append(createSvg(icon.svg[weight], `${icon.name}/${weight}`))
	const label = document.createElement('strong')
	label.textContent = weight === 'regular' ? 'Regular · 1px' : 'Medium · 1.3px'
	item.append(preview, label)
	return item
}

function openDetail(icon) {
	elements.detailName.textContent = icon.name
	elements.detailDifficulty.textContent = `字体转换难度：${difficultyLabels[icon.difficulty.level]}`
	const previews = document.createElement('div')
	previews.className = 'candidate-weight-previews'
	previews.append(createDetailPreview(icon, 'regular'), createDetailPreview(icon, 'medium'))

	const note = document.createElement('div')
	note.className = `candidate-difficulty-note ${icon.difficulty.level}`
	const title = document.createElement('strong')
	title.textContent = `${difficultyLabels[icon.difficulty.level]}难度`
	const description = document.createElement('p')
	description.textContent = difficultyDescriptions[icon.difficulty.level]
	const metrics = document.createElement('p')
	metrics.className = 'muted'
	const detailParts = [`${icon.difficulty.geometryCount} 个几何元素`]
	if (icon.difficulty.mixedFillAndStroke) detailParts.push('混合填充与描边')
	if (icon.difficulty.variantGeometry) detailParts.push('字重轮廓不同')
	if (icon.difficulty.complexStructure) detailParts.push('含复合 SVG 结构')
	metrics.textContent = detailParts.join(' · ')
	note.append(title, description, metrics)

	const selection = document.createElement('label')
	selection.className = 'candidate-detail-select'
	const checkbox = document.createElement('input')
	checkbox.type = 'checkbox'
	checkbox.checked = selected.has(icon.name)
	checkbox.addEventListener('change', () => {
		toggleSelection(icon.name, checkbox.checked)
		renderGrid()
	})
	selection.append(checkbox, document.createTextNode('列入后续 uni-icons 候选清单'))

	elements.detailContent.replaceChildren(previews, note, selection)
	elements.detailDialog.showModal()
}

async function copyText(value) {
	if (navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(value)
		return
	}
	const input = document.createElement('textarea')
	input.value = value
	input.style.position = 'fixed'
	input.style.opacity = '0'
	document.body.append(input)
	input.select()
	document.execCommand('copy')
	input.remove()
}

function selectionDocument() {
	return JSON.stringify({
		collection: library.collection,
		sourceCommit: library.source.commit,
		license: library.license.spdx,
		icons: [...selected].sort()
	}, null, 2)
}

document.querySelectorAll('[data-close]').forEach((button) => {
	button.addEventListener('click', () => document.querySelector(`#${button.dataset.close}`).close())
})

document.querySelectorAll('[data-weight]').forEach((button) => {
	button.addEventListener('click', () => {
		previewWeight = button.dataset.weight
		document.querySelectorAll('[data-weight]').forEach((item) => {
			const active = item === button
			item.classList.toggle('active', active)
			item.setAttribute('aria-pressed', String(active))
		})
		renderGrid()
	})
})

elements.search.addEventListener('input', renderGrid)
elements.difficulty.addEventListener('change', renderGrid)
elements.clearSelection.addEventListener('click', () => {
	selected.clear()
	saveSelection()
	renderGrid()
	setStatus('候选清单已清空')
})
elements.copySelection.addEventListener('click', async () => {
	try {
		await copyText(selectionDocument())
		setStatus(`已复制 ${selected.size} 个候选图标`, 'success')
	} catch {
		setStatus('复制失败，请检查浏览器剪贴板权限', 'error')
	}
})

try {
	const response = await fetch('/candidates/deepseek-harness/icons.json')
	if (!response.ok) throw new Error('候选图标数据读取失败')
	library = await response.json()
	const validNames = new Set(library.icons.map((icon) => icon.name))
	selected = new Set([...selected].filter((name) => validNames.has(name)))
	saveSelection()
	const counts = library.icons.reduce((result, icon) => {
		result[icon.difficulty.level] += 1
		return result
	}, { low: 0, medium: 0, high: 0 })
	elements.summary.textContent = `${library.icons.length} 个图标 · 低 ${counts.low} · 中 ${counts.medium} · 高 ${counts.high} · MIT`
	renderGrid()
	setStatus('就绪')
} catch (error) {
	setStatus(error.message, 'error')
}
