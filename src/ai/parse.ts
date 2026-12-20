export function parseLabels(raw: string) {
  if (typeof raw !== 'string' || raw.length > 2000) return []
  const description = /^(?:(?:the )?(?:visible )?foods?(?: in (?:this|the) (?:photo|image))? (?:are|is)\b\s*:?|(?:foods?|answer)\s*:)/i
  const text = raw.trim().replace(description, '')
  const unique = new Map<string, string>()
  for (const part of text.split(/[,;\n]|\s+and\s+/i)) {
    const label = part.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim().replace(/^(?:a|an|some)\s+/i, '').replace(/[.!]+$/, '')
    if (label.length < 2 || label.length > 45 || !/^[\p{L}][\p{L}\p{M} '-]*$/u.test(label)
      || label.split(/\s+/).length > 5
      || /^(none|no(?: visible)? food|other food|unknown|covered in|the image|a plate|vegetables?\b)/i.test(label)) continue
    const key = label.toLowerCase()
    if (!unique.has(key)) unique.set(key, label)
    if (unique.size === 8) break
  }
  return [...unique.values()]
}
