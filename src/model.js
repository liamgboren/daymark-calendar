import { designPresets, isDesignSource } from './design-pack.js'
import { pickVariants, validCollage } from './collage.js'
import { designLayout } from './design-layout.js'

export const units = { mm: 1, cm: 10, in: 25.4 }
export const presets = [
  ['A4', 210, 297, '海报日历'],
  ['A5', 148, 210, '桌面日历'],
  ['A6', 105, 148, '便携卡片'],
  ['B5', 176, 250, '挂历印刷'],
  ['B6', 125, 176, '小型台历'],
  ['自定义', 0, 0, '自由设定'],
]
export const round = (n) => Math.round(n * 100) / 100
let nextId = 0
// Embedded views may lack randomUUID. These IDs only identify local objects.
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  [Date.now().toString(36), (++nextId).toString(36), Math.random().toString(36).slice(2)].join('-')
export const months = Array.from({ length: 12 }, (_, i) => i)
export const empty = () => ({ bg: '#ffffff', items: [], events: {} })
export const project = () => ({
  id: uid(),
  name: '未命名日历',
  year: new Date().getFullYear() + 1,
  w: 148,
  h: 210,
  unit: 'mm',
  assets: [],
  pages: months.map(empty),
  m: 0,
  chosen: months,
  bleed: false,
  crop: false,
})
export const kind = {
  month: '月份名称',
  year: '年份',
  grid: '日期网格',
  text: '文字',
  collage: '拼贴字母',
  shape: '几何图形',
  image: '照片',
  sticker: '贴纸',
}
export const fonts = [
  'Arial',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Microsoft YaHei',
  'SimSun',
  'KaiTi',
  'SimHei',
  'FangSong',
]
export const shapes = {
  rect: '矩形',
  round: '圆角矩形',
  circle: '圆形',
  triangle: '三角形',
  diamond: '菱形',
  star: '星形',
  heart: '爱心',
  line: '线条',
}
export const languages = {
  'zh-CN': '中文（简体）',
  'zh-TW': '中文（繁體）',
  'en-US': 'English (US)',
  'en-GB': 'English (UK)',
  'ja-JP': '日本語',
  'fr-FR': 'Français',
  'de-DE': 'Deutsch',
  'ko-KR': '한국어',
  'es-ES': 'Español',
}
export function make(type, p, options = {}) {
  const { w, h } = p,
    s = Math.min(w, h)
  const base = {
    type,
    id: uid(),
    name: kind[type],
    rotation: 0,
    opacity: 1,
    font: 'Arial',
    color: '#222321',
    size: s * 0.06,
    align: 'center',
    fitText: false,
    lang: 'zh-CN',
    w: s * 0.6,
    h: s * 0.14,
  }
  const config = {
    month: { format: 'long', bold: true, size: s * 0.09 },
    year: { format: 'full' },
    text: { text: '双击编辑文字' },
    collage: { text: 'DayMark', variants: '', size: s * 0.12 },
    grid: {
      w: w * 0.85,
      h: Math.min(h * 0.56, w * 0.68),
      size: s * 0.042,
      showWeek: true,
      start: 1,
      rows: 5,
      cell: 'none',
      lineStyle: 'solid',
      lineWidth: 0.25,
      lineColor: '#c9cac8',
      fill: '#f1f2f3',
      filled: false,
      weekFont: 'Arial',
      weekSize: s * 0.032,
      weekOffset: 0,
      weekColor: '#666764',
      weekFormat: 'narrow',
      headerRatio: 0,
      weekFilled: false,
      weekFill: '#49763f',
      gridBackdrop: false,
      gridBackground: '#fff9ee',
      gridRadius: 0.6,
      gridFinish: 'solid',
      fullBackdrop: false,
      accentColor: '#c2cfdc',
      graphPaper: false,
      graphColor: '#e15a9a',
      digitOutline: false,
      outlineColor: '#bc4034',
      digitPad: false,
      weekendBadge: false,
      badgeColor: '#e15a9a',
      weekend: '#e45433',
      weekendMode: 'sun',
      gapX: 0.7,
      gapY: 0.7,
      position: 'center',
      days: {},
      cols: 7,
    },
    shape: { shape: 'rect', color: '#eb694c', w: s * 0.3, h: s * 0.3 },
    image: { w: w * 0.7, h: h * 0.38, fit: 'xMidYMid slice' },
    sticker: { w: s * 0.19, h: s * 0.19, text: '🌻', artId: '' },
  }
  const item = { ...base, ...config[type], ...options }
  if (type === 'collage' && !validCollage(item)) item.variants = pickVariants(item.text)
  return { x: (w - item.w) / 2, y: (h - item.h) / 2, ...item }
}
export const templateNames = [
  '山与湖',
  '简白月历',
  '假日海报',
  '照片手记',
  '薄荷方格',
  '暮色星辰',
  ...designPresets.map((t) => t.name),
]
export function builtin(p, index = 0) {
  if (index >= 6) return designLayout(p, index - 6, make)
  const { w, h } = p,
    land = w > h * 1.06,
    photo = [0, 3].includes(index)
  const bg = ['#fffdf8', '#ffffff', '#ffdfba', '#faf7f0', '#e9f1e9', '#182536'][index]
  const color = ['#202120', '#252525', '#ab3426', '#554739', '#28423b', '#f6e9c8'][index]
  const items = [],
    add = (type, x, y, width, height, data) =>
      items.push(make(type, p, { x: x * w, y: y * h, w: width * w, h: height * h, color, ...data }))
  const left = land && photo ? 0.5 : 0,
    top = photo && !land ? 0.475 : 0
  if (photo) {
    const inset = index === 3 ? 0.044 : 0
    add(
      'image',
      inset,
      inset,
      (land ? 0.48 : 1) - 2 * inset,
      (land ? 1 : 0.475) - inset * (land ? 2 : 1),
      index === 0 ? { src: './fuji.png', name: '山与湖', natural: 1536, nh: 1024 } : { name: '替换照片' },
    )
  }
  const a = 1 - left,
    b = 1 - top,
    r = Math.min(w * a, h * b * 1.34)
  function block(type, x, y, ww, hh, data) {
    add(type, left + x * a, top + y * b, ww * a, hh * b, data)
  }
  if (index === 2 || index === 5)
    block('shape', 0.745, 0.065, 0.15, 0.15, {
      shape: index === 2 ? 'circle' : 'star',
      color: index === 2 ? '#e95236' : '#f8cd77',
    })
  if (index === 0) {
    block('month', 0.074, 0.042, 0.239, 0.236, {
      name: '月份数字',
      format: 'number',
      size: r * 0.198,
      bold: true,
      align: 'left',
    })
    block('month', 0.347, 0.138, 0.43, 0.116, {
      name: '英文月份',
      lang: 'en-US',
      format: 'upper',
      size: r * 0.044,
      bold: true,
      align: 'left',
      spacing: r * 0.003,
    })
    block('year', 0.746, 0.138, 0.175, 0.116, { size: r * 0.046, align: 'right', bold: true })
  } else {
    block('month', 0.08, 0.05, 0.84, 0.17, {
      size: r * 0.103,
      font: index === 3 ? 'Georgia' : 'Arial',
      lang: index === 3 ? 'en-US' : 'zh-CN',
      align: [2, 5].includes(index) ? 'left' : 'center',
    })
    block('year', 0.08, 0.212, 0.84, 0.056, {
      size: r * 0.038,
      spacing: r * 0.01,
      align: [2, 5].includes(index) ? 'left' : 'center',
    })
  }
  block('grid', 0.046, 0.3, 0.908, 0.64, {
    size: r * 0.045,
    weekSize: r * 0.029,
    weekColor: color,
    weekFont: 'Arial',
    weekend: index === 5 ? '#f2a780' : '#d84327',
    lang: 'en-US',
    weekFormat: 'short',
    cell: index === 4 ? 'round' : 'none',
    filled: index === 4,
    fill: '#ffffff',
    lineWidth: 0,
    gapX: w * a * 0.007,
    gapY: h * b * 0.009,
  })
  return { bg, items, events: {} }
}
export function resize(page, from, to, scale = true) {
  const k = scale ? Math.min(to.w / from.w, to.h / from.h) : 1
  const items = page.items.map((it) => {
    const val = { ...it, x: (it.x - from.w / 2) * k + to.w / 2, y: (it.y - from.h / 2) * k + to.h / 2 }
    for (const key of ['w', 'h', 'size', 'spacing', 'weekOffset', 'weekSize', 'gapX', 'gapY', 'lineWidth', 'gridRadius'])
      if (it[key]) val[key] = it[key] * k
    if (it.days)
      val.days = Object.fromEntries(
        Object.entries(it.days).map(([d, style]) => [
          d,
          { ...style, size: style.size ? style.size * k : undefined },
        ]),
      )
    return val
  })
  return { ...page, items }
}
export function layout(it, year, m) {
  const count = new Date(year, m + 1, 0).getDate(),
    offset = it.free ? 0 : (new Date(year, m, 1).getDay() - it.start + 7) % 7
  const cols = it.free ? it.cols : 7,
    rows = Math.max(it.free ? 1 : it.rows, Math.ceil((offset + count) / cols))
  const header =
    it.showWeek && !it.free
      ? it.headerRatio > 0
        ? it.h * Math.min(0.4, it.headerRatio)
        : it.h / (rows + 1)
      : 0
  return { count, offset, cols, rows, header, cw: it.w / cols, ch: (it.h - header) / rows }
}
export function warnings(page, p) {
  const list = new Set()
  const visible = page.items.filter((i) => !i.hidden)
  if (!visible.length) list.add('尚未设计')
  for (const i of visible) {
    const a = (i.rotation * Math.PI) / 180,
      cos = Math.abs(Math.cos(a)),
      sin = Math.abs(Math.sin(a))
    const mx = (i.w - i.w * cos - i.h * sin) / 2,
      my = (i.h - i.h * cos - i.w * sin) / 2
    const gap = Math.min(i.x + mx, i.y + my, p.w - i.x - i.w + mx, p.h - i.y - i.h + my)
    if (gap < -0.001) list.add('组件越界')
    if (gap < 5 && ['text', 'collage', 'grid', 'year', 'month'].includes(i.type)) list.add('文字靠近裁切线')
    if (i.type === 'image') {
      if (!i.src) list.add('缺少照片')
      else if (!isDesignSource(i.src) && Math.min(i.natural / i.w, i.nh / i.h) * 25.4 < 200)
        list.add('照片清晰度偏低')
    }
  }
  return [...list]
}
export function freshItems(items) {
  const groups = {}
  return items.map((i) => ({ ...i, id: uid(), group: i.group ? (groups[i.group] ??= uid()) : null }))
}
