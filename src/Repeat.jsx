import React, { useState } from 'react'
import { months, freshItems } from './model'
import { Modal, Toggle, Select } from './ui'
export function matches(source, target) {
  const used = new Set()
  return source.map((i) => {
    const pool = target.filter((v) => v.type === i.type && !used.has(v.id))
    const same =
      pool.find((v) => v.name === i.name && v.format === i.format) ||
      pool.find((v) => v.format === i.format) ||
      pool[0]
    if (same) used.add(same.id)
    return same
  })
}
export default function Repeat({ ctx }) {
  const { p, page, sel, change, close, notify } = ctx
  const others = months.filter((m) => m !== p.m)
  const [targets, setTargets] = useState(others),
    [ids, check] = useState(sel.length ? sel : page.items.map((i) => i.id)),
    [choice, resolve] = useState({}),
    [review, show] = useState(false)
  const [background, copyBg] = useState(!sel.length)
  const source = page.items.filter((i) => ids.includes(i.id)),
    conflicts = targets.flatMap((m) =>
      matches(source, p.pages[m].items)
        .map((i, k) => (i ? { m, i, k } : null))
        .filter(Boolean),
    )
  const toggle = (a, v) => (a.includes(v) ? a.filter((k) => k !== v) : [...a, v])
  function apply() {
    const pages = p.pages.map((v, m) => {
      if (!targets.includes(m)) return v
      const copies = freshItems(source).map((i) => (i.type === 'grid' ? { ...i, days: {} } : i))
      const items = [...v.items]
      matches(copies, v.items).forEach((old, k) => {
        if (!old) items.push(copies[k])
        else if (choice[old.id] === 'replace') items[items.indexOf(old)] = copies[k]
      })
      return { ...v, items, bg: background ? page.bg : v.bg, done: false }
    })
    change({ pages })
    close()
    notify('已套用到 ' + targets.length + ' 个月份')
  }
  return (
    <Modal
      title={review ? '确认组件冲突' : '套用到其他月份'}
      close={close}
      wide
      footer={
        <>
          {review && (
            <button className="btn" onClick={() => show(false)}>
              返回选择
            </button>
          )}
          <button
            className="primary"
            disabled={!targets.length || !ids.length}
            onClick={() => (!review && conflicts.length ? show(true) : apply())}
          >
            {!review && conflicts.length
              ? '检查 ' + conflicts.length + ' 处冲突'
              : '套用到 ' + targets.length + ' 个月份'}
          </button>
        </>
      }
    >
      {review ? (
        <>
          <p>同类组件默认保留原内容。可逐项修改，也可统一设置。</p>
          <div className="row">
            {['keep', 'replace'].map((v, k) => (
              <button
                key={v}
                className="btn"
                onClick={() => resolve(Object.fromEntries(conflicts.map((c) => [c.i.id, v])))}
              >
                {k ? '全部替换' : '全部保留'}
              </button>
            ))}
          </div>
          {conflicts.map(({ i, k, m }) => (
            <div key={i.id} className="project">
              <b>{m + 1} 月</b>
              <span>
                {i.name} ← {source[k].name}
              </span>
              <Select
                value={choice[i.id] || 'keep'}
                options={{ keep: '保留原组件', replace: '替换' }}
                set={(val) => resolve({ ...choice, [i.id]: val })}
              />
            </div>
          ))}
        </>
      ) : (
        <div className="stack">
          <h3>选择要复用的组件</h3>
          <Toggle
            value={ids.length === page.items.length}
            set={(val) => check(val ? page.items.map((i) => i.id) : [])}
          >
            全选组件
          </Toggle>
          <Toggle value={background} set={copyBg}>
            复用纸张背景色
          </Toggle>
          <div className="choicegrid">
            {page.items.map((i) => (
              <Toggle key={i.id} value={ids.includes(i.id)} set={() => check(toggle(ids, i.id))}>
                {i.name}
                {i.format ? ' · ' + i.format : ''}
              </Toggle>
            ))}
          </div>
          <h3>选择目标月份</h3>
          <Toggle value={targets.length === 11} set={(v) => setTargets(v ? others : [])}>
            其余 11 个月
          </Toggle>
          <div className="choicegrid">
            {others.map((m) => (
              <Toggle key={m} value={targets.includes(m)} set={() => setTargets(toggle(targets, m))}>
                {m + 1} 月
              </Toggle>
            ))}
          </div>
          <p>月份和日期会自动更新。固定日期的事件和单日样式不会复制。</p>
        </div>
      )}
    </Modal>
  )
}
