import React, { useState } from 'react'
import {
  Download,
  TriangleAlert,
  Check,
  ArrowLeft,
  FileArchive,
  FileImage,
  Printer,
  ChevronRight,
  ArrowRight,
} from 'lucide-react'
import { months, warnings } from './model'
import { Toggle, saveBlob, Modal } from './ui'
import { Paper } from './Art'
export default function Export({ p, change, nav, notify }) {
  const [result, save] = useState(null),
    [progress, status] = useState(''),
    [confirmEmpty, askEmpty] = useState(false)
  const { chosen } = p,
    checks = p.pages.map((v) => warnings(v, p)),
    count = chosen.reduce((n, m) => n + checks[m].length, 0),
    unfinished = chosen.filter((m) => checks[m].includes('尚未设计'))
  function edit(part) {
    save(null)
    change(part, 'skip')
  }
  async function generate() {
    askEmpty(false)
    status('正在准备文件…')
    try {
      const { printProject } = await import('./print')
      save(await printProject(p, status))
    } catch (e) {
      console.error(e)
      notify('生成失败，请检查图片和纸张尺寸，或减少选中的月份。')
    } finally {
      status('')
    }
  }
  const download = (name) => saveBlob(new Blob([result.files[name]]), name)
  const birth = 'DayMark_' + p.year
  return (
    <main className="export">
      <div className="row">
        <h1>导出日历</h1>
        <span className="spacer" />
        <button className="btn" onClick={() => nav(1)}>
          <ArrowLeft />
          返回编辑器
        </button>
      </div>
      <div className="outlayout">
        <section className="panel review">
          <div className="row">
            <h2>选择月份</h2>
            <small>已选 {chosen.length} / 12</small>
            <span className="spacer" />
            <Toggle value={chosen.length === 12} set={(v) => edit({ chosen: v ? months : [] })}>
              全选
            </Toggle>
          </div>
          <div className="outgrid">
            {months.map((m) => {
              const active = chosen.includes(m),
                issues = checks[m]
              return (
                <article key={m} className={active ? 'included' : ''}>
                  <div className="row">
                    <Toggle
                      value={active}
                      set={(v) =>
                        edit({
                          chosen: v ? [...chosen, m] : chosen.filter((n) => n !== m),
                        })
                      }
                    >
                      {m + 1} 月
                    </Toggle>
                    <span className="spacer" />
                    <small>{p.year}</small>
                  </div>
                  <button
                    className="exportpaper"
                    title={'编辑 ' + (m + 1) + ' 月'}
                    onClick={() => {
                      edit({ m })
                      nav(1)
                    }}
                  >
                    <Paper p={p} m={m} page={p.pages[m]} />
                  </button>
                  <div id={'print-' + m} hidden>
                    <Paper p={p} m={m} page={p.pages[m]} bleed={p.bleed ? 3 : 0} crop={p.crop} />
                  </div>
                  {result && active ? (
                    <div className="row">
                      {['png', 'jpg'].map((t) => (
                        <button key={t} onClick={() => download('DayMark_' + (m + 1) + '月.' + t)}>
                          <Download size={14} />
                          {t.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  ) : issues.length ? (
                    <small className="warning">{issues.join(' · ')}</small>
                  ) : (
                    <small>检查通过</small>
                  )}
                </article>
              )
            })}
          </div>
        </section>
        <aside className="panel stack">
          <h2>导出设置</h2>
          <div className="row">
            <Printer />
            {p.w} × {p.h} mm · {p.year} 年
          </div>
          <Toggle value={p.bleed} set={(bleed) => edit({ bleed })}>
            包含出血区（每边 3 mm）
          </Toggle>
          <Toggle value={p.crop} set={(crop) => edit({ crop })}>
            添加裁切标记
          </Toggle>
          {p.bleed && <small>贴边且未旋转的照片会镜像补足出血，其他满版图形请手动延伸至出血线。</small>}
          <hr />
          <h3>打印前检查</h3>
          <div className={'row ' + (count ? 'warning' : '')}>
            {count ? <TriangleAlert /> : <Check />}
            {count ? '所选卡片有 ' + count + ' 项提醒' : '没有发现问题'}
          </div>
          <p>点击卡片可返回对应月份编辑。未设计月份需要确认后才能导出。</p>
          {unfinished.length > 0 && (
            <button
              className="btn"
              onClick={() => edit({ chosen: chosen.filter((m) => !unfinished.includes(m)) })}
            >
              取消选择未设计月份（{unfinished.length}）
            </button>
          )}
          <hr />
          <h3>压缩包内容</h3>
          <p>
            {chosen.length} 张 PNG · {chosen.length} 张 JPG
            <br />1 份合并 PDF · 打印说明
          </p>
          {!result ? (
            <button
              className="primary"
              disabled={!chosen.length || !!progress}
              onClick={() => (unfinished.length ? askEmpty(true) : generate())}
            >
              <FileArchive />
              {progress || '生成导出文件'}
            </button>
          ) : (
            <>
              <button className="primary" onClick={() => saveBlob(result.zip, birth + '.zip')}>
                <Download />
                下载压缩包
              </button>
              <button className="btn" onClick={() => download(birth + '.pdf')}>
                下载合并 PDF
              </button>
              <small>已生成 {result.dpi} dpi 图片，也可在左侧按月单独下载。</small>
            </>
          )}
        </aside>
      </div>
      {confirmEmpty && (
        <Modal
          title="确认导出未设计月份"
          close={() => askEmpty(false)}
          footer={
            <>
              <button
                className="btn"
                onClick={() => {
                  edit({
                    chosen: chosen.filter((m) => !unfinished.includes(m)),
                  })
                  askEmpty(false)
                }}
              >
                仅保留已设计月份
              </button>
              <button className="primary" onClick={generate}>
                仍然导出
              </button>
            </>
          }
        >
          <p>
            所选的 {unfinished.length} 张卡片尚未设计：
            {unfinished.map((m) => m + 1 + ' 月').join('、')}
            。继续会生成空白卡片，请确认。
          </p>
        </Modal>
      )}
      {progress && (
        <div className="shade">
          <div className="loading">{progress}</div>
        </div>
      )}
    </main>
  )
}
