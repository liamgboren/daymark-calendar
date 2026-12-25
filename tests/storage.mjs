import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'

const url = process.argv[2] || new URL('../DayMark.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  for (const mode of ['no-idb', 'no-local', 'quota', 'temporary', 'blocked']) {
    const page = await browser.newPage({ viewport: { width: 1138, height: 720 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e))
    page.setDefaultTimeout(8000)
    const click = (t) => page.getByText(t, { exact: true }).first().click()
    await page.addInitScript((mode) => {
      const deny = (name) =>
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException('Storage disabled', 'SecurityError')
          },
        })
      if (mode === 'blocked') Object.defineProperty(window, 'indexedDB', { value: { open: () => ({}) } })
      if (['no-idb', 'temporary', 'quota'].includes(mode)) deny('indexedDB')
      if (['no-local', 'temporary'].includes(mode)) deny('localStorage')
      if (mode === 'temporary') Object.defineProperty(crypto, 'randomUUID', { value: undefined })
      if (mode === 'quota') {
        const original = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key.startsWith('daymark:project:')) throw new DOMException('Full', 'QuotaExceededError')
          return original.call(this, key, value)
        }
      }
    }, mode)
    await page.goto(url)
    await click('开始设计')
    await page.locator('.projectName').fill('测试日历')
    if (mode === 'temporary' || mode === 'quota') {
      await page.locator('.storage-warning').waitFor()
      await click('素材')
      await page.locator('.shelf input[type=file]').setInputFiles('public/fuji.png')
      await page.getByTitle('fuji.png 1').click()
      await page.locator('.stage image').nth(1).waitFor()
      const [dl] = await Promise.all([page.waitForEvent('download'), click('备份项目')])
      const buffer = await readFile(await dl.path())
      await click('我的项目')
      await click('新建日历')
      await click('我的项目')
      await page
        .locator('.modal input[type=file]')
        .setInputFiles({ name: 'test.daymark.json', mimeType: 'application/json', buffer })
      await page.locator('.stage image').nth(1).waitFor()
      assert.equal(await page.locator('.saved').innerText(), '临时编辑')
      await click('我的项目')
      await page.locator('.project').nth(1).waitFor()
      assert.equal(await page.locator('.project').count(), 2)
      await page.keyboard.press('Escape')
    } else {
      await page.locator('.saved').getByText('已保存').waitFor()
      await page.reload()
    }
    assert.equal(await page.locator('.projectName').inputValue(), '测试日历')
    assert.deepEqual(errors, [])
    console.log(mode, 'passed')
    await page.close()
  }
} finally {
  await browser.close()
}
