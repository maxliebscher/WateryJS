import {test} from 'node:test'
import {execFileSync} from 'node:child_process'

test('fractional wave reconstruction loads without installed packages',()=>{
  execFileSync(process.execPath,['--input-type=module','-e',`
    import {registerHooks} from 'node:module'
    registerHooks({resolve(id,context,next){
      if(!id.startsWith('node:')&&!id.startsWith('.'))throw Error(id)
      return next(id,context)
    }})
    await import('./tools/film/subframe.mjs')
  `])
})
