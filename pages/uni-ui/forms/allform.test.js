const PAGE_PATH = '/pages/uni-ui/forms/allform'
const platformInfo = (process.env.uniTestPlatformInfo || '').toLowerCase()
const isWeixin = platformInfo.includes('mp-weixin')

describe('allform', () => {
  it('captures the form with global disabling off and on', async () => {
    const page = await program.reLaunch(PAGE_PATH)
    await page.waitFor('.option-item')
    const toggle = await page.$('checkbox')

    async function capture(disabled) {
      await page.waitFor(500)
      expect(String(await toggle.attribute('checked'))).toBe(String(disabled))
      const image = await program.screenshot({ fullPage: true })
      expect(image).toSaveImageSnapshot({
        customSnapshotIdentifier: () => disabled ? 'allform-disabled' : 'allform-enabled'
      })
    }

    await capture(false)
    if (isWeixin) {
      const group = await page.$('checkbox-group')
      await group.trigger('change', { value: ['disabled'] })
    } else {
      await toggle.tap()
    }
    await capture(true)
  })
})
