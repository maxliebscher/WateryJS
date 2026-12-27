import {createReefLife} from '../src/reef-life.js'

self.onmessage=()=>{
  const reef=createReefLife()
  const data=reef.detail()
  const buffers=Object.values(data.attributes).map(attr=>attr.array.buffer)
  for(const section of data.sections)buffers.push(section.indices.buffer)
  buffers.push(data.lightField.buffer)
  self.postMessage(data,buffers)
  self.close()
}
