import React from 'react'
import { CollageArt } from './Collage.jsx'
import { StickerArt } from './stickers/drawing.jsx'
import { stickerArt } from './stickers/catalog.js'
import { layout } from './model'
import { resolveDesignSource } from './design-pack.js'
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
function GridBackdrop({ grid, header }) {
  const paintId = React.useId()
  const top = grid.fullBackdrop ? 0 : header
  const rect = { y: top, width: grid.w, height: grid.h - top, rx: Math.max(0, Math.min(grid.gridRadius ?? 0.6, grid.w / 2, (grid.h - top) / 2)) }
  const accent = grid.accentColor || '#c2cfdc'
  return (
    <g>
      <rect {...rect} fill={grid.gridBackground} />
      {grid.gridFinish === 'gradient' && <>
        <defs><linearGradient id={paintId} x2="100%" y2="100%">
          <stop stopColor={grid.gridBackground}/><stop offset="1" stopColor={accent}/>
        </linearGradient></defs>
        <rect {...rect} fill={`url(#${paintId})`}/>
      </>}
      {grid.gridFinish === 'dots' && <>
        <defs><pattern id={paintId} patternUnits="userSpaceOnUse" width="4" height="4">
          <circle cx="2" cy="2" r=".4" fill={accent}/>
        </pattern></defs>
        <rect {...rect} fill={`url(#${paintId})`}/>
      </>}
    </g>
  )
}
function Grid({ i, year, m, events, onDay }) {
  const { count, offset, cols, cw, ch, header, rows } = layout(i, year, m)
  const gx = Math.min(i.gapX, cw * 0.95),
    gy = Math.min(i.gapY, ch * 0.95)
  const week = new Intl.DateTimeFormat(i.lang, { weekday: i.weekFormat })
  const accent = (day) => i.weekendMode !== 'off' && (day === 0 || (i.weekendMode === 'both' && day === 6))
  return (
    <g textAnchor="middle">
      {i.gridBackdrop && <GridBackdrop grid={i} header={header} />}
      {i.graphPaper && (
        <g stroke={i.graphColor} fill="none" pointerEvents="none">
          {Array.from({ length: cols * 4 - 1 }, (_, j) => (
            <line
              key={'v' + j}
              x1={((j + 1) * cw) / 4}
              y1={header}
              x2={((j + 1) * cw) / 4}
              y2={i.h}
              strokeWidth={0.09}
              opacity={0.28}
            />
          ))}
          {Array.from({ length: rows * 4 - 1 }, (_, j) => (
            <line
              key={'h' + j}
              x1={0}
              y1={header + ((j + 1) * ch) / 4}
              x2={i.w}
              y2={header + ((j + 1) * ch) / 4}
              strokeWidth={0.09}
              opacity={0.28}
            />
          ))}
          {Array.from({ length: cols + 1 }, (_, j) => (
            <line
              key={'major-v' + j}
              x1={j * cw}
              y1={header}
              x2={j * cw}
              y2={i.h}
              strokeWidth={0.25}
              strokeDasharray="1.4 .9"
              opacity={0.65}
            />
          ))}
          {Array.from({ length: rows + 1 }, (_, j) => (
            <line
              key={'major-h' + j}
              x1={0}
              y1={header + j * ch}
              x2={i.w}
              y2={header + j * ch}
              strokeWidth={0.34}
              opacity={0.65}
            />
          ))}
        </g>
      )}
      {header > 0 &&
        Array.from({ length: 7 }, (_, k) => {
          const day = (i.start + k) % 7
          return (
            <g key={k}>
              {i.weekFilled && (
                <rect
                  x={cw * k + 0.3}
                  y={0}
                  width={Math.max(0.1, cw - 0.6)}
                  height={Math.max(0.1, header - 1)}
                  rx={0.6}
                  fill={i.weekFill}
                />
              )}
              <text
                x={cw * (k + 0.5)}
                y={header / 2 + i.weekSize * 0.35 + (i.weekOffset || 0)}
                fontSize={Math.min(
                  i.weekSize,
                  (cw * 1.52) / Math.max(1, week.format(new Date(2023, 0, day + 1)).length),
                )}
                fontFamily={i.weekFont}
                fontWeight="bold"
                fill={!i.weekFilled && accent(day) ? i.weekend : i.weekColor}
              >
                {week.format(new Date(2023, 0, day + 1)).toUpperCase()}
              </text>
            </g>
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
            transform={'translate(' + (idx % cols) * cw + ' ' + (header + Math.floor(idx / cols) * ch) + ')'}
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
            {i.weekendBadge && (day === 0 || day === 6) && (
              <g
                transform={
                  'translate(' +
                  (cw / 2 - Math.min(cw, ch) * 0.34) +
                  ' ' +
                  (ch / 2 - Math.min(cw, ch) * 0.34) +
                  ')'
                }
                opacity={0.25}
              >
                <Glyph
                  shape={day === 0 ? 'star' : 'circle'}
                  w={Math.min(cw, ch) * 0.68}
                  h={Math.min(cw, ch) * 0.68}
                  fill={i.badgeColor}
                />
              </g>
            )}
            <text
              data-day={d}
              x={x}
              y={label ? ch * 0.5 + fontSize * 0.08 : y}
              textAnchor={anchor[i.align]}
              fontFamily={st.font || i.font}
              fontWeight={(st.bold ?? i.bold) ? 700 : 400}
              fill={st.color || (i.digitOutline ? i.gridBackground : accent(day) ? i.weekend : i.color)}
              stroke={i.digitOutline ? st.color || i.outlineColor : undefined}
              strokeWidth={i.digitOutline ? Math.max(0.12, fontSize * 0.075) : undefined}
              paintOrder={i.digitOutline ? 'stroke fill' : undefined}
              fontSize={fontSize}
            >
              {i.digitPad ? String(d).padStart(2, '0') : d}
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
  if (i.type === 'year') return i.format === 'twoDigit' ? String(year).slice(-2) : String(year)
  if (i.type !== 'month') return i.text || ''
  if (i.format === 'number') return String(m + 1).padStart(2, '0')
  const text = new Intl.DateTimeFormat(i.lang, {
    month: ['short', 'upperShort'].includes(i.format) ? 'short' : 'long',
  }).format(new Date(year, m, 1))
  return ['upper', 'upperShort'].includes(i.format) ? text.toUpperCase() : text
}
function Element({ i, year, m, events, onDay }) {
  const { type, w, h } = i
  if (type === 'grid') return <Grid {...{ i, year, m, events, onDay }} />
  if (type === 'collage') return <CollageArt item={i}/>
  if (type === 'image')
    return i.src ? (
      <image
        href={i.src === './fuji.png' && window.fujiArt ? window.fujiArt : resolveDesignSource(i.src)}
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
  const sticker = type === 'sticker'
  if (sticker && stickerArt.has(i.artId))
    return <StickerArt art={stickerArt.get(i.artId)} width={w} height={h} />
  const lines = content(i, year, m).split('\n')
  const wanted = sticker ? Math.min(w, h) * 0.85 : i.size
  const longest = Math.max(1, ...lines.map((line) => Array.from(line).length))
  const size = i.fitText
    ? Math.min(
        wanted,
        h * 0.82,
        w / (longest * 0.65 + (Math.max(0, longest - 1) * (i.spacing || 0)) / Math.max(wanted, 0.1)),
      )
    : wanted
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
