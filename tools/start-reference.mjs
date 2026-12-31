// Replace changed modules from the requested baseline without switching branches.
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'

const commit = '261a222'
const changed = new Set(execFileSync('git',['diff','--name-only','--diff-filter=M',commit,'--','src','demo','examples'],{encoding:'utf8'}).split('\n'))
export const baseline = {
  name:'reference', enforce:'pre',
  load(id) {
    const file = relative(process.cwd(),id).replaceAll('\\','/')
    if (changed.has(file) && file.endsWith('.js'))
      return execFileSync('git',['show',commit+':'+file],{encoding:'utf8'})
  }
}
