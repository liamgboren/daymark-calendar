import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { unzipSync } from 'fflate'

const url = process.argv[2] || new URL('../DayMark.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
async function launch() {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
    offline: url.startsWith('file:'),
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (url.startsWith('file:') && /^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.goto(url)
  return page
}
try {
  const page = await launch()
  const click = (name, root = page) => root.getByRole('button', { name, exact: true }).first().click()
  const dialog = page.getByRole('dialog', { name: '抠图' })
  const frame = dialog.locator('.cut-photo-frame')
  const preview = dialog.locator('.cut-preview')
  const alpha = (x, y) =>
    preview.evaluate(
      (c, [x, y]) => c.getContext('2d').getImageData(c.width * x, c.height * y, 1, 1).data[3],
      [x, y],
    )
  async function draw(...points) {
    const r = await frame.boundingBox()
    for (const [i, [x, y]] of points.entries()) {
      await page.mouse.move(r.x + r.width * x, r.y + r.height * y, { steps: i ? 4 : 1 })
      if (i === 0) await page.mouse.down()
    }
    await page.mouse.up()
  }
  await page.getByText('空白纸张', { exact: true }).click()
  await click('开始设计')
  await click('抠图')
  await page.locator('.cut-shelf').getByTitle('山与湖').click()
  await frame.locator('img').waitFor()
  await draw([0.5, 0.42])
  await dialog.getByLabel('拖动对比原图').waitFor()
  assert.equal(await alpha(0.5, 0.42), 255)
  assert.equal(await alpha(0.02, 0.02), 0)
  await click('透明', dialog)
  await click('仅存素材', dialog)
  assert.equal(await page.locator('.stage image').count(), 0)
  await page.locator('.cut-shelf .cut-asset button').first().click()
  assert.equal(await page.locator('.stage image').count(), 1)
  await page.keyboard.press('Control+z')
  assert.equal(await page.locator('.stage image').count(), 0)

  // A known two-object fixture lets us check exact mask pixels and crop placement.
  const fixture = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 600
    c.height = 400
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fee'
    ctx.fillRect(0, 0, 600, 400)
    ctx.fillStyle = '#ff2312'
    ctx.fillRect(60, 80, 210, 240)
    ctx.fillStyle = '#2354ff'
    ctx.fillRect(390, 80, 145, 240)
    return c.toDataURL().split(',')[1]
  })
  await page
    .locator('.cut-shelf input[type=file]')
    .setInputFiles({ name: 'colors.png', mimeType: 'image/png', buffer: Buffer.from(fixture, 'base64') })
  await frame.locator('img').waitFor()
  await click('圈选', dialog)
  await draw([0.1, 0.2], [0.45, 0.2], [0.45, 0.8], [0.1, 0.8])
  assert.equal(await alpha(0.3, 0.5), 255)
  assert.equal(await alpha(0.8, 0.5), 0)
  await click('减去', dialog)
  await draw([0.25, 0.45], [0.35, 0.45], [0.35, 0.55], [0.25, 0.55])
  assert.equal(await alpha(0.3, 0.5), 0)
  await page.keyboard.press('Control+z')
  assert.equal(await alpha(0.3, 0.5), 255)
  await page.keyboard.press('Control+y')
  assert.equal(await alpha(0.3, 0.5), 0)
  await click('补回', dialog)
  await click('放大', dialog)
  await draw([0.27, 0.5], [0.33, 0.5])
  assert.equal(await alpha(0.3, 0.5), 255)
  await click('擦除', dialog)
  await draw([0.3, 0.5])
  assert.equal(await alpha(0.3, 0.5), 0)
  const [png] = await Promise.all([page.waitForEvent('download'), click('下载透明 PNG', dialog)])
  const bytes = await readFile(await png.path())
  assert.ok(Math.abs(bytes.readUInt32BE(16) - 210) < 4)
  assert.ok(Math.abs(bytes.readUInt32BE(20) - 240) < 4)
  assert.equal(bytes[25], 6)
  await click('添加到画布', dialog)
  await page.locator('.saved').getByText('已保存').waitFor()
  await page.reload()
  await page.locator('.stage image').first().click()
  await click('编辑抠图')
  await frame.locator('img').waitFor()
  assert.equal(await alpha(0.3, 0.5), 0)
  assert.equal(await alpha(0.2, 0.5), 255)
  await click('返回', dialog)
  await click('素材')
  await page.getByTitle('抠图 · colors.png', { exact: true }).click()
  await frame.locator('img').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await click('圈选', dialog)
  assert.ok(
    await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
  )
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1366, height: 820 })
  await page
    .locator('.shelf')
    .getByTitle(/^colors.png \d+$/)
    .click()
  const rotation = page.locator('.inspector label.num').filter({ hasText: '旋转' }).locator('input')
  await rotation.fill('90')
  await rotation.press('Enter')
  await click('抠图', page.locator('.inspector'))
  await frame.locator('img').waitFor()
  await click('圈选', dialog)
  await draw([0.1, 0.2], [0.45, 0.2], [0.45, 0.8], [0.1, 0.8])
  await click('白边', dialog)
  await dialog.getByLabel('白边粗细').fill('12')
  const borderColor = await dialog
    .locator('.cut-border')
    .evaluate((c) => Array.from(c.getContext('2d').getImageData(68, 200, 1, 1).data))
  assert.deepEqual(borderColor, [255, 255, 255, 255])
  assert.equal(await alpha(0.09, 0.5), 0)
  await click('应用抠图', dialog)
  assert.equal(await page.locator('.stage image').count(), 2)
  await click('我的项目')
  const [backup] = await Promise.all([page.waitForEvent('download'), click('备份当前项目')])
  const buffer = await readFile(await backup.path())
  const { project } = JSON.parse(buffer)
  const item = project.pages[0].items.at(-1)
  assert.equal(item.rotation, 90)
  assert.equal(project.assets[item.assetIndex].cutout.border, 12)
  const pngColor = await page.evaluate(async (src) => {
    const im = new Image()
    im.src = src
    await im.decode()
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.drawImage(im, 0, 0)
    return Array.from(ctx.getImageData(7, 90, 1, 1).data)
  }, project.assets[item.assetIndex].src)
  assert.deepEqual(pngColor, [255, 255, 255, 255])
  assert.ok(Math.abs(item.y + item.h / 2 - (project.h / 2 - project.w * 0.7 * 0.225)) < 0.5)
  assert.ok(project.assets[item.assetIndex].cutout.mask.startsWith('data:image/png;'))
  const restored = await launch()
  await click('我的项目', restored)
  await restored
    .locator('input[type=file][accept=".json"]')
    .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer })
  await restored.locator('.stage image').last().click()
  await click('编辑抠图', restored)
  await restored.locator('.cut-border').waitFor()
  assert.equal(await restored.locator('.cut-preview').evaluate((c) => c.width), 600)
  await click('白边', restored)
  assert.equal(await restored.getByLabel('白边粗细').inputValue(), '12')
  await restored.getByLabel('白边粗细').fill('0')
  assert.equal(await restored.locator('.cut-border').count(), 0)
  await restored.keyboard.press('Escape')
  await click('导出文件', restored)
  await click('生成导出文件', restored)
  await click('仅保留已设计月份', restored)
  await click('生成导出文件', restored)
  const [zip] = await Promise.all([restored.waitForEvent('download'), click('下载压缩包', restored)])
  const files = unzipSync(await readFile(await zip.path()))
  for (const ext of ['png', 'jpg', 'pdf'])
    assert.ok(Object.keys(files).some((name) => name.endsWith('.' + ext)))
  assert.deepEqual(errors, [])
  console.log('Cutout AI, mask edits, transparency, rotation, persistence, backup and export passed.')
} finally {
  await browser.close()
}
