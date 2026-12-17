const fs = require('node:fs')
const path = require('node:path')

const platform = (process.env.uniTestPlatformInfo || '').toLowerCase()
const describeApp = /^(android|ios|harmony)/.test(platform) ? describe : describe.skip

describeApp('CSS 主题整页截图', () => {
  test('美团黄和默认蓝', async () => {
    const page = await program.reLaunch('/pages/css-theme/css-theme')
    await page.waitFor('#toggle')
    const toggle = await page.$('#toggle')
    const output = path.resolve(__dirname, '../../__image_snapshots__/app',
      platform.replace(/[^a-z0-9_-]/g, '-'), String(Date.now()))
    fs.mkdirSync(output, { recursive: true })
    for (const theme of ['yellow', 'default']) {
      if (theme === 'default') await toggle.tap()
      await page.waitFor(1000)
      const image = await program.screenshot({ fullPage: true })
      expect(image).toBeTruthy()
      fs.writeFileSync(path.join(output, `${theme}.png`), Buffer.from(image, 'base64'))
    }
    console.log('CSS 主题截图目录', output)
  })
})
