import { designAsset, designPresets } from './design-pack.js'

// All placements use the original 1480 × 2100 reference grid. Fit the composition
// uniformly on other paper sizes so type and graphics retain their proportions.
export function designLayout(p, index, make) {
  const t = designPresets[index]
  if (!t) throw new RangeError('Unknown design template')
  const k = Math.min(p.w / 1480, p.h / 2100)
  const ox = (p.w - k * 1480) / 2,
    oy = (p.h - k * 2100) / 2
  const items = []
  const block = (type, x, y, w, h, data = {}) => {
    const opts = { ...data, x: ox + x * k, y: oy + y * k, w: w * k, h: h * k }
    for (const key of ['size', 'spacing', 'weekSize', 'gapX', 'gapY', 'lineWidth']) {
      if (opts[key] != null) opts[key] *= k
    }
    items.push(make(type, p, opts))
  }
  const shape = (name, x, y, w, h, color, kind = 'rect') =>
    block('shape', x, y, w, h, { name, color, shape: kind })
  const text = (name, text, x, y, w, h, size, color, align = 'left') =>
    block('text', x, y, w, h, { name, text, size, color, bold: true, align, fitText: true, spacing: 2 })
  const month = (name, x, y, w, h, size, color, format, align = 'left') =>
    block('month', x, y, w, h, { name, size, color, format, align, lang: 'en-US', bold: true, fitText: true })
  const year = (x, y, w, h, size, color, align = 'left') =>
    block('year', x, y, w, h, { name: '年份', size, color, align, bold: true, fitText: true })
  function decoration(id, x, y, w, h) {
    const a = designAsset(id)
    if (!a) throw new RangeError('Unknown artwork')
    block('image', x, y, w, h, {
      name: a.name,
      src: a.src,
      natural: a.w * 4,
      nh: a.h * 4,
      fit: 'xMidYMid meet',
    })
  }
  if (t.id === 'cherry-collage') {
    shape('日历底板', 66, 902, 1348, 1042, '#c76043')
    text('顶部标语', 'LITTLE JOYS / BIG DAYS', 400, 80, 980, 100, 42, t.paper)
    year(675, 170, 470, 235, 190, t.paper)
    month('英文月份', 664, 400, 740, 225, 173, t.accent, 'upper')
    text('月份标语', 'MAKE THIS MONTH SWEET', 668, 620, 710, 110, 47, t.paper)
    shape('底部粉色装饰带', 0, 2008, 1480, 92, '#de9b9b')
    for (let i = 0; i < 15; i++) shape('装饰条纹 ' + (i + 1), i * 100, 2008, 50, 92, '#c76062')
    decoration('price-stamp', 1110, 1950, 270, 125)
  } else if (t.id === 'citrus-halftone') {
    shape('标题底板', 64, 65, 1352, 193, t.paper)
    month('英文月份', 100, 80, 1000, 165, 137, t.primary, 'upper')
    month('月份数字', 1120, 95, 130, 130, 103, t.primary, 'number', 'right')
    text('月份分隔', '/', 1250, 95, 45, 130, 80, t.primary, 'center')
    block('year', 1290, 95, 98, 130, {
      name: '年份简写',
      size: 101,
      color: t.primary,
      format: 'twoDigit',
      align: 'right',
      bold: true,
      fitText: true,
    })
    text('月份标语', 'SMALL STEPS / BRIGHT DAYS', 180, 798, 1120, 100, 42, t.primary, 'center')
  } else {
    month('英文月份', 85, 80, 1060, 110, 61, t.accent, 'upper')
    year(1150, 66, 240, 130, 76, t.accent, 'right')
    month('大型月份标题', 86, 205, 1150, 620, 580, t.primary, 'upperShort')
    month('月份数字', 1190, 197, 195, 200, 171, t.accent, 'number', 'right')
    text(
      '月份标语',
      t.id === 'berry-riso' ? 'PRINTED DAYS / MONTHLY EDITION' : 'FIND A LITTLE MAGIC',
      90,
      790,
      1300,
      110,
      44,
      t.accent,
    )
  }
  for (const a of t.decor.filter((a) => a.y < 900)) decoration(a.id, a.x, a.y, a.w, a.h)
  block('grid', 75, 930, 1330, 1002, {
    name: '日期网格',
    lang: 'en-US',
    weekFormat: 'short',
    start: t.start,
    rows: 5,
    size: 106,
    bold: true,
    color: t.ink,
    weekSize: 39,
    weekColor: t.id === 'citrus-halftone' ? t.bg : t.paper,
    headerRatio: 0.096,
    weekFilled: true,
    weekFill: t.weekday,
    weekendMode: t.grid === 'blueprint' ? 'both' : 'off',
    weekend: t.primary,
    weekendBadge: t.grid === 'blueprint',
    badgeColor: t.accent,
    cell: t.grid === 'blocks' ? 'rect' : 'none',
    filled: t.grid === 'blocks',
    fill: t.paper,
    lineWidth: 0,
    gapX: t.grid === 'blocks' ? 24 : 2,
    gapY: t.grid === 'blocks' ? 24 : 2,
    gridBackdrop: t.grid !== 'blocks',
    gridBackground: t.paper,
    graphPaper: t.grid === 'blueprint',
    graphColor: t.accent,
    digitOutline: t.grid === 'outline',
    outlineColor: t.ink,
    digitPad: t.grid === 'outline',
  })
  for (const a of t.decor.filter((a) => a.y >= 1900)) decoration(a.id, a.x, a.y, a.w, a.h)
  text(
    '底部品牌',
    'DAYMARK',
    460,
    1985,
    250,
    60,
    31,
    t.id === 'cherry-collage' ? t.paper : t.primary,
    'right',
  )
  year(720, 1985, 130, 60, 31, t.id === 'cherry-collage' ? t.paper : t.primary, 'center')
  month('底部月份', 865, 1985, 70, 60, 31, t.id === 'cherry-collage' ? t.paper : t.primary, 'number', 'left')
  return { bg: t.bg, items, events: {} }
}
