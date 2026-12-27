// Area on a triangle clipped by the zero of a linear scalar field.
// Similar triangles at the lone positive (or negative) corner.
function fraction(a,b,c){
  if(a>b)[a,b]=[b,a]
  if(b>c)[b,c]=[c,b]
  if(a>b)[a,b]=[b,a]
  if(c<=0)return 0
  if(a>=0)return 1
  return b<=0?c*c/((c-a)*(c-b)):1-a*a/((a-b)*(a-c))
}

// Follow connected footprints across remeshing. Each previous vertex can
// fund only one descendant. A split divides the parent budget and a merge
// can draw from all incoming parents. Fresh folds remain source regions.
export function areaHistory(res){
  let previous=[]
  const reach=1.35/res
  const key=(x,y,z)=>Math.floor(x/reach)+1024*(Math.floor(y/reach)+1024*Math.floor(z/reach))
  return function constrain(position,indices,fields,velocity,source){
    const parent=new Int32Array(fields.length/9).fill(-1)
    const grid=new Map(),groups=new Map()
    const root=i=>{
      while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
      return i
    }
    for(let i=0;i<parent.length;i++){
      const p=i*9
      const edge=fields[p]-.47-1.12*fields[p+1]
      fields[p+2]=fields[p+2]<-.32?-1:edge
      if(fields[p+2]>0)parent[i]=i
    }
    for(let j=0;j<indices.length;j+=3){
      let first=-1
      for(let k=j;k<j+3;k++){
        const i=indices[k]
        if(parent[i]<0)continue
        if(first<0)first=root(i)
        else parent[root(i)]=first
      }
    }
    for(let i=0;i<parent.length;i++)if(parent[i]>=0){
      const id=root(i),p=i*3
      if(!groups.has(id))groups.set(id,{ids:[],faces:[],budget:0,fresh:false})
      const g=groups.get(id)
      g.ids.push(i)
      if(source?source[i]:fields[9*i+1]<.35)g.fresh=true
      const k=key(position[p],position[p+1],position[p+2])
      if(!grid.has(k))grid.set(k,[])
      grid.get(k).push(i)
    }
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2]
      const id=parent[a]>=0?a:parent[b]>=0?b:c
      if(parent[id]<0)continue
      const x=position[3*b]-position[3*a],y=position[3*b+1]-position[3*a+1],z=position[3*b+2]-position[3*a+2]
      const u=position[3*c]-position[3*a],v=position[3*c+1]-position[3*a+1],w=position[3*c+2]-position[3*a+2]
      groups.get(root(id)).faces.push(a,b,c,.5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u))
    }
    for(const old of previous){
      const votes=new Map()
      let matches=0
      for(const [x,y,z] of old.predicted){
        let best=reach*reach,hit=-1
        const base=key(x,y,z)
        for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
          const list=grid.get(base+a+1024*(b+1024*c))
          if(!list)continue
          for(const i of list){
            const d=(position[3*i]-x)**2+(position[3*i+1]-y)**2+(position[3*i+2]-z)**2
            if(d<best){best=d;hit=root(i)}
          }
        }
        if(hit>=0){votes.set(hit,(votes.get(hit)||0)+1);matches++}
      }
      for(const [id,n] of votes)groups.get(id).budget+=old.area*n/matches
    }
    previous=[]
    const speed=new Float32Array(3)
    let total=0
    for(const {ids,faces,budget,fresh} of groups.values()){
      const edge=(i,t)=>fields[9*i+2]-(parent[i]<0?0:t*fields[9*i])
      function area(t){
        let sum=0
        for(let j=0;j<faces.length;j+=4)
          sum+=faces[j+3]*fraction(edge(faces[j],t),edge(faces[j+1],t),edge(faces[j+2],t))
        return sum
      }
      let t=0
      if(!fresh&&budget>0&&area(0)>budget){
        let lo=0,hi=1
        for(let j=0;j<18;j++){
          const mid=(lo+hi)/2
          if(area(mid)>budget)lo=mid
          else hi=mid
        }
        t=hi
      }
      const measured=area(t),predicted=[]
      for(const i of ids){
        fields[i*9+2]=edge(i,t)
        if(fields[i*9+2]<=0)continue
        const x=position[3*i],y=position[3*i+1],z=position[3*i+2]
        velocity(x,y,z,speed,0)
        predicted.push([x+speed[0]/24,y+speed[2]/24,z-speed[1]/24])
      }
      previous.push({predicted,area:measured})
      total+=measured
    }
    return total
  }
}
