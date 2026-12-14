const PAGE_PATH = '/pages/uni-ui/data-picker/data-picker'

describe('data-picker trigger', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-picker-field')
  })

  it('applies the placeholder and value classes to their respective states', async () => {
    expect(await (await page.$('.test-picker-placeholder')).text()).toBe('请选择城市')
    expect(await page.$('.test-picker-value')).toBeNull()

    await (await page.$('.test-picker-field')).tap()
    await page.waitFor('.list-item')
    await (await page.$('.list-item')).tap()
    await page.waitFor(async () => await page.data('cityValue') === '1')

    expect(await (await page.$('.test-picker-value')).text()).toBe('北京市')
    expect(await page.$('.test-picker-placeholder')).toBeNull()
  })

  it('keeps input-class on the field and value-class on path text', async () => {
    expect(await page.$('.test-path-field.test-legacy-field')).not.toBeNull()
    await (await page.$('.test-path-field')).tap()
    await page.waitFor('.list-item')
    await (await page.$('.list-item')).tap()
    await page.waitFor(async () => (await page.$$('.list-item')).length === 50)
    await (await page.$$('.list-item'))[1].tap()
    await page.waitFor(async () => (await page.$$('.test-path-value')).length === 2)
    const values = await page.$$('.test-path-value')
    expect(values.length).toBe(2)
    expect(await values[0].text()).toBe('1年级')
    expect(await values[1].text()).toBe('1.2班')
  })

  it('keeps disabled values and placeholders while preventing popup opening', async () => {
    const values = await page.$$('.test-disabled-value')
    expect(values.length).toBe(2)
    expect(await (await page.$('.test-disabled-placeholder')).text()).toBe('禁用空值，显示占位文字')
    expect(await page.$('.test-disabled-arrow.uni-value-disabled')).not.toBeNull()

    await (await page.$('.test-disabled-field')).tap()
    await page.waitFor(300)
    expect(await page.$('.uni-data-tree-dialog')).toBeNull()
    expect(await page.data('eventState.popupState')).toBe('未打开')
  })

  it('supports bare fields through the field, root and legacy classes', async () => {
    const normal = await page.$('.test-picker-field')
    expect(parseFloat(await normal.style('border-left-width'))).toBeGreaterThan(0)
    for (const selector of ['.test-field-bare', '.test-root-bare', '.test-legacy-bare']) {
      const field = await page.$(selector)
      expect(parseFloat(await field.style('border-left-width'))).toBe(0)
      expect(['transparent', 'rgba(0,0,0,0)']).toContain(
        (await field.style('background-color')).replace(/\s/g, '')
      )
    }
  })
})

describe('data-picker long path', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-path-ellipsis-field')
  })

  it('ellipsizes the whole path and wraps complete text when false', async () => {
    const single = await page.$('.test-path-ellipsis-field .selected-path')
    const wrapped = await page.$('.test-path-wrap-field .selected-path')
    const singleHeight = (await single.size()).height
    const nodes = await page.$$('.test-path-ellipsis-value')
    expect(nodes.length).toBe(2)
    expect(await nodes[0].text()).toBe(await page.data('longRootText'))
    expect(await nodes[1].text()).toBe(await page.data('longLeafText'))
    expect(await single.style('white-space')).toBe('nowrap')
    expect(await single.style('text-overflow')).toBe('ellipsis')
    expect(await wrapped.style('white-space')).toBe('normal')
    expect((await wrapped.size()).height).toBeGreaterThan(singleHeight)

    await (await page.$('.test-path-ellipsis-toggle')).tap()
    await page.waitFor(async () => await page.data('longEllipsis') === false)
    const changed = await page.$('.test-path-ellipsis-field .selected-path')
    expect(await changed.style('white-space')).toBe('normal')
    expect((await changed.size()).height).toBeGreaterThan(singleHeight)
    expect(await (await page.$$('.test-path-ellipsis-value'))[1].text()).toBe(await page.data('longLeafText'))

    await (await page.$('.test-path-ellipsis-toggle')).tap()
    await page.waitFor(async () => await page.data('longEllipsis') === true)
    expect(await (await page.$('.test-path-ellipsis-field .selected-path')).style('white-space')).toBe('nowrap')
  })
})

describe('data-picker popup modes', () => {
  it('applies the legacy and current mode classes and keeps selection working', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-placement-field')
    await (await page.$('.test-placement-field')).tap()
    await page.waitFor('.test-popup-legacy')
    const dropdown = await page.$('.test-popup-dropdown')
    const sheet = await page.$('.test-popup-sheet')
    expect(Number(dropdown !== null) + Number(sheet !== null)).toBe(1)
    if (dropdown !== null) {
      expect(await page.$('.test-popup-mask')).toBeNull()
      expect(await dropdown.style('z-index')).toBe('150')
    } else {
      expect(await page.$('.test-popup-mask')).not.toBeNull()
      expect(await sheet.style('z-index')).toBe('200')
      expect(await (await page.$('.test-popup-mask')).style('z-index')).toBe('199')
    }
    await (await page.$('.list-item')).tap()
    await page.waitFor(async () => (await page.$$('.list-item')).length === 50)
    await (await page.$$('.list-item'))[1].tap()
    await page.waitFor(async () => await page.data('placementValue') === '1-2')
    await page.waitFor(async () => await page.$('.test-popup-legacy') === null)
  })
})


describe('data-picker local paths and compact content', () => {
  it('restores late data and model changes without changing the bound value', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-async-data')
    expect(await page.data('asyncValue')).toBe('1-2')
    expect((await page.$$('.test-async-path')).length).toBe(0)
    await (await page.$('.test-async-data')).tap()
    await page.waitFor(async () => (await page.$$('.test-async-path')).length === 2)
    expect(await (await page.$$('.test-async-path'))[1].text()).toBe('1.2班')
    await (await page.$('.test-async-value')).tap()
    await page.waitFor(async () => await (await page.$$('.test-async-path'))[1].text() === '2.3班')
    await (await page.$('.test-async-invalid')).tap()
    await page.waitFor(async () => (await page.$$('.test-async-path')).length === 0)
    expect(await page.data('asyncValue')).toBe('missing')
  })

  it('opens a nonzero short list and an explicit loaded empty state', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-short-field')
    await (await page.$('.test-short-field')).tap()
    await page.waitFor('.list-item')
    expect((await page.$$('.list-item')).length).toBe(1)
    expect((await (await page.$('.list-view')).size()).height).toBeGreaterThan(0)
    await (await page.$('.list-item')).tap()
    await page.waitFor(async () => await page.$('.uni-data-tree-dialog') === null)
    await (await page.$('.test-empty-field')).tap()
    await page.waitFor('.empty-text')
    expect(await page.$('.loading-cover')).toBeNull()
    expect(await page.$('.uni-data-tree-dialog .error-text')).toBeNull()
  })
})

describe('data-picker long path summaries', () => {
  it('bounds every tab inside its bar while keeping the full selected candidate', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-path-wrap-field')
    await (await page.$('.test-path-wrap-field')).tap()
    await page.waitFor('.selected-node-item-active')
    const bar = await (await page.$('.path-view')).size()
    const tabs = await page.$$('.selected-node-item')
    expect(tabs.length).toBe(2)
    for (const tab of tabs) {
      expect((await tab.size()).width).toBeLessThan(bar.width)
      expect((await tab.text()).length).toBeGreaterThan(100)
    }
    const candidate = await page.$('.item-text-wrap')
    expect((await candidate.text()).length).toBeGreaterThan(100)
    expect((await candidate.size()).height).toBeGreaterThan(20)
  })
})
