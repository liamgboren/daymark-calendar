import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { unzipSync } from 'fflate'
import { PDFDocument } from 'pdf-lib'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const click = (t) => page.getByText(t, { exact: true }).first().click()
  await page.goto(process.argv[2] || new URL('../DayMark.html', import.meta.url).href)
  await page.locator('.dims input').first().fill('120')
  await page.locator('.dims input').last().fill('170')
  await click('开始设计')
  await page.locator('.stage text').filter({ hasText: /^31$/ }).first().dblclick({ force: true })
  await click('添加事件')
  await page.getByPlaceholder('事件名称或备注').fill('纪念日')
  await click('完成')
  await page.keyboard.press('Escape')
  await click('套用到其他月份')
  await click('套用到 11 个月份')
  await page.locator('.timeline button').nth(1).click()
  await page
    .locator('.stage text')
    .filter({ hasText: /^FEBRUARY$/ })
    .waitFor()
  await click('素材')
  await page.locator('.shelf input[type=file]').setInputFiles('public/fuji.png')
  await page.getByTitle('fuji.png 1').click()
  await page.locator('.saved').getByText('已保存').waitFor()
  await page.reload()
  await page.locator('.stage image').nth(1).waitFor()
  assert.ok((await page.locator('.stage image').nth(1).getAttribute('href')).startsWith('data:image/'))
  await click('导出文件')
  await click('全选')
  await click('1 月')
  await click('2 月')
  await click('包含出血区（每边 3 mm）')
  await click('添加裁切标记')
  await page.getByTitle('编辑 2 月').click()
  await click('导出文件')
  assert.equal(await page.locator('.outgrid .included').count(), 2)
  await click('生成导出文件')
  await page.getByText('下载压缩包').waitFor({ timeout: 60000 })
  const [download] = await Promise.all([page.waitForEvent('download'), click('下载压缩包')])
  const files = unzipSync(await readFile(await download.path()))
  assert.equal(Object.keys(files).length, 6)
  for (const m of [1, 2]) {
    assert.ok(files['DayMark_' + m + '月.png'].length > 100000)
    assert.ok(files['DayMark_' + m + '月.jpg'].length > 50000)
  }
  const pdf = await PDFDocument.load(Object.entries(files).find(([name]) => name.endsWith('.pdf'))[1])
  assert.equal(pdf.getPageCount(), 2)
  const mm = (pt) => Math.round((pt * 25.4) / 72)
  for (const p of pdf.getPages()) {
    assert.equal(mm(p.getTrimBox().width), 120)
    assert.equal(mm(p.getTrimBox().height), 170)
    assert.equal(mm(p.getBleedBox().width), 126)
    assert.equal(mm(p.getMediaBox().height), 186)
  }
  assert.deepEqual(errors, [])
  console.log('Browser, persistence, image export, ZIP and PDF checks passed')
} finally {
  await browser.close()
}
