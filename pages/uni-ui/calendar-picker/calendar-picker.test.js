const PAGE_PATH = '/pages/uni-ui/calendar-picker/calendar-picker'

describe('calendar-picker trigger', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-calendar-field')
  })

  it('keeps value-class separate from placeholder-class and preserves result-text-class', async () => {
    const initialDate = await page.data('triggerDate')
    expect(await (await page.$('.test-calendar-value.test-calendar-legacy')).text()).toBe(initialDate)
    expect(await page.$('.test-calendar-placeholder')).toBeNull()

    await page.setData({ triggerDate: '' })
    await page.waitFor('.test-calendar-placeholder')
    expect(await (await page.$('.test-calendar-placeholder.test-calendar-legacy')).text()).toBe('请选择日期')
    expect(await page.$('.test-calendar-value')).toBeNull()

    await page.setData({ triggerDate: initialDate })
    await page.waitFor('.test-calendar-value')
    expect(await (await page.$('.test-calendar-value.test-calendar-legacy')).text()).toBe(initialDate)
    expect(await page.$('.test-calendar-placeholder')).toBeNull()
  })

  it('applies value classes to both range endpoints while keeping the separator independent', async () => {
    const values = await page.$$('.test-calendar-range-value.test-calendar-range-legacy')
    expect(values.length).toBe(2)
    const today = await page.data('todayText')
    expect(await values[0].text()).toBe(today)
    expect(await values[1].text()).toBe(today)
    expect(await (await page.$('.test-calendar-separator')).text()).toBe('至')
    expect(await page.$('.test-calendar-separator.test-calendar-range-value')).toBeNull()
    expect(await page.$('.test-calendar-separator.test-calendar-range-legacy')).toBeNull()
  })

  it('updates disabled text and arrow states without opening the popup', async () => {
    const toggle = await page.$('.test-calendar-toggle-disabled')
    await toggle.tap()
    await page.waitFor('.test-calendar-arrow.uni-value-disabled')
    expect(await page.$('.test-calendar-value.uni-value-disabled')).not.toBeNull()
    expect((await page.$$('.test-calendar-range-value.uni-value-disabled')).length).toBe(2)
    expect(await page.$('.test-calendar-separator.uni-value-disabled')).not.toBeNull()
    expect(await (await page.$('.test-calendar-disabled-placeholder')).text()).toBe('禁用状态')

    await (await page.$('.test-calendar-field')).tap()
    await (await page.$('.test-calendar-disabled-empty')).tap()
    await page.waitFor(300)
    expect(await page.$('.cp-popup')).toBeNull()
    expect(await page.data('data.lastEvent')).toBe('暂无事件')

    await toggle.tap()
    await page.waitFor(async () => await page.$('.test-calendar-arrow.uni-value-disabled') === null)
    expect(await page.$('.test-calendar-value.uni-value-disabled')).toBeNull()
  })

  it('renders bare fields through both the field and root classes', async () => {
    expect(parseFloat(await (await page.$('.test-calendar-field')).style('border-left-width'))).toBeGreaterThan(0)
    for (const selector of ['.test-calendar-field-bare', '.test-calendar-root-bare']) {
      const field = await page.$(selector)
      expect(parseFloat(await field.style('border-left-width'))).toBe(0)
      expect(['transparent', 'rgba(0,0,0,0)']).toContain(
        (await field.style('background-color')).replace(/\s/g, '')
      )
    }
  })
})

describe('calendar-picker popup lifecycle', () => {
  let page
  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-calendar-confirm-field')
  })

  it('applies shared/mode/action classes and cancels without submitting', async () => {
    const initial = await page.data('data.confirmDate')
    await (await page.$('.test-calendar-confirm-field')).tap()
    await page.waitFor('.test-calendar-pop.cp-popup-active')
    const dropdown = await page.$('.test-calendar-pop.test-calendar-dropdown')
    const sheet = await page.$('.test-calendar-pop.test-calendar-sheet')
    expect(Boolean(dropdown) !== Boolean(sheet)).toBe(true)
    expect(Boolean(await page.$('.cp-mask'))).toBe(Boolean(sheet))
    expect(await page.$('.test-calendar-cancel .test-calendar-cancel-text')).not.toBeNull()
    expect(await page.$('.test-calendar-confirm .test-calendar-confirm-text')).not.toBeNull()
    await (await page.$('.test-calendar-cancel')).tap()
    await page.waitFor(async () => await page.$('.cp-popup') === null)
    expect(await page.data('data.confirmDate')).toBe(initial)
  })

  it('can close and reopen without leaving a stale popup', async () => {
    for (let i = 0; i < 2; i++) {
      await (await page.$('.test-calendar-confirm-field')).tap()
      await page.waitFor('.test-calendar-pop.cp-popup-active')
      await (await page.$('.test-calendar-cancel')).tap()
      await page.waitFor(async () => await page.$('.cp-popup') === null)
    }
    expect(await page.data('data.confirmDate')).toBe('')
  })
})
