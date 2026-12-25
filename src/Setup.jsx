import React, { useState } from 'react'
import {
  Check,
  RectangleVertical,
  RectangleHorizontal,
  ArrowRight,
  Scan,
  Expand,
  ChevronLeft,
  ChevronRight,
  ArrowLeftRight,
  Ruler,
  Printer,
  Scaling,
  Eye,
  Minimize2,
  X,
} from 'lucide-react'
import { builtin, presets, empty, units, round, resize } from './model'
import ScreenCalibration from './ScreenCalibration'
import { Paper } from './Art'
import { Icon, Select, Modal, Num } from './ui'
function Sheet({ i, land }) {
  if (i === 5) return <Scaling size={35} strokeWidth={1.35} />
  const l = [41, 35, 29, 38, 32][i],
    w = land ? l : l * 0.73,
    h = land ? l * 0.73 : l
  return (
    <svg width="48" height="46" viewBox="0 0 48 46">
      <g
        transform={'translate(' + (48 - w) / 2 + ' ' + (46 - h) / 2 + ')'}
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      >
        <path
          d={'M0 1Q0 0 1 0H' + (w - 8) + 'l8 8V' + (h - 1) + 'q0 1 -1 1H1Q0 ' + h + ' 0 ' + (h - 1) + 'Z'}
          fill="var(--sheet)"
        />
        <path d={'M' + (w - 8) + ' 0v8h8'} fill="white" />
      </g>
    </svg>
  )
}
export default function Setup({ p, start, draft, setDraft, screenScale, calibrate }) {
  const { w, h, unit, custom, example } = draft,
    land = w > h,
    ratio = units[unit]
  React.useEffect(() => {
    function escape(e) {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  const update = (obj) => setDraft((prev) => ({ ...prev, ...obj }))
  const [m, month] = useState(p.started ? p.m : 0),
    [large, expand] = useState(false),
    [confirm, ask] = useState(false),
    [calibrating, showCalibration] = useState(false)
  const idx = custom ? 5 : presets.findIndex(([, a, b]) => Math.min(w, h) === a && Math.max(w, h) === b)
  const changed = p.started && (w !== p.w || h !== p.h)
  const paper = { ...p, w, h }
  const page = p.started ? resize(p.pages[m], p, paper) : example ? builtin(paper) : empty()
  const orient = (val) => {
    if (land !== val) update({ w: h, h: w })
  }
  const dimensions = round(w / ratio) + ' × ' + round(h / ratio) + ' ' + unit
  const preview = (
    <div className={'preview ' + (large ? 'full' : '')}>
      <div className="previewhead">
        <strong>
          <Eye size={18} />
          实时预览
        </strong>
        <div className="row">
          <button className="btn" title="实物尺寸校准" onClick={() => showCalibration(true)}>
            <Ruler size={16} />
            <span>实物尺寸校准</span>
          </button>
          <Icon title={large ? '退出全屏' : '放大预览'} onClick={() => expand(!large)}>
            {large ? <Minimize2 /> : <Expand />}
          </Icon>
        </div>
      </div>
      <div className="display">
        <div
          className="sample"
          style={{ aspectRatio: w + '/' + h, width: 'min(100cqw, ' + (100 * w) / h + 'cqh)' }}
        >
          <Paper p={paper} page={page} m={m} />
          <div className="measure hor">
            <span>
              {round(w / ratio)} {unit}
            </span>
          </div>
          <div className="measure ver">
            <span>
              {round(h / ratio)} {unit}
            </span>
          </div>
        </div>
      </div>
      <div className="previewbottom">
        {(example || p.started) && (
          <div className="pager">
            <Icon title="上个月" onClick={() => month((m + 11) % 12)}>
              <ChevronLeft />
            </Icon>
            <b>{String(m + 1).padStart(2, '0')}</b>
            <span>/</span>12
            <Icon title="下个月" onClick={() => month((m + 1) % 12)}>
              <ChevronRight />
            </Icon>
          </div>
        )}
      </div>
    </div>
  )
  return (
    <main className="setup">
      <section className="setupLeft panel">
        <div>
          <h1>选择日历尺寸</h1>
          <p className="subtitle">选择预设纸张或自定义尺寸，全年 12 张卡片将使用相同规格。</p>
        </div>
        <div className="setsection">
          <h3>纸张规格</h3>
          <div className="sizes">
            {presets.map(([name, a, b, tip], i) => (
              <button
                key={name}
                title={a ? name + ' · 适合' + tip : tip}
                className={'size ' + (idx === i ? 'active' : '')}
                onClick={() =>
                  update(a ? { w: land ? b : a, h: land ? a : b, custom: false } : { custom: true })
                }
              >
                <Sheet i={i} land={land} />
                <b>{name}</b>
                <small>{a ? (land ? b : a) + ' × ' + (land ? a : b) + ' mm' : tip}</small>
                {idx === i && (
                  <i>
                    <Check size={12} strokeWidth={3} />
                  </i>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="setsection">
          <h3>纸张方向</h3>
          <div className="pair">
            <button className={!land ? 'active' : ''} onClick={() => orient(false)}>
              <RectangleVertical />
              竖向
            </button>
            <button className={land ? 'active' : ''} onClick={() => orient(true)}>
              <RectangleHorizontal />
              横向
            </button>
          </div>
        </div>
        <div className="setsection">
          <h3>纸张尺寸</h3>
          <div className="dims">
            {['w', 'h'].map((key, k) => (
              <React.Fragment key={key}>
                {k === 1 && (
                  <Icon title="互换宽高" onClick={() => update({ w: h, h: w })}>
                    <ArrowLeftRight size={16} />
                  </Icon>
                )}
                <Num
                  label={k ? '高' : '宽'}
                  min={10 / ratio}
                  max={1000 / ratio}
                  step={unit === 'mm' ? 1 : 0.01}
                  value={draft[key] / ratio}
                  live
                  set={(n) => {
                    if (Math.abs(n * ratio - draft[key]) > 0.00001)
                      update({ [key]: round(n * ratio), custom: true })
                  }}
                />
              </React.Fragment>
            ))}
            <Select
              value={unit}
              options={{ mm: 'mm', cm: 'cm', in: 'in' }}
              set={(unit) => update({ unit })}
            />
          </div>
          <div className="printTip">
            <Printer size={15} />
            {idx === 5
              ? '自定义成品尺寸，打印时请选实际大小'
              : presets[idx][0] + ' 适合' + presets[idx][3] + '，建议使用 250–300 g/m² 卡纸'}
          </div>
        </div>
        <div className="begin">
          <button className="primary" onClick={() => (changed ? ask(true) : start(true))}>
            {p.started ? '返回编辑器' : '开始设计'}
            <ArrowRight size={19} />
          </button>
        </div>
      </section>
      <section className="rightPreview panel">
        {preview}
        {!p.started && (
          <div className="example">
            <button className={example ? 'picked' : ''} onClick={() => update({ example: true })}>
              示例日历
            </button>
            <button className={!example ? 'picked' : ''} onClick={() => update({ example: false })}>
              空白纸张
            </button>
          </div>
        )}
      </section>
      {confirm && (
        <Modal
          title="调整全年卡片尺寸"
          wide
          close={() => ask(false)}
          footer={
            <>
              <button className="btn" onClick={() => start(false)}>
                保留组件实际大小
              </button>
              <button className="primary" onClick={() => start(true)}>
                等比缩放全部组件
              </button>
            </>
          }
        >
          <div className="compare">
            {[p, paper].map((x, k) => (
              <div key={k}>
                <div className="proof">
                  <Paper page={k ? page : p.pages[m]} p={x} m={m} />
                </div>
                <h3>{k ? '等比缩放后 · ' + dimensions : '原尺寸 · ' + p.w + ' × ' + p.h + ' mm'}</h3>
              </div>
            ))}
          </div>
          <p>等比缩放会将原版面居中放入新纸张。保留实际大小时，请检查边缘内容是否被裁切。</p>
        </Modal>
      )}
      {calibrating && (
        <ScreenCalibration
          w={w}
          h={h}
          saved={screenScale}
          close={() => showCalibration(false)}
          save={(value) => {
            calibrate(value)
            showCalibration(false)
          }}
        >
          <Paper p={paper} page={page} m={m} />
        </ScreenCalibration>
      )}
    </main>
  )
}
