import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Brush,
  Check,
  ChevronsLeftRight,
  Download,
  Eraser,
  Hand,
  Lasso,
  Minus,
  MousePointerClick,
  Plus,
  Redo2,
  Scan,
  Sticker,
  Star,
  Undo2,
  RotateCcw,
  LoaderCircle,
} from 'lucide-react'
import { Icon } from '../ui'
import { segment } from './segment'
import {
  canvas,
  readPhoto,
  composite,
  contour,
  putAlpha,
  snapshot,
  makeCutout,
  drawBorder,
} from './mask'
import './cutout.css'

const tools = {
  pick: [MousePointerClick, '点选', '点击要保留的物体，按住 Shift 可加选'],
  lasso: [Lasso, '圈选', '沿轮廓拖动，松开后将圈内区域加入选区'],
  brush: [Brush, '补回', '涂抹要恢复的部分'],
  erase: [Eraser, '擦除', '涂抹要擦掉的部分'],
  border: [Sticker, '白边', '拖动滑块调整贴纸白边，调到 0 可移除'],
  hand: [Hand, '移动', '滚轮缩放，拖动查看细节'],
}
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const origin = { zoom: 1, x: 0, y: 0 }

export default function Cutout({ session: { photo, target, edit }, close, finish }) {
  const dialog = useRef(),
    stage = useRef(),
    frame = useRef(),
    preview = useRef(),
    backing = useRef(),
    lines = useRef()
  const cursor = useRef(),
    gesture = useRef(),
    space = useRef(false)
  const work = useRef(),
    history = useRef({ states: [], at: -1 })
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false)
  const [error, setError] = useState(''),
    [tool, setTool] = useState('pick')
  const [size, setSize] = useState(32),
    [split, setSplit] = useState(50)
  const [subtract, setSubtract] = useState(false)
  const [border, setBorder] = useState(Number.isInteger(edit?.border) ? clamp(edit.border, 0, 48) : 0)
  const [view, setView] = useState(border ? '透明' : edit ? '修边' : '对比')
  const [area, resize] = useState({ width: 0, height: 0 }),
    [camera, move] = useState(origin)
  const [version, refresh] = useState(0)
  const { states, at } = history.current
  const selected = !!states[at]?.visible
  const brush = tool === 'brush' || tool === 'erase'
  const { mask, image } = work.current || {}
  const pad = selected && border && view !== '修边' ? border + 2 : 0
  const fit = ready
    ? Math.min(
        area.width / (image.width * (1 + (2 * pad) / mask.width)),
        area.height / (image.height * (1 + (2 * pad) / mask.height)),
      )
    : 0
  const width = (image?.width || 0) * fit * camera.zoom,
    height = (image?.height || 0) * fit * camera.zoom
  const offset = (v, w) => clamp(v, -Math.max(0, w) / 2, Math.max(0, w) / 2)
  const panX = offset(camera.x, width - area.width),
    panY = offset(camera.y, height - area.height)

  useLayoutEffect(() => {
    const d = dialog.current
    d.showModal()
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect))
    observer.observe(stage.current)
    return () => {
      observer.disconnect()
      d.close()
    }
  }, [])

  useEffect(() => {
    let live = true
    async function init() {
      const image = await readPhoto(photo.src)
      const scale = Math.min(1, 2560 / Math.max(image.width, image.height))
      const mask = canvas(image.width * scale, image.height * scale)
      const ctx = mask.getContext('2d', { willReadFrequently: true })
      if (edit) ctx.drawImage(await readPhoto(edit.mask), 0, 0, mask.width, mask.height)
      if (!live) return
      work.current = { image, mask, ctx }
      preview.current.width = mask.width
      preview.current.height = mask.height
      preview.current.getContext('2d', { willReadFrequently: true })
      record()
      setReady(true)
    }
    init().catch(() => {
      if (live) setError('无法读取这张图片，请返回后重新选择')
    })
    return () => {
      live = false
      work.current = null
    }
  }, [])

  function renderMask(final) {
    const w = work.current
    composite(preview.current, w.image, w.mask)
    if (final) {
      w.outline = contour(preview.current)
      refresh((n) => n + 1)
    }
  }
  function record() {
    const h = history.current
    const state = snapshot(work.current.mask)
    state.visible = state.alpha.some((v) => v > 0)
    h.states.splice(h.at + 1, Infinity, state)
    const limit = Math.max(2, Math.min(36, Math.floor(64000000 / state.alpha.length)))
    if (h.states.length > limit) h.states.shift()
    h.at = h.states.length - 1
    renderMask(true)
  }
  function travel(step) {
    const h = history.current
    if (busy || gesture.current || !h.states[h.at + step]) return
    h.at += step
    putAlpha(mask, h.states[h.at])
    setError('')
    renderMask(true)
  }
  function reset() {
    work.current.ctx.clearRect(0, 0, mask.width, mask.height)
    setError('')
    record()
    setTool('pick')
    setSubtract(false)
    setView('对比')
  }
  function zoom(factor, x = 0, y = 0) {
    if (gesture.current) return
    const zoom = clamp(camera.zoom * factor, 1, 12),
      ratio = zoom / camera.zoom
    move({ zoom, x: (panX - x) * ratio + x, y: (panY - y) * ratio + y })
  }
  useEffect(() => {
    function down(e) {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
        space.current = true
        e.preventDefault()
      }
      if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        travel(e.shiftKey || e.key.toLowerCase() === 'y' ? 1 : -1)
      }
      if (brush && (e.key === '[' || e.key === ']'))
        setSize(clamp(size + (e.key === '[' ? -4 : 4), 2, 150))
    }
    function up(e) {
      if (e.code === 'Space' || e.type === 'blur') space.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', up)
    }
  })

  function drawLines(path) {
    const c = lines.current
    if (!c || !width) return
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, c.width, c.height)
    const edge = work.current.outline
    if (!path && (!selected || view === '透明' || !edge)) return
    ctx.save()
    const w = path ? mask.width : edge.w,
      h = path ? mask.height : edge.h
    ctx.scale(c.width / w, c.height / h)
    const pixel = w / width
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(0,0,0,.5)'
    ctx.lineWidth = 3 * pixel
    ctx.stroke(path || edge.path)
    ctx.strokeStyle = '#fff'
    ctx.setLineDash([6 * pixel, 4 * pixel])
    ctx.lineWidth = 1.8 * pixel
    ctx.stroke(path || edge.path)
    ctx.restore()
  }
  useLayoutEffect(() => {
    if (ready) drawLines()
  }, [version, ready, view, width, height])
  useLayoutEffect(() => {
    if (!pad || !ready) return
    const c = backing.current
    c.width = mask.width + 2 * pad
    c.height = mask.height + 2 * pad
    drawBorder(c, work.current.outline, border, pad, pad, mask.width, mask.height)
  }, [version, ready, pad, border])
  async function pick(x, y, add) {
    setBusy(true)
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      if (!work.current) return
      const result = await segment(
        image,
        clamp(x / mask.width, 0, 0.99999),
        clamp(y / mask.height, 0, 0.99999),
      )
      if (!work.current) return
      if (!result.alpha.some((v) => v > 127)) {
        setError('没有识别出主体，请点物体内部或使用圈选')
        return
      }
      if (add && selected) {
        const extra = canvas(result.width, result.height)
        putAlpha(extra, result)
        work.current.ctx.drawImage(extra, 0, 0, mask.width, mask.height)
      } else putAlpha(mask, result)
      setView('对比')
      setSplit(50)
      record()
    } catch (e) {
      console.warn('DayMark 抠图', e)
      setError('智能识别暂不可用，请用圈选或补回工具')
      setTool('lasso')
    } finally {
      setBusy(false)
    }
  }

  function point(e) {
    const box = frame.current.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) * mask.width) / box.width,
      y: ((e.clientY - box.top) * mask.height) / box.height,
    }
  }
  function stroke(from, to, mode) {
    const ctx = work.current.ctx
    ctx.save()
    ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over'
    ctx.lineCap = 'round'
    ctx.lineWidth = (size * mask.width) / width
    ctx.beginPath()
    if (from.x === to.x && from.y === to.y) {
      ctx.arc(from.x, from.y, ctx.lineWidth / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
    }
    ctx.restore()
    renderMask(false)
  }
  function start(e) {
    if (!ready || busy || gesture.current || e.button > 1) return
    e.preventDefault()
    setError('')
    const { x, y } = point(e)
    const mode = space.current || e.button === 1 || tool === 'border' ? 'hand' : tool
    if (mode === 'pick') {
      pick(x, y, e.shiftKey)
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    const g = (gesture.current = {
      mode,
      x,
      y,
      id: e.pointerId,
      dx: e.clientX - panX,
      dy: e.clientY - panY,
    })
    if (mode === 'lasso') {
      g.path = new Path2D()
      g.path.moveTo(x, y)
      g.count = 1
    } else if (mode !== 'hand') stroke(g, g, mode)
  }
  function drag(e) {
    if (!ready || busy) return
    const p = point(e),
      g = gesture.current
    if (brush) {
      cursor.current.style.cssText =
        'display:block;left:' + (p.x / mask.width) * 100 + '%;top:' + (p.y / mask.height) * 100 + '%'
    }
    if (!g || g.id !== e.pointerId) return
    if (g.mode === 'hand') {
      move({ zoom: camera.zoom, x: e.clientX - g.dx, y: e.clientY - g.dy })
    } else if (g.mode === 'lasso') {
      g.path.lineTo(p.x, p.y)
      g.count++
      drawLines(g.path)
    } else {
      stroke(g, p, g.mode)
      g.x = p.x
      g.y = p.y
    }
  }
  function end(e) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    if (g.mode === 'hand') return
    if (e.type === 'pointercancel' || g.count < 3) {
      putAlpha(mask, states[at])
      renderMask(true)
      return
    }
    if (g.path) {
      g.path.closePath()
      const { ctx } = work.current
      ctx.save()
      ctx.globalCompositeOperation = subtract ? 'destination-out' : 'source-over'
      ctx.fill(g.path)
      ctx.restore()
    }
    record()
  }
  function divide(e) {
    const rect = frame.current.getBoundingClientRect()
    setSplit(clamp((100 * (e.clientX - rect.left)) / rect.width, 0, 100))
  }
  function output(action) {
    try {
      const result = makeCutout(image, mask, preview.current, work.current.outline, border)
      if (action === 'download') {
        const link = document.createElement('a')
        link.href = result.src
        link.download = photo.name.replace(/\.[^.]+$/, '') + '-抠图.png'
        link.click()
      } else finish(result, action === 'save')
    } catch (e) {
      setError(e.message)
    }
  }

  const disabled = !ready || busy
  const mode = selected ? view : tool === 'brush' ? '修边' : '原图'
  const hint = tool === 'lasso' && subtract ? '沿轮廓拖动，松开后减去圈内区域' : tools[tool][2]
  return (
    <dialog
      ref={dialog}
      className="cut-dialog"
      aria-label="抠图"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="cut-head">
        <Icon title="返回" onClick={close}>
          <ArrowLeft />
        </Icon>
        <h2>抠图</h2>
        <span className="cut-file">{photo.name}</span>
        <div className="cut-views">
          {['修边', '对比', '透明'].map((v) => (
            <button
              key={v}
              aria-pressed={v === view}
              disabled={!selected || busy}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="cut-history">
          <Icon title="撤销抠图 Ctrl+Z" disabled={disabled || at <= 0} onClick={() => travel(-1)}>
            <Undo2 />
          </Icon>
          <Icon
            title="重做抠图 Ctrl+Y"
            disabled={disabled || at >= states.length - 1}
            onClick={() => travel(1)}
          >
            <Redo2 />
          </Icon>
          <Icon title="清空选区" disabled={disabled || !selected} onClick={reset}>
            <RotateCcw />
          </Icon>
        </div>
      </div>
      <div
        className="cut-stage"
        ref={stage}
        onWheel={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          zoom(
            Math.exp(-e.deltaY * 0.0015),
            e.clientX - r.left - r.width / 2,
            e.clientY - r.top - r.height / 2,
          )
        }}
      >
        <div
          className={'cut-photo-frame mode-' + mode + ' tool-' + tool}
          ref={frame}
          style={{
            width,
            height,
            left: 'calc(50% + ' + panX + 'px)',
            top: 'calc(50% + ' + panY + 'px)',
            '--split': split + '%',
            '--brush': size + 'px',
          }}
          onPointerDown={start}
          onPointerMove={drag}
          onPointerUp={end}
          onPointerCancel={end}
          onPointerLeave={() => {
            cursor.current.style.display = 'none'
          }}
        >
          {ready && <img src={image.src} alt={photo.name} draggable={false} />}
          {ready && pad > 0 && (
            <canvas
              ref={backing}
              className="cut-border"
              style={{
                left: (-pad * width) / mask.width,
                top: (-pad * height) / mask.height,
                width: width * (1 + (2 * pad) / mask.width),
                height: height * (1 + (2 * pad) / mask.height),
                clipPath:
                  mode === '对比'
                    ? 'inset(0 0 0 ' + (split * mask.width + 100 * pad) / (mask.width + 2 * pad) + '%)'
                    : undefined,
              }}
            />
          )}
          <canvas ref={preview} className="cut-preview" />
          <canvas
            ref={lines}
            width={Math.min(3000, Math.round(width * 2))}
            height={Math.min(3000, Math.round(height * 2))}
          />
          <div className="cut-cursor" ref={cursor} />
          {mode === '对比' && (
            <button
              className="cut-divider"
              aria-label="拖动对比原图"
              disabled={busy}
              onPointerDown={(e) => {
                e.stopPropagation()
                e.currentTarget.setPointerCapture(e.pointerId)
                divide(e)
              }}
              onPointerMove={(e) => {
                e.stopPropagation()
                if (e.currentTarget.hasPointerCapture(e.pointerId)) divide(e)
              }}
              onKeyDown={(e) => {
                if (['ArrowLeft', 'ArrowRight'].includes(e.key))
                  setSplit(clamp(split + (e.key === 'ArrowLeft' ? -5 : 5), 0, 100))
              }}
            >
              <ChevronsLeftRight size={16} />
            </button>
          )}
        </div>
        {disabled && !error && (
          <div className="cut-busy">
            <LoaderCircle />
            {busy ? '正在识别主体…' : '正在读取图片…'}
          </div>
        )}
        <div className="cut-zoom">
          <Icon title="缩小" onClick={() => zoom(0.8)} disabled={camera.zoom <= 1}>
            <Minus size={16} />
          </Icon>
          <button title="适合窗口" onClick={() => move(origin)}>
            {Math.round(camera.zoom * 100)}%
          </button>
          <Icon title="放大" onClick={() => zoom(1.25)} disabled={camera.zoom >= 12}>
            <Plus size={16} />
          </Icon>
          <Icon title="重置视图" onClick={() => move(origin)}>
            <Scan size={16} />
          </Icon>
        </div>
      </div>
      <div className="cut-controls">
        <div className="cut-tools">
          {Object.entries(tools).map(([id, [I, label]]) => (
            <button
              key={id}
              disabled={disabled || (id === 'border' && !selected)}
              aria-pressed={tool === id}
              onClick={() => {
                setTool(id)
                setSubtract(false)
                setError('')
                if (id === 'border') {
                  if (!border && tool !== 'border')
                    setBorder(Math.max(2, Math.round(Math.max(mask.width, mask.height) / 100)))
                  setView('透明')
                } else if (id !== 'hand') setView('修边')
              }}
            >
              <I />
              {label}
            </button>
          ))}
          {tool === 'lasso' && (
            <div className="cut-operation">
              <button aria-pressed={!subtract} onClick={() => setSubtract(false)}>
                <Plus size={15} />
                加入
              </button>
              <button aria-pressed={subtract} disabled={!selected} onClick={() => setSubtract(true)}>
                <Minus size={15} />
                减去
              </button>
            </div>
          )}
          {tool === 'border' && (
            <label>
              粗细
              <input
                aria-label="白边粗细"
                type="range"
                min="0"
                max="48"
                value={border}
                onChange={(e) => {
                  setBorder(+e.target.value)
                  setView('透明')
                }}
              />
              {border}
            </label>
          )}
          {brush && (
            <label>
              笔刷
              <input
                type="range"
                min="2"
                max="150"
                aria-label="笔刷大小"
                value={size}
                onChange={(e) => setSize(+e.target.value)}
              />
              {size}
            </label>
          )}
        </div>
        <div className="cut-bottom">
          <div role="status" className={error ? 'cut-error' : ''}>
            {error || hint}
          </div>
          <Icon title="下载透明 PNG" onClick={() => output('download')} disabled={disabled || !selected}>
            <Download />
          </Icon>
          <button disabled={disabled || !selected} onClick={() => output('save')}>
            <Star />
            仅存素材
          </button>
          <button className="cut-apply" disabled={disabled || !selected} onClick={() => output('apply')}>
            <Check />
            {target ? '应用抠图' : '添加到画布'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
