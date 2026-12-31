import { dock, inland } from './dock.js'
import { lagoonViews } from './lagoon/rig.js'

const params = new URLSearchParams(location.search)
const request = params.get('study')
// `surface` holds the settings that select a shader, so that it compiles while
// the scene is built. See compileSurfaceAhead() in src/water.js. `waves` bakes
// the detailed atlas at the same time.
const scenes = {
  swell: {label:'Open sea',views:{sea:'Swell',low:'Waterline',wind:'Wind waves',high:'20 m',wide:'150 m',cross:'Dive',under:'Underwater',up:'Look up'},load:()=>import('../tools/swell.js')},
  connected: {label:'Spillway',views:{fall:'Overflow',plan:'Overview',lower:'Lower pool',above:'Inlet',dive:'Dive'},load:()=>import('../tools/connected.js'),
    surface:{expected:['plume','mist'],values:{waBankBounds:[0,0,0,1],waChart:[1,3.3,1,1],waFetch:[0,0,.1,-.1],waMedium:[0,0,0,1],waOccU0:[1,0,0,0],waOpt:[1,.4,.6,0],
      waOptions:[3,0,0,0],waReservoirDepth:[1.5,.4,1,0],waSky:[.5,.7,.9,1],waTiles:[1,1,0,0],waTransit:[.6,1,1,0],waVolume:[1.7,0,0,1]}}},
  freeze: {label:'Ice edge',views:{step:'Footstep',edge:'Fracture',top:'Overhead',crystal:'In the ice',below:'Under ice',lake:'Freeze & thaw'},load:()=>import('./ice/study.js')},
  icicles: {label:'Icicles',volumes:[0,3,11],views:{wall:'Rock wall',tip:'Dripping tip',behind:'From behind'},load:()=>import('./icicles/study.js')},
  glacier: {label:'Glacier',views:{front:'Front',far:'Bay',calve:'Calving',berg:'Iceberg'},load:()=>import('./glacier/study.js')},
  pack: {label:'Pack ice',volumes:[0],views:{edge:'Ice edge',leads:'Leads',below:'Under the pack'},load:()=>import('./pack/study.js')},
  skiff: {label:'Skiff',grains:[['stone',{side:160}]],views:{chase:'Chase',high:'Bank',top:'Overhead',stern:'Stern'},load:()=>import('./skiff/study.js')},
  offshore: {label:'Workboat',views:{beam:'Broadside',bow:'Bow wave',ahead:'Head-on',water:'Waterline'},load:()=>import('./offshore/study.js')},
  swash: {label:'Beach',grains:[['stone',{side:240}],['sand']],views:{cove:'Cove',macro:'Foam edge',profile:'Shallows',reef:'Reef lagoon'},load:()=>import('./swash/study.js')},
  lagoon: {label:'Lagoon',views:lagoonViews,load:()=>import('./lagoon/study.js')},
  mangrove: {label:'Mangroves',views:{edge:'Root belt',roots:'Between roots',above:'From above'},load:()=>import('./mangrove/study.js'),
    waves:true,maps:'mangrove',grains:[['mineral',false,true]],
    surface:{values:{waBankBounds:[0,0,.1,.1],waChart:[0,3.3,1,1],waDrift:[0,0,1,1],waDynamics:[1,0,0,0],waFetch:[0,0,.05,.05],waFilter:[0,0,0,1],waOccU0:[1,0,0,0],
      waOpt:[1,1.9,1,0],waOptions:[-1,0,1,.4],waPool:[0,0,.2,0],waPort:[.105,0,.2,.4],waRest:[.1,0,.4,2],waTiles:[1,1,.7,0],waTransit:[.7,1,1,0],waVolume:[4,0,0,1]}}}
}
if (Object.hasOwn(scenes,request)) {
  dock(request)
  try {
    const {volumes,grains,maps}=scenes[request]
    const [{bring},{early,elsewhere}]=await Promise.all([import('../src/ice/slices.js'),import('./early.js')])
    if (navigator.gpu && !params.has('gl') && !params.has('frame')) {
      // The inside of the ice comes from its seed alone. Workers carve it.
      const seed=Number(params.get('seed')??6138)>>>0
      for (const k of volumes??[]) bring('ice volume '+(seed+k),elsewhere('volume',seed+k))
      if (maps) bring(maps+' '+seed,elsewhere(maps,seed))
      if (grains) early(grains.map(k=>k[0]==='sand'?['sand',seed]:k))
    }
    const [host,scene] = await Promise.all([import('./water-lab.js'),scenes[request].load()])
    await host.open(scene.build,scenes[request])
  } catch (e) {
    window.failure = String(e?.message || e)
    document.getElementById('status').textContent = window.failure
    console.error(e)
  }
} else {
  const scene=inland.includes(params.get('scene'))?params.get('scene'):'creek'
  const view=params.get('view')
  const frozen=scene==='falls' && (request==='frost' || params.has('freeze'))
  dock(frozen?'frost':scene==='lake' && view==='snell'?'snell':scene==='shore' && view==='ride'?'ride':scene,{primary:true})
  const { open } = await import('./main.js')
  await open()
}
