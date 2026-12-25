import { zipSync, strToU8 } from 'fflate'
import { PDFDocument } from 'pdf-lib'
const mm = 72 / 25.4
const fileData = (url) =>
  fetch(url)
    .then((r) => r.blob())
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          const f = new FileReader()
          f.onload = () => resolve(f.result)
          f.onerror = reject
          f.readAsDataURL(blob)
        }),
    )
function pngDensity(bytes, dpi) {
  // Insert the pHYs chunk immediately after IHDR.
  const chunk = new Uint8Array(21),
    data = new DataView(chunk.buffer)
  data.setUint32(0, 9)
  data.setUint32(4, 0x70485973)
  data.setUint32(8, Math.round(dpi / 0.0254))
  data.setUint32(12, Math.round(dpi / 0.0254))
  chunk[16] = 1
  let crc = -1
  for (const byte of chunk.slice(4, 17)) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  data.setUint32(17, ~crc)
  const old = new DataView(bytes.buffer)
  const skip = old.getUint32(37) === 0x70485973 ? 21 : 0
  const res = new Uint8Array(bytes.length + 21 - skip)
  res.set(bytes.subarray(0, 33))
  res.set(chunk, 33)
  res.set(bytes.subarray(33 + skip), 54)
  return res
}
function setJpgDensity(bytes, dpi) {
  if (bytes[3] === 224 && bytes[6] === 74) {
    const v = new DataView(bytes.buffer)
    bytes[13] = 1
    v.setUint16(14, dpi)
    v.setUint16(16, dpi)
  }
  return bytes
}
async function bytes(canvas, format) {
  const blob = await new Promise((ok, no) =>
    canvas.toBlob((b) => (b ? ok(b) : no(Error('尺寸过大，请缩小后重试'))), 'image/' + format, 0.98),
  )
  return new Uint8Array(await blob.arrayBuffer())
}
// Extend flush, unrotated photo edges into bleed without changing the trimmed composition.
function mirrorEdges(el, w, h, index) {
  const t = el.parentElement.transform.baseVal
  if (!t.length || (t.numberOfItems > 1 && t.getItem(1).angle)) return
  const { e: x, f: y } = t.getItem(0).matrix
  const iw = Number(el.getAttribute('width')),
    ih = Number(el.getAttribute('height'))
  const xs = [null],
    ys = [null]
  if (Math.abs(x) < 0.01) xs.push(0)
  if (Math.abs(y) < 0.01) ys.push(0)
  if (Math.abs(x + iw - w) < 0.01) xs.push(iw)
  if (Math.abs(y + ih - h) < 0.01) ys.push(ih)
  el.id = 'img' + index
  for (const xx of xs)
    for (const yy of ys) {
      if (xx === null && yy === null) continue
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
      use.setAttribute('href', '#' + el.id)
      use.setAttribute(
        'transform',
        'translate(' +
          (xx || 0) * 2 +
          ' ' +
          (yy || 0) * 2 +
          ') scale(' +
          (xx === null ? 1 : -1) +
          ' ' +
          (yy === null ? 1 : -1) +
          ')',
      )
      el.after(use)
    }
}
export async function printProject(p, progress, singleFormat = null) {
  const doc = singleFormat ? null : await PDFDocument.create(),
    files = {},
    cache = new Map()
  const bleed = p.bleed ? 3 : 0,
    margin = bleed + (p.crop ? 5 : 0),
    width = p.w + margin * 2,
    height = p.h + margin * 2
  const dpi = Math.min(300, Math.floor(25.4 * Math.sqrt(30000000 / width / height)))
  const order = [...p.chosen].sort((a, b) => a - b)
  await document.fonts.ready
  for (const [idx, m] of order.entries()) {
    progress('正在生成 ' + (idx + 1) + ' / ' + order.length)
    const svg = document.getElementById('print-' + m).firstElementChild.cloneNode(true)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round((width * dpi) / 25.4)
    canvas.height = Math.round((height * dpi) / 25.4)
    svg.setAttribute('width', canvas.width)
    svg.setAttribute('height', canvas.height)
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.querySelectorAll('.placeholder').forEach((el) => el.remove())
    let idxPhoto = 0
    for (const el of svg.querySelectorAll('image')) {
      if (bleed) mirrorEdges(el, p.w, p.h, ++idxPhoto)
      const src = el.getAttribute('href')
      if (!src.startsWith('data:')) {
        if (!cache.has(src)) cache.set(src, await fileData(src))
        el.setAttribute('href', cache.get(src))
      }
    }
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' }),
    )
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0)
    } finally {
      URL.revokeObjectURL(url)
    }
    const name = 'DayMark_' + (m + 1) + '月'
    if (!singleFormat || singleFormat === 'png') files[name + '.png'] = pngDensity(await bytes(canvas, 'png'), dpi)
    const jpg = !singleFormat || singleFormat === 'jpg' ? setJpgDensity(await bytes(canvas, 'jpeg'), dpi) : null
    if (jpg) files[name + '.jpg'] = jpg
    if (singleFormat) { canvas.width = 0; continue }
    const page = doc.addPage([width * mm, height * mm])
    page.setTrimBox(margin * mm, margin * mm, p.w * mm, p.h * mm)
    page.setBleedBox(
      (margin - bleed) * mm,
      (margin - bleed) * mm,
      (p.w + bleed * 2) * mm,
      (p.h + bleed * 2) * mm,
    )
    page.drawImage(await doc.embedJpg(jpg), { x: 0, y: 0, width: width * mm, height: height * mm })
    canvas.width = 0
  }
  if (singleFormat) return { files, order, dpi }
  progress('正在打包文件…')
  files['DayMark_' + p.year + '.pdf'] = await doc.save()
  files['打印说明.txt'] = strToU8(
    '﻿DayMark  ·  ' +
      p.year +
      ' 年\r\n' +
      order.map((i) => i + 1 + ' 月').join('、') +
      '\r\n成品尺寸　' +
      p.w +
      ' × ' +
      p.h +
      ' mm\r\n文件页面　' +
      +width.toFixed(2) +
      ' × ' +
      +height.toFixed(2) +
      ' mm\r\n图片分辨率　' +
      dpi +
      ' dpi，RGB\r\n出血　' +
      bleed +
      ' mm / 边\r\n裁切标记　' +
      (p.crop ? '已添加，沿标记裁切' : '未添加') +
      '\r\n建议使用 PDF 按实际尺寸（100%）打印，关闭适应纸张。带出血或裁切标记时，请使用能容纳完整页面的纸张，裁至成品尺寸。',
  )
  const zip = new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' })
  return { zip, files, order, dpi }
}
