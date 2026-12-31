// Dark mountains around the cove, with snow on every ledge that can hold it.
// The mesh is coarse. Slope, snow and the tone of the rock sit in two maps of
// the same height; rock.js breaks them up per pixel.
import {BufferAttribute,BufferGeometry,DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,RGBAFormat,SRGBColorSpace} from 'three'
import {createRelief} from '../../src/ice/relief.js'
import {landData} from './heights.js'
import {createRock} from './rock.js'

/** `data` is what landData() returned, here or in a worker. */
export async function createLand(front,{gpu,seed=1,data=landData(front,{seed})}={}){
  const {w,h,colour,relief,position,uv,index}=await data
  const texture=(data,space)=>{
    const t=new DataTexture(data,w,h,RGBAFormat)
    if(space)t.colorSpace=space
    t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=8;t.needsUpdate=true
    return t
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(position,3));g.setAttribute('uv',new BufferAttribute(uv,2));g.setIndex(new BufferAttribute(index,1));g.computeVertexNormals()
  const maps=[await createRelief(seed+71,{splits:0}),texture(colour,SRGBColorSpace),texture(relief)],material=await createRock({gpu,tile:maps[0],tone:maps[1],relief:maps[2]})
  const mesh=new Mesh(g,material)
  mesh.name='Mountains';mesh.castShadow=mesh.receiveShadow=true
  return {mesh,dispose(){g.dispose();for(const m of maps)m.dispose();material.dispose()}}
}
