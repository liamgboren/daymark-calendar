import { uid } from '../model'

// Only copy the rendered photo to layers. The original and editable mask live in assets.
export function photoProps({ name, src, natural, nh }) {
  return { name, src, natural, nh }
}

export function cutoutSession(assets, photo, target) {
  const edit = assets.find((a) => a.src === photo.src)?.cutout
  const source = edit && assets.find((a) => a.photoKey === edit.source)
  if (
    edit &&
    /^data:image\/png;base64,/.test(edit.mask) &&
    Array.isArray(edit.crop) &&
    edit.crop.length === 4 &&
    edit.crop.every(Number.isFinite) &&
    edit.crop[2] > 0 &&
    edit.crop[3] > 0
  ) {
    if (source) return { photo: source, target, edit }
    if (edit.source === './fuji.png') return { photo: mountain, target, edit }
  }
  return { photo, target }
}

export const mountain = { name: '山与湖', src: './fuji.png', natural: 1536, nh: 1024 }

export function saveCutout(assets, photo, result) {
  const { crop, mask, border, ...png } = result
  const original = assets.find((a) => a.src === photo.src)
  const source = original?.photoKey || (photo.src === mountain.src ? mountain.src : uid())
  let next = assets
  if (original && !original.photoKey) {
    next = assets.map((a) => (a === original ? { ...a, photoKey: source } : a))
  } else if (!original && photo.src.startsWith('data:image/')) {
    next = [{ ...photoProps(photo), photoKey: source }, ...assets]
  }
  const name = photo.name.replace(/\.[^.]+$/, '') + ' · 抠图'
  const asset = { ...png, name, cutout: { source, mask, crop, border } }
  return { asset, assets: [asset, ...next] }
}

// Position the cropped subject where it was in the original SVG image, including
// preserveAspectRatio alignment, earlier trims, and rotation around the old center.
export function replaceCutout(item, asset, previous = [0, 0, 1, 1]) {
  let { w, h, fit = 'xMidYMid slice' } = item
  if (fit !== 'none') {
    const ratio = fit.endsWith('meet') ? Math.min : Math.max
    const scale = ratio(w / item.natural, h / item.nh)
    w = item.natural * scale
    h = item.nh * scale
  }
  const align = (axis) => (fit.includes(axis + 'Min') ? 0 : fit.includes(axis + 'Max') ? 1 : 0.5)
  const [x, y, cw, ch] = asset.cutout.crop
  const [px, py, pw, ph] = previous
  const dx = (item.w - w) * align('x') + (w * (x + cw / 2 - px)) / pw - item.w / 2
  const dy = (item.h - h) * align('Y') + (h * (y + ch / 2 - py)) / ph - item.h / 2
  const angle = (item.rotation * Math.PI) / 180
  const width = (w * cw) / pw,
    height = (h * ch) / ph
  return {
    ...item,
    ...photoProps(asset),
    fit: 'none',
    w: width,
    h: height,
    x: item.x + item.w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle) - width / 2,
    y: item.y + item.h / 2 + dy * Math.cos(angle) + dx * Math.sin(angle) - height / 2,
  }
}
