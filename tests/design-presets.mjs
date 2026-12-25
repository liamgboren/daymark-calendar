import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { unzipSync } from 'fflate'
import { PDFDocument } from 'pdf-lib'
import { designAssets, designPresets } from '../src/design-pack.js'
import { builtin, templateNames, project, layout } from '../src/model.js'
const url = process.argv[2] || new URL('../DayMark.html', import.meta.url).href
const dir = 'tmp/daymark-preset-test/screens'
await mkdir(dir, { recursive: true })
assert.equal(templateNames.length, 10)
assert.equal(designAssets.length, 12)
for (let i = 6; i < 10; i++) {
  for (const [w, h] of [
    [148, 210],
    [210, 148],
    [105, 148],
    [120, 170],
  ]) {
    const p = { ...project(), w, h }
    const v = builtin(p, i),
      g = v.items.find((x) => x.type === 'grid')
    assert.ok(
      v.items.some((x) => x.type === 'year') &&
        v.items.some((x) => x.type === 'month') &&
        v.items.some((x) => x.type === 'image'),
    )
    assert.equal(layout({ ...g, start: 0 }, 2027, 7).rows, 5)
    assert.equal(layout({ ...g, start: 1 }, 2027, 7).rows, 6)
    assert.equal(layout(g, 2028, 1).count, 29)
    assert.ok(
      v.items.every((x) => x.x >= -1e-6 && x.y >= -1e-6 && x.x + x.w <= w + 1e-6 && x.y + x.h <= h + 1e-6),
    )
  }
}
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
let errors = []
const click = (page, t) => page.getByText(t, { exact: true }).first().click()
const safe = (p) => {
  p.on('pageerror', (e) => errors.push(e))
  p.setDefaultTimeout(15000)
}
const saved = (p) => p.locator('.saved').getByText('已保存').waitFor()
try {
  const c = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const p = await c.newPage()
  safe(p)
  await p.goto(url)
  await click(p, '空白纸张')
  await click(p, '开始设计')
  await p.locator('.projectName').fill('DayMark 原创组件 · 独立测试')
  await p.locator('.editbar input[type=number]').first().fill('2028')
  await p.locator('.editbar input[type=number]').first().press('Enter')
  await p.locator('.shelf select').selectOption('design')
  assert.equal(await p.locator('.template').count(), 4)
  const cases = [
    [0, 7, 31],
    [1, 10, 30],
    [2, 1, 29],
    [3, 11, 31],
  ]
  for (const [index, m, count] of cases) {
    await p.locator('.timeline button').nth(m).click()
    await p
      .locator('.template')
      .filter({ hasText: designPresets[index].name })
      .locator('button')
      .first()
      .click()
    await click(p, '应用到当前月份')
    assert.equal(await p.locator('.stage [data-day]').count(), count)
    assert.ok((await p.locator('.stage image').count()) >= 3)
    const hrefs = await p.locator('.stage image').evaluateAll((es) => es.map((e) => e.getAttribute('href')))
    assert.ok(hrefs.every((h) => h.startsWith('data:image/svg+xml;base64,')))
    await p.getByTitle('成品预览').click()
    await p.locator('.toast').waitFor({ state: 'hidden' })
    await saved(p)
    await p.screenshot({ path: dir + '/0' + (index + 1) + '-' + designPresets[index].id + '.png' })
    await p.getByTitle('成品预览').click()
    console.log(designPresets[index].name, 'applied', count, 'dates, vector artwork visible')
  }
  // Change a real date grid between 5 and 6 rows by switching the starting weekday.
  await p.locator('.editbar input[type=number]').first().fill('2027')
  await p.locator('.editbar input[type=number]').first().press('Enter')
  await p.locator('.timeline button').nth(7).click()
  await click(p, '全部解锁')
  await p.locator('.layer').filter({ hasText: '日期网格' }).first().click()
  const rowCount = () =>
    p
      .locator('.stage [data-day]')
      .evaluateAll(
        (es) => new Set(es.map((e) => e.parentElement.getAttribute('transform').split(' ')[1])).size,
      )
  assert.equal(await rowCount(), 5)
  await p.locator('.properties .field').filter({ hasText: '每周起始日' }).locator('select').selectOption('1')
  assert.equal(await rowCount(), 6)
  await p.locator('.editbar input[type=number]').first().fill('2028')
  await p.locator('.editbar input[type=number]').first().press('Enter')
  // Edit an independent decoration and date event in February (leap year).
  await p.locator('.timeline button').nth(1).click()
  await click(p, '全部解锁')
  const shapeName = designAssets.find((a) => a.id === 'orbit-emblem').name
  await p.locator('.layer').filter({ hasText: shapeName }).first().click()
  const x = p.locator('.properties label.num').filter({ hasText: /^X$/ }).locator('input')
  const oldX = Number(await x.inputValue())
  await x.fill(String(oldX + 2))
  await x.press('Enter')
  assert.equal(Number(await x.inputValue()), oldX + 2)
  await p.locator('.stage [data-day="29"]').dblclick({ force: true })
  await click(p, '添加事件')
  await p.getByPlaceholder('事件名称或备注').fill('测试闰日')
  await click(p, '完成')
  await p.keyboard.press('Escape')
  await click(p, '素材')
  assert.equal(await p.locator('.design-assets button').count(), 12)
  const addName = designAssets.find((a) => a.id === 'washi-stripe').name
  await p.getByTitle(addName).click()
  assert.ok((await p.locator('.layer').filter({ hasText: addName }).count()) >= 1)
  await click(p, '存为模板')
  await p.locator('#save-template input').fill('原创组件测试模板')
  await click(p, '保存模板')
  await click(p, '模板')
  await p.locator('.shelf select').selectOption('personal')
  assert.equal(await p.locator('.template').count(), 1)
  const [temp] = await Promise.all([p.waitForEvent('download'), click(p, '导出模板')])
  const templateBytes = await readFile(await temp.path())
  const personal = JSON.parse(templateBytes)
  assert.ok(personal.page.items.some((i) => i.src?.includes('washi-stripe')))
  await writeFile(dir + '/test-template.json', templateBytes)
  await saved(p)
  await p.reload()
  assert.equal(await p.locator('.stage [data-day]').count(), 29)
  assert.ok((await p.locator('.layer').filter({ hasText: addName }).count()) >= 1)
  // Export synthetic backup, verify object data and restore in clean browser context.
  await click(p, '我的项目')
  const [backup] = await Promise.all([p.waitForEvent('download'), click(p, '备份当前项目')])
  const bytes = await readFile(await backup.path()),
    parsed = JSON.parse(bytes)
  assert.equal(parsed.project.pages[1].events[29].text, '测试闰日')
  assert.equal(parsed.project.pages[1].items.find((i) => i.name === shapeName).x, oldX + 2)
  assert.ok(parsed.project.pages[1].items.some((i) => i.src?.includes('washi-stripe')))
  await writeFile(dir + '/backup-a5.daymark.json', bytes)
  const c2 = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const q = await c2.newPage()
  safe(q)
  await q.goto(url)
  await click(q, '我的项目')
  await q.locator('input[type=file][accept=".json"]').setInputFiles(dir + '/backup-a5.daymark.json')
  await q.locator('.stage [data-day="29"]').waitFor()
  await click(q, '模板').catch(() => {})
  if (!(await q.locator('.shelf select').isVisible())) await click(q, '模板')
  await q.locator('.shelf input[type=file][accept=".json"]').setInputFiles(dir + '/test-template.json')
  await q.locator('.template').filter({ hasText: '原创组件测试模板' }).waitFor()
  assert.ok((await q.locator('.layer').filter({ hasText: addName }).count()) >= 1)
  await saved(q)
  await q.reload()
  await q.locator('.stage [data-day="29"]').waitFor()
  assert.ok((await q.locator('.layer').filter({ hasText: addName }).count()) >= 1)
  // Full-calendar visual integrity at a narrow width.
  await q.setViewportSize({ width: 390, height: 844 })
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  await q.setViewportSize({ width: 1600, height: 1000 })
  // Export only designed months, including all 4 themes.
  await click(q, '导出文件')
  await click(q, '生成导出文件')
  await click(q, '仅保留已设计月份')
  assert.equal(await q.locator('.outgrid .included').count(), 4)
  await click(q, '生成导出文件')
  await q.getByText('下载压缩包').waitFor({ timeout: 120000 })
  const [zip] = await Promise.all([q.waitForEvent('download'), click(q, '下载压缩包')])
  const files = unzipSync(await readFile(await zip.path()))
  for (const m of [2, 8, 11, 12]) {
    for (const ext of ['png', 'jpg']) {
      const name = 'DayMark_' + m + '月.' + ext
      assert.ok(files[name]?.length > 10000, name + ' exported')
      await writeFile(dir + '/' + name, files[name])
    }
  }
  const pdf = await PDFDocument.load(Object.entries(files).find(([n]) => n.endsWith('.pdf'))[1])
  assert.equal(pdf.getPageCount(), 4)
  assert.equal(Math.round((pdf.getPage(0).getTrimBox().width * 25.4) / 72), 148)
  assert.equal(Math.round((pdf.getPage(0).getTrimBox().height * 25.4) / 72), 210)
  assert.deepEqual(errors, [])
  console.log(
    'Four themes, twelve insertable assets, layer editing, leap event, persistence, backup/import, mobile layout, PNG/JPG/PDF export passed',
  )
  await c2.close()
  await c.close()
} finally {
  await browser.close()
}
