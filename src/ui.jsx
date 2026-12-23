import React, { useState, useEffect, useRef } from 'react'
import { X, ChevronDown } from 'lucide-react'
export function Icon({ title, children, className = '', ...props }) {
  return (
    <button type="button" title={title} aria-label={title} className={'icon ' + className} {...props}>
      {children}
    </button>
  )
}
export function Modal({ title, children, close, wide = false, footer }) {
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close?.()
      }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [close])
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close?.()
      }}
    >
      <section className={'modal ' + (wide ? 'wide' : '')} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          {close && (
            <Icon title="关闭" onClick={close}>
              <X />
            </Icon>
          )}
        </header>
        <div className="modalbody">{children}</div>
        {footer && <footer>{footer}</footer>}
      </section>
    </div>
  )
}
export function Select({ value, options, set, ...rest }) {
  return (
    <div className="select">
      <select value={value} onChange={(e) => set(e.target.value)} {...rest}>
        {Object.entries(options).map(([k, t]) => (
          <option key={k} value={k}>
            {t}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </div>
  )
}
export function Num({
  value,
  set,
  min = -9999,
  max = 9999,
  step = 0.1,
  label,
  suffix,
  live = false,
  ...rest
}) {
  const [draft, write] = useState(null)
  const input = useRef()
  const commit = (n) => set(Math.max(min, Math.min(max, n)))
  return (
    <label className="num">
      {label && <span>{label}</span>}
      <input
        ref={input}
        type="number"
        min={min}
        max={max}
        step={step}
        placeholder="混合"
        value={draft ?? (value == null ? '' : +value.toFixed(3))}
        onChange={(e) => {
          const v = e.target.value
          write(v)
          if (live && v !== '' && +v >= min && +v <= max) set(+v)
        }}
        onBlur={() => {
          if (draft !== null && draft !== '') commit(+draft)
          write(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') input.current.blur()
        }}
        {...rest}
      />
      {suffix && <span>{suffix}</span>}
    </label>
  )
}
export function Toggle({ value, set, children }) {
  return (
    <label className="check">
      <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
      {children}
    </label>
  )
}
export function saveBlob(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export async function readImage(file) {
  if (!file.type.match(/^image\/(png|jpeg|webp|gif|bmp|avif)$/))
    throw Error('请选择 PNG、JPG、WebP 等图片')
  const src = await new Promise((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(r.result)
    r.onerror = no
    r.readAsDataURL(file)
  })
  const img = new Image()
  img.src = src
  await img.decode()
  return { name: file.name, src, natural: img.naturalWidth, nh: img.naturalHeight }
}
