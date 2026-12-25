// One variant digit per UTF-16 code unit, matching textarea selection offsets.
export function pickVariants(text) {
  return text.replace(/[\s\S]/g, (c) => /[a-z]/i.test(c) ? String(1 + Math.floor(Math.random() * 4)) : '0')
}

export function validCollage({ text, variants }) {
  if (typeof text !== 'string' || typeof variants !== 'string' || text.length !== variants.length) return false
  for (let i = 0; i < text.length; i++) {
    if (/[a-z]/i.test(text[i]) ? !/[1-4]/.test(variants[i]) : variants[i] !== '0') return false
  }
  return true
}

export function editCollage(item, text, caret, selectionStart) {
  const old = item.text
  // Start at the caret after the edit so insertion into "aaa" keeps the correct neighbours.
  let end = text.length, oldEnd = old.length
  while (end > caret && oldEnd > 0 && text[end - 1] === old[oldEnd - 1]) { end--; oldEnd-- }
  let start = 0
  const limit = Math.min(end, oldEnd, selectionStart ?? caret)
  while (start < limit && text[start] === old[start]) start++
  return { text, variants: item.variants.slice(0, start) + pickVariants(text.slice(start, end)) + item.variants.slice(oldEnd) }
}
