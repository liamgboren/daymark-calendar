import React, { useRef } from 'react'
import { editCollage } from './collage.js'

const tiles = import.meta.glob('./assets/collage/*.png', { eager: true, import: 'default', query: '?inline' })
export function tileSource(letter, variant) {
  return tiles['./assets/collage/' + letter.toLowerCase() + '-' + variant + '.png']
}

export function CollageArt({ item }) {
  const lines = item.text.split('\n').map(line => Array.from(line))
  const columns = lines.reduce((max, line) => Math.max(max, line.length), 1)
  const size = Math.min(item.size, item.w / (columns * 0.64), item.h / (lines.length * 1.15))
  const advance = size * 0.64, leading = size * 1.15
  let offset = 0
  return <g aria-label={item.text}>
    {lines.map((line, row) => {
      const y = (item.h - leading * lines.length) / 2 + row * leading
      const available = item.w - advance * line.length
      const left = item.align === 'left' ? 0 : item.align === 'right' ? available : available / 2
      const glyphs = line.map((c, col) => {
        const src = tileSource(c, item.variants[offset])
        offset += c.length
        const x = left + col * advance
        if (src) return <image key={col} href={src} x={x} y={y} width={advance} height={leading}/>
        if (c.trim()) return <text key={col} x={x + advance / 2} y={y + leading * 0.75}
          textAnchor="middle" fontSize={advance} fill={item.color}>{c}</text>
        return null
      })
      offset++ // newline
      return <React.Fragment key={row}>{glyphs}</React.Fragment>
    })}
  </g>
}

export function CollageInput({ item, update, ...inputProps }) {
  const before = useRef(null), mirror = useRef(null)
  const history = useRef({ undo: [], redo: [] })
  function change(e) {
    const field = e.currentTarget, type = e.nativeEvent.inputType
    const { undo, redo } = history.current
    const reversing = type === 'historyUndo' || type === 'historyRedo'
    const from = type === 'historyUndo' ? undo : redo
    const to = type === 'historyUndo' ? redo : undo
    const index = reversing ? from.findLastIndex(s => s.text === field.value) : -1
    const current = { text: item.text, variants: item.variants }
    if (index >= 0) {
      const restored = from[index]
      to.push(current, ...from.splice(index + 1).reverse())
      from.pop()
      update(restored)
    } else {
      undo.push(current)
      if (undo.length > 100) undo.shift()
      redo.length = 0
      update(editCollage(item, field.value, field.selectionEnd, before.current))
    }
    before.current = null
  }
  let offset = 0
  return <div className="collage-input">
    <div className="collage-mirror" aria-hidden="true" ref={mirror}>
      {Array.from(item.text, c => {
        const at = offset, src = tileSource(c, item.variants[at])
        offset += c.length
        return src ? <span key={at}>{c}<img alt="" src={src}/></span> : c
      })}
    </div>
    <textarea {...inputProps} aria-label="拼贴字母内容" wrap="off" spellCheck={false}
      value={item.text} onBeforeInput={e => { before.current = e.currentTarget.selectionStart }}
      onChange={change} onScroll={e => {
        mirror.current.scrollTop = e.currentTarget.scrollTop
        mirror.current.scrollLeft = e.currentTarget.scrollLeft
      }}/>
  </div>
}
