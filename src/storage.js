import { get, set, entries, del, setMany, update } from 'idb-keyval'

const prefix = 'daymark:'
const active = 'daymark-id'
const pending = new Map()
let backend

// A database open request can remain pending indefinitely in a restricted webview.
async function bounded(operation) {
  let timer
  try {
    return await Promise.race([
      operation(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('存储未响应')), 3000)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

function localBackend() {
  const local = window.localStorage
  const read = (key) => JSON.parse(local.getItem(prefix + key))
  const write = (key, value) => local.setItem(prefix + key, JSON.stringify(value))
  // Reading localStorage can succeed even when writes are forbidden.
  write('probe', true)
  local.removeItem(prefix + 'probe')
  return {
    get: read,
    set: write,
    del: (key) => local.removeItem(prefix + key),
    entries: () => {
      const result = []
      for (let n = 0; n < local.length; n++) {
        const key = local.key(n)
        if (!key?.startsWith(prefix + 'project:')) continue
        const name = key.slice(prefix.length)
        try {
          result.push([name, read(name)])
        } catch {
          // Leave unreadable entries intact.
        }
      }
      return result
    },
  }
}

export async function initialize() {
  let id
  try {
    id = await bounded(() => get(active))
    backend = { get, set, del, entries }
    // Older versions only kept the last project ID in localStorage.
    if (id === undefined) {
      try {
        id = window.localStorage.getItem(active)
      } catch {
        /* Optional migration */
      }
    }
  } catch {
    try {
      backend = localBackend()
      id = backend.get(active)
    } catch {
      backend = null
    }
  }
  const read = async (key) => {
    if (!backend) return
    try {
      return await bounded(() => backend.get(key))
    } catch (error) {
      console.warn('DayMark 无法读取', key, error)
    }
  }
  const [current, templates] = await Promise.all([id && read('project:' + id), read('templates')])
  return { current, templates, temporary: !backend }
}

export async function write(key, value) {
  // Keep a copy of unsaved changes for switching projects even after quota errors.
  pending.set(key, value)
  if (!backend) return false
  try {
    if (key.startsWith('project:') && backend.set === set) {
      await bounded(() =>
        setMany([
          [key, value],
          [active, value.id],
        ]),
      )
    } else {
      await bounded(() => backend.set(key, value))
      if (key.startsWith('project:')) backend.set(active, value.id)
    }
    if (pending.get(key) === value) pending.delete(key)
    return true
  } catch (error) {
    console.warn('DayMark 无法保存', key, error)
    return false
  }
}

export const revisionOf = (value) => (value ? (value.revision ?? value.time ?? 'legacy') : null)

// Compare the revision inside the IndexedDB write transaction to prevent
// stale editors overwriting another window's work, including deletions.
export async function writeProject(value, expected) {
  const key = 'project:' + value.id
  pending.set(key, value)
  if (!backend) return 'temporary'
  const conflict = new Error('DayMark save conflict')
  const compare = (current) => {
    if (revisionOf(current) !== expected) throw conflict
    return value
  }
  try {
    if (backend.set === set) {
      await bounded(() => update(key, compare))
    } else {
      const save = () => backend.set(key, compare(backend.get(key)))
      if (navigator.locks?.request) await bounded(() => navigator.locks.request('DayMark:' + key, save))
      else save()
    }
  } catch (error) {
    if (error === conflict) {
      if (pending.get(key) === value) pending.delete(key)
      return 'conflict'
    }
    console.warn('DayMark 无法保存', key, error)
    return 'temporary'
  }
  if (pending.get(key) === value) pending.delete(key)
  try {
    await bounded(() => backend.set(active, value.id))
  } catch (error) {
    console.warn('DayMark 无法记录当前项目', error)
  }
  return 'saved'
}

export const isPendingProject = (id) => pending.has('project:' + id)

export const selectActive = (id) => write(active, id)

export function resetActive() {
  // null distinguishes a new project from a missing legacy pointer.
  return write(active, null)
}

export async function projectList() {
  const saved = new Map(backend ? await bounded(() => backend.entries()) : [])
  for (const [key, value] of pending) saved.set(key, value)
  return [...saved]
    .filter(([key]) => String(key).startsWith('project:'))
    .map(([, value]) => value)
    .sort((a, b) => b?.time - a?.time)
}

export async function deleteProject(id) {
  const key = 'project:' + id
  if (backend) await bounded(() => backend.del(key))
  pending.delete(key)
}
