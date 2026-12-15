const PAGE_PATH = '/pages/uni-ui/data-checkbox/data-checkbox'

describe('data-checkbox', () => {
	let page

	beforeEach(async () => {
		page = await program.reLaunch(PAGE_PATH)
		await page.waitFor('.test-zero-selected')
	})

	it('selects a numeric zero model value', async () => {
		const selected = await page.$('.test-zero-selected')
		expect(selected).not.toBeNull()
		expect(await selected.text()).toBe('男')
	})

	it('allows an external empty array to clear source defaults', async () => {
		expect(await page.$('.test-default-selected')).not.toBeNull()

		await page.callMethod('clearDisabledValues')
		await page.waitFor(100)

		expect(await page.$('.test-default-selected')).toBeNull()
	})

	it('reacts to nested localdata updates', async () => {
		const texts = await page.$$('.test-dynamic-text')
		expect(await texts[0].text()).toBe('足球')

		await page.callMethod('updateFirstHobby')
		await page.waitFor(100)

		const updatedTexts = await page.$$('.test-dynamic-text')
		expect(await updatedTexts[0].text()).toBe('足球（已更新）')
	})

	it('rebuilds normalized data when map changes', async () => {
		const texts = await page.$$('.test-map-text')
		expect(await texts[0].text()).toBe('流行')

		await page.callMethod('useAlternateMap')
		await page.waitFor(100)

		const updatedTexts = await page.$$('.test-map-text')
		expect(await updatedTexts[0].text()).toBe('POP')
	})
})

// These tests use the actual example's props and native controls, not a normalized-data mock.
describe('data-checkbox dynamic configuration', () => {
	let page
	beforeEach(async () => {
		page = await program.reLaunch(PAGE_PATH)
		await page.waitFor('.test-config-log')
	})
	it('updates mode classes while retaining source defaults and event counts', async () => {
		await page.callMethod('setDynamicConfig', { mode: 'button', icon: 'right' })
		await page.waitFor(100)
		expect(await page.$('.test-config-text.uni-data-checkbox__text--button')).not.toBeNull()
		expect(await page.$('.test-source-preserved')).not.toBeNull()
		const state = JSON.parse(await (await page.$('.test-config-log')).text())
		expect(state.value).toEqual(['a'])
		expect(state.updates).toBe(0)
		expect(state.changes).toBe(0)
	})
	it('enforces tightened constraints and unlocks after relaxation', async () => {
		await page.callMethod('setDynamicConfig', { max: 1, min: 1 })
		await page.waitFor(100)
		let labels = await page.$$('.test-dynamic-label')
		await labels[0].tap()
		await labels[1].tap()
		await page.waitFor(100)
		let state = JSON.parse(await (await page.$('.test-config-log')).text())
		expect(state.value).toEqual(['a'])
		expect(state.changes).toBe(0)
		await page.callMethod('setDynamicConfig', { max: 3, min: 0 })
		await page.waitFor(100)
		labels = await page.$$('.test-dynamic-label')
		await labels[1].tap()
		await page.waitFor(100)
		state = JSON.parse(await (await page.$('.test-config-log')).text())
		expect(state.value).toEqual(['a', 'b'])
		expect(state.updates).toBe(1)
		expect(state.changes).toBe(1)
	})
})

describe('data-checkbox long segmented choices', () => {
	it('keeps every segment inside the group and leaves room for a complete glyph', async () => {
		const page = await program.reLaunch(PAGE_PATH)
		await page.waitFor('#test-long-button')
		const group = await page.$('#test-long-button')
		const choices = await group.$$('.uni-data-checkbox__text')
		const groupSize = await group.size()
		let width = 0
		for (const choice of choices) {
			const size = await choice.size()
			expect(size.width).toBeGreaterThanOrEqual(40)
			width += size.width
		}
		expect(width).toBeLessThanOrEqual(groupSize.width + 1)
	})
})
