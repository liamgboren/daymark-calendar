import { resolveDesignSource } from '../design-pack.js'

export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export async function readPhoto(src) {
  const img = new Image()
  img.src = src === './fuji.png' && window.fujiArt ? window.fujiArt : resolveDesignSource(src)
  await img.decode()
  return img
}

export function putAlpha(mask, { alpha, width, height }) {
  const c = canvas(width, height)
  const ctx = c.getContext('2d')
  const pixels = ctx.createImageData(width, height)
  for (let i = 0; i < alpha.length; i++) pixels.data[i * 4 + 3] = alpha[i]
  ctx.putImageData(pixels, 0, 0)
  const dest = mask.getContext('2d')
  dest.clearRect(0, 0, mask.width, mask.height)
  dest.drawImage(c, 0, 0, mask.width, mask.height)
}

export function snapshot(mask) {
  const { width, height } = mask
  const data = mask.getContext('2d').getImageData(0, 0, width, height).data
  const alpha = new Uint8ClampedArray(width * height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3]
  return { alpha, width, height }
}

// Connect exposed edges into closed contours, including holes, for the dashed preview.
export function contour(mask) {
  const scale = Math.min(1, 900 / Math.max(mask.width, mask.height))
  const c = canvas(mask.width * scale, mask.height * scale)
  c.getContext('2d').drawImage(mask, 0, 0, c.width, c.height)
  const { alpha, width: w, height: h } = snapshot(c)
  const edges = new Map()
  const stride = w + 1
  function edge(a, b) {
    if (!edges.has(a)) edges.set(a, [])
    edges.get(a).push(b)
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (alpha[i] < 128) continue
      const p = y * stride + x
      if (!y || alpha[i - w] < 128) edge(p, p + 1)
      if (x === w - 1 || alpha[i + 1] < 128) edge(p + 1, p + 1 + stride)
      if (y === h - 1 || alpha[i + w] < 128) edge(p + 1 + stride, p + stride)
      if (!x || alpha[i - 1] < 128) edge(p + stride, p)
    }
  }
  const path = new Path2D()
  for (const start of edges.keys()) {
    let p = start
    path.moveTo(p % stride, Math.floor(p / stride))
    while (edges.get(p)?.length) {
      p = edges.get(p).pop()
      path.lineTo(p % stride, Math.floor(p / stride))
    }
  }
  return { path, w, h }
}

export function composite(output, photo, mask, crop = [0, 0, 1, 1]) {
  const ctx = output.getContext('2d')
  const { width: w, height: h } = output
  const [x, y, width, height] = crop
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(
    photo,
    x * photo.width,
    y * photo.height,
    width * photo.width,
    height * photo.height,
    0,
    0,
    w,
    h,
  )
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(
    mask,
    x * mask.width,
    y * mask.height,
    width * mask.width,
    height * mask.height,
    0,
    0,
    w,
    h,
  )
  ctx.globalCompositeOperation = 'source-over'
}

// Draw the same round outline behind the photo for preview and print. The path
// is generated from visible alpha, so transparent inputs keep their silhouette.
export function drawBorder(output, edge, thickness, x, y, w, h) {
  const ctx = output.getContext('2d')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-over'
  ctx.translate(x, y)
  ctx.scale(w / edge.w, h / edge.h)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ctx.fillStyle = '#fff'
  ctx.lineWidth = (2 * thickness * edge.w) / w
  ctx.fill(edge.path, 'evenodd')
  ctx.stroke(edge.path)
  ctx.restore()
}

// Trim to visible pixels, accounting for transparency in the original as well as the mask.
export function makeCutout(photo, mask, preview, edge, border) {
  const { width: w, height: h } = preview
  const { data } = preview.getContext('2d').getImageData(0, 0, w, h)
  let left = w,
    top = h,
    right = -1,
    bottom = -1
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] < 2) continue
    const x = i % w,
      y = Math.floor(i / w)
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = y
  }
  if (right < 0) throw Error('选区里没有可见内容，请重新选择')
  // Expand beyond the image itself when a selected object touches its edge.
  if (border) {
    const pad = border + 2
    left -= pad
    top -= pad
    right += pad
    bottom += pad
  }
  const crop = [left / w, top / h, (right - left + 1) / w, (bottom - top + 1) / h]
  const width = photo.width * crop[2],
    height = photo.height * crop[3]
  const scale = Math.min(1, Math.sqrt(30000000 / (width * height)), 16384 / Math.max(width, height))
  const output = canvas(width * scale, height * scale)
  composite(output, photo, mask, crop)
  if (border) {
    const sx = output.width / (right - left + 1)
    const sy = output.height / (bottom - top + 1)
    drawBorder(output, edge, border * sx, -left * sx, -top * sy, w * sx, h * sy)
  }
  const src = output.toDataURL('image/png')
  if (!src.startsWith('data:image/png;')) throw Error('图片过大，请缩小后重试')
  return { src, natural: output.width, nh: output.height, crop, mask: mask.toDataURL(), border }
}
