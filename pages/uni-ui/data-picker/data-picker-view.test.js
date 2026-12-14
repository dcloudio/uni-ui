const PAGE_PATH = '/pages/uni-ui/data-picker/data-picker-view'

describe('data-picker-view long candidates', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-list-ellipsis-text')
  })

  it('switches between one line and complete wrapping without truncating data', async () => {
    const single = await page.$('.test-list-ellipsis-text')
    const wrapped = await page.$('.test-list-wrap-text')
    const singleHeight = (await single.size()).height
    expect(await single.text()).toBe(await page.data('longText'))
    expect(await wrapped.text()).toBe(await page.data('longText'))
    expect(await single.style('white-space')).toBe('nowrap')
    expect(await single.style('text-overflow')).toBe('ellipsis')
    expect(await wrapped.style('white-space')).toBe('normal')
    expect((await wrapped.size()).height).toBeGreaterThan(singleHeight)

    await (await page.$('.test-list-ellipsis-toggle')).tap()
    await page.waitFor(async () => await page.data('longEllipsis') === false)
    const changed = await page.$('.test-list-ellipsis-text')
    expect(await changed.style('white-space')).toBe('normal')
    expect((await changed.size()).height).toBeGreaterThan(singleHeight)

    await (await page.$('.test-list-ellipsis-item')).tap()
    await page.waitFor(async () => await page.data('longResult') === await page.data('longText'))
    expect(await page.data('longResult')).toBe(await page.data('longText'))

    await (await page.$('.test-list-ellipsis-toggle')).tap()
    await page.waitFor(async () => await page.data('longEllipsis') === true)
    expect(await (await page.$('.test-list-ellipsis-text')).style('white-space')).toBe('nowrap')
  })
})

describe('data-picker-view disabled candidates', () => {
  let page

  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-state-item')
  })

  it('keeps disabled selections visible and emits only for enabled candidates', async () => {
    const rows = await page.$$('.test-state-item')
    expect(rows.length).toBe(4)
    expect(await page.$('.test-state-check.check--disabled')).not.toBeNull()
    await rows[0].tap()
    await rows[2].tap()
    expect(await page.data('stateChangeCount')).toBe(0)
    expect(await page.data('stateNodeCount')).toBe(0)
    expect(await page.data('stateResult')).toBe('初始：disabled-selected')

    await rows[1].tap()
    await page.waitFor(async () => await page.data('stateChangeCount') === 1)
    expect(await page.data('stateValue')).toBe('enabled-a')
    expect(await page.data('stateNodeCount')).toBe(1)
    expect(await page.data('stateResult')).toContain('enabled-a')
    expect(await page.$('.test-state-check.check--disabled')).toBeNull()
  })

  it('applies dynamic disabling immediately and restores selection when enabled', async () => {
    await (await page.$('.test-state-toggle')).tap()
    await page.waitFor(async () => (await page.$$('.test-state-item.list-item--disabled')).length === 3)
    await (await page.$$('.test-state-item'))[1].tap()
    expect(await page.data('stateChangeCount')).toBe(0)

    await (await page.$('.test-state-toggle')).tap()
    await page.waitFor(async () => (await page.$$('.test-state-item.list-item--disabled')).length === 2)
    await (await page.$$('.test-state-item'))[1].tap()
    await page.waitFor(async () => await page.data('stateChangeCount') === 1)
    expect(await page.data('stateValue')).toBe('enabled-a')
  })
})


describe('data-picker-view loaded empty state', () => {
  it('shows localized empty content with no loading or error overlay', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.test-empty-panel .empty-text')
    expect(await page.$('.test-empty-panel .loading-cover')).toBeNull()
    expect(await page.$('.test-empty-panel .error-text')).toBeNull()
  })
})

describe('data-picker-view list external class', () => {
  it('applies the page background class to the scrolling host', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.demo-list')
    const list = await page.$('.demo-list')
    const color = (await list.style('background-color')).replace(/\s/g, '')
    expect(['transparent', 'rgba(0,0,0,0)']).not.toContain(color)
    expect((await list.size()).height).toBeGreaterThan(0)
  })
})
