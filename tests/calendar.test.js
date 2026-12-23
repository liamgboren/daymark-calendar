import { test } from 'node:test'
import assert from 'node:assert/strict'
import { project, builtin, resize, layout, make, months, warnings } from '../src/model.js'

test('Gregorian date ranges always fit, including leap centuries and all week starts', () => {
  const i = make('grid', project())
  for (let year = 1900; year < 2300; year++)
    for (const m of months)
      for (let start = 0; start < 7; start++) {
        const { count, offset, cols, rows } = layout({ ...i, start }, year, m)
        assert.ok(rows === 5 || rows === 6)
        assert.ok(rows * cols >= count + offset)
        assert.equal((offset + start) % 7, new Date(year, m, 1).getDay())
        assert.equal(new Date(year, m, count + 1).getDate(), 1)
      }
})
test('continuous numbers ignore the starting weekday', () => {
  const i = make('grid', project(), { free: true, cols: 10 })
  const { count, offset, rows } = layout(i, 2028, 1)
  assert.deepEqual([count, offset, rows], [29, 0, 3])
})
test('size changes preserve photo aspect ratio and the original card', () => {
  const p = project(),
    page = builtin(p),
    photo = page.items[0],
    to = { w: 210, h: 148 }
  const smaller = resize(page, p, to),
    unchanged = resize(page, p, to, false)
  assert.equal(unchanged.items[0].w, 148)
  assert.equal(photo.x, 0)
  assert.ok(smaller.items[0].w < photo.w)
  assert.ok(Math.abs(smaller.items[0].w / smaller.items[0].h - photo.w / photo.h) < 1e-8)
  assert.deepEqual(warnings(page, p), [])
  assert.ok(warnings(unchanged, to).includes('组件越界'))
})
