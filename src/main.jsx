import React, { useState, useEffect, useRef } from 'react'
import { validCollage } from './collage.js'
import { createRoot } from 'react-dom/client'
import {
  initialize,
  write,
  writeProject,
  revisionOf,
  isPendingProject,
  selectActive,
  resetActive,
  projectList,
  deleteProject,
} from './storage'
import {
  FolderOpen,
  CircleHelp,
  Check,
  CloudCheck,
  Plus,
  CloudOff,
  Trash2,
  Download,
  Upload,
} from 'lucide-react'
import { project, empty, builtin, resize, months, uid, units, kind, languages } from './model'
import { isDesignSource } from './design-pack.js'
import { Icon, Modal, saveBlob } from './ui'
import Setup from './Setup'
import { loadScale, saveScale } from './ScreenCalibration'
import Editor from './Editor'
import Export from './Export'
import './style.css'
import './editor.css'
const draftFor = (p) => ({
  w: p.w,
  h: p.h,
  unit: p.unit,
  example: true,
  custom: p.custom,
})
// Photos are stored once per project even when reused on all twelve cards.
function packProject(p) {
  const assets = new Map(p.assets.map((a, k) => [a.src, k]))
  return {
    ...p,
    time: Date.now(),
    pages: p.pages.map((v) => ({
      ...v,
      items: v.items.map((i) =>
        assets.has(i.src) ? { ...i, assetIndex: assets.get(i.src), src: undefined } : i,
      ),
    })),
  }
}
function unpackProject(p) {
  return {
    ...p,
    pages: p.pages.map((v) => ({
      ...v,
      items: v.items.map((i) =>
        i.assetIndex != null ? { ...i, src: p.assets[i.assetIndex]?.src, assetIndex: undefined } : i,
      ),
    })),
  }
}
function validPage(v) {
  return (
    v &&
    typeof v.bg === 'string' &&
    Array.isArray(v.items) &&
    v.items.every(
      (i) =>
        i &&
        Object.hasOwn(kind, i.type) &&
        (i.type !== 'collage' || validCollage(i)) &&
        typeof i.name === 'string' &&
        [i.x, i.y, i.w, i.h].every(Number.isFinite) &&
        (i.src == null || i.src === './fuji.png' || (i.type === 'image' && isDesignSource(i.src))) &&
        (i.text == null || typeof i.text === 'string') &&
        ((i.type !== 'month' && i.type !== 'grid') || Object.hasOwn(languages, i.lang)) &&
        (i.type !== 'grid' ||
          (i.days &&
            ['narrow', 'short', 'long'].includes(i.weekFormat) &&
            Number.isInteger(i.cols) &&
            i.cols > 0 &&
            i.cols <= 31 &&
            [4, 5, 6].includes(i.rows))),
    )
  )
}
function validProject(x) {
  return (
    x?.started &&
    typeof x.name === 'string' &&
    typeof x.id === 'string' &&
    [x.w, x.h].every((n) => Number.isFinite(n) && n >= 10 && n <= 1000) &&
    Object.hasOwn(units, x.unit) &&
    Number.isInteger(x.year) &&
    months.includes(x.m) &&
    Array.isArray(x.chosen) &&
    x.chosen.every((m) => months.includes(m)) &&
    Array.isArray(x.assets) &&
    x.assets.every(
      (a) =>
        typeof a?.name === 'string' &&
        typeof a.src === 'string' &&
        /^data:image\/(png|jpeg|webp|gif|bmp|avif);base64,/i.test(a.src),
    ) &&
    Array.isArray(x.pages) &&
    x.pages.length === 12 &&
    x.pages.every(
      (v) =>
        validPage(v) &&
        v.events &&
        Object.values(v.events).every((e) => !e || typeof e.text === 'string'),
    )
  )
}
function App({ initial, initialTemplates, temporary }) {
  const [screenScale, setScale] = useState(loadScale)
  function calibrate(value) {
    setScale(value)
    const saved = saveScale(value)
    notify(!saved ? '校准仅在当前页面生效' : value ? '已校准 · 进入编辑器后以实际尺寸显示' : '已清除屏幕校准')
  }
  const [p, put] = useState(initial),
    [templates, store] = useState(initialTemplates),
    [step, go] = useState(initial.started ? 1 : 0),
    [draft, setDraft] = useState(draftFor(p))
  const [dialog, show] = useState(''),
    [list, projects] = useState([]),
    [status, state] = useState(temporary ? '临时编辑' : '已保存'),
    [toast, say] = useState('')
  const importer = useRef(),
    timer = useRef(),
    history = useRef({ back: [], forward: [] }),
    revisions = useRef(new Map([[initial.id, revisionOf(initial.started ? initial : null)]])),
    lastSaved = useRef(new Map(initial.started ? [[initial.id, initial]] : [])),
    conflicts = useRef(new Set()),
    saveQueue = useRef(Promise.resolve())
  function notify(text) {
    say(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 3300)
  }
  function persistProject(snapshot) {
    const run = async () => {
      if (conflicts.current.has(snapshot.id)) return 'conflict'
      if (lastSaved.current.get(snapshot.id) === snapshot) return 'saved'
      const packed = { ...packProject(snapshot), revision: uid() }
      const result = await writeProject(packed, revisions.current.get(snapshot.id) ?? null)
      if (result === 'saved') {
        revisions.current.set(snapshot.id, packed.revision)
        lastSaved.current.set(snapshot.id, snapshot)
      } else if (result === 'conflict') conflicts.current.add(snapshot.id)
      return result
    }
    const next = saveQueue.current.then(run, run)
    saveQueue.current = next.catch(() => {})
    return next
  }
  const saveLabel = (result) =>
    result === 'saved' ? '已保存' : result === 'conflict' ? '保存冲突' : '临时编辑'
  useEffect(() => {
    if (!p.started) return
    if (lastSaved.current.get(p.id) === p) return
    state((previous) => (['临时编辑', '保存冲突'].includes(previous) ? previous : '正在保存…'))
    let live = true
    const persist = () => {
      persistProject(p).then((result) => {
        if (live) state(saveLabel(result))
      })
    }
    const id = setTimeout(persist, 300)
    const flush = () => {
      clearTimeout(id)
      persist()
    }
    window.addEventListener('pagehide', flush)
    return () => {
      live = false
      clearTimeout(id)
      window.removeEventListener('pagehide', flush)
    }
  }, [p])
  const conflict = status === '保存冲突'
  const unsaved = status === '临时编辑' || conflict
  useEffect(() => {
    if (!unsaved || !p.started) return
    function warn(e) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved, p.started])
  function change(patch, key) {
    const h = history.current,
      now = Date.now()
    if (key !== 'skip') {
      if (!key || h.last !== key || now - h.time > 650) h.back = [...h.back.slice(-59), p]
      h.last = key
      h.time = now
      h.forward = []
    }
    put({ ...p, ...patch })
  }
  function undo(redo = false) {
    const h = history.current,
      source = redo ? h.forward : h.back,
      other = redo ? h.back : h.forward
    if (!source.length) return
    other.push(p)
    h.last = null
    const prev = source.pop()
    put({ ...prev, chosen: p.chosen, bleed: p.bleed, crop: p.crop })
  }
  function start(scale) {
    const { w, h, unit, custom, example } = draft
    let pages = p.pages
    if (!p.started) pages = months.map((i) => (!i && example ? builtin({ ...p, w, h }) : empty()))
    else if (p.w !== w || p.h !== h) pages = p.pages.map((page) => resize(page, p, { w, h }, scale))
    if (!p.started || w !== p.w || h !== p.h || unit !== p.unit)
      change({ w, h, unit, custom, started: true, pages }, p.started ? undefined : 'skip')
    go(1)
  }
  function nav(i) {
    if (i === 0) setDraft(draftFor(p))
    go(i)
  }
  async function files() {
    if (p.started) state(saveLabel(await persistProject(p)))
    try {
      projects((await projectList()).filter(validProject))
    } catch {
      projects(p.started ? [packProject(p)] : [])
      notify('暂时无法读取项目列表，可先备份当前项目')
    }
    show('files')
  }
  function open(x, existing = false, allowConflict = false) {
    if (
      conflicts.current.has(p.id) &&
      !allowConflict &&
      !confirm('当前窗口有尚未保存的冲突修改。确认离开？建议先备份或另存为副本。')
    )
      return
    const pending = existing && isPendingProject(x.id)
    if (!pending || !revisions.current.has(x.id))
      revisions.current.set(x.id, existing && !pending ? revisionOf(x) : null)
    conflicts.current.delete(x.id)
    if (existing && !pending) lastSaved.current.set(x.id, x)
    else lastSaved.current.delete(x.id)
    state(existing && !pending ? '已保存' : pending || status === '临时编辑' ? '临时编辑' : '正在保存…')
    if (existing) selectActive(x.id)
    history.current = { back: [], forward: [] }
    put(x)
    setDraft(draftFor(x))
    go(x.started ? 1 : 0)
    show('')
    if (!x.started) resetActive()
  }
  function saveConflictCopy() {
    open(
      {
        ...p,
        id: uid(),
        revision: undefined,
        time: undefined,
        name: (p.name || '未命名日历') + '（冲突副本）',
      },
      false,
      true,
    )
  }
  function backup() {
    const data = JSON.stringify({
      format: 'DayMark-v1',
      project: packProject(p),
    })
    saveBlob(new Blob([data], { type: 'application/json' }), 'DayMark_' + p.year + '.daymark.json')
  }
  async function restore(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (data.format !== 'DayMark-v1' || !validProject(data.project)) throw Error()
      open({ ...unpackProject(data.project), id: uid() })
    } catch {
      notify('请选择有效的 DayMark 项目备份文件')
    }
  }
  function saveTemplates(arr) {
    store(arr)
    write('templates', arr).then((ok) => {
      if (!ok) notify('模板仅在当前页面可用，请及时导出模板')
    })
  }
  const common = { p, change, notify, nav }
  return (
    <>
      <header className="top">
        <div className="brand">
          <img src={window.logoArt || './mark-animated.svg'} alt="DayMark" />
          DayMark
        </div>
        <nav>
          {['选择尺寸', '设计日历', '导出文件'].map((t, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="connector" />}
              <button
                className={step === i ? 'current' : i < step ? 'past' : ''}
                onClick={() => {
                  if (i !== step) {
                    if (step === 0 && i === 1) document.querySelector('.begin button').click()
                    else nav(i)
                  }
                }}
                disabled={step === 0 && i === 2}
              >
                <i>{step > i ? <Check size={14} /> : i + 1}</i>
                {t}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <div className="headTools">
          {unsaved ? (
            <button
              className="saved temporary"
              onClick={files}
              title={
                conflict ? '其他窗口已保存更新，请另存为副本' : '当前更改无法自动保存，关闭前请备份项目'
              }
            >
              <CloudOff size={16} />
              {status}
            </button>
          ) : (
            step !== 0 && (
              <span className="saved">
                <CloudCheck size={16} />
                {status}
              </span>
            )
          )}
          <button className="projects" onClick={files}>
            <FolderOpen size={18} />
            我的项目
          </button>
          <Icon title="使用帮助" onClick={() => show('help')}>
            <CircleHelp size={20} />
          </Icon>
        </div>
      </header>
      {unsaved && p.started && (
        <div className="storage-warning" role="alert">
          <span>
            {conflict
              ? '另一窗口已更新或删除此项目。为保护原项目，本窗口暂停自动保存。'
              : '无法自动保存。刷新或关闭页面前，请备份项目。'}
          </span>
          {conflict && <button onClick={saveConflictCopy}>另存为副本</button>}
          <button onClick={backup}>备份项目</button>
        </div>
      )}
      {step === 0 && <Setup {...{ p, start, draft, setDraft, screenScale, calibrate }} />}
      {step === 1 && (
        <Editor
          key={p.id}
          screenScale={screenScale}
          {...common}
          {...{
            undo,
            history: history.current,
            templates,
            saveTemplates,
            dialog,
          }}
        />
      )}
      {step === 2 && <Export {...common} />}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {dialog === 'files' && (
        <Modal
          title="我的项目"
          close={() => show('')}
          footer={
            <button className="primary" onClick={() => open(project())}>
              <Plus />
              新建日历
            </button>
          }
        >
          <p>
            {unsaved
              ? '当前更改仅在此页面保留。请在关闭或刷新前备份项目，下次可导入继续编辑。'
              : '项目和上传的素材保存在当前浏览器。清除网站数据会删除本地项目。'}
          </p>
          <div className="row backup-tools">
            <button className="btn" onClick={() => importer.current.click()}>
              <Upload />
              导入项目
            </button>
            <input type="file" hidden ref={importer} accept=".json" onChange={restore} />
            {p.started && (
              <button className="btn" onClick={backup}>
                <Download />
                备份当前项目
              </button>
            )}
          </div>
          {list.map((x) => (
            <div className="project" key={x.id}>
              <button onClick={() => open(unpackProject(x), true)}>
                <b>{x.name || '未命名日历'}</b>
                <small>
                  {x.year} 年 · {x.w} × {x.h} mm · {new Date(x.time).toLocaleString()}
                </small>
              </button>
              <Icon
                title="删除项目"
                onClick={async () => {
                  if (confirm('确认删除「' + x.name + '」？')) {
                    try {
                      await deleteProject(x.id)
                    } catch {
                      notify('项目删除失败，原项目已保留')
                      return
                    }
                    if (p.id === x.id) open(project())
                    projects(list.filter((v) => v.id !== x.id))
                  }
                }}
              >
                <Trash2 />
              </Icon>
            </div>
          ))}
        </Modal>
      )}
      {dialog === 'help' && (
        <Modal title="DayMark 使用帮助" close={() => show('')}>
          <h3>01　选择尺寸</h3>
          <p>按裁切后的成品尺寸设置宽高，支持 10–1000 mm。示例日历将带入一月，也可以选择空白纸张。</p>
          <p>点击实时预览旁的尺子，用手机或银行卡校准。编辑器中的 100% 会使用这个比例。换屏幕或调整显示缩放后，请重新校准。</p>
          <h3>02　设计日历</h3>
          <p>
            在组件页先设置内容，再添加到画布中央。素材可直接拖入画布。双击日期添加纪念日，双击文字直接修改。按住
            Shift 多选。中键平移，滚轮缩放，按 0 适合画布。将设计套用到其他月份后，月份和网格会自动更新。
          </p>
          <p>
            截图后按 Ctrl + V 粘贴到鼠标位置。拖动图层时，蓝线表示松手后的位置，靠近列表上下边缘可自动滚动，按 Esc 取消。
          </p>
          <p>
            磁铁旁的设置可切换卡片外内容和 5 mm 网格吸附。拖动时优先对齐卡片与其他组件，按住 Alt 可暂时关闭吸附。
          </p>
          <p>
            Ctrl + Z 撤销，Ctrl + Shift + Z 重做，Ctrl + C / V 复制粘贴，Ctrl + D 创建副本，Ctrl + G
            组合，Delete 删除，方向键微调位置。
          </p>
          <h3>03　导出文件</h3>
          <p>
            点击月份下方的 PNG 或 JPG 单独下载图片，也可以勾选月份打包下载图片和合并 PDF。成品线内 5 mm
            为安全区。如需满版印刷，可手动把背景照片延伸至 3 mm
            出血线。未旋转且紧贴裁切线的照片会自动镜像补出血，打印时选择实际大小。
          </p>
        </Modal>
      )}
    </>
  )
}
async function boot() {
  const { current, templates, temporary } = await initialize()
  const initial = validProject(current) ? unpackProject(current) : project()
  const personal = Array.isArray(templates)
    ? templates.filter((t) => typeof t?.name === 'string' && validPage(t.page))
    : []
  createRoot(document.getElementById('root')).render(
    <App initial={initial} initialTemplates={personal} temporary={temporary} />,
  )
}
boot()
