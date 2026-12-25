import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  Undo2,
  Redo2,
  CopyPlus,
  Layers,
  Trash2,
  Check,
  Save,
  LockKeyholeOpen,
  Plus,
  CheckCircle2,
  CalendarDays,
  ClipboardCopy,
} from 'lucide-react'
import { Icon, Modal, Num, Toggle, Select, readImage } from './ui'
import { months, make, uid, empty, kind, freshItems, warnings, layout, resize } from './model'
import { Paper } from './Art'
import { CollageInput } from './Collage.jsx'
import { isDesignSource } from './design-pack.js'
import Stage from './Stage'
import Library from './Library'
import Inspector from './Inspector'
import Repeat from './Repeat'
import Cutout from './cutout/Cutout'
import { cutoutSession, photoProps, replaceCutout, saveCutout } from './cutout/project'
export default function Editor({
  p,
  change,
  notify,
  nav,
  undo,
  history,
  templates,
  saveTemplates,
  dialog,
  screenScale,
}) {
  const page = p.pages[p.m]
  const [session, setSession] = useState(null)
  function cutout(photo, target) {
    setSession(cutoutSession(p.assets, photo, target))
    open('cutout')
  }
  function finishCutout(result, saveOnly) {
    const { photo, target, edit } = session
    const { asset, assets } = saveCutout(p.assets, photo, result)
    if (saveOnly) change({ assets })
    else {
      const item = target ? replaceCutout(target, asset, edit?.crop) : assetItem(asset)
      const items = target
        ? page.items.map(i => i.id === target.id ? item : i)
        : [...page.items, item]
      change({ assets, pages: p.pages.map((v,m) => m === p.m ? { ...v, items, done: false } : v) })
      select([item.id])
    }
    close()
    notify(saveOnly ? '已保存到「我的素材」' : '抠图已应用，原图和抠图均可在素材中找到')
  }
  const [sel, select] = useState([]),
    [modal, open] = useState(''),
    [fitKey, fit] = useState(0),
    [editId, editing] = useState(null),
    [day, setDay] = useState(1)
  const file = useRef(),
    target = useRef(),
    clip = useRef([]),
    clipToken = useRef(''),
    pastePoint = useRef(null)
  const selected = page.items.filter((i) => sel.includes(i.id)),
    edit = page.items.find((i) => i.id === editId)
  function patchPage(part, key) {
    change({ pages: p.pages.map((v, m) => (p.m === m ? { ...v, done: false, ...part } : v)) }, key)
  }
  function patch(part, key, ids = sel, force = false) {
    patchPage(
      {
        items: page.items.map((o) =>
          ids.includes(o.id) && (force || !o.locked)
            ? { ...o, ...(typeof part === 'function' ? part(o) : part) }
            : o,
        ),
      },
      key,
    )
  }
  function choose(i, multi = false) {
    const ids = i.group ? page.items.filter((o) => o.group === i.group).map((o) => o.id) : [i.id]
    const next = multi
      ? sel.includes(i.id)
        ? sel.filter((id) => !ids.includes(id))
        : [...new Set([...sel, ...ids])]
      : ids
    select(next)
    return next
  }
  function goMonth(m) {
    change({ m }, 'skip')
    select([])
    if (!screenScale) fit((k) => k + 1)
  }
  function add(type, props = {}, xy, openTextEditor = true) {
    const item = make(type, p, props)
    if (xy) {
      item.x = xy[0] - item.w / 2
      item.y = xy[1] - item.h / 2
    }
    patchPage({ items: [...page.items, item] })
    select([item.id])
    if (['text', 'collage'].includes(type) && openTextEditor) editText(item)
  }
  function slotAt(xy) {
    if (!xy) return null
    return [...page.items]
      .reverse()
      .find(
        (i) =>
          i.type === 'image' &&
          !i.src &&
          !i.hidden &&
          xy[0] >= i.x &&
          xy[0] <= i.x + i.w &&
          xy[1] >= i.y &&
          xy[1] <= i.y + i.h,
      )
  }
  function assetItem(a, xy, k = 0) {
    const w = Math.min(p.w * 0.7, (p.h * 0.72 * a.natural) / a.nh),
      h = (w * a.nh) / a.natural
    const [x, y] = xy || [p.w / 2, p.h / 2]
    return make('image', p, { ...photoProps(a), w, h, x: x - w / 2 + k * 3, y: y - h / 2 + k * 3 })
  }
  async function upload(files, xy, replaceId) {
    try {
      const assets = await Promise.all(Array.from(files).map(readImage))
      if (!assets.length) return
      if (assets.length === 1 && xy) replaceId = slotAt(xy)?.id
      const added = xy && !replaceId ? assets.map((a, k) => assetItem(a, xy, k)) : []
      let items = replaceId
        ? page.items.map((i) => (i.id === replaceId ? { ...i, ...assets[0] } : i))
        : [...page.items, ...added]
      change({
        assets: [...assets, ...p.assets],
        pages: p.pages.map((v, m) => (m === p.m ? { ...v, items, done: false } : v)),
      })
      if (added.length) select(added.map((i) => i.id))
    } catch (e) {
      notify('图片读取失败，请使用 PNG、JPG、WebP 等格式')
    }
  }
  function replace(i) {
    target.current = i.id
    file.current.click()
  }
  function drop(data, xy, openTextEditor = true) {
    if (data.asset !== undefined) {
      const slot = slotAt(xy)
      if (slot) {
        patch(photoProps(p.assets[data.asset]), null, [slot.id], true)
        select([slot.id])
        return
      }
      const item = assetItem(p.assets[data.asset], xy)
      patchPage({ items: [...page.items, item] })
      select([item.id])
    } else add(data.type, data.props, xy, openTextEditor)
  }
  function duplicate(items = selected) {
    const added = freshItems(items).map((i) => ({ ...i, x: i.x + 4, y: i.y + 4, locked: false }))
    if (!added.length) return
    patchPage({ items: [...page.items, ...added] })
    select(added.map((i) => i.id))
  }
  function remove() {
    patchPage({ items: page.items.filter((i) => !sel.includes(i.id) || i.locked) })
    select([])
  }
  function group(split = false) {
    patch({ group: split ? null : uid() })
  }
  function editText(i) {
    editing(i.id)
    open('text')
  }
  function editDay(i, d) {
    editing(i.id)
    setDay(d)
    open('day')
  }
  function close() {
    setSession(null)
    open('')
  }
  function back(redo) {
    select([])
    undo(redo)
  }
  function savePersonal(name) {
    const items = page.items.map((i) => {
      const { src, natural, nh, days, ...rest } = i
      return {
        ...rest,
        ...(isDesignSource(src) ? { src, natural, nh } : {}),
        name: src && !isDesignSource(src) ? '照片占位' : i.name,
        locked: false,
        days: i.type === 'grid' ? {} : undefined,
      }
    })
    saveTemplates([
      { id: uid(), name, w: p.w, h: p.h, page: { bg: page.bg, items, events: {} } },
      ...templates,
    ])
    notify('已保存至个人模板')
    close()
  }
  useEffect(() => {
    function key(e) {
      if (dialog || modal || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      const cmd = e.metaKey || e.ctrlKey,
        k = e.key.toLowerCase()
      if (cmd) {
        if (k === 'z' || k === 'y') back(e.shiftKey || k === 'y')
        else if (k === 'a') select(page.items.filter((i) => !i.hidden).map((i) => i.id))
        else if (k === 'c' || k === 'x' || k === 'v') return
        else if (k === 'd') duplicate()
        else if (k === 'g') group(e.shiftKey)
        else return
      } else if (k === 'delete' || k === 'backspace') {
        if (sel.length) remove()
      } else if (k === 'escape') select([])
      else if (k === '0') fit((k) => k + 1)
      else if (k.startsWith('arrow') && sel.length) {
        const n = e.shiftKey ? 5 : 0.5
        patch(
          (i) => ({
            x: i.x + (k === 'arrowleft' ? -n : k === 'arrowright' ? n : 0),
            y: i.y + (k === 'arrowup' ? -n : k === 'arrowdown' ? n : 0),
          }),
          'nudge',
        )
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    function copy(e) {
      if (dialog || modal || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable || !selected.length) return
      clip.current = selected
      clipToken.current = uid()
      e.clipboardData.setData('text/plain', 'DayMark 图层')
      e.clipboardData.setData('application/x-daymark-token', clipToken.current)
      e.preventDefault()
      if (e.type === 'cut') remove()
    }
    function paste(e) {
      if (dialog || modal || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return
      const images = [...(e.clipboardData?.items || [])].filter(item => item.kind === 'file' && item.type.startsWith('image/')).map(item => item.getAsFile()).filter(Boolean)
      if (images.length) { e.preventDefault(); upload(images, pastePoint.current || [p.w / 2, p.h / 2]) }
      else if (clip.current.length && e.clipboardData?.getData('application/x-daymark-token') === clipToken.current) { e.preventDefault(); duplicate(clip.current) }
    }
    window.addEventListener('copy', copy)
    window.addEventListener('cut', copy)
    window.addEventListener('paste', paste)
    return () => { window.removeEventListener('copy',copy); window.removeEventListener('cut',copy); window.removeEventListener('paste',paste) }
  })
  const ctx = {
    cutout,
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
    replace,
    editDay,
    editText,
    fitKey,
    notify,
    drop,
    change,
    duplicate,
    remove,
    group,
    templates,
    saveTemplates,
    open,
    close,
    modal,
  }
  return (
    <main className="editor">
      <div className="editbar">
        <input
          className="projectName"
          aria-label="项目名称"
          value={p.name}
          placeholder="未命名日历"
          onChange={(e) => change({ name: e.target.value }, 'name')}
        />
        <Num
          min={1000}
          max={9999}
          step={1}
          value={p.year}
          set={(n) => change({ year: Math.round(n) })}
          suffix="年"
        />
        <div className="row">
          <Icon title="撤销 Ctrl+Z" disabled={!history.back.length} onClick={() => back(false)}>
            <Undo2 />
          </Icon>
          <Icon title="重做 Ctrl+Y" disabled={!history.forward.length} onClick={() => back(true)}>
            <Redo2 />
          </Icon>
        </div>
        <span className="spacer" />
        {page.items.some((i) => i.locked) && (
          <button
            className="btn"
            onClick={() =>
              patch(
                { locked: false },
                null,
                page.items.map((i) => i.id),
                true,
              )
            }
          >
            <LockKeyholeOpen />
            全部解锁
          </button>
        )}
        <button className="btn" disabled={!page.items.length} onClick={() => open('save')}>
          <Save />
          存为模板
        </button>
        <button className="btn" disabled={!page.items.length} onClick={() => open('repeat')}>
          <CopyPlus />
          套用到其他月份
        </button>
        <button className="primary" onClick={() => nav(2)}>
          导出文件
          <ArrowRight />
        </button>
      </div>
      <div className="workspace">
        <Library ctx={ctx} />
        <Stage ctx={ctx} screenScale={screenScale} />
        <Inspector ctx={ctx} />
      </div>
      <div className="timeline">
        {months.map((m) => {
          const v = p.pages[m],
            warn = warnings(v, p),
            status = !v.items.length ? '空白' : warn.length ? '待检查' : v.done ? '已完成' : '已编辑'
          return (
            <button
              key={m}
              title={status + ' ' + (v.items.length ? warn.join(' · ') : '')}
              onClick={() => goMonth(m)}
              className={p.m === m ? 'selected' : ''}
            >
              <div className="thumb">
                <Paper p={p} page={v} m={m} />
              </div>
              <span>
                {m + 1} 月<i className={'state s' + status} />
              </span>
            </button>
          )
        })}
      </div>
      <input
        type="file"
        hidden
        ref={file}
        accept="image/*"
        onChange={(e) => {
          upload(e.target.files, null, target.current)
          e.target.value = ''
        }}
      />
      {modal === 'save' && (
        <Modal
          title="保存个人模板"
          close={close}
          footer={
            <button form="save-template" className="primary">
              保存模板
            </button>
          }
        >
          <form
            id="save-template"
            onSubmit={(e) => {
              e.preventDefault()
              savePersonal(e.target.titleText.value)
            }}
          >
            <input
              name="titleText"
              className="input"
              required
              autoFocus
              defaultValue={p.name + ' · ' + (p.m + 1) + ' 月'}
            />
            <p>保存布局、样式与文字。照片会变成待替换的占位框，事件和日期特例不会保留。</p>
          </form>
        </Modal>
      )}
      {modal === 'text' && edit && (
        <Modal
          title={edit.type === 'collage' ? '编辑拼贴字母' : '编辑文字'}
          close={close}
          footer={
            <button className="primary" onClick={close}>
              完成
            </button>
          }
        >
          {edit.type === 'collage' ? <CollageInput key={edit.id} item={edit}
            update={values => patch(values, edit.id, [edit.id])} autoFocus onFocus={e => e.target.select()}
            onKeyDown={e => { if (e.ctrlKey && e.key === 'Enter') close() }}/> : <textarea
            rows="5"
            autoFocus
            onFocus={(e) => e.target.select()}
            value={edit.text}
            onChange={(e) => patch({ text: e.target.value }, edit.id, [edit.id])}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === 'Enter') close()
            }}
          />}
        </Modal>
      )}
      {modal === 'day' && edit && <Day {...{ ctx, day, setDay, edit }} />}
      {modal === 'repeat' && <Repeat ctx={ctx} />}
      {modal === 'cutout' && session && <Cutout session={session} close={close} finish={finishCutout} />}
    </main>
  )
}
import { fonts } from './model'
function Day({ ctx, day, setDay, edit }) {
  const { page, p, patchPage, patch, close } = ctx
  const st = edit.days[day] || {},
    event = page.events[day]
  const setStyle = (part) =>
    patch({ days: { ...edit.days, [day]: part ? { ...st, ...part } : undefined } }, 'day' + day, [
      edit.id,
    ])
  function setEvent(a) {
    patchPage(
      {
        events: {
          ...page.events,
          [day]: a
            ? { style: 'dot', type: '纪念日', text: '', color: '#f66a43', ...event, ...a }
            : undefined,
        },
      },
      'event' + day,
    )
  }
  return (
    <Modal
      title={p.year + ' 年 ' + (p.m + 1) + ' 月 · 日期设置'}
      close={close}
      footer={
        <button className="primary" onClick={close}>
          完成
        </button>
      }
    >
      <div className="daypicker">
        {Array.from({ length: layout(edit, p.year, p.m).count }, (_, k) => (
          <button key={k} className={day === k + 1 ? 'on' : ''} onClick={() => setDay(k + 1)}>
            {k + 1}
            {page.events[k + 1] ? '•' : ''}
          </button>
        ))}
      </div>
      <div className="stack">
        <div className="row">
          <h3>单日样式</h3>
          <span className="spacer" />
          <button onClick={() => setStyle(null)}>恢复统一样式</button>
        </div>
        <div className="row">
          <Select
            options={Object.fromEntries(fonts.map((t) => [t, t]))}
            value={st.font || edit.font}
            set={(font) => setStyle({ font })}
          />
          <Num
            min={1}
            value={((st.size || edit.size) * 72) / 25.4}
            suffix="pt"
            set={(n) => setStyle({ size: (n * 25.4) / 72 })}
          />
          <Toggle value={st.bold ?? edit.bold} set={(bold) => setStyle({ bold })}>
            加粗
          </Toggle>
        </div>
        <div className="row">
          字色
          <input
            type="color"
            value={st.color || edit.color}
            onChange={(e) => setStyle({ color: e.target.value })}
          />
        </div>
        <div className="row">格子底色
        <Select aria-label="单格背景" value={st.bg === 'none' ? 'transparent' : st.bg ? 'color' : 'inherit'}
          options={{inherit:'跟随统一设置',color:'自选颜色',transparent:'透明'}}
          set={value => setStyle({ bg: value === 'transparent' ? 'none' : value === 'color' ? (st.bg && st.bg !== 'none' ? st.bg : edit.fill) : undefined })}/>
        {st.bg && st.bg !== 'none' && (
          <input type="color" aria-label="单格底色" value={st.bg} onChange={e => setStyle({bg:e.target.value})}/>
        )}
        </div>
        <div className="row">
          <h3>固定日期事件</h3>
          <span className="spacer" />
          <button className="btn" onClick={() => setEvent(event ? null : {})}>
            {event ? '删除事件' : '添加事件'}
          </button>
        </div>
        {event && (
          <>
            <div className="row">
              <Select
                value={event.type}
                options={{ 纪念日: '纪念日', 节假日: '节假日', 备注: '备注' }}
                set={(type) => setEvent({ type })}
              />
              <Select
                value={event.style}
                options={{ dot: '小色点', label: '文字标签', fill: '特殊底色' }}
                set={(style) => setEvent({ style })}
              />
              <input
                type="color"
                value={event.color}
                onChange={(e) => setEvent({ color: e.target.value })}
              />
            </div>
            <input
              className="input"
              value={event.text}
              placeholder="事件名称或备注"
              onChange={(e) => setEvent({ text: e.target.value })}
            />
          </>
        )}
      </div>
    </Modal>
  )
}
