import {createReefLife} from '../src/reef-life.js'

self.onmessage=({data:focus})=>{
  const reef=createReefLife({focus})
  const data=reef.detail()
  const buffers=Object.values(data.attributes).map(attr=>attr.array.buffer)
  for(const section of data.sections)buffers.push(section.indices.buffer)
  buffers.push(data.lightField.buffer,data.leaves.buffer)
  self.postMessage(data,buffers)
  self.close()
}
