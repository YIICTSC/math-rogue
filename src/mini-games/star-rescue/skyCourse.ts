import type {Route} from './flight'
import type {Orbit} from './orbitPhysics'

// Centre of the survey aperture, a safe alternate course, then the final
// lookout. The same route plays differently on the return from the guardian.
type Landmark={gap:number;alt:number;side:number;type:'spire'|'stack'|'gate'}
export const charts:Record<Route,Landmark>={
  calm:{gap:.52,alt:.57,side:.76,type:'spire'},
  storm:{gap:.40,alt:.39,side:.22,type:'stack'},
  vein:{gap:.61,alt:.67,side:.74,type:'gate'},
  ice:{gap:.43,alt:.66,side:.26,type:'spire'},
  mist:{gap:.58,alt:.43,side:.79,type:'spire'},
  flare:{gap:.48,alt:.32,side:.19,type:'stack'},
  garden:{gap:.42,alt:.48,side:.77,type:'spire'},
  ruins:{gap:.50,alt:.54,side:.21,type:'gate'},
  rings:{gap:.57,alt:.51,side:.29,type:'gate'},
  forge:{gap:.40,alt:.58,side:.73,type:'stack'}
}
type Form=Landmark['type']
export function survey(o:Orbit,route:Route,step:number){
  const {gap,alt,side,type}=charts[route]
  const mirror=step%6>=3, flip=(n:number)=>mirror?1-n:n
  const x=flip(gap),y=step%3===1?1-alt:alt
  const tower=(x:number,y:number,style:Form,z=1)=>{
    o.objects.push({id:o.next++,kind:'tower',x,y,rx:.1,ry:.2,vx:0,vy:0,hp:1,z,vz:-.28,style})
  }
  const beacon=(x:number,y:number,z=1,star=false)=>{
    o.objects.push({id:o.next++,kind:star?'star':'relay',x,y,
      rx:star?.036:.072,ry:star?.04:.072,vx:0,vy:0,hp:1,z,vz:-.28})
  }
  if(o.tick===96){
    // The skyline gives a glimpse of the terrain before any large pair.
    tower(flip(.08),.74,type)
    tower(flip(.92),.29,type,.84)
  }
  if(o.tick===300){
    tower(x-.247,y,'gate')
    tower(x+.247,y,'gate')
    beacon(x,y)
    beacon(x,y,.73,true)
    // No barrage while lining up with the narrow entrance.
  }
  if(o.tick===552){
    const path=flip(side),block=path<.5?.62:.38
    tower(block,.32,type)
    tower(block,.72,'stack')
    beacon(path,.49,.74,true)
    beacon(path,.49)
  }
  if(o.tick===824){
    // A vertical change on the final approach. The bright star trail lies
    // across the open half of the passage, with a wide clear exit beyond.
    const below=y<.5,wall=below?.29:.73
    for(const column of [.22,.5,.78])tower(column,wall,type)
    for(const z of [.58,.78,.97])beacon(.5,below?.72:.29,z,true)
  }
}
export function courseHint(tick:number,t:(ja:string,en:string)=>string){
  if(tick<96)return t('そらを みわたそう','Look around')
  if(tick<300)return t('たてものを よけて','Avoid the towers')
  if(tick<552)return t('もんの なかの ◇へ','Find ◇ inside the gate')
  if(tick<824)return t('よこみちの ◇へ','Find ◇ beside the wall')
  if(tick<1050)return t('ほしの みちへ','Follow the stars')
  return t('ひらけた そらへ','Open sky ahead')
}
