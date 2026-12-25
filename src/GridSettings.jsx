import React, { useState } from 'react'
import { Select, Num } from './ui'
import { fonts, layout, units } from './model'

const finishes = { none: '透明', solid: '纯色', gradient: '渐变', dots: '点阵' }

function Swatch({ label, value, onChange }) {
  return (
    <label className="setup-color">
      {label}
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export function GridBackgroundSettings({ grids, update }) {
  const grid = grids[0]
  const finishOf = (item) => (item.gridBackdrop ? item.gridFinish || 'solid' : 'none')
  const finish = grids.every((item) => finishOf(item) === finishOf(grid)) ? finishOf(grid) : ''
  return (
    <>
      <div className="setup-control">
        <label>整个网格背景</label>
        <Select
          aria-label="整个网格背景"
          value={finish}
          options={finish ? finishes : { '': '混合', ...finishes }}
          set={(value) =>
            value &&
            update({
              gridBackdrop: value !== 'none',
              gridFinish: value === 'none' ? 'solid' : value,
              fullBackdrop: true,
            })
          }
        />
      </div>
      {finish && finish !== 'none' && (
        <Swatch
          label="背景色"
          value={grid.gridBackground || '#fff9ee'}
          onChange={(gridBackground) => update({ gridBackground })}
        />
      )}
      {['gradient', 'dots'].includes(finish) && (
        <Swatch
          label={finish === 'dots' ? '圆点颜色' : '渐变终点色'}
          value={grid.accentColor || '#c2cfdc'}
          onChange={(accentColor) => update({ accentColor })}
        />
      )}
    </>
  )
}

export function GridAddSettings({ grid, project, update }) {
  const unit = units[project.unit]
  const { cw, ch } = layout(grid, project.year, project.m)
  return (
    <>
      <h4>日期格</h4>
      <div className="setup-control">
        <label>日期字体</label>
        <Select
          aria-label="日期字体"
          value={grid.font}
          options={Object.fromEntries(fonts.map((font) => [font, font]))}
          set={(font) => update({ font })}
        />
      </div>
      <div className="setup-control">
        <label>统一格子背景</label>
        <Select
          aria-label="统一格子背景"
          value={grid.filled ? 'solid' : 'none'}
          options={{ none: '透明', solid: '纯色' }}
          set={(value) => update({ filled: value === 'solid' })}
        />
      </div>
      {grid.filled && (
        <Swatch label="格子底色" value={grid.fill} onChange={(fill) => update({ fill })} />
      )}
      {[
        ['gapX', '列间距', cw],
        ['gapY', '行间距', ch],
      ].map(([key, label, limit]) => (
        <div className="setup-control" key={key}>
          <Num
            label={label}
            min={0}
            max={(limit * 0.95) / unit}
            step={project.unit === 'mm' ? 0.1 : 0.01}
            suffix={project.unit}
            value={grid[key] / unit}
            live
            set={(value) => update({ [key]: value * unit })}
          />
        </div>
      ))}
      <GridBackgroundSettings grids={[grid]} update={update} />
    </>
  )
}

export function DayBackgroundSettings({ grid, project, page, update }) {
  const [chosen, choose] = useState(1)
  const { count } = layout(grid, project.year, project.m)
  const day = Math.min(chosen, count)
  const style = grid.days?.[day] || {}
  const mode = style.bg === 'none' ? 'transparent' : style.bg ? 'color' : 'inherit'
  const event = page.events?.[day]
  const defaultColor =
    event?.style === 'fill'
      ? event.color
      : grid.filled
        ? grid.fill
        : grid.gridBackdrop
          ? grid.gridBackground
          : page.bg
  function setColor(bg) {
    const next = { ...style }
    if (bg) next.bg = bg
    else delete next.bg
    const days = { ...grid.days }
    if (Object.keys(next).length) days[day] = next
    else delete days[day]
    update({ days })
  }
  return (
    <details className="single-day-background">
      <summary>单个日期格背景</summary>
      <div className="setup-control">
        <Select
          aria-label="选择日期"
          value={day}
          options={Object.fromEntries(
            Array.from({ length: count }, (_, k) => [k + 1, `${project.m + 1} 月 ${k + 1} 日`]),
          )}
          set={(n) => choose(Number(n))}
        />
        <Select
          aria-label="单格背景"
          value={mode}
          options={{ inherit: '跟随统一设置', color: '自选颜色', transparent: '透明' }}
          set={(v) => setColor(v === 'color' ? defaultColor : v === 'transparent' ? 'none' : null)}
        />
        {mode === 'color' && <Swatch label="单格底色" value={style.bg} onChange={setColor} />}
      </div>
    </details>
  )
}
