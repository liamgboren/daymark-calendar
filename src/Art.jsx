import React from 'react'
import { layout } from './model'
const anchor = { left: 'start', right: 'end', center: 'middle' }
export function Glyph({ shape, w, h, ...props }) {
  if (shape === 'circle') return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...props} />
  if (shape === 'line') return <rect y={h * 0.47} width={w} height={h * 0.06} {...props} />
  const path = {
    star: 'M50 0 63 34 100 37 71 61 80 100 50 79 20 100 29 61 0 37 37 34Z',
    heart: 'M50 100 Q-25 44 10 10 Q30 -8 50 16 Q70 -8 90 10 Q125 44 50 100Z',
    triangle: 'M50 0 100 100 0 100Z',
    diamond: 'M50 0 100 50 50 100 0 50Z',
  }[shape]
  if (path)
    return (
      <path
        d={path}
        transform={'scale(' + w / 100 + ' ' + h / 100 + ')'}
        {...props}
        strokeWidth={((props.strokeWidth || 0) * 100) / w}
      />
    )
  return <rect width={w} height={h} rx={shape === 'round' ? Math.min(w, h) * 0.2 : 0} {...props} />
}
function Grid({ i, year, m, events, onDay }) {
  const { count, offset, cols, cw, ch, header } = layout(i, year, m)
  const gx = Math.min(i.gapX, cw * 0.95),
    gy = Math.min(i.gapY, ch * 0.95)
  const week = new Intl.DateTimeFormat(i.lang, { weekday: i.weekFormat })
  const accent = (day) =>
    i.weekendMode !== 'off' && (day === 0 || (i.weekendMode === 'both' && day === 6))
  return (
    <g textAnchor="middle">
      {header > 0 &&
        Array.from({ length: 7 }, (_, k) => {
          const day = (i.start + k) % 7
          return (
            <text
              key={k}
              x={cw * (k + 0.5)}
              y={header / 2 + i.weekSize * 0.35 + (i.weekOffset || 0)}
              fontSize={Math.min(
                i.weekSize,
                (cw * 1.52) / Math.max(1, week.format(new Date(2023, 0, day + 1)).length),
              )}
              fontFamily={i.weekFont}
              fontWeight="bold"
              fill={accent(day) ? i.weekend : i.weekColor}
            >
              {week.format(new Date(2023, 0, day + 1)).toUpperCase()}
            </text>
          )
        })}
      {Array.from({ length: count }, (_, k) => {
        const d = k + 1,
          idx = k + offset,
          day = new Date(year, m, d).getDay()
        const event = events?.[d],
          st = i.days[d] || {},
          label = event?.style === 'label',
          size = st.size || i.size
        const fill = st.bg || (event?.style === 'fill' ? event.color : i.filled ? i.fill : 'none')
        const shape = i.cell === 'none' ? 'round' : i.cell
        const ww = shape === 'circle' ? Math.min(cw - gx, ch - gy) : cw - gx,
          hh = shape === 'circle' ? ww : ch - gy
        const fontSize = Math.min(size, cw * 0.78, ch * (label ? 0.6 : 0.9))
        const x = i.align === 'center' ? cw / 2 : i.align === 'left' ? gx / 2 + 0.6 : cw - gx / 2 - 0.6
        const y =
          i.position === 'center'
            ? ch / 2 + fontSize * 0.35
            : i.position === 'top'
              ? fontSize + gy / 2
              : ch - gy / 2 - 0.6
        return (
          <g
            key={d}
            transform={
              'translate(' + (idx % cols) * cw + ' ' + (header + Math.floor(idx / cols) * ch) + ')'
            }
            onDoubleClick={
              onDay
                ? (e) => {
                    e.stopPropagation()
                    onDay(d)
                  }
                : undefined
            }
          >
            <g transform={'translate(' + (cw - ww) / 2 + ' ' + (ch - hh) / 2 + ')'}>
              <Glyph
                shape={shape}
                w={ww}
                h={hh}
                fill={fill}
                stroke={i.cell === 'none' ? 'none' : i.lineColor}
                strokeWidth={i.lineWidth}
                strokeDasharray={
                  i.lineStyle === 'dashed' ? '2 1' : i.lineStyle === 'dotted' ? '.4 .7' : undefined
                }
              />
            </g>
            <text
              x={x}
              y={label ? ch * 0.5 + fontSize * 0.08 : y}
              textAnchor={anchor[i.align]}
              fontFamily={st.font || i.font}
              fontWeight={(st.bold ?? i.bold) ? 700 : 400}
              fill={st.color || (accent(day) ? i.weekend : i.color)}
              fontSize={fontSize}
            >
              {d}
            </text>
            {event?.style === 'dot' && (
              <circle cx={cw / 2} cy={ch * 0.91} r={Math.min(ch, cw) * 0.066} fill={event.color} />
            )}
            {label && (
              <text
                x={cw * 0.5}
                y={ch * 0.88}
                fontSize={Math.min(ch * 0.28, (cw * 0.93) / Math.max(1, event.text.length))}
                fill={event.color}
              >
                {event.text}
              </text>
            )}
            <rect width={cw} height={ch} fill="transparent" />
          </g>
        )
      })}
    </g>
  )
}
export function content(i, year, m) {
  if (i.type === 'year') return String(year)
  if (i.type !== 'month') return i.text || ''
  if (i.format === 'number') return String(m + 1).padStart(2, '0')
  const text = new Intl.DateTimeFormat(i.lang, {
    month: i.format === 'short' ? 'short' : 'long',
  }).format(new Date(year, m, 1))
  return i.format === 'upper' ? text.toUpperCase() : text
}
function Element({ i, year, m, events, onDay }) {
  const { type, w, h } = i
  if (type === 'grid') return <Grid {...{ i, year, m, events, onDay }} />
  if (type === 'image')
    return i.src ? (
      <image
        href={i.src === './fuji.png' && window.fujiArt ? window.fujiArt : i.src}
        width={w}
        height={h}
        preserveAspectRatio={i.fit}
      />
    ) : (
      <g className="placeholder">
        <rect width={w} height={h} fill="#e4e4df" />
        <text textAnchor="middle" x={w / 2} y={h / 2} fontSize={Math.min(w / 12, h / 8)} fill="#808078">
          双击添加照片
        </text>
      </g>
    )
  if (type === 'shape') return <Glyph shape={i.shape} w={w} h={h} fill={i.color} />
  const sticker = type === 'sticker',
    size = sticker ? Math.min(w, h) * 0.85 : i.size
  const lines = content(i, year, m).split('\n')
  return (
    <g>
      {lines.map((t, k) => (
        <text
          key={k}
          fontFamily={sticker ? 'Segoe UI Emoji,Apple Color Emoji,sans-serif' : i.font + ',sans-serif'}
          fontWeight={i.bold ? 700 : 400}
          fontStyle={i.italic ? 'italic' : 'normal'}
          letterSpacing={i.spacing || 0}
          textAnchor={anchor[i.align]}
          fontSize={size}
          x={i.align === 'left' ? 0 : i.align === 'right' ? w : w / 2}
          y={h / 2 + size * (0.35 + (k - (lines.length - 1) / 2) * (i.leading || 1.2))}
          fill={i.color}
        >
          {t}
        </text>
      ))}
    </g>
  )
}
export function transform(i) {
  return 'translate(' + i.x + ' ' + i.y + ') rotate(' + i.rotation + ' ' + i.w / 2 + ' ' + i.h / 2 + ')'
}
export function Artwork({ page, year, m, handlers }) {
  return page.items
    .filter((i) => !i.hidden)
    .map((i) => (
      <g key={i.id} transform={transform(i)} opacity={i.opacity} {...handlers?.(i)}>
        <rect width={i.w} height={i.h} fill="transparent" />
        <Element {...{ i, year, m, events: page.events, onDay: handlers?.day(i) }} />
      </g>
    ))
}
export const Paper = React.memo(
  function Paper({ p, page = p.pages[p.m], m = p.m, bleed = 0, crop = false }) {
    const { w, h, year } = p,
      b = bleed,
      extra = b + (crop ? 5 : 0)
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="paper"
        viewBox={[-extra, -extra, w + extra * 2, h + extra * 2].join(' ')}
        width={w + extra * 2}
        height={h + extra * 2}
        style={{ background: '#fff', overflow: 'hidden' }}
      >
        <rect x={-b} y={-b} width={w + b * 2} height={h + b * 2} fill={page.bg} />
        <svg
          x={-b}
          y={-b}
          width={w + b * 2}
          height={h + b * 2}
          viewBox={[-b, -b, w + 2 * b, h + 2 * b].join(' ')}
          overflow="hidden"
        >
          <Artwork page={page} year={year} m={m} />
        </svg>
        {crop &&
          [0, w].map((x) =>
            [0, h].map((y) => (
              <path
                key={x + '-' + y}
                d={
                  'M' +
                  x +
                  ' ' +
                  (y + (y ? 1 : -1) * (b + 1)) +
                  'v' +
                  (y ? 3 : -3) +
                  ' M' +
                  (x + (x ? 1 : -1) * (b + 1)) +
                  ' ' +
                  y +
                  'h' +
                  (x ? 3 : -3)
                }
                stroke="black"
                strokeWidth=".15"
              />
            )),
          )}
      </svg>
    )
  },
  (a, b) =>
    a.p.year === b.p.year &&
    a.p.w === b.p.w &&
    a.p.h === b.p.h &&
    (a.m ?? a.p.m) === (b.m ?? b.p.m) &&
    (a.page ?? a.p.pages[a.p.m]) === (b.page ?? b.p.pages[b.p.m]) &&
    a.bleed === b.bleed &&
    a.crop === b.crop,
)
