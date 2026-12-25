import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { unzipSync } from 'fflate'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.setDefaultTimeout(12000)
  await page.goto(process.argv[2] || new URL('../DayMark.html', import.meta.url).href)
  const click = (text) => page.getByText(text, { exact: true }).first().click()
  await click('空白纸张')
  await click('开始设计')
  await click('素材')
  const filter = page.getByLabel('素材分类')
  const search = page.getByPlaceholder('搜索素材或分类')
  const stickers = page.locator('.stickers button')
  const drawings = page.locator('.stage svg[viewBox="0 0 100 100"]')
  const tile = (name) => page.locator('.stickers').getByTitle(name, { exact: true })
  const stage = page.locator('.stage')
  const bounds = await stage.boundingBox()
  const place = (name, y) =>
    tile(name).dragTo(stage, { targetPosition: { x: bounds.width / 2, y: y * bounds.height } })
  await page.getByText('贴纸 · 740').waitFor()
  await page.getByRole('button', { name: '查看全部动物伙伴' }).click()
  assert.equal(await stickers.count(), 146)
  await filter.selectOption('original')
  assert.equal(await stickers.count(), 96)
  assert.equal(await page.locator('.stickers svg').count(), 96)
  assert.equal(
    new Set(await stickers.evaluateAll((tiles) => tiles.map((el) => el.querySelector('svg').outerHTML)))
      .size,
    96,
  )
  for (const width of [980, 1366]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(await page.locator('.shelf .scroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  }
  await search.fill('  小猫  ')
  await tile('橘子猫').click()
  assert.equal(await drawings.count(), 1)
  await search.fill('🌻')
  await place('金色向日葵', 0.22)
  await search.fill('下雨')
  await place('小雨滴答', 0.78)
  assert.equal(await drawings.count(), 3)
  await search.fill('找不到这张贴纸')
  await page.getByText('没有匹配的素材').waitFor()
  await search.fill('蝴蝶')
  await place('蝴蝶', 0.36)
  await page.locator('.stage text').filter({ hasText: '🦋' }).waitFor()
  await page.locator('.saved').getByText('已保存').waitFor()
  await page.reload()
  await drawings.nth(2).waitFor()
  await page.locator('.stage text').filter({ hasText: '🦋' }).waitFor()
  await click('导出文件')
  await click('全选')
  await click('1 月')
  await click('生成导出文件')
  await page.getByText('下载压缩包').waitFor({ timeout: 60000 })
  const [download] = await Promise.all([page.waitForEvent('download'), click('下载压缩包')])
  const files = unzipSync(await readFile(await download.path()))
  assert.ok(files['DayMark_1月.jpg'].length > 30000)
  assert.ok(Object.keys(files).some((name) => name.endsWith('.pdf')))
  const counts = await page.evaluate(async (base64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + base64
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return [0, 1, 2].map((k) => {
      const pixels = ctx.getImageData(0, (k * c.height) / 3, c.width, c.height / 3).data
      let colored = 0
      for (let i = 0; i < pixels.length; i += 4) if (Math.abs(pixels[i] - pixels[i + 2]) > 20) colored++
      return colored
    })
  }, Buffer.from(files['DayMark_1月.png']).toString('base64'))
  assert.ok(
    counts.every((n) => n > 2000),
    JSON.stringify(counts),
  )
  assert.deepEqual(errors, [])
  console.log('Sticker gallery, search, drag and drop, save and print passed.', counts)
} finally {
  await browser.close()
}
