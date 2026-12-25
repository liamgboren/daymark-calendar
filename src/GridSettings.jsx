import React from 'react'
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

export function GridBackgroundSettings({ grids, update, unit = 'mm' }) {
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
        <>
          <Swatch
            label="背景色"
            value={grid.gridBackground || '#fff9ee'}
            onChange={(gridBackground) => update({ gridBackground })}
          />
          <Num
            label="背景圆角"
            aria-label="背景圆角"
            min={0}
            max={Math.min(grid.w, grid.h) / 2 / units[unit]}
            value={(grid.gridRadius ?? 0.6) / units[unit]}
            suffix={unit}
            live
            set={(n) => update({ gridRadius: n * units[unit] })}
          />
        </>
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
      {grid.filled && <Swatch label="格子底色" value={grid.fill} onChange={(fill) => update({ fill })} />}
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
      <GridBackgroundSettings grids={[grid]} update={update} unit={project.unit} />
    </>
  )
}
