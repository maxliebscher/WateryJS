import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { waterBody } from '../src/pass.js'

// A wrong argument count only shows when a graphics card compiles the shader.
const blank = code => code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
function list(code, open) {
  let depth = 0, start = open + 1
  const parts = []
  for (let i = open; i < code.length; i++) {
    const c = code[i]
    if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c) && !--depth) {
      const last = code.slice(start, i).trim()
      if (last) parts.push(last)
      return parts
    } else if (c === ',' && depth === 1) { parts.push(code.slice(start, i)); start = i + 1 }
  }
  return null
}
function check(code, name, pattern) {
  code = blank(code)
  const defined = new Map(), at = new Set()
  for (const m of code.matchAll(pattern)) {
    const open = m.index + m[0].length - 1, args = list(code, open)
    // WGSL splits texture<f32> style types on no comma, so the count is safe.
    if (!defined.has(m[1])) defined.set(m[1], new Set())
    defined.get(m[1]).add(args.length === 1 && args[0].trim() === 'void' ? 0 : args.length)
    at.add(open)
  }
  let calls = 0
  for (const m of code.matchAll(/\b(\w+)\s*\(/g)) {
    const open = m.index + m[0].length - 1, counts = defined.get(m[1])
    if (!counts || at.has(open)) continue
    const n = list(code, open)?.length
    calls++
    assert.ok(counts.has(n), `${name}: ${m[1]} takes ${[...counts]} arguments, called with ${n}`)
  }
  return calls
}
const glsl = /\b(?:void|float|int|bool|[biu]?vec[234]|mat[234])\s+(\w+)\s*\(/g

test('shader functions are called with the arguments they take', async () => {
  assert.ok(check(waterBody, 'surface GLSL', glsl) > 50)
  const root = new URL('../src/', import.meta.url)
  const files = readdirSync(root, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('wgsl.js'))
  assert.ok(files.length > 0)
  for (const file of files) {
    for (const value of Object.values(await import(new URL(file, root))))
      if (typeof value === 'string') check(value, file, /\bfn\s+(\w+)\s*\(/g)
  }
})

test('the call check notices a missing argument', () => {
  assert.throws(() => check('float f(float a,vec2 b){return a;} void main(){f(1.);}', 'x', glsl), /takes 2 arguments, called with 1/)
})
