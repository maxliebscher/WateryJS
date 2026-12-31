// The generated surface has braced blocks and one-line conditions. Only
// discard a block when the leftmost operand is literally false and all
// enclosing operators are &&. Keep the empty block to preserve else chains.
function endOfBlock(source, open) {
  let depth = 1
  for (let i = open + 1; i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}' && --depth === 0) return i + 1
  }
  throw Error('Unclosed surface block')
}

export function pruneSurface(source, medium) {
  let clean = source.replace(/\/\/[^\n]*/g, '')
  // surfaceVariant fixes the sole call to waComposite to one medium.
  // Its submerged path returns unconditionally, before all dry shading.
  if (typeof medium === 'boolean') {
    const start = clean.indexOf('fn waComposite(')
    const end = endOfBlock(clean, clean.indexOf('{', start))
    const branch = clean.indexOf('if ( wetSide > .5 ) {', start)
    if (branch < start || branch >= end) throw Error('Missing waterline branch')
    const open = clean.indexOf('{', branch), close = endOfBlock(clean, open)
    clean = clean.slice(0, branch) + (medium
      ? clean.slice(open + 1, close - 1) + clean.slice(end - 1)
      : clean.slice(close))
  }
  const guard = /\bif\s*\(((?:\s*\()*\s*false\b[^\n{]*)\)\s*\{/g
  let body = '', from = 0
  for (let match; (match = guard.exec(clean));) {
    if (/\|\||==|!=/.test(match[1])) continue
    // Reject negation, equality and other expressions involving the literal.
    if (!/^[\s(]*false[\s)]*(?:&&|$)/.test(match[1])) continue
    body += clean.slice(from, match.index) + 'if (false) {}'
    from = guard.lastIndex = endOfBlock(clean, guard.lastIndex - 1)
  }
  body += clean.slice(from)

  // Keep the entry signature and globals intact. Follow calls transitively
  // so a helper used only by another dead helper disappears as well.
  const functions = new Map()
  for (const match of body.matchAll(/\bfn (\w+)\s*\(/g)) {
    const start = match.index, end = endOfBlock(body, body.indexOf('{', start))
    functions.set(match[1], { start, end })
  }
  function visit(name) {
    const fn = functions.get(name)
    if (!fn || fn.used) return
    fn.used = true
    for (const call of body.slice(fn.start, fn.end).matchAll(/\b(\w+)\s*\(/g)) visit(call[1])
  }
  visit('waterySurface')
  let result = ''
  from = 0
  for (const {start,end,used} of functions.values()) {
    if (used) continue
    result += body.slice(from, start)
    from = end
  }
  return result + body.slice(from)
}
