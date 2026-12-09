const PAGE_PATH = '/pages/uni-ui/collapse/collapse'

describe('collapse', () => {
	let page

	beforeEach(async () => {
		page = await program.reLaunch(PAGE_PATH)
		await page.waitFor('view')
	})

	async function setPageData(newData) {
		return await page.setData({
			data: newData
		});
	}

	it('collapse accordion', async () => {
		expect(await page.data('data.lastEvent')).toBe('暂无交互')
		expect(await page.data('data.enableOpen')).toBe(true)

		await setPageData({
			enableOpen: false
		})
		expect(await page.data('data.enableOpen')).toBe(false)
	})

	it('collapse snapshot', async () => {
		const image = await program.screenshot({
			fullPage: true
		})
		expect(image).toSaveImageSnapshot()
	})
})

describe('collapse state interaction', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-collapse-a')
  })

  it('keeps accordion behavior and the default open content visible', async () => {
    const a = await page.$('.test-collapse-a-content')
    expect((await a.size()).height).toBeGreaterThan(0)
    await (await page.$('.test-collapse-b')).tap()
    await page.waitFor(async () => (await a.size()).height < 1)
    expect((await (await page.$('.test-collapse-b-content')).size()).height).toBeGreaterThan(0)
    expect(await page.data('data.lastEvent')).toBe('面板 B 展开')
  })

  it('blocks disabled clicks and restores toggling without losing the open state', async () => {
    await (await page.$('.test-collapse-disabled')).tap()
    expect(await page.data('data.lastEvent')).toBe('暂无交互')
    await (await page.$('.test-collapse-toggle-disabled')).tap()
    await page.waitFor('.test-collapse-state-text.is-disabled')
    const content = await page.$('.test-collapse-state-content')
    expect((await content.size()).height).toBeGreaterThan(0)
    await (await page.$('.test-collapse-state')).tap()
    expect(await page.data('stateChangeCount')).toBe(0)
    expect((await content.size()).height).toBeGreaterThan(0)
    await (await page.$('.test-collapse-toggle-disabled')).tap()
    await page.waitFor(async () => await page.$('.test-collapse-state-text.is-disabled') === null)
    await (await page.$('.test-collapse-state')).tap()
    await page.waitFor(async () => await page.data('stateChangeCount') === 1)
    await page.waitFor(async () => (await content.size()).height < 1)
  })
})

describe('collapse custom title readability', () => {
  it('keeps collapsed slot titles at normal text contrast after toggling', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-slot-message-field')
    const normalColor = await (await page.$('.test-collapse-a-text')).style('color')
    for (const name of ['message', 'settings']) {
      const title = await page.$('.test-slot-' + name + '-text')
      const field = await page.$('.test-slot-' + name + '-field')
      expect(await title.style('color')).toBe(normalColor)
      await field.tap()
      await page.waitFor('.test-slot-' + name + '-text.slot-title-text--open')
      await field.tap()
      await page.waitFor(async () => await page.$('.test-slot-' + name + '-text.slot-title-text--open') === null)
      expect(await title.style('color')).toBe(normalColor)
    }
  })
})
