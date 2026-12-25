import React, { useState, useRef } from 'react'
import {
  Scissors,
  LayoutTemplate,
  Shapes,
  Image,
  Type,
  CalendarDays,
  CalendarRange,
  Upload,
  Search,
  Download,
  ChevronRight,
  PanelLeftClose,
  Plus,
  Trash2,
  FileUp,
  ChevronDown,
  ChevronLeft,
} from 'lucide-react'
import { Modal, Icon, Select, Num, saveBlob } from './ui'
import { kind, make, languages, shapes, templateNames, builtin, uid, resize, freshItems } from './model'
import { Paper, Glyph, Artwork } from './Art'
import { GridAddSettings } from './GridSettings'
import { CollageInput, tileSource } from './Collage.jsx'
import { validCollage } from './collage.js'
import { designAssets, isDesignSource } from './design-pack.js'
import { matches } from './Repeat'
import { StickerArt } from './stickers/drawing.jsx'
import { stickerArt, stickerGroups, stickerCount, findStickers } from './stickers/catalog.js'
import CutoutShelf from './cutout/CutoutShelf'
const tags = ['模板', '组件', '素材']
const assetFilters = {
  '': '全部素材',
  mine: '我的素材',
  design: '原创设计组件',
  original: '原创贴纸 · ' + stickerArt.size,
  ...Object.fromEntries(stickerGroups.map(({ category, items }) => [category, category + ' · ' + items.length])),
}
function checkTemplate(t) {
  if (
    !t ||
    typeof t.name !== 'string' ||
    !Number.isFinite(t.w) ||
    !Number.isFinite(t.h) ||
    t.w <= 0 ||
    t.h <= 0 ||
    !Array.isArray(t.page?.items)
  )
    throw Error()
  const validColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
  if (!validColor(t.page.bg) || t.w > 1000 || t.h > 1000 || t.page.items.length > 1000) throw Error()
  const items = t.page.items.map((i) => {
    if (
      !Object.hasOwn(kind, i.type) ||
      (i.src && !(i.type === 'image' && isDesignSource(i.src))) ||
      ![i.x, i.y, i.w, i.h].every(Number.isFinite) ||
      i.w <= 0 ||
      i.h <= 0
    )
      throw Error()
    const v = make(i.type, t)
    for (const key of [
      ...Object.keys(v),
      'hidden',
      'group',
      'locked',
      'bold',
      'italic',
      'spacing',
      'leading',
      'free',
    ]) {
      if (key === 'days' || key === 'id' || i[key] == null) continue
      const val = i[key]
      if (
        !['string', 'number', 'boolean'].includes(typeof val) ||
        (v[key] != null && typeof v[key] !== typeof val)
      )
        throw Error()
      if (typeof val === 'string' && /color|fill$|background$/i.test(key) && !validColor(val))
        throw Error()
      v[key] = val
    }
    if (!Object.hasOwn(languages, v.lang)) throw Error()
    if (i.type === 'collage' && !validCollage(i)) throw Error()
    if (
      i.type === 'grid' &&
      (!Number.isInteger(v.cols) ||
        v.cols < 1 ||
        v.cols > 31 ||
        !['short', 'long', 'narrow'].includes(v.weekFormat) ||
        ![4, 5, 6].includes(v.rows))
    )
      throw Error()
    if (isDesignSource(i.src)) {
      const asset = designAssets.find((a) => a.src === i.src)
      Object.assign(v, { src: asset.src, natural: asset.w * 4, nh: asset.h * 4 })
    }
    return v
  })
  return { id: uid(), w: t.w, h: t.h, name: t.name, page: { bg: t.page.bg, items, events: {} } }
}
export default function Library({ ctx }) {
  const {
    p,
    page,
    add,
    drop,
    patchPage,
    templates,
    saveTemplates,
    modal,
    open,
    close,
    select,
    notify,
    upload,
  } = ctx
  const [tab, setTab] = useState(0),
    [q, search] = useState(''),
    [cat, category] = useState('all'),
    [assetFilter, setAssetFilter] = useState(''),
    [preview, look] = useState(null),
    [setup, configure] = useState(null),
    [groups, expandGroups] = useState({ calendar: true, text: false, shapes: false })
  const file = useRef(),
    importer = useRef()
  const list = React.useMemo(
    () =>
      templateNames
        .map((name, i) => ({
          name,
          id: i,
          w: p.w,
          h: p.h,
          page: builtin(p, i),
          cat: i >= 6 ? 'design' : [0, 3].includes(i) ? 'photo' : 'basic',
        }))
        .concat(templates.map((t) => ({ ...t, page: resize(t.page, t, p), cat: 'personal' }))),
    [p.w, p.h, templates],
  )
  const names = (t) => [...new Set(t.page.items.map((i) => kind[i.type]))].join(' · ')
  function item(data, label, icon) {
    return (
      <button
        key={label}
        title={label}
        draggable={tab === 2}
        onDragStart={(e) => e.dataTransfer.setData('application/daymark', JSON.stringify(data))}
        onClick={() => {
          if (tab === 2) drop(data)
          else configureComponent(data.type, data.props)
        }}
      >
        {icon}
        <span>{label}</span>
      </button>
    )
  }
  function configureComponent(type, presetProps = {}) {
    const base = make(type, p, presetProps)
    if (type === 'grid') {
      Object.assign(base, {
        preset: 'full',
        free: false,
        cols: 7,
        showWeek: true,
      })
    }
    configure({ type, props: base })
  }
  function updateSetup(values) {
    configure((current) => {
      const props = { ...current.props, ...values }
      if (values.w != null) props.x = current.props.x + (current.props.w - values.w) / 2
      if (values.h != null) props.y = current.props.y + (current.props.h - values.h) / 2
      return { ...current, props }
    })
  }
  function addConfigured() {
    if (!setup) return
    const { type, props } = setup
    const { preset, ...saved } = props
    drop({ type, props: saved }, undefined, false)
    configure(null)
  }
  function componentSettings() {
    if (!setup) return null
    const { type, props } = setup
    const title = kind[type]
    const previewPage = { ...page, items: [props] }
    const fontPoints = (props.size * 72) / 25.4
    const colorInput = (label, value, key) => (
      <label className="setup-color">
        {label}
        <input type="color" value={value} onChange={(e) => updateSetup({ [key]: e.target.value })} />
      </label>
    )
    return (
      <div className="component-config">
        <div className="row component-config-head">
          <Icon title="返回组件列表" onClick={() => configure(null)}>
            <ChevronLeft size={18} />
          </Icon>
          <div>
            <h3>{title}</h3>
            <small>设置完成后添加到画布</small>
          </div>
        </div>
        <div className="component-config-scroll scroll">
          <div className="mini component-live-preview">
            {type === 'grid' ?
              <svg role="img" aria-label="日期网格预览" width="100%" height="100%"
                style={{background:page.bg}} viewBox={[props.x, props.y, props.w, props.h].join(' ')}>
                <Artwork page={previewPage} year={p.year} m={p.m}/>
              </svg> : <Paper p={p} page={previewPage} />}
          </div>
          {type === 'grid' && (
            <>
              <h4>日历布局</h4>
              <div className="grid-presets">
                {[
                  ['full', '完整月历', '显示星期'],
                  ['hidden-week', '隐藏星期标题', '保留真实日期位置'],
                  ['numbers', '纯数字网格', '从 1 号连续排列'],
                ].map(([value, label, hint]) => (
                  <button
                    key={value}
                    title={hint}
                    aria-pressed={props.preset === value}
                    className={props.preset === value ? 'chosen' : ''}
                    onClick={() => {
                      const config =
                        value === 'full'
                          ? { preset: value, free: false, showWeek: true, cols: 7 }
                          : value === 'hidden-week'
                            ? { preset: value, free: false, showWeek: false, cols: 7 }
                            : { preset: value, free: true, showWeek: false, cols: 7 }
                      updateSetup(config)
                    }}
                  >
                    <b>{label.slice(0,2)}<wbr/>{label.slice(2)}</b>
                  </button>
                ))}
              </div>
              {!props.free && (
                <div className="setup-control">
                  <label>每周起始日</label>
                  <Select
                    value={String(props.start)}
                    options={{
                      0: '星期日',
                      1: '星期一',
                      2: '星期二',
                      3: '星期三',
                      4: '星期四',
                      5: '星期五',
                      6: '星期六',
                    }}
                    set={(v) => updateSetup({ start: +v })}
                  />
                </div>
              )}
              <GridAddSettings grid={props} project={p} update={updateSetup}/>
            </>
          )}
          {type === 'month' && (
            <>
              <h4>月份显示</h4>
              <div className="setup-control">
                <label>显示语言</label>
                <Select value={props.lang} options={languages} set={(lang) => updateSetup({ lang })} />
              </div>
              <div className="setup-control">
                <label>月份格式</label>
                <Select
                  value={props.format}
                  options={
                    props.lang.startsWith('en')
                      ? { long: '完整月份', short: '月份简写', upper: '英文大写', number: '数字月份' }
                      : { long: '完整月份', short: '月份简写', number: '数字月份' }
                  }
                  set={(format) => updateSetup({ format })}
                />
              </div>
            </>
          )}
          {type === 'year' && (
            <div className="setup-control">
              <label>年份格式</label>
              <Select
                value={props.format}
                options={{ full: '四位年份', twoDigit: '两位年份' }}
                set={(format) => updateSetup({ format })}
              />
              <small>跟随编辑器顶部的年份设置</small>
            </div>
          )}
          {(type === 'text' || type === 'collage') && (
            <>
              <label className="setup-field">文字内容</label>
              {type === 'collage' ? <CollageInput item={props} update={updateSetup}
                autoFocus onFocus={e => e.target.select()}/> : <textarea
                rows="3"
                value={props.text}
                onChange={(e) => updateSetup({ text: e.target.value })}
              />}
              <div className="setup-control">
                <label>字号</label>
                <Num
                  min={1}
                  max={1000}
                  value={fontPoints}
                  suffix="pt"
                  set={(value) => updateSetup({ size: (value * 25.4) / 72 })}
                />
              </div>
              {type === 'text' && colorInput('文字颜色', props.color, 'color')}
            </>
          )}
          {type === 'shape' && (
            <>
              <div className="setup-control">
                <label>形状</label>
                <Select value={props.shape} options={shapes} set={(shape) => updateSetup({ shape })} />
              </div>
              <div className="setup-control">
                <label>大小</label>
                <Num
                  min={5}
                  max={Math.min(p.w, p.h)}
                  value={props.w}
                  suffix="mm"
                  set={(value) => updateSetup({ w: value, h: value })}
                />
              </div>
              {colorInput('填充颜色', props.color, 'color')}
            </>
          )}
        </div>
        <div className="component-config-actions">
          <button className="btn" onClick={() => configure(null)}>
            返回组件列表
          </button>
          <button className="primary" onClick={addConfigured}>
            <Plus size={16} />
            添加到画布
          </button>
        </div>
      </div>
    )
  }
  function designTiles(query) {
    return designAssets
      .filter((a) => a.name.includes(query) || '原创设计组件'.includes(query))
      .map((a) => {
        const w = Math.min(p.w * 0.24, (p.h * 0.24 * a.w) / a.h)
        return item(
          {
            type: 'image',
            props: {
              src: a.src,
              name: a.name,
              natural: a.w * 4,
              nh: a.h * 4,
              w,
              h: (w * a.h) / a.w,
              fit: 'xMidYMid meet',
            },
          },
          a.name,
          <img draggable={false} src={a.data} alt="" />,
        )
      })
  }
  function assetShelf() {
    const query = q.trim()
    const overview = !assetFilter && !query
    const mine = !assetFilter || assetFilter === 'mine'
    const showFuji = mine && ('山与湖'.includes(query) || '我的素材'.includes(query))
    const photos = (mine ? p.assets : []).map((a, k) =>
      (a.name.includes(query) || '我的素材'.includes(query)) &&
        <div className="cut-asset" key={k}>
          {item({ asset: k }, a.name + ' ' + (k + 1), <img draggable={false} src={a.src} />)}
          <Icon title={'抠图 · ' + a.name} onClick={() => ctx.cutout(a)}><Scissors size={14} /></Icon>
        </div>
    ).filter(Boolean)
    const designs = !assetFilter || assetFilter === 'design' ? designTiles(query) : []
    const results = findStickers(assetFilter, query)
    return (
      <>
        <Select aria-label="素材分类" value={assetFilter} options={assetFilters}
          set={(value) => { setAssetFilter(value); search('') }} />
        <div className="scroll stack" key={assetFilter + ':' + query}>
          {(showFuji || photos.length > 0) && <>
            <h3>我的素材</h3>
            <div className="assets">
              {photos}
              {showFuji && item(
                { type: 'image', props: { src: './fuji.png', natural: 1536, nh: 1024,
                  w: p.w * 0.7, h: (p.w * 0.7) / 1.5 } },
                '山与湖', <img draggable={false} src={window.fujiArt || './fuji.png'} />,
              )}
            </div>
          </>}
          {overview && <h3 className="sticker-heading">贴纸 · {stickerCount}</h3>}
          {results.map(({ category, items }) => (
            <section className="sticker-group" key={category}>
              {overview ? (
                <button className="sticker-more" onClick={() => setAssetFilter(category)}
                  aria-label={'查看全部' + category}>
                  {category}<small>{items.length}</small><ChevronRight size={14} />
                </button>
              ) : assetFilter !== category && <h3>{category} · {items.length}</h3>}
              <div className="stickers">
                {(overview ? items.slice(0, 4) : items).map(({ name, text, artId }) =>
                  item(
                    { type: 'sticker', props: { text, artId: artId || '', name: '贴纸 ' + name } },
                    name,
                    artId ? <StickerArt art={stickerArt.get(artId)} /> : text,
                  ),
                )}
              </div>
            </section>
          ))}
          {designs.length > 0 && <>
            <h3>原创设计组件 · {designs.length}</h3>
            <div className="assets design-assets">{designs}</div>
          </>}
          {!showFuji && !photos.length && !designs.length && !results.length &&
            <small>没有匹配的素材</small>}
        </div>
      </>
    )
  }
  function apply(keep) {
    const t = preview.page
    let items = freshItems(t.items).map((i) => ({ ...i, locked: true }))
    if (keep) {
      const paired = matches(items, page.items)
      const taken = paired.filter(Boolean).map((i) => i.id)
      items = items
        .map((i, k) => {
          const v = paired[k]
          if (!v) return i
          return { ...v, x: i.x, y: i.y, w: i.w, h: i.h, rotation: i.rotation, locked: true }
        })
        .concat(page.items.filter((i) => !taken.includes(i.id)))
    }
    patchPage({ items, bg: t.bg })
    select([])
    close()
    notify('已应用模板，点击「全部解锁」可自由排版')
  }
  async function load(e) {
    try {
      const t = checkTemplate(JSON.parse(await e.target.files[0].text()))
      saveTemplates([t, ...templates])
      category('personal')
      search('')
      notify('已导入模板')
    } catch {
      notify('请选择 DayMark 导出的模板文件')
    }
    e.target.value = ''
  }
  return (
    <aside className={'library ' + (tab < 0 ? 'closed' : '')}>
      <div className="rail">
        {[LayoutTemplate, Shapes, Image].map((I, k) => (
          <button
            key={k}
            className={tab === k ? 'on' : ''}
            onClick={() => {
              setTab(tab === k ? -1 : k)
              setAssetFilter('')
              search('')
            }}
          >
            <I />
            {tags[k]}
          </button>
        ))}
        <button className={tab === 'cutout' ? 'on' : ''} onClick={() => {
          setTab(tab === 'cutout' ? -1 : 'cutout')
          search('')
        }}>
          <Scissors />抠图
        </button>
      </div>
      {tab === 'cutout' && <CutoutShelf ctx={ctx} collapse={() => setTab(-1)} />}
      {tab >= 0 && (
        <div className="shelf">
          <div className="row">
            <h2>{tags[tab]}</h2>
            <span className="spacer" />
            <Icon title="收起面板" onClick={() => setTab(-1)}>
              <PanelLeftClose />
            </Icon>
          </div>
          {tab !== 1 && (
            <label className="search">
              <Search size={15} />
              <input
                placeholder={tab ? '搜索素材或分类' : '搜索模板'}
                value={q}
                type="search"
                onChange={(e) => {
                  if (tab === 2) setAssetFilter('')
                  search(e.target.value)
                }}
              />
            </label>
          )}
          {tab === 0 && (
            <>
              <div className="row">
                <Select
                  value={cat}
                  set={category}
                  options={{
                    all: '全部模板',
                    photo: '照片模板',
                    basic: '简约排版',
                    design: '原创海报',
                    personal: '个人模板',
                  }}
                />
                <button onClick={() => importer.current.click()} title="导入个人模板">
                  <FileUp size={16} />
                  导入
                </button>
              </div>
              <input ref={importer} hidden type="file" accept=".json" onChange={load} />
              <div className="scroll">
                {list
                  .filter((t) => (cat === 'all' || cat === t.cat) && (t.name + names(t)).includes(q))
                  .map((t) => (
                    <article key={t.id} className="template">
                      <button
                        onClick={() => {
                          look(t)
                          open('template')
                        }}
                      >
                        <div className="mini">
                          <Paper p={p} page={t.page} />
                        </div>
                        <div className="row">
                          <b>{t.name}</b>
                          <small>
                            {t.w > t.h ? '横向' : '竖向'} · {t.w}×{t.h}
                          </small>
                        </div>
                        <small>{names(t)}</small>
                      </button>
                      {t.cat === 'personal' && (
                        <div className="row">
                          <button
                            onClick={() =>
                              saveBlob(
                                new Blob([JSON.stringify(templates.find((v) => v.id === t.id))]),
                                t.name + '.json',
                              )
                            }
                          >
                            <Download size={14} />
                            导出模板
                          </button>
                          <Icon
                            title="删除模板"
                            onClick={() => {
                              if (confirm('删除个人模板？'))
                                saveTemplates(templates.filter((v) => v.id !== t.id))
                            }}
                          >
                            <Trash2 size={14} />
                          </Icon>
                        </div>
                      )}
                    </article>
                  ))}
                <small className="empty">没有匹配的模板</small>
              </div>
            </>
          )}
          {tab === 1 &&
            (setup ? (
              componentSettings()
            ) : (
              <div className="scroll component-list">
                <section className="component-group">
                  <button
                    className="component-group-toggle"
                    aria-expanded={groups.calendar}
                    onClick={() => expandGroups((v) => ({ ...v, calendar: !v.calendar }))}
                  >
                    <CalendarRange size={18} />
                    <b>日历</b>
                    <ChevronDown className={groups.calendar ? 'expanded' : ''} size={16} />
                  </button>
                  {groups.calendar && (
                    <div className="tiles">
                      {[
                        ['month', CalendarRange],
                        ['year', CalendarDays],
                        ['grid', CalendarDays],
                      ].map(([type, I]) => item({ type }, kind[type], <I />))}
                    </div>
                  )}
                </section>
                <section className="component-group">
                  <button
                    className="component-group-toggle"
                    aria-expanded={groups.text}
                    onClick={() => expandGroups((v) => ({ ...v, text: !v.text }))}
                  >
                    <Type size={18} />
                    <b>文字</b>
                    <ChevronDown className={groups.text ? 'expanded' : ''} size={16} />
                  </button>
                  {groups.text && (
                    <div className="tiles">
                      {item({ type: 'text' }, '文字', <Type />)}
                      {item({ type: 'collage' }, kind.collage, <img className="collage-icon" src={tileSource('a', 1)} alt=""/>)}
                    </div>
                  )}
                </section>
                <section className="component-group">
                  <button
                    className="component-group-toggle"
                    aria-expanded={groups.shapes}
                    onClick={() => expandGroups((v) => ({ ...v, shapes: !v.shapes }))}
                  >
                    <Shapes size={18} />
                    <b>形状</b>
                    <ChevronDown className={groups.shapes ? 'expanded' : ''} size={16} />
                  </button>
                  {groups.shapes && (
                    <div className="tiles">
                      {Object.entries(shapes).map(([shape, label]) =>
                        item(
                          { type: 'shape', props: { shape, name: label } },
                          label,
                          <svg width="26" height="26">
                            <Glyph shape={shape} w={26} h={26} fill="#565851" />
                          </svg>,
                        ),
                      )}
                    </div>
                  )}
                </section>
                <p className="component-help">
                  选一个组件先设置内容和外观，再添加到卡片。照片与原创设计素材可在「素材」中找到。
                </p>
              </div>
            ))}
          {tab === 2 && (
            <>
              <button className="primary" onClick={() => file.current.click()}>
                <Upload size={16} />
                上传照片或贴纸
              </button>
              <input
                ref={file}
                type="file"
                hidden
                multiple
                accept="image/*"
                onChange={(e) => {
                  upload(e.target.files)
                  setAssetFilter('')
                  search('')
                  e.target.value = ''
                }}
              />
              {assetShelf()}
            </>
          )}
        </div>
      )}
      {modal === 'template' && preview && (
        <Modal
          title={preview.name}
          close={close}
          footer={
            <>
              <button className="btn" onClick={close}>
                取消
              </button>
              {page.items.length > 0 && (
                <button className="btn" onClick={() => apply(true)}>
                  保留已有组件
                </button>
              )}
              <button className="primary" onClick={() => apply(false)}>
                {page.items.length ? '替换整张卡片' : '应用到当前月份'}
              </button>
            </>
          }
        >
          <div className="mini big">
            <Paper p={p} page={preview.page} />
          </div>
          <p>{names(preview)}</p>
          {!!page.items.length && (
            <small>保留时会将同类组件移入模板位置，其余组件保留原位。替换会移除当前卡片上的组件。</small>
          )}
        </Modal>
      )}
    </aside>
  )
}
