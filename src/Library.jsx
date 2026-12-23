import React, { useState, useRef } from 'react'
import {
  LayoutTemplate,
  Shapes,
  Image,
  Type,
  CalendarDays,
  CalendarRange,
  Upload,
  Search,
  Download,
  Sticker,
  PanelLeftClose,
  Plus,
  Trash2,
  FileUp,
  Square,
  CaseUpper,
} from 'lucide-react'
import { Modal, Icon, Select, saveBlob } from './ui'
import { kind, make, languages, shapes, templateNames, builtin, uid, resize, freshItems } from './model'
import { Paper, Glyph } from './Art'
import { matches } from './Repeat'
const tags = ['模板', '组件', '素材']
const stickers = {
  自然花草: '🌷 🌻 🌸 🌹 🌵 🌿 🍁 🌱 🌼 🍀 🌲 🌺',
  天空天气: '☀️ 🌙 ⭐ 🌈 ☁️ ❄️ 🌊 🌍 🪐 ☔',
  动物伙伴: '🐈 🐕 🐇 🐼 🦋 🐳 🕊️ 🦊 🐢 🐦',
  节日旅行: '🎂 🎉 ❤️ 🎈 🎁 🍰 ✈️ 🎄 📷 🎵 🏕️ 🎃',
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
      i.src ||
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
      if (/color|fill$/i.test(key) && !validColor(val)) throw Error()
      v[key] = val
    }
    if (!Object.hasOwn(languages, v.lang)) throw Error()
    if (
      i.type === 'grid' &&
      (!Number.isInteger(v.cols) ||
        v.cols < 1 ||
        v.cols > 31 ||
        !['short', 'long', 'narrow'].includes(v.weekFormat) ||
        ![5, 6].includes(v.rows))
    )
      throw Error()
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
    [preview, look] = useState(null)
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
          cat: [0, 3].includes(i) ? 'photo' : 'basic',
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
        draggable
        onDragStart={(e) => e.dataTransfer.setData('application/daymark', JSON.stringify(data))}
        onClick={() => drop(data)}
      >
        {icon}
        <span>{label}</span>
      </button>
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
              search('')
            }}
          >
            <I />
            {tags[k]}
          </button>
        ))}
      </div>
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
                placeholder={tab ? '搜索素材分类' : '搜索模板'}
                value={q}
                onChange={(e) => search(e.target.value)}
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
          {tab === 1 && (
            <div className="scroll stack">
              <h3>日历与文字</h3>
              <div className="tiles">
                {[
                  ['month', CalendarRange],
                  ['year', CalendarDays],
                  ['grid', CalendarDays],
                  ['text', Type],
                ].map(([type, I]) => item({ type }, kind[type], <I />))}
              </div>
              <h3>几何图形</h3>
              <div className="tiles">
                {Object.entries(shapes).map(([shape, t]) =>
                  item(
                    { type: 'shape', props: { shape, name: t } },
                    t,
                    <svg width="26" height="26">
                      <Glyph shape={shape} w={26} h={26} fill="#565851" />
                    </svg>,
                  ),
                )}
              </div>
              <h3>照片</h3>
              <button className="btn" onClick={() => setTab(2)}>
                <Image />
                从素材中添加
              </button>
            </div>
          )}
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
                  e.target.value = ''
                }}
              />
              <div className="scroll stack">
                <h3>我的素材</h3>
                <div className="assets">
                  {p.assets.map((a, k) =>
                    a.name.includes(q)
                      ? item({ asset: k }, a.name + ' ' + (k + 1), <img draggable={false} src={a.src} />)
                      : null,
                  )}
                  {item(
                    {
                      type: 'image',
                      props: {
                        src: './fuji.png',
                        natural: 1536,
                        nh: 1024,
                        w: p.w * 0.7,
                        h: (p.w * 0.7) / 1.5,
                      },
                    },
                    '山与湖',
                    <img draggable={false} src={window.fujiArt || './fuji.png'} />,
                  )}
                </div>
                {Object.entries(stickers)
                  .filter(([k, v]) => (k + v).includes(q))
                  .map(([k, v]) => (
                    <React.Fragment key={k}>
                      <h3>{k}</h3>
                      <div className="stickers">
                        {v
                          .split(' ')
                          .map((t) =>
                            item({ type: 'sticker', props: { text: t, name: '贴纸 ' + t } }, t, t),
                          )}
                      </div>
                    </React.Fragment>
                  ))}
              </div>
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
