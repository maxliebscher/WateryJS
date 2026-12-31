// Replace changed modules from the requested baseline without switching branches.
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'

export const baseline = {
  name:'reference', enforce:'pre',
  load(id) {
    const file = relative(process.cwd(),id).replaceAll('\\','/')
    if (['src/wave-compute.js','src/above/native.js','src/gpu.js','src/lagoon/native.js','src/lagoon/lagoon.js','src/surface-set.js','src/water.js','src/index.js','demo/main.js'].includes(file))
      return execFileSync('git',['show','261a222:'+file],{encoding:'utf8'})
  }
}
