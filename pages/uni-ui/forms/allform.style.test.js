const PAGE_PATH = '/pages/uni-ui/forms/allform'

describe('default field visual geometry', () => {
  let page
  beforeEach(async () => {
    page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.uni-easyinput--input')
  })

  it('keeps the four default single-line fields aligned in all demo states', async () => {
    for (const mode of ['value', 'placeholder', 'disabled']) {
      await page.callMethod('applyState', mode)
      await page.waitFor(100)
      const fields = await page.$$('.uni-field-default')
      expect(fields.length).toBe(4)
      const sizes = await Promise.all(fields.map(field => field.size()))
      for (const size of sizes) {
        expect(Math.abs(size.height - 32)).toBeLessThanOrEqual(1)
        expect(Math.abs(size.width - sizes[0].width)).toBeLessThanOrEqual(1)
      }
    }
  })
})
