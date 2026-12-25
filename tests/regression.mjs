import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.argv[2] || new URL('../DayMark.html', import.meta.url).href
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
})
const click = (page, t) => page.getByText(t, { exact: true }).first().click()
const saved = (page) => page.locator('.saved').getByText('已保存').waitFor()
try {
  for (const mode of ['indexedDB', 'localStorage']) {
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    })
    if (mode === 'localStorage')
      await context.addInitScript(() => {
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('Storage disabled', 'SecurityError')
          },
        })
      })
    const a = await context.newPage(),
      b = await context.newPage()
    const errors = []
    for (const p of [a, b]) {
      p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => errors.push(e))
    }
    await a.goto(url)
    await click(a, '开始设计')
    await a.locator('.projectName').fill('Original')
    await saved(a)
    await b.goto(url)
    await b.locator('.projectName').waitFor()
    assert.equal(await b.locator('.projectName').inputValue(), 'Original')
    await a.locator('.projectName').fill('Edited in A')
    await saved(a)
    await b.locator('.editbar input[type=number]').first().fill('2030')
    await b.locator('.editbar input[type=number]').first().press('Enter')
    await b.locator('.saved').getByText('保存冲突').waitFor()
    assert.equal(await b.locator('.projectName').inputValue(), 'Original')
    await a.reload()
    await a.locator('.projectName').waitFor()
    assert.equal(await a.locator('.projectName').inputValue(), 'Edited in A')
    assert.notEqual(await a.locator('.editbar input[type=number]').first().inputValue(), '2030')
    await click(b, '另存为副本')
    await saved(b)
    assert.equal(await b.locator('.projectName').inputValue(), 'Original（冲突副本）')
    assert.equal(await b.locator('.editbar input[type=number]').first().inputValue(), '2030')
    await click(b, '我的项目')
    await b.locator('.project').nth(1).waitFor()
    assert.equal(await b.locator('.project').count(), 2)
    assert.ok(await b.getByText('Edited in A', { exact: true }).isVisible())
    await b.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    console.log(mode, 'concurrent edit protected; conflict copy and original both saved')
    await context.close()
  }
  const page = await browser.newPage({ viewport: { width: 800, height: 768 } })
  await page.goto(url)
  await click(page, '开始设计')
  for (const width of [1024, 800, 640, 390]) {
    await page.setViewportSize({ width, height: 768 })
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      buttons: [...document.querySelectorAll('.editbar button')].map((e) =>
        Math.round(e.getBoundingClientRect().right),
      ),
    }))
    console.log('viewport', width, JSON.stringify(layout))
    assert.ok(
      layout.buttons.every((x) => x <= width + 1),
      'editor actions must stay in viewport',
    )
    assert.ok(layout.documentWidth <= width + 1, 'no horizontal document overflow')
  }
  await page.setViewportSize({ width: 800, height: 768 })
  await click(page, '导出文件')
  await click(page, '生成导出文件')
  await page.getByRole('dialog', { name: '确认导出未设计月份' }).waitFor()
  await click(page, '仅保留已设计月份')
  assert.equal(await page.locator('.outgrid .included').count(), 1)
  assert.equal(await page.getByRole('dialog').count(), 0)
  await click(page, '生成导出文件')
  await page.getByText('下载压缩包').waitFor({ timeout: 60000 })
  console.log('empty-month export requires confirmation; designed-only export succeeds')
  await page.close()
} finally {
  await browser.close()
}
