import { garden } from './garden.jsx'
import { sky } from './sky.jsx'
import { animals } from './animals.jsx'
import { emoji } from './emoji.js'

const originals = { 自然花草: garden, 天空天气: sky, 动物伙伴: animals }

// Persist only the stable drawing ID and a fallback symbol in projects and templates.
export const stickerArt = new Map()
export const stickerGroups = Object.entries(emoji).map(([category, symbols]) => {
  const drawings = (originals[category] || []).map(([artId, name, text, art, aliases = '']) => {
    stickerArt.set(artId, art)
    return { artId, name, text, keywords: '原创贴纸 ' + name + ' ' + aliases }
  })
  const standard = symbols
    .trim()
    .split(/\s+/)
    .map((entry) => {
      const start = entry.search(/\p{Script=Han}/u)
      const text = entry.slice(0, start)
      const keywords = entry.slice(start)
      return { text, name: keywords.split('/')[0], keywords }
    })
  return { category, items: [...drawings, ...standard] }
})

export const stickerCount = stickerGroups.reduce((n, group) => n + group.items.length, 0)

export function findStickers(filter, query) {
  const word = query.trim().replaceAll('\uFE0F', '')
  return stickerGroups
    .filter(({ category }) => !filter || filter === 'original' || filter === category)
    .map(({ category, items }) => ({
      category,
      items: items.filter(
        ({ artId, text, keywords }) =>
          (filter !== 'original' || artId) &&
          (category.includes(word) || keywords.includes(word) || text.includes(word)),
      ),
    }))
    .filter(({ items }) => items.length)
}
