const PAGE_PATH = '/pages/uni-ui/combobox/combobox'

describe('combobox trigger', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-combo-field')
  })

  it('opens and closes through the arrow and keeps option selection working', async () => {
    await (await page.$('.test-combo-arrow')).tap()
    await page.waitFor('.uni-combobox-pop__item')
    expect((await page.$$('.uni-combobox-pop__item')).length).toBe(9)
    await (await page.$('.test-combo-arrow')).tap()
    await page.waitFor(async () => await page.$('.uni-dropdown') === null)

    await (await page.$('.test-combo-field')).tap()
    await page.waitFor('.uni-combobox-pop__item')
    await (await page.$('.uni-combobox-pop__item')).tap()
    await page.waitFor(async () => await page.data('optionsValue') === '一年级')
    expect(await (await page.$('.test-combo-value')).text()).toBe('一年级')
    expect(await page.$('.test-combo-placeholder')).toBeNull()
    expect(await page.$('.uni-dropdown')).toBeNull()
  })

  it('includes menu padding without changing the check column between options', async () => {
    await (await page.$('.test-combo-preview')).tap()
    await page.waitFor('.uni-combobox-pop__item')
    const items = await page.$$('.uni-combobox-pop__item')
    expect(items.length).toBe(5)
    const popup = await page.$('.uni-dropdown')
    const popupSize = await popup.size()
    const rowSize = await items[0].size()
    expect(popupSize.height).toBeGreaterThanOrEqual(Math.min(200, 5 * rowSize.height) + 8)
    const checks = await page.$$('.uni-combobox-pop__check')
    expect(checks.length).toBe(5)
    expect(await checks[2].text()).not.toBe('')
    expect(await checks[0].text()).toBe('')
    await items[4].tap()
    await page.waitFor(async () => await page.data('previewValue') === '杭州')
    await page.waitFor(async () => await page.$('.uni-dropdown') === null)
  })

  it('supports field/root uni-bare and the existing bare property', async () => {
    expect(parseFloat(await (await page.$('.test-combo-field')).style('border-left-width'))).toBeGreaterThan(0)
    for (const selector of ['.test-combo-field-bare', '.test-combo-root-bare', '.test-combo-legacy-bare']) {
      const field = await page.$(selector)
      expect(parseFloat(await field.style('border-left-width'))).toBe(0)
      expect(['transparent', 'rgba(0,0,0,0)']).toContain(
        (await field.style('background-color')).replace(/\s/g, '')
      )
    }
  })

  it('keeps both arrow and field disabled and restores opening after re-enabling', async () => {
    await (await page.$('.test-combo-toggle-disabled')).tap()
    await page.waitFor('.test-combo-state-arrow.uni-field-arrow-disabled')
    expect(await page.$('.test-combo-state-value.uni-value-disabled')).not.toBeNull()
    await (await page.$('.test-combo-state-arrow')).tap()
    await (await page.$('.test-combo-state-field')).tap()
    await (await page.$('.test-combo-disabled-arrow')).tap()
    await page.waitFor(200)
    expect(await page.$('.uni-dropdown')).toBeNull()
    expect(await page.data('triggerValue')).toBe('杭州')

    await (await page.$('.test-combo-toggle-disabled')).tap()
    await page.waitFor(async () => await page.$('.test-combo-state-arrow.uni-field-arrow-disabled') === null)
    await (await page.$('.test-combo-state-arrow')).tap()
    await page.waitFor('.uni-dropdown')
    expect((await page.$$('.uni-combobox-pop__item')).length).toBe(13)
  })

  it('keeps input filtering and the arrow full-list toggle in input mode', async () => {
    await (await page.$('.test-combo-input')).input('杭')
    await page.waitFor('.uni-combobox-pop__item')
    expect((await page.$$('.uni-combobox-pop__item')).length).toBe(1)
    expect(await (await page.$('.uni-combobox-pop__item-text')).text()).toBe('杭州')

    await (await page.$('.test-combo-input-arrow')).tap()
    await page.waitFor(async () => await page.$('.uni-dropdown') === null)
    await (await page.$('.test-combo-input-arrow')).tap()
    await page.waitFor('.uni-dropdown')
    expect((await page.$$('.uni-combobox-pop__item')).length).toBe(13)
    expect(await page.data('bareInputValue')).toBe('杭')
  })
})
