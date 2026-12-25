import React, { useEffect, useRef, useState } from 'react'
import { Plus, Minus, Maximize, Magnet, Settings2, RotateCw, Eye, Scan, Check } from 'lucide-react'
import { Artwork, transform } from './Art'
import { Icon, Toggle } from './ui'
export default function Stage({ ctx, screenScale }) {
  const {
    p,
    page,
    sel,
    select,
    selected,
    choose,
    patch,
    patchPage,
    add,
    upload,
    pastePoint,
    editDay,
    editText,
    fitKey,
    notify,
  } = ctx
  const box = useRef(),
    drag = useRef()
  const calibrated = screenScale?.dpr === window.devicePixelRatio
  const actualScale = calibrated ? screenScale.pxPerMm : 96 / 25.4
  const [size, measure] = useState([0, 0]),
    [zoom, view] = useState({ k: 1, x: 0, y: 0, actual: calibrated }),
    [lines, guide] = useState([]),
    [menu, toggle] = useState(false),
    [proof, preview] = useState(false)
  const [aids, show] = useState({
    标尺: true,
    网格: true,
    安全区: true,
    裁切线: true,
    出血线: true,
    吸附: true,
    网格吸附: true,
    显示卡片外内容: true,
  })
  const [W, H] = size
  const fit = Math.max(0.01, Math.min((W - 100) / p.w, (H - 88) / p.h)),
    s = zoom.actual && calibrated ? actualScale : fit * zoom.k
  const ox = (W - p.w * s) / 2 + zoom.x,
    oy = (H - p.h * s) / 2 + zoom.y
  const reset = () => view({ k: 1, x: 0, y: 0 })
  const fullSize = () => view({ k: actualScale / fit, x: 0, y: 0, actual: calibrated })
  useEffect(() => {
    if (fitKey) reset()
  }, [fitKey])
  useEffect(() => {
    if (screenScale && !calibrated) notify('屏幕缩放已变化，请到「选择尺寸」重新校准')
  }, [calibrated])
  useEffect(() => {
    const el = box.current,
      ro = new ResizeObserver(() => measure([el.clientWidth, el.clientHeight]))
    ro.observe(el)
    const wheel = (e) => e.preventDefault()
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      ro.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  function magnify(k, x = W / 2, y = H / 2) {
    k = Math.min(80, Math.max(0.1, k))
    const r = (k * fit) / s
    view({ k, x: (x - W / 2) * (1 - r) + zoom.x * r, y: (y - H / 2) * (1 - r) + zoom.y * r })
  }
  function point(e) {
    const b = box.current.getBoundingClientRect()
    return [(e.clientX - b.left - ox) / s, (e.clientY - b.top - oy) / s]
  }
  function start(e, i, mode = 'move', dx, dy) {
    if (e.button === 1) {
      e.preventDefault()
      mode = 'pan'
    } else if (e.button !== 0) return
    e.stopPropagation()
    toggle(false)
    if (mode === 'move' && !i) {
      select([])
      return
    }
    if (mode !== 'pan') {
      if (proof) return
      if (mode === 'move' && (!sel.includes(i.id) || e.shiftKey || e.ctrlKey)) {
        const ids = choose(i, e.shiftKey || e.ctrlKey)
        if (!ids.includes(i.id)) return
        drag.current = { ids }
      } else drag.current = { ids: sel }
      if (i.locked) {
        drag.current = null
        return
      }
    } else drag.current = {}
    const [x, y] = point(e)
    Object.assign(drag.current, {
      mode,
      i,
      x,
      y,
      dx,
      dy,
      clientX: e.clientX,
      clientY: e.clientY,
      zoom,
      items: page.items,
    })
    e.target.setPointerCapture(e.pointerId)
  }
  function move(e) {
    const d = drag.current
    if (!d || !e.buttons) return
    if (d.mode === 'pan') {
      view({ ...d.zoom, x: d.zoom.x + e.clientX - d.clientX, y: d.zoom.y + e.clientY - d.clientY })
      return
    }
    const [x, y] = point(e),
      i = d.i
    let dx = x - d.x,
      dy = y - d.y
    if (Math.hypot(dx, dy) * s < 1 && !d.moving) return
    d.moving = true
    const guides = []
    if (d.mode === 'move' && aids.吸附 && !e.altKey) {
      const bounds = (o) => {
        const angle = (o.rotation * Math.PI) / 180,
          w = Math.abs(Math.cos(angle)) * o.w + Math.abs(Math.sin(angle)) * o.h,
          h = Math.abs(Math.sin(angle)) * o.w + Math.abs(Math.cos(angle)) * o.h
        return { x: o.x + (o.w - w) / 2, y: o.y + (o.h - h) / 2, w, h }
      }
      const moving = d.items.filter((o) => d.ids.includes(o.id) && !o.locked && !o.hidden).map(bounds)
      const anchors = d.items.filter((o) => !d.ids.includes(o.id) && !o.hidden).map(bounds)
      const group = { x: Math.min(...moving.map((o) => o.x)), y: Math.min(...moving.map((o) => o.y)) }
      group.w = Math.max(...moving.map((o) => o.x + o.w)) - group.x
      group.h = Math.max(...moving.map((o) => o.y + o.h)) - group.y
      for (const [key, length, dim, delta] of [
        ['x', 'w', p.w, dx],
        ['y', 'h', p.h, dy],
      ]) {
        const edges = (o) => [o[key], o[key] + o[length] / 2, o[key] + o[length]]
        const targets = [dim / 2, 0, dim, ...anchors.flatMap(edges)]
        let best = 6 / s,
          pos
        for (const v of edges(group))
          for (const t of targets) {
            const diff = t - v - delta
            if (Math.abs(diff) < Math.abs(best)) {
              best = diff
              pos = t
            }
          }
        if (pos === undefined && aids.网格吸附) {
          for (const v of edges(group)) {
            const t = Math.round((v + delta) / 5) * 5,
              diff = t - v - delta
            if (Math.abs(diff) < Math.abs(best)) {
              best = diff
              pos = t
            }
          }
        }
        if (pos !== undefined) {
          if (key === 'x') dx += best
          else dy += best
          guides.push([key, pos])
        }
      }
    }
    guide(guides)
    const items = d.items.map((o) => {
      if (o.locked || !d.ids.includes(o.id)) return o
      if (d.mode === 'move') return { ...o, x: o.x + dx, y: o.y + dy }
      if (o !== i) return o
      const cx = i.x + i.w / 2,
        cy = i.y + i.h / 2
      if (d.mode === 'rotate') {
        const rot =
          i.rotation + ((Math.atan2(y - cy, x - cx) - Math.atan2(d.y - cy, d.x - cx)) * 180) / Math.PI
        return { ...i, rotation: e.shiftKey ? Math.round(rot / 15) * 15 : Math.round(rot) }
      }
      const a = (i.rotation * Math.PI) / 180,
        c = Math.cos(a),
        t = Math.sin(a)
      let w = Math.max(1, i.w + (dx * c + dy * t) * d.dx),
        h = Math.max(1, i.h + (dy * c - dx * t) * d.dy)
      if (d.dx && d.dy && !e.shiftKey) {
        const k = Math.abs(w / i.w - 1) > Math.abs(h / i.h - 1) ? w / i.w : h / i.h
        w = i.w * k
        h = i.h * k
      }
      const mx = ((w - i.w) * d.dx) / 2,
        my = ((h - i.h) * d.dy) / 2,
        k = Math.min(w / i.w, h / i.h)
      return {
        ...i,
        x: cx + mx * c - my * t - w / 2,
        y: cy + my * c + mx * t - h / 2,
        w,
        h,
        size: i.size * k,
        weekSize: i.weekSize ? i.weekSize * k : undefined,
      }
    })
    patchPage({ items }, 'drag' + d.clientX + '_' + d.clientY)
  }
  function end() {
    drag.current = null
    guide([])
  }
  const handlers = (i) => ({
    onPointerDown: (e) => start(e, i),
    onDoubleClick: () => {
      if (i.type === 'image' && !i.locked && p.assets.some((a) => a.cutout && a.src === i.src))
        ctx.cutout(i, i)
      else if (i.type === 'image') ctx.replace(i)
      else if (!i.locked && ['text', 'collage'].includes(i.type)) editText(i)
    },
    style: { cursor: i.locked ? 'default' : 'move' },
  })
  handlers.day = (i) => (i.locked ? null : (d) => editDay(i, d))
  const ruler = (axis) => {
    const wide = axis === 'x',
      length = wide ? W : H,
      offset = wide ? ox : oy
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((n) => s * n > 36) || 1000
    return (
      <g transform={wide ? '' : 'translate(17 0) rotate(90)'}>
        <rect width={length} height="17" fill="#f8f8f7" />
        {Array.from({ length: Math.ceil(length / (s * step)) + 1 }, (_, k) => {
          const pos = (k + Math.floor(-offset / (s * step))) * step
          return (
            <g key={k} transform={'translate(' + (offset + pos * s) + ' 0)'}>
              <text x="2" y="10" fontSize="9" fill="#767773">
                {+pos.toFixed(1)}
              </text>
              {[0, 1, 2, 3, 4].map((n) => (
                <path key={n} d={'M' + (n * step * s) / 5 + ' 17v-' + (n ? 4 : 9)} stroke="#a4a5a1" />
              ))}
            </g>
          )
        })}
      </g>
    )
  }
  const zBtn = (name, act, icon, active) => (
    <Icon title={name} onClick={act} className={active ? 'on' : ''}>
      {icon}
    </Icon>
  )
  return (
    <div className="work">
      <div className="paperbar">
        <span>
          {p.w} × {p.h} mm
        </span>
        <div className="row">
          {zBtn('成品预览', () => preview(!proof), <Eye />, proof)}
          {zBtn(
            '自动吸附 · 按住 Alt 临时关闭',
            () => show({ ...aids, 吸附: !aids.吸附 }),
            <Magnet />,
            aids.吸附,
          )}
          {zBtn('显示辅助线', () => toggle(!menu), <Settings2 />, menu)}
        </div>
      </div>
      {menu && (
        <div className="guidemenu">
          {Object.keys(aids).map((k) => (
            <Toggle key={k} value={aids[k]} set={(v) => show({ ...aids, [k]: v })}>
              {k}
              {{ 安全区: ' 5 mm', 出血线: ' 3 mm', 标尺: ' (mm)' }[k]}
            </Toggle>
          ))}
        </div>
      )}
      <div
        ref={box}
        className="stage"
        onPointerMove={(e) => {
          const [x, y] = point(e)
          pastePoint.current = x >= 0 && x <= p.w && y >= 0 && y <= p.h ? [x, y] : null
        }}
        onPointerLeave={() => {
          pastePoint.current = null
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const xy = point(e)
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files, xy)
          else {
            const data = e.dataTransfer.getData('application/daymark')
            if (data) ctx.drop(JSON.parse(data), xy)
          }
        }}
        onWheel={(e) => {
          const boxRect = box.current.getBoundingClientRect()
          magnify((s / fit) * Math.exp(-e.deltaY * 0.0017), e.clientX - boxRect.left, e.clientY - boxRect.top)
        }}
      >
        <svg
          width="100%"
          height="100%"
          onPointerDown={(e) => start(e, null)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onAuxClick={(e) => e.preventDefault()}
        >
          <defs>
            <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M5 0H0V5" stroke="#545c6d" opacity=".22" strokeWidth={1 / s} fill="none" />
            </pattern>
            <clipPath id="trim">
              <rect width={p.w} height={p.h} />
            </clipPath>
          </defs>
          <g transform={'translate(' + ox + ' ' + oy + ') scale(' + s + ')'}>
            <rect
              width={p.w}
              height={p.h}
              fill={page.bg}
              style={{ filter: 'drop-shadow(0px 1px 2px #15171825)' }}
            />
            <g
              clipPath={proof || !aids.显示卡片外内容 ? 'url(#trim)' : undefined}
              pointerEvents={proof ? 'none' : 'auto'}
            >
              <Artwork page={page} year={p.year} m={p.m} handlers={handlers} />
            </g>
            {!proof && (
              <>
                <g pointerEvents="none">
                  {aids.网格 && <rect width={p.w} height={p.h} fill="url(#grid)" />}
                  {[
                    [0, '裁切线', '#545454'],
                    [-3, '出血线', '#e95b48'],
                    [5, '安全区', '#389c8b'],
                  ].map(
                    ([n, key, color]) =>
                      aids[key] && (
                        <rect
                          key={key}
                          x={n}
                          y={n}
                          width={Math.max(0, p.w - 2 * n)}
                          height={Math.max(0, p.h - 2 * n)}
                          stroke={color}
                          strokeDasharray={n ? 3 / s : 0}
                          strokeWidth={(n ? 0.5 : 0.8) / s}
                          fill="none"
                        />
                      ),
                  )}
                  {lines.map(([axis, n]) => (
                    <path
                      key={axis}
                      d={axis === 'x' ? 'M' + n + ' -5000v10000' : 'M-5000 ' + n + 'h10000'}
                      stroke="#ec547b"
                      strokeWidth={1 / s}
                    />
                  ))}
                </g>
                {selected
                  .filter((i) => !i.hidden)
                  .map((i) => (
                    <g
                      key={i.id}
                      transform={transform(i)}
                      stroke={i.locked ? '#999' : '#3475e8'}
                      strokeWidth={1.5 / s}
                    >
                      <rect width={i.w} height={i.h} fill="none" pointerEvents="none" />
                      {!i.locked && sel.length === 1 && (
                        <>
                          <path d={'M' + i.w / 2 + ' 0v-' + 22 / s} pointerEvents="none" />
                          <circle
                            cx={i.w / 2}
                            cy={-24 / s}
                            r={5 / s}
                            fill="white"
                            cursor="grab"
                            onPointerDown={(e) => start(e, i, 'rotate')}
                          />
                          {[
                            [-1, -1],
                            [0, -1],
                            [1, -1],
                            [1, 0],
                            [1, 1],
                            [0, 1],
                            [-1, 1],
                            [-1, 0],
                          ].map(([dx, dy], k) => (
                            <rect
                              key={k}
                              x={(i.w * (dx + 1)) / 2 - 4 / s}
                              y={(i.h * (dy + 1)) / 2 - 4 / s}
                              width={8 / s}
                              height={8 / s}
                              rx={1 / s}
                              fill="white"
                              cursor={['nwse', 'ns', 'nesw', 'ew'][k % 4] + '-resize'}
                              onPointerDown={(e) => start(e, i, 'resize', dx, dy)}
                            />
                          ))}
                        </>
                      )}
                    </g>
                  ))}
              </>
            )}
          </g>
          {!proof && aids.标尺 && (
            <g pointerEvents="none">
              {ruler('x')}
              {ruler('y')}
            </g>
          )}
        </svg>
      </div>
      <div className="zoombar">
        {zBtn('缩小', () => magnify(s / fit / 1.2), <Minus size={16} />)}
        <button onClick={fullSize} title="100%">
          {Math.round((s / actualScale) * 100)}%
        </button>
        {zBtn('放大', () => magnify((s / fit) * 1.2), <Plus size={16} />)}
        <span />
        <button onClick={reset}>
          <Maximize size={14} />
          适合画布
        </button>
        <button
          title={calibrated ? '已校准 · 实际尺寸' : '在「选择尺寸」校准屏幕后可查看实际尺寸'}
          onClick={fullSize}
        >
          100%
        </button>
      </div>
    </div>
  )
}
