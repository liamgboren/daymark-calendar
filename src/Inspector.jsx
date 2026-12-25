import React, { useState, useRef, useEffect } from 'react'
import {
  Scissors,
  Trash2,
  Copy,
  LockKeyhole,
  LockKeyholeOpen,
  Eye,
  EyeOff,
  GripVertical,
  Group,
  Ungroup,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyEnd,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react'
import { Num, Icon, Select, Toggle } from './ui'
import { GridBackgroundSettings } from './GridSettings'
import { isDesignSource } from './design-pack.js'
import { uid, kind, fonts, units, languages, shapes, layout, warnings, empty } from './model'
const options = (keys) => Object.fromEntries(keys.map((t) => [t, t]))
function Color({ label, value, set }) {
  return (
    <label className="color">
      {label}
      <input type="color" value={value || '#ffffff'} onChange={(e) => set(e.target.value)} />
      <small>{value || '混合'}</small>
    </label>
  )
}
function TextSection({ grid, children }) {
  return grid ? (
    <details className="grid-section">
      <summary>日期数字</summary>
      <div className="stack">{children}</div>
    </details>
  ) : (
    <>{children}</>
  )
}
function Properties({ ctx }) {
  const { p, page, sel, select, selected, patchPage, patch, editDay, editText, replace } = ctx
  const unit = units[p.unit],
    pt = 25.4 / 72
  const i = selected[0],
    multi = selected.length > 1
  if (!i)
    return (
      <div className="stack">
        <h3>
          {p.year} 年 {p.m + 1} 月
        </h3>
        <small>
          纸张 · {p.w} × {p.h} mm
        </small>
        <Color label="纸张颜色" value={page.bg} set={(bg) => patchPage({ bg }, 'background')} />
        {warnings(page, p).map((t) => (
          <small key={t}>· {t}</small>
        ))}
        {page.items.length > 0 && (
          <button
            className="btn clear-month"
            onClick={() => {
              if (confirm('清空本月卡片和事件？可用撤销恢复。')) patchPage(empty())
            }}
          >
            清空本月
          </button>
        )}
      </div>
    )
  const get = (k) => (selected.every((o) => o[k] === i[k]) ? i[k] : undefined)
  const set = (k, v) => patch({ [k]: k === 'cols' ? Math.round(v) : v }, k + i.id)
  function number(k, label, rate = unit, min = -9999, max = 9999, tail, step = 0.1) {
    return (
      <Num
        label={label}
        min={min}
        max={max}
        step={step}
        value={get(k) == null ? null : get(k) / rate}
        set={(n) => set(k, n * rate)}
        suffix={tail}
        live
      />
    )
  }
  function selectField(k, label, values, numeric = false) {
    return (
      <div className="field">
        {label}
        <Select
          aria-label={label}
          value={get(k) ?? ''}
          options={get(k) == null ? { '': '混合', ...values } : values}
          set={(v) => v !== '' && set(k, numeric ? +v : v)}
        />
      </div>
    )
  }
  const toggle = (k, label) => (
    <Toggle value={get(k)} set={(v) => set(k, v)}>
      {label}
    </Toggle>
  )
  const color = (k, label) => <Color label={label} value={get(k)} set={(v) => set(k, v)} />
  function align(axis, fraction) {
    const length = axis === 'x' ? 'w' : 'h',
      min = multi ? Math.min(...selected.map((o) => o[axis])) : 0,
      max = multi ? Math.max(...selected.map((o) => o[axis] + o[length])) : p[length]
    patch((o) => ({ [axis]: min + fraction * (max - min - o[length]) }))
  }
  if (selected.every((o) => o.locked))
    return (
      <div className="stack">
        <p>所选组件已锁定。解锁后可以调整位置和样式。</p>
        <button className="btn" onClick={() => patch({ locked: false }, null, sel, true)}>
          <LockKeyholeOpen />
          解锁所选组件
        </button>
        {!multi && i.type === 'image' && (
          <button className="btn" onClick={() => replace(i)}>
            替换照片
          </button>
        )}
        {!multi && i.type === 'image' && i.src && !isDesignSource(i.src) && (
          <button className="btn cut-photo" onClick={() => ctx.cutout(i)}>
            <Scissors size={16} />
            抠图为新图层
          </button>
        )}
      </div>
    )
  const type = get('type'),
    grid = type === 'grid',
    text = selected.every((o) => ['year', 'text', 'month', 'grid'].includes(o.type))
  const ly = grid ? layout(i, p.year, p.m) : null
  return (
    <div className="stack">
      <div className="row alignbuttons">
        {[
          AlignHorizontalJustifyStart,
          AlignHorizontalJustifyCenter,
          AlignHorizontalJustifyEnd,
          AlignVerticalJustifyStart,
          AlignVerticalJustifyCenter,
          AlignVerticalJustifyEnd,
        ].map((I, k) => (
          <Icon
            key={k}
            title={['左对齐', '水平居中', '右对齐', '顶部对齐', '垂直居中', '底部对齐'][k]}
            onClick={() => align(k < 3 ? 'x' : 'y', (k % 3) * 0.5)}
          >
            <I size={16} />
          </Icon>
        ))}
      </div>
      <div className="field">
        <h4>位置与尺寸</h4>
        <small>{p.unit}</small>
      </div>
      <div className="row">
        {number('x', 'X')}
        {number('y', 'Y')}
      </div>
      <div className="row">
        {number('w', '宽', unit, 0.1)}
        {number('h', '高', unit, 0.1)}
      </div>
      <div className="row">
        {number('rotation', '旋转', 1, -360, 360, '°', 1)}
        {number('opacity', '不透明', 0.01, 0, 100, '%', 1)}
      </div>
      {type === 'image' && (
        <>
          {!multi && i.src && !isDesignSource(i.src) && (
            <button className="btn cut-photo" onClick={() => ctx.cutout(i, i)}>
              <Scissors size={16} />
              {p.assets.some((a) => a.src === i.src && a.cutout) ? '编辑抠图' : '抠图'}
            </button>
          )}
          {!multi && (
            <button className="btn" onClick={() => replace(i)}>
              替换照片
            </button>
          )}
          {selectField('fit', '裁剪方式', {
            'xMidYMid slice': '居中填满',
            'xMidYMin slice': '顶部对齐',
            'xMidYMax slice': '底部对齐',
            'xMinYMid slice': '左侧对齐',
            'xMaxYMid slice': '右侧对齐',
            'xMidYMid meet': '完整显示',
            none: '拉伸',
          })}
        </>
      )}
      {type === 'shape' && selectField('shape', '形状', shapes)}
      {grid && (
        <>
          {!multi && (
            <button className="btn" onClick={() => editDay(i, 1)}>
              编辑单个日期与事件
            </button>
          )}
          <details className="grid-section" open>
            <summary>日历布局</summary>
            <div className="stack">
              <div className="field">
                排列方式
                <Select
                  aria-label="排列方式"
                  value={i.free ? 'sequence' : 'calendar'}
                  options={{ calendar: '按星期排列', sequence: '日期连续排列' }}
                  set={(value) =>
                    patch((o) => {
                      const previous = layout(o, p.year, p.m),
                        next = layout({ ...o, free: value === 'sequence' }, p.year, p.m)
                      return { free: value === 'sequence', h: (o.h * previous.ch) / next.ch }
                    })
                  }
                />
              </div>
              {i.free ? (
                <>
                  <small>从 1 号开始逐行填满，不留星期空位。</small>
                  {number('cols', '列数', 1, 1, 31, '列', 1)}
                </>
              ) : (
                <>
                  {toggle('showWeek', '显示星期标题')}
                  {selectField(
                    'start',
                    '每周起始日',
                    ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
                    true,
                  )}
                  {selectField(
                    'rows',
                    '网格行数',
                    { 4: '自动（4–6 行）', 5: '至少 5 行', 6: '固定 6 行' },
                    true,
                  )}
                  <small>
                    {i.rows === 5 && ly.rows === 6
                      ? '本月日期较多，已扩展至 6 行。'
                      : '按每周 7 天排布，本月共 ' + ly.rows + ' 行。'}
                  </small>
                </>
              )}
            </div>
          </details>
          <details className="grid-section">
            <summary>日期格与间距</summary>
            <div className="stack">
              <div className="row">
                <Num label="格宽" min={0.1} value={ly.cw / unit} set={(n) => set('w', n * unit * ly.cols)} />
                <Num
                  label="格高"
                  min={0.1}
                  value={ly.ch / unit}
                  set={(n) => set('h', (n * unit * i.h) / ly.ch)}
                />
              </div>
              <div className="row">
                {number('gapX', '列距', unit, 0)}
                {number('gapY', '行距', unit, 0)}
              </div>
              {selectField('cell', '网格形状', {
                none: '无格线',
                rect: '方格',
                round: '圆角格',
                circle: '圆形',
                diamond: '菱形',
              })}
              {i.cell !== 'none' && (
                <>
                  {selectField('lineStyle', '格线样式', { solid: '实线', dashed: '虚线', dotted: '点线' })}
                  {number('lineWidth', '线宽', unit, 0)}
                  {color('lineColor', '格线颜色')}
                </>
              )}
              {toggle('filled', '填充日期底色')}
              {i.filled && color('fill', '统一格子底色')}
            </div>
          </details>
          <details className="grid-section">
            <summary>整个网格背景</summary>
            <div className="stack">
              <GridBackgroundSettings grids={selected} update={patch} unit={p.unit} />
            </div>
          </details>
        </>
      )}
      {type === 'month' && selectField('lang', '语言与地区', languages)}
      {type === 'month' &&
        selectField('format', '月份格式', {
          long: '完整',
          short: '简写',
          upper: '大写',
          upperShort: '大写简写',
          number: '01 – 12',
        })}
      {type === 'year' && selectField('format', '年份格式', { full: '四位年份', twoDigit: '两位年份' })}
      {type !== 'grid' && text && toggle('fitText', '文字自动适应宽度')}
      {type === 'collage' && (
        <>
          {number('size', '字号', pt, 1, 2000, 'pt')}
          {selectField('align', '水平对齐', { left: '左对齐', center: '居中', right: '右对齐' })}
        </>
      )}
      {['text', 'collage'].includes(type) && !multi && (
        <button className="btn" onClick={() => editText(i)}>
          修改文字
        </button>
      )}
      {grid && i.showWeek && !i.free && (
        <details className="grid-section">
          <summary>星期标题</summary>
          <div className="stack">
            {selectField('lang', '星期语言', languages)}
            {number('headerRatio', '标题高度占比', 0.01, 0, 40, '%', 1)}
            {toggle('weekFilled', '星期标题色块')}
            {i.weekFilled && color('weekFill', '标题背景色')}
            {selectField('weekFormat', '格式', { narrow: '单字', short: '简写', long: '全称' })}
            {selectField('weekFont', '字体', options(fonts))}
            {number('weekSize', '字号', pt, 1, 500, 'pt')}
            {number('weekOffset', '上下偏移')}
            {color('weekColor', '星期颜色')}
          </div>
        </details>
      )}
      <TextSection grid={grid}>
        {text && (
          <>
            {!grid && <h4>文字样式</h4>}
            {selectField('font', '字体', options(fonts))}
            {number('size', '字号', pt, 1, 2000, 'pt')}
            <div className="row">
              {toggle('bold', '加粗')}
              {!grid && toggle('italic', '斜体')}
            </div>
            {selectField('align', '水平对齐', { left: '左对齐', center: '居中', right: '右对齐' })}
            {grid
              ? selectField('position', '垂直对齐', { top: '顶部', center: '居中', bottom: '底部' })
              : number('spacing', '字距')}
          </>
        )}
        {selected.every((o) => !['image', 'sticker', 'collage'].includes(o.type)) && color('color', '颜色')}
        {grid && (
          <>
            {selectField('weekendMode', '周末强调', {
              sun: '仅星期日',
              both: '周六、周日',
              off: '不强调',
            })}
            {i.weekendMode !== 'off' && color('weekend', '周末颜色')}
          </>
        )}
      </TextSection>
      {grid && (
        <details className="grid-advanced">
          <summary>更多日期装饰</summary>
          {toggle('graphPaper', '印刷细网格')}
          {i.graphPaper && color('graphColor', '细网格颜色')}
          {toggle('weekendBadge', '周末星形与圆形')}
          {i.weekendBadge && color('badgeColor', '周末装饰颜色')}
          {toggle('digitPad', '日期补零')}
          {toggle('digitOutline', '日期描边')}
          {i.digitOutline && color('outlineColor', '描边颜色')}
        </details>
      )}
    </div>
  )
}
export default function Inspector({ ctx }) {
  const { p, page, selected, sel, select, choose, patchPage, patch, duplicate, remove, group } = ctx
  const [collapsed, setCollapsed] = useState(false)
  const [insertion, setInsertion] = useState(null)
  const [height, resize] = useState(36),
    box = useRef(),
    layerList = useRef(),
    layerDrag = useRef(null),
    ghost = useRef()
  function endLayerDrag() {
    if (layerDrag.current?.frame) cancelAnimationFrame(layerDrag.current.frame)
    if (ghost.current) ghost.current.hidden = true
    layerDrag.current = null
    setInsertion(null)
  }
  useEffect(() => {
    function cancel(e) {
      if (e.key !== 'Escape' || !layerDrag.current) return
      e.stopPropagation()
      endLayerDrag()
    }
    window.addEventListener('keydown', cancel, true)
    window.addEventListener('blur', endLayerDrag)
    return () => {
      window.removeEventListener('keydown', cancel, true)
      window.removeEventListener('blur', endLayerDrag)
      if (layerDrag.current?.frame) cancelAnimationFrame(layerDrag.current.frame)
    }
  }, [])
  function insideList(e) {
    const rect = layerList.current.getBoundingClientRect()
    return (
      e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
    )
  }
  function trackLayer(e) {
    const drag = layerDrag.current
    if (!drag || drag.pointer !== e.pointerId) return
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
      drag.active = true
      layerList.current.setPointerCapture(e.pointerId)
      ghost.current.textContent = drag.name
      ghost.current.hidden = false
      drag.frame = requestAnimationFrame(moveLayer)
    }
    drag.y = insideList(e) ? e.clientY : null
    ghost.current.style.left =
      Math.min(e.clientX + 12, window.innerWidth - ghost.current.offsetWidth - 8) + 'px'
    ghost.current.style.top = e.clientY + 12 + 'px'
    setInsertion(drag.y == null ? null : insertionAt(drag.y))
  }
  function insertionAt(clientY) {
    const rows = [...layerList.current.querySelectorAll('[data-layer-id]')]
    let lo = 0,
      hi = rows.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      const rect = rows[mid].getBoundingClientRect()
      if (clientY < rect.top + rect.height / 2) hi = mid
      else lo = mid + 1
    }
    return rows[lo]?.dataset.layerId ?? '__bottom__'
  }
  function moveLayer() {
    const drag = layerDrag.current
    if (!drag || !layerList.current) return
    const list = layerList.current,
      bounds = list.getBoundingClientRect(),
      margin = Math.min(48, bounds.height / 3)
    const speed =
      drag.y < bounds.top + margin
        ? -Math.min(16, (bounds.top + margin - drag.y) * 0.4)
        : drag.y > bounds.bottom - margin
          ? Math.min(16, (drag.y - bounds.bottom + margin) * 0.4)
          : 0
    if (
      speed &&
      drag.y != null &&
      (speed > 0 ? list.scrollTop + list.clientHeight < list.scrollHeight : list.scrollTop > 0)
    ) {
      list.scrollTop += speed
      setInsertion(insertionAt(drag.y))
    }
    drag.frame = requestAnimationFrame(moveLayer)
  }
  function dropLayer(clientY) {
    const id = layerDrag.current?.id
    if (!id) return endLayerDrag()
    const insertion = insertionAt(clientY)
    const display = [...page.items].reverse(),
      from = display.findIndex((item) => item.id === id)
    if (from < 0 || insertion === id) return endLayerDrag()
    const [item] = display.splice(from, 1)
    const to = insertion === '__bottom__' ? display.length : display.findIndex((v) => v.id === insertion)
    if (to >= 0 && to !== from) {
      display.splice(to, 0, item)
      patchPage({ items: display.reverse() })
    }
    endLayerDrag()
  }
  return (
    <aside className={collapsed ? 'inspector collapsed' : 'inspector'} ref={box} aria-label="属性和图层">
      <div className="inshead">
        <h3>
          {selected.length > 1
            ? '已选 ' + selected.length + ' 项'
            : selected.length
              ? kind[selected[0].type] + '属性'
              : '页面设置'}
        </h3>
        <div className="row">
          {selected.length > 0 && !collapsed && (
            <>
              {selected.length > 1 && (
                <Icon title="组合" onClick={() => group()}>
                  <Group size={16} />
                </Icon>
              )}
              {selected.some((i) => i.group) && (
                <Icon title="取消组合" onClick={() => group(true)}>
                  <Ungroup size={16} />
                </Icon>
              )}
              <Icon title="复制组件" onClick={() => duplicate()}>
                <Copy size={16} />
              </Icon>
              <Icon title="删除组件" onClick={remove}>
                <Trash2 size={16} />
              </Icon>
            </>
          )}
          <Icon
            title={collapsed ? '展开属性和图层' : '收起属性和图层'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
          </Icon>
        </div>
      </div>
      <div className="scroll properties" key={p.m + sel.join()}>
        <Properties ctx={ctx} />
      </div>
      <div
        className="split"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            const r = box.current.getBoundingClientRect()
            resize(Math.min(68, Math.max(19, ((r.bottom - e.clientY) / r.height) * 100)))
          }
        }}
      />
      <section style={{ height: height + '%' }} className="layers">
        <div className="inshead">
          <h3>图层 · {page.items.length}</h3>
          <small>双击重命名</small>
        </div>
        <div ref={ghost} hidden className="layer-ghost" aria-hidden="true" />
        <div
          className="scroll layer-scroll"
          ref={layerList}
          onPointerMove={trackLayer}
          onPointerUp={(e) => {
            if (layerDrag.current?.active && insideList(e)) dropLayer(e.clientY)
            else endLayerDrag()
          }}
          onPointerCancel={endLayerDrag}
          onLostPointerCapture={(e) => {
            if (!layerList.current?.hasPointerCapture(e.pointerId)) endLayerDrag()
          }}
        >
          {[...page.items].reverse().map((i) => {
            const btn = (k, v) => patch({ [k]: v }, null, [i.id], true)
            return (
              <div
                onPointerDown={(e) => {
                  if (e.button !== 0 || e.target.closest('button')) return
                  layerDrag.current = {
                    id: i.id,
                    name: i.name,
                    x: e.clientX,
                    y: e.clientY,
                    pointer: e.pointerId,
                  }
                  e.target.setPointerCapture(e.pointerId)
                }}
                key={i.id}
                data-layer-id={i.id}
                className={
                  'layer ' +
                  (sel.includes(i.id) ? 'on ' : '') +
                  (insertion === i.id ? 'insert-before' : '') +
                  (layerDrag.current?.id === i.id ? ' dragging' : '')
                }
                onClick={(e) => choose(i, e.shiftKey || e.ctrlKey)}
              >
                <GripVertical size={14} />
                {i.group && <Group size={14} />}
                <span
                  onDoubleClick={() => {
                    const n = prompt('图层名称', i.name)
                    if (n) btn('name', n)
                  }}
                >
                  {i.name}
                </span>
                <Icon
                  title={i.hidden ? '显示' : '隐藏'}
                  onClick={(e) => {
                    e.stopPropagation()
                    btn('hidden', !i.hidden)
                  }}
                >
                  {i.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                </Icon>
                <Icon
                  title={i.locked ? '解锁' : '锁定'}
                  onClick={(e) => {
                    e.stopPropagation()
                    btn('locked', !i.locked)
                  }}
                >
                  {i.locked ? <LockKeyhole size={15} /> : <LockKeyholeOpen size={15} />}
                </Icon>
              </div>
            )
          })}
          {insertion === '__bottom__' && <div className="layer-insert-bottom" />}
          {!page.items.length && <p>添加组件后会显示在这里</p>}
        </div>
      </section>
    </aside>
  )
}
