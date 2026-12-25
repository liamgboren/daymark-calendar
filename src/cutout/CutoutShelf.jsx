import React, { useRef } from 'react'
import { PanelLeftClose, ImagePlus, Scissors } from 'lucide-react'
import { Icon, readImage } from '../ui'
import { mountain } from './project'

export default function CutoutShelf({ ctx: { p, cutout, notify, drop }, collapse }) {
  const file = useRef()
  async function openPhoto(file) {
    if (!file) return
    try {
      cutout(await readImage(file))
    } catch {
      notify('图片读取失败，请使用 PNG、JPG、WebP 等格式')
    }
  }
  return (
    <div className="shelf cut-shelf">
      <div className="row">
        <h2>抠图</h2>
        <span className="spacer" />
        <Icon title="收起面板" onClick={collapse}>
          <PanelLeftClose />
        </Icon>
      </div>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        onChange={(e) => {
          openPhoto(e.target.files[0])
          e.target.value = ''
        }}
      />
      <div className="scroll stack">
        <button
          className="cut-upload"
          onClick={() => file.current.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            openPhoto(e.dataTransfer.files[0])
          }}
        >
          <ImagePlus />
          <strong>选择照片</strong>
          <small>或将照片拖到这里</small>
        </button>
        <small>点一下想保留的物体，再把它贴到日历上。照片只在本机处理。</small>
        {p.assets.some((a) => a.cutout) && (
          <>
            <h3>我的抠图</h3>
            <div className="assets">
              {p.assets.map(
                (a, k) =>
                  a.cutout && (
                    <div className="cut-asset" key={k}>
                      <button
                        title={'添加到画布 · ' + a.name}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData('application/daymark', JSON.stringify({ asset: k }))
                        }
                        onClick={() => drop({ asset: k })}
                      >
                        <img src={a.src} draggable={false} alt={a.name} />
                      </button>
                      <Icon title={'编辑抠图 · ' + a.name} onClick={() => cutout(a)}>
                        <Scissors size={14} />
                      </Icon>
                    </div>
                  ),
              )}
            </div>
          </>
        )}
        <h3>从素材中选择</h3>
        <div className="assets">
          {[...p.assets.filter((a) => !a.cutout), mountain].map((a, k) => (
            <button key={k} title={a.name} onClick={() => cutout(a)}>
              <img src={a === mountain ? window.fujiArt || a.src : a.src} draggable={false} alt="" />
              <span>{a.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
