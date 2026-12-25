import React, { useState } from 'react'
import { ArrowLeftRight, Minus, Plus } from 'lucide-react'
import { Modal, Select, Icon, Num } from './ui'

const key = 'daymark.screenScale.v1'
const references = {
  iphone: ['iPhone 14 Pro', 71.5, 147.5],
  card: ['银行卡', 85.6, 53.98],
  custom: ['自定义参照物'],
}

export function loadScale() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Number.isFinite(saved?.pxPerMm) && saved.pxPerMm >= 1 && saved.pxPerMm <= 10) return saved
  } catch {
    /* Local storage may be disabled. */
  }
  return null
}

export function saveScale(value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export default function ScreenCalibration({ saved, save, close, w, h, children }) {
  const [reference, choose] = useState('iphone')
  const [custom, resize] = useState([71.5, 147.5])
  const [rotate, flip] = useState(false)
  const [scale, setScale] = useState(saved?.dpr === window.devicePixelRatio ? saved.pxPerMm : 3.78)
  const [name, width, height] = references[reference]
  const [a, b] = reference === 'custom' ? custom : [width, height]
  const [rw, rh] = rotate ? [b, a] : [a, b]
  const adjust = (delta) => setScale(Math.min(10, Math.max(1, +(scale + delta).toFixed(2))))
  return (
    <Modal
      title="校准屏幕上的实际尺寸"
      wide
      close={close}
      footer={
        <>
          <button className="btn" onClick={() => save(null)}>
            清除校准
          </button>
          <button className="primary" onClick={() => save({ pxPerMm: scale, dpr: window.devicePixelRatio })}>
            保存校准
          </button>
        </>
      }
    >
      <div className="calibration-window">
        <div className="calibration-content">
          <div
            className="calibration-reference"
            style={{
              width: rw * scale,
              height: rh * scale,
              borderRadius: (reference === 'iphone' ? 11 : reference === 'card' ? 3.18 : 0) * scale,
            }}
          >
            {reference === 'iphone' && <i className={rotate ? 'side' : ''} />}
            <span>
              {name}
              <br />
              {rw} × {rh} mm
            </span>
          </div>
          <div className="calibration-card" style={{ width: w * scale, height: h * scale }}>
            {children}
          </div>
        </div>
      </div>
      <div className="calibration-controls">
        <h3>选择参照物</h3>
        <Select
          aria-label="参照物"
          value={reference}
          options={Object.fromEntries(Object.entries(references).map(([k, [label]]) => [k, label]))}
          set={(value) => {
            choose(value)
            flip(false)
          }}
        />
        {reference === 'custom' &&
          ['宽', '高'].map((label, index) => (
            <Num
              key={label}
              label={label}
              min={10}
              max={500}
              value={custom[index]}
              live
              suffix="mm"
              set={(value) => resize(custom.map((n, k) => (k === index ? value : n)))}
            />
          ))}
        <div className="row">
          <small>
            {rw} × {rh} mm
          </small>
          <span className="spacer" />
          <button className="btn" onClick={() => flip(!rotate)}>
            <ArrowLeftRight size={15} />
            转向
          </button>
        </div>
        <p>将实物左上角对准轮廓，拖动滑块让四边重合。手机请先取下保护壳，放不下时可横放。</p>
        <h3>调整大小</h3>
        <div className="row">
          <Icon title="微调缩小" onClick={() => adjust(-0.01)}>
            <Minus size={16} />
          </Icon>
          <input
            aria-label="校准缩放"
            type="range"
            min="1"
            max="10"
            step=".01"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
          <Icon title="微调放大" onClick={() => adjust(0.01)}>
            <Plus size={16} />
          </Icon>
        </div>
        <p>
          卡片 · {w} × {h} mm
          <br />
          保存后，编辑器的 100% 将按校准尺寸显示。打印尺寸不受影响。
        </p>
        <small>更换显示器或调整系统、浏览器缩放后，请重新校准。</small>
      </div>
    </Modal>
  )
}
