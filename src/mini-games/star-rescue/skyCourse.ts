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
  const landmark=route==='calm'?'basalt':route==='ruins'?'ivory':undefined
  // The foot of each column is on the surface (y=1), including for a
  // low-flying pilot. An overpass is a real, avoidable obstacle too.
  const tower=(x:number,y:number,style:Form,z=1)=>{
    if(landmark){
      const ry=(1-Math.max(.07,y-.2))/2
      o.objects.push({id:o.next++,kind:'tower',surface:landmark,x,y:1-ry,rx:.1,ry,vx:0,vy:0,hp:1,z,vz:-.28,style})
      return
    }
    o.objects.push({id:o.next++,kind:'tower',x,y,rx:.1,ry:.2,vx:0,vy:0,hp:1,z,vz:-.28,style})
  }
  const beacon=(x:number,y:number,z=1,star=false)=>{
    o.objects.push({id:o.next++,kind:star?'star':'relay',x,y,
      rx:star?.036:.072,ry:star?.04:.072,vx:0,vy:0,hp:1,z,vz:-.28})
  }
  if(o.tick===96){
    // The skyline gives a glimpse of the terrain before any large pair.
    tower(flip(.08),landmark?.51:.74,type)
    tower(flip(.92),landmark?.42:.29,type,.84)
  }
  if(o.tick===300){
    const crown=route==='ruins'?.40:route==='calm'?.34:y
    const stagger=route==='rings'?.15:route==='ice'?-.13:route==='vein'?.095:route==='forge'?-.08:0
    tower(x-.247,crown+stagger,'gate')
    tower(x+.247,crown-stagger,'gate')
    if(route==='ruins')o.objects.push({id:o.next++,kind:'tower',surface:'beam',style:'stack',x,y:.14,
      rx:.347,ry:.08,vx:0,vy:0,hp:1,z:1,vz:-.28})
    beacon(x,y)
    beacon(x,y,.73,true)
    // No barrage while lining up with the narrow entrance.
  }
  if(o.tick===552){
    const path=flip(side),block=path<.5?.62:.38
    tower(block,landmark?.39:.32,type)
    if(landmark)tower(path<.5?.94:.06,.56,'stack',.77)
    else {
      // Two clear approach vectors: cut inside the banks or bank outward
      // along the landmark side. Never paint an uncollidable hazard.
      const edge=path<.5?.87:.13
      if(route==='storm')tower(edge,.66,'stack',.64)
      if(route==='vein')tower(.5,.74,'spire',.78)
      if(route==='ice')tower(edge,.71,'spire')
      if(route==='mist')tower(block,.73,'spire',.62)
      if(route==='flare')tower(.49,.81,'stack',.67)
      if(route==='garden')tower(block,.72,'spire')
      if(route==='rings')tower(edge,.62,'gate',.85)
      if(route==='forge')tower(block,.76,'stack',.82)
    }
    beacon(path,.49,.74,true)
    beacon(path,.49)
  }
  if(o.tick===824){
    // A vertical change on the final approach. The bright star trail lies
    // across the open half of the passage, with a wide clear exit beyond.
    const below=y<.5,wall=below?.29:.73
    if(landmark){
      // A shallow shelf can be crossed above; when the trail descends
      // instead, the land splits and the player traverses a low channel.
      for(const column of [.17,.83])tower(column,below?.44:.56,type)
      if(!below)tower(.5,.78,'stack')
    }else{
      const opposite=below?.76:.24
      switch(route){
        case 'storm':
          tower(.25,wall,'stack');tower(.75,wall,'stack')
          tower(.5,wall,'spire',.72);break
        case 'ice':
          tower(.17,opposite,'spire');tower(.5,wall,'spire');tower(.83,opposite,'spire');break
        case 'vein':
          tower(.37,wall,'gate',.68);tower(.66,wall,'gate');break
        case 'mist':
          tower(.20,wall,'spire');tower(.8,wall,'spire',.64);break
        case 'flare':
          tower(.25,wall,'spire');tower(.5,wall,'stack');tower(.75,wall,'spire');break
        case 'garden':
          tower(.22,opposite,'spire');tower(.77,opposite,'spire')
          tower(.5,wall,'gate');break
        case 'rings':
          tower(.21,wall-.15,'gate',.72);tower(.5,wall,'gate')
          tower(.79,wall+.15,'gate',.85);break
        case 'forge':
          tower(.5,wall,'stack');tower(.81,opposite,'spire',.81);break
      }
    }
    for(const z of [.58,.78,.97])beacon(.5,below?.72:.29,z,true)
  }
}
export function courseHint(tick:number,t:(ja:string,en:string)=>string,route?:Route){
  if(route==='calm'||route==='ruins'){
    const island=route==='calm'
    if(tick<300)return island?t('いわを よけよう','Dodge the rocks'):t('とうを よけよう','Avoid the spires')
    if(tick<552)return island?t('いわの あいだの ◇へ','◇ between the rocks'):t('もんの したの ◇へ','◇ under the arch')
    if(tick<824)return island?t('いりえの ◇へ','◇ in the cove'):t('わきみちの ◇へ','◇ on the side trail')
    if(tick<1050)return t('★を おいかけよう','Follow the stars')
    return island?t('うみへ ぬけた！','Out to sea!'):t('たにを ぬけた！','Past the valley!')
  }
  if(route&&tick>=96&&tick<300){
    switch(route){
      case 'storm':return t('かみなりの とうを よけて','Dodge the storm rods')
      case 'vein':return t('ほしの ながれを みよう','Watch the star stream')
      case 'ice':return t('こおりの すきまへ','Find a gap in the ice')
      case 'mist':return t('あかりを めじるしに','Follow the beacon')
      case 'flare':return t('うかぶ しまを よけて','Dodge the sun islands')
      case 'garden':return t('きの あいだへ','Fly between the trees')
      case 'rings':return t('ななめの わを よけて','Dodge the tilted rings')
      case 'forge':return t('えんとつを よけて','Watch the stacks')
    }
  }
  if(tick<96)return t('そらを みわたそう','Look around')
  if(tick<300)return t('たてものを よけて','Avoid the towers')
  if(tick<552)return t('もんの なかの ◇へ','Find ◇ inside the gate')
  if(tick<824)return t('よこみちの ◇へ','Find ◇ beside the wall')
  if(tick<1050)return t('ほしの みちへ','Follow the stars')
  return t('ひらけた そらへ','Open sky ahead')
}
