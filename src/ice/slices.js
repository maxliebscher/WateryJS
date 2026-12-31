// Long builds are generators. Each stretch between two yields is a few
// milliseconds of work. Run one at once, or in slices that leave room for the
// frames of a running picture. Nobody watches a hidden page, and its timers
// are slow, so there the work runs through.
export function runThrough(work){
  for(;;){const step=work.next();if(step.done)return step.value}
}
// Results that a host works out elsewhere, such as in a worker.
const elsewhere=new Map()
export function bring(key,job){
  job.catch(()=>{})
  elsewhere.set(key,[...elsewhere.get(key)??[],job])
}
/** Jobs brought for `key`, each handed out once. */
export function brought(key){
  const jobs=elsewhere.get(key)??[]
  elsewhere.delete(key)
  return jobs
}
export async function runSliced(work,key){
  const [job]=key?brought(key):[]
  if(job)try{return await job}catch{/* Then here. */}
  // A browser adds about four milliseconds to every pause. Steps share one.
  let since=performance.now()
  for(;;){
    const step=work.next()
    if(step.done)return step.value
    if(globalThis.document?.hidden||performance.now()-since<7)continue
    await new Promise(next=>setTimeout(next))
    since=performance.now()
  }
}
