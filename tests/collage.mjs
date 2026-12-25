import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { unzipSync } from 'fflate'

const url = process.argv[2] || new URL('../DayMark.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const click = name => page.getByRole('button', { name, exact: true }).first().click()
  const stageImages = () => page.locator('.stage image').evaluateAll(images => images.map(i => i.getAttribute('href')))
  const editorImages = () => page.locator('.collage-mirror img').evaluateAll(images => images.map(i => i.getAttribute('src')))
  await page.goto(url)
  await page.getByText('空白纸张', { exact: true }).click()
  await click('开始设计')
  await click('组件')
  await click('文字')
  await click('拼贴字母')
  const field = page.getByRole('textbox', { name: '拼贴字母内容' })
  await field.fill('aaa')
  const original = await editorImages()
  assert.equal(original.length, 3)
  await field.evaluate(el => el.setSelectionRange(1, 1))
  await field.press('a')
  const edited = await editorImages()
  assert.deepEqual([edited[0], ...edited.slice(2)], original)
  await field.press('Backspace')
  assert.deepEqual(await editorImages(), original)
  await field.press('Control+End')
  await field.press('Enter')
  await page.keyboard.insertText('DayMark!')
  const final = await editorImages()
  assert.equal(final.length, 10)
  await click('添加到画布')
  assert.deepEqual(await stageImages(), final)
  await page.locator('.stage image').first().dblclick()
  assert.equal(await field.inputValue(), 'aaa\nDayMark!')
  await click('完成')
  await page.locator('.saved').getByText('已保存').waitFor()
  await page.reload()
  await page.locator('.stage image').first().waitFor()
  assert.deepEqual(await stageImages(), final)
  await click('导出文件')
  await click('生成导出文件')
  await click('仅保留已设计月份')
  await click('生成导出文件')
  const [zip] = await Promise.all([page.waitForEvent('download'), click('下载压缩包')])
  const files = unzipSync(await readFile(await zip.path()))
  for (const ext of ['png','jpg','pdf']) assert.ok(Object.keys(files).some(name => name.endsWith('.'+ext)))
  const png = Object.entries(files).find(([name]) => name.endsWith('.png'))[1]
  const coloredPixels = await page.evaluate(async base64 => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + base64
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 250; canvas.height = 350
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0, 250, 350)
    const { data } = ctx.getImageData(0, 0, 250, 350)
    let count = 0
    for (let i = 0; i < data.length; i += 4) if (Math.min(data[i],data[i+1],data[i+2]) < 170) count++
    return count
  }, Buffer.from(png).toString('base64'))
  assert.ok(coloredPixels > 100)
  assert.deepEqual(errors, [])
  console.log('Collage input, editing, autosave, reload and image/PDF export passed.')
} finally {
  await browser.close()
}
