import {fieldMoveSeconds,installFieldBattleEffects,type FieldMoveCue} from './fieldBattleEffects'
import {fieldReaction} from './fieldBehavior'
import {installFieldNpcVisuals} from './fieldNpcVisual'
import type {FieldNpcActor} from './fieldNpcCast'
import type {ManualFieldMotion} from './continuousFieldMovement'
import {useEffect,useRef,useState} from 'react'
import type * as Three from 'three'
import {installRegionalAnnexLandscape,installRegionalSigns} from './regionalAnnexLandscape'
import type {AnnexPosition,RegionalAnnex} from './regionalAnnex'
import {installRidgeLandscape,ridgeHeight} from './ridgeLandscape'
import {installCraterLandscape} from './craterLandscape'
import {craterHeight,type CraterCell} from './craterAnnex'
import {installOpenFieldLandscape} from './openFieldLandscape'
import {installFieldBoundary} from './fieldBoundaryScene'
import type {FieldBoundary} from './openFieldRoutes'
import {installRyuseiLandscape} from './ryuseiLandscape'
import {installHoshiyomiLandscape} from './hoshiyomiLandscape'
import {installShiroganeLandscape} from './shiroganeLandscape'
import {installGurenLandscape} from './gurenLandscape'
import {installRaimeiLandscape} from './raimeiLandscape'
import {installIwamineLandscape} from './iwamineLandscape'
import {installSchoolLandscape} from './schoolLandscape'
import {installMikagamiLandscape} from './mikagamiLandscape'
import type {loadForestSenior} from './forestSenior'

type Actor={id:string;x:number;y:number;near:boolean}
export type ForestBattleView={foeId:string;allyId:string;action?:import('./monsterModels').Motion;actionKey?:number|string;move?:FieldMoveCue}
export type OpenFieldLook={yaw:number;pitch:number}
export type OpenFieldPicker=(clientX:number,clientY:number)=>{x:number;y:number}|null
import {isLegendVisual} from './legendCreature'
import {legendEvidenceMeshes} from './legendEvidenceModel'

type Props={areaKey:string;fieldPeople?:readonly FieldNpcActor[];researchTrail?:{x:number;y:number;legendId?:string};regionalAnnex?:RegionalAnnex;regionalPassages?:readonly AnnexPosition[];boundary?:FieldBoundary;manualMotionRef?:React.MutableRefObject<ManualFieldMotion|null>;wakeFieldRef?:React.MutableRefObject<(()=>void)|null>;crater?:boolean;craterLinks?:readonly CraterCell[];ridge?:boolean;immersive?:boolean;look?:OpenFieldLook;pickRef?:React.MutableRefObject<OpenFieldPicker|null>;dragon?:Parameters<typeof installRyuseiLandscape>[4];stars?:Parameters<typeof installHoshiyomiLandscape>[4];snow?:Parameters<typeof installShiroganeLandscape>[4];volcano?:Parameters<typeof installGurenLandscape>[4];city?:Parameters<typeof installRaimeiLandscape>[4];mine?:Parameters<typeof installIwamineLandscape>[4];campus?:Parameters<typeof installSchoolLandscape>[4];river?:Parameters<typeof installMikagamiLandscape>[4];battleView?:ForestBattleView;dashReaction?:boolean;x:number;y:number;dx:number;dy:number;moving:boolean;stepMs?:number
  trees:number[][];time:'dawn'|'day'|'dusk'|'night';sky:'clear'|'rain'|'fog';actors:Actor[]
  onReady:()=>void;onFailure:()=>void}
type Senior=Awaited<ReturnType<typeof loadForestSenior>>
type Engine=typeof Three
const sin60=Math.sqrt(.75)
// One unit is a board cell, not a second world. North stays up. Compensate
// camera foreshortening so the signed error at either end is <0.03 cells.
const xOf=(x:number)=>x-7
const zOf=(y:number)=>(y-4.5)/sin60
const hill=(y:number)=>(4.5-y)*.012

// Draw all the brushwork once, including the shadows under the trees.
// This trail is decorative: only Meadow may decide which steps are legal.
function paintFloor(trees:number[][]){
  const image=document.createElement('canvas')
  image.width=1200;image.height=880
  const ctx=image.getContext('2d')
  if(!ctx)throw Error('No surface')
  const c=ctx
  c.scale(80,80);c.translate(.5,1.5)
  c.fillStyle='#569456';c.fillRect(-.5,-1.5,15,11)
  let n=943
  const roll=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  function spot(x:number,y:number,w:number,h:number,color:string,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  for(let i=0;i<165;i++){
    const x=roll()*15-.5,y=roll()*11-1.5
    spot(x,y,roll()*2+.2,roll()+.2,i%3?'#bcde563c':'#12645636',-.5)
  }
  for(const [x,y] of trees)spot(x,y,.94,.77,'#114f4528')
  c.beginPath();c.moveTo(-1,5.08);c.bezierCurveTo(2.7,4.9,4,5.5,4.19,4.02)
  c.bezierCurveTo(4.35,2.29,6.56,2.47,6.98,3.5)
  c.bezierCurveTo(7.88,5.72,10.69,4.42,11.16,5.95)
  c.lineCap='round'
  for(const [w,color] of [[1.23,'#678940'],[1.06,'#b6915d'],[.92,'#ebc487'],[.65,'#f6d8a3']] as const){
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  for(let i=0;i<1290;i++){
    const x=roll()*15-.5,y=roll()*11-1.5,a=roll()*6
    if(c.isPointInStroke((x+.5)*80,(y+1.5)*80)){
      spot(x,y,.02+roll()*.055,.023,'#b080555c',a*.1)
    }else{
      spot(x,y,.025,.072,i%2?'#fafb9552':'#074b3628',a)
      if(i%23===0){
        for(let j=0;j<5;j++)spot(x+Math.cos(1.257*j)*.052,y+Math.sin(1.257*j)*.05,.039,.039,i%3?'#fffbdd':'#fab1a0')
        spot(x,y,.035,.035,'#f6b83c')
      }
    }
  }
  for(const [x,y] of trees){
    spot(x+.17,y+.12,.72,.44,'#14453455',.25)
    spot(x,y,.47,.31,'#1339316b')
  }
  return image
}

function landscape(T:Engine,scene:Three.Scene,trees:number[][]){
  const map=new T.CanvasTexture(paintFloor(trees))
  map.colorSpace=T.SRGBColorSpace
  const ground=new T.PlaneGeometry(15,11/sin60).rotateX(-Math.PI/2).translate(0,0,-.5/sin60)
  const v=ground.attributes.position
  for(let i=0;i<v.count;i++)v.setY(i,-v.getZ(i)*sin60*.012)
  scene.add(new T.Mesh(ground,new T.MeshLambertMaterial({map})))
  const bark=new T.InstancedMesh(new T.CylinderGeometry(.12,.214,.69,6),new T.MeshLambertMaterial({color:0x773e27}),trees.length)
  const canopy=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),trees.length*4)
  const dummy=new T.Object3D(),color=new T.Color()
  scene.add(bark,canopy)
  const palettes=[[0x075544,0x127352,0x32904d,0x7cc754],[0x0a6144,0x298145,0x539d41,0xa9cf56],[0x104944,0x12674a,0x2b9667,0x67b065]]
  const offsets=[[0,.69,.07,.59,.42],[-.19,.88,-.04,.45,.45],[.19,.99,0,.4,.42],[-.05,1.24,-.09,.35,.35]]
  for(let i=0;i<trees.length;i++){
    const [x,y]=trees[i]
    dummy.position.set(xOf(x),hill(y)+.33,zOf(y));dummy.updateMatrix();bark.setMatrixAt(i,dummy.matrix)
    for(let k=0;k<4;k++)canopy.setColorAt(i*4+k,color.setHex(palettes[(x+2*y)%3][k]))
  }
  // Lower only a crown immediately south of a traveller, never its obstacle.
  function clearView(px:number,py:number,_blend=0,eye?:Three.Vector3){
    const ax=xOf(px),az=zOf(py),ay=hill(py)+.48
    const vx=(eye?.x??ax)-ax,vz=(eye?.z??az)-az,len=vx*vx+vz*vz
    for(let i=0;i<trees.length;i++){
      const [x,y]=trees[i]
      const tx=xOf(x)-ax,tz=zOf(y)-az
      const t=len>0?(tx*vx+tz*vz)/len:0
      const occludes=eye&&t>.07&&t<1.17&&Math.hypot(tx-t*vx,tz-t*vz)<.87&&
        ay+(eye.y-ay)*Math.min(1,t)<hill(y)+1.63
      const h=eye?(occludes?.23:1):Math.abs(x-px)<.67&&y>py&&y-py<1.48?.53:1
      const scale=.94+((x*17+y*7)%8)*.016
      for(let k=0;k<4;k++){
        const [dx,b,dz,w,r]=offsets[k]
        dummy.position.set(xOf(x)+dx,hill(y)+b*h,zOf(y)+dz)
        dummy.scale.set(w*scale,r*h,w*scale)
        dummy.rotation.set(.13*i,.84*i+k,.17*k)
        dummy.updateMatrix();canopy.setMatrixAt(i*4+k,dummy.matrix)
      }
    }
    canopy.instanceMatrix.needsUpdate=true
  }
  const post=new T.Mesh(new T.BoxGeometry(.13,.84,.14),new T.MeshLambertMaterial({color:0x905333}))
  post.position.set(xOf(1),hill(5)+.42,zOf(5));scene.add(post)
  const arrow=new T.Shape()
  arrow.moveTo(-.62,0);arrow.lineTo(-.22,.32);arrow.lineTo(-.22,.19);arrow.lineTo(.48,.19)
  arrow.lineTo(.48,-.19);arrow.lineTo(-.22,-.19);arrow.lineTo(-.22,-.32);arrow.closePath()
  const sign=new T.Mesh(new T.ExtrudeGeometry(arrow,{depth:.075,bevelSize:.028,bevelThickness:.025,bevelSegments:1}),new T.MeshLambertMaterial({color:0xffda77}))
  sign.rotation.x=-.79;sign.position.set(xOf(1),.72,zOf(5)+.11);scene.add(sign)
  return clearView
}

function forest(T:Engine,canvas:HTMLCanvasElement,scene:Three.Scene,senior:Senior,
                models:typeof import('./monsterModels'),initial:Props){
  const {sculptMonster:sculpt,isSpecies}=models
  const ridge=initial.ridge?installRidgeLandscape(T,scene,{xOf,zOf,hill},initial.trees):undefined
  const crater=initial.crater?installCraterLandscape(T,scene,{xOf,zOf,hill}):undefined
  const annex=ridge??crater
  const yAt=(x:number,y:number)=>crater?craterHeight(x,y):ridge?ridgeHeight(x,y):hill(y)
  const fieldPeople=installFieldNpcVisuals(T,scene,(x,y)=>[xOf(x),yAt(x,y),zOf(y)])
  const worldHeight=(wx:number,wz:number)=>yAt(wx+7,wz*sin60+4.5)
  const clearView=initial.regionalAnnex?installRegionalAnnexLandscape(T,scene,{xOf,zOf,hill},initial.regionalAnnex):annex?annex.clearView:initial.dragon?installRyuseiLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.dragon):initial.stars?installHoshiyomiLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.stars):initial.snow?installShiroganeLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.snow):initial.volcano?installGurenLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.volcano):initial.city?installRaimeiLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.city):initial.mine?installIwamineLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.mine):initial.river?installMikagamiLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.river):initial.campus?installSchoolLandscape(T,scene,{xOf,zOf,hill},initial.trees,initial.campus):landscape(T,scene,initial.trees)
  // Battle, chase view and overhead board share the same field and renderer.
  const hasOpenField=!!initial.immersive
  if(hasOpenField)installOpenFieldLandscape(T,scene,initial.dragon?'dragon':initial.stars?'stars':initial.snow?'snow':initial.volcano?'volcano':initial.city?'city':initial.mine?'mine':initial.river?'water':initial.campus?'campus':'forest')
  if(hasOpenField&&initial.regionalPassages?.length)installRegionalSigns(T,scene,{xOf,zOf,hill},initial.regionalPassages)
  if(hasOpenField&&initial.boundary)installFieldBoundary(T,scene,{xOf,zOf,hill},initial.boundary)
  if(!crater&&initial.volcano&&initial.craterLinks?.length){
   const post=new T.BoxGeometry(.10,.50,.095),plate=new T.BoxGeometry(.64,.14,.09)
   const wood=new T.MeshLambertMaterial({color:0x665956}),orange=new T.MeshLambertMaterial({color:0xffc774}),blue=new T.MeshLambertMaterial({color:0x9bd7d1})
   initial.craterLinks.forEach(({x,y},i)=>{
    const z=zOf(y)-.34,base=hill(y),a=new T.Mesh(post,wood),b=new T.Mesh(plate,i?blue:orange)
    a.position.set(xOf(x),base+.25,z);b.position.set(xOf(x),base+.47,z);scene.add(a,b)
   })
  }
  const follow=new T.PerspectiveCamera(50,1,.07,95)
  const lookAt=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2(),intersection=new T.Vector3()
  const ground=new T.Plane(new T.Vector3(0,1,.012*sin60).normalize(),0)
  const skyColor=initial.dragon?0xb1d4e2:initial.stars?0x8992b6:initial.sky==='fog'?0xb4cdd3:initial.sky==='rain'?0x879ea9:initial.time==='night'?0x3c577b:initial.time==='dusk'?0xd6b6bd:initial.time==='dawn'?0xd6d7c1:initial.snow?0xbecfdf:initial.mine?0xcbd8df:initial.volcano?0xded0bd:0xb8d9e5
  const openFog=new T.Fog(skyColor,initial.sky==='fog'?9:16,initial.sky==='fog'?38:56),openSky=new T.Color(skyColor)
  let panorama=false,walked=false,campusOccluded=false
  const picker:OpenFieldPicker=(cx,cy)=>{
    if(!panorama)return null
    const rect=canvas.getBoundingClientRect()
    if(!rect.width||!rect.height||cx<rect.left||cx>=rect.right||cy<rect.top||cy>=rect.bottom)return null
    ndc.set(2*(cx-rect.left)/rect.width-1,1-2*(cy-rect.top)/rect.height)
    ray.setFromCamera(ndc,follow)
    if(annex){
      const hit=ray.intersectObject(annex.terrain,false)[0]
      if(!hit)return null
      intersection.copy(hit.point)
    }else if(!ray.ray.intersectPlane(ground,intersection))return null
    const x=Math.round(intersection.x+7),y=Math.round(intersection.z*sin60+4.5)
    return x>=0&&x<15&&y>=0&&y<10?{x,y}:null
  }
  const camera=new T.OrthographicCamera(-7.5,7.5,5.75,-5,.2,40)
  camera.position.set(0,20*sin60,10);camera.lookAt(0,0,0)
  const dark=!!initial.stars||initial.time==='night',evening=initial.time==='dusk',morning=initial.time==='dawn'
  const key=new T.DirectionalLight(dark?0x9eb4ff:evening?0xffae69:morning?0xffe0ab:0xfff4d8,dark?1.18:1.94)
  key.position.set(evening?5:-5,8,4)
  scene.add(key,new T.HemisphereLight(dark?0x92b7ef:0xf7ffff,dark?0x3b4167:0xe0cd95,dark?1.36:1.8))
  const contact=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({transparent:true,color:0x15352c,opacity:.43,depthWrite:false}))
  contact.scale.set(.34,.24,1);contact.rotation.x=-Math.PI/2
  scene.add(contact,senior.root)
  const trace=new T.Group()
  const traceRing=new T.Mesh(new T.RingGeometry(.19,.24,24),new T.MeshBasicMaterial({color:0xc4fee9,side:T.DoubleSide}))
  traceRing.rotation.x=-Math.PI/2
  trace.add(traceRing)
  const traceGem=new T.Mesh(new T.OctahedronGeometry(.083),new T.MeshBasicMaterial({color:0xe3ffca}))
  traceGem.position.y=.24
  trace.add(traceGem)
  trace.visible=false
  scene.add(trace)
  let legendEvidence:ReturnType<typeof legendEvidenceMeshes>|undefined
  function spawn(a:Actor & {id:Parameters<typeof sculpt>[0]}){
    const m=sculpt(a.id),root=new T.Group()
    m.pose(.2,'idle',1)
    const size=Math.max(m.size.x,m.size.y,m.size.z)
    const ring=new T.Mesh(new T.RingGeometry(.435,.455,30),new T.MeshBasicMaterial({
      color:a.id==='lantern'?0xfffbb3:0xffefad,transparent:true,opacity:.44,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
    }))
    ring.rotation.x=-Math.PI/2;ring.position.set(xOf(a.x),yAt(a.x,a.y)+.018,zOf(a.y))
    const shadow=contact.clone();shadow.position.copy(ring.position)
    root.add(m.parent);scene.add(root,shadow,ring)
    return {m,root,ring,shadow,size}
  }
  const life=new Map<Actor['id'],ReturnType<typeof spawn>>()
  function removeActor(id:Actor['id']){
    const actor=life.get(id)
    if(!actor)return
    actor.root.traverse(obj=>{if(obj instanceof T.Mesh){obj.geometry.dispose();[obj.material].flat().forEach(m=>m.dispose())}})
    actor.ring.geometry.dispose();actor.ring.material.dispose()
    scene.remove(actor.root,actor.shadow,actor.ring)
    life.delete(id)
  }
  // Combat is a presentation change inside this scene, not a second stage.
  const elevation=new T.Vector3(0,20*sin60,10), target=new T.Vector3(), focus=new T.Vector3(), combatElevation=new T.Vector3()
  let battleShot:'shoulder'|'ally-close'|'foe-close'='shoulder'
  const team=new T.Group()
  scene.add(team)
  type Member={m:ReturnType<typeof sculpt>;root:Three.Group}
  let combatants:Member[]=[],signature='',generation=0
  function clearTeam(){
    generation++
    const releases:(()=>void)[]=[]
    team.traverse(o=>{if(o.userData.releaseChalk)releases.push(o.userData.releaseChalk)})
    releases.forEach(dispose=>dispose())
    const geometries=new Set<Three.BufferGeometry>(),materials=new Set<Three.Material>()
    team.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);[o.material].flat().forEach(m=>materials.add(m))}})
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
    team.clear()
    combatants=[]
  }
  let effects:ReturnType<typeof installFieldBattleEffects>|undefined
  function prepare(b:ForestBattleView|undefined,wake:()=>void){
    const key=b?b.foeId+'/'+b.allyId:''
    if(signature===key)return
    signature=key
    clearTeam()
    if(!b)return
    const ticket=generation
    combatants=[b.allyId,b.foeId].flatMap((id,i)=>{
      if(!isSpecies(id))return []
      const root=new T.Group()
      team.add(root)
      const m=sculpt(id,()=>()=>{
        if(ticket===generation)wake()
      },()=>{if(ticket===generation){root.visible=false;wake()}})
      const bounds=Math.max(m.size.x,m.size.y,m.size.z)
      root.scale.setScalar((i?1.2:1.03)/bounds)
      root.userData.isFoe=!!i
      root.add(m.parent)
      return [{m,root}]
    })
  }
  function resize(){
    const dpr=Math.min(1.75,devicePixelRatio||1,1344/Math.max(1,canvas.clientWidth))
    return [Math.round(canvas.clientWidth*dpr),Math.round(canvas.clientHeight*dpr)] as const
  }
  const landscapeScreen=matchMedia('(orientation: landscape)')
  const bounds=new T.Box3(), measureBox=new T.Box3(), point=new T.Vector3()
  function secureProjection(safe:readonly [number,number],halfHeight:number,halfWidth:number,baseZoom:number,blend:number){
    // Include the senior and the two models, never background decoration.
    bounds.makeEmpty()
    for(const root of [senior.root,...combatants.map(c=>c.root)]){
      if(!root.visible)continue
      measureBox.setFromObject(root)
      if(measureBox.isEmpty())continue
      for(let i=0;i<8;i++){
        point.set(i&1?measureBox.max.x:measureBox.min.x,i&2?measureBox.max.y:measureBox.min.y,i&4?measureBox.max.z:measureBox.min.z)
        bounds.expandByPoint(point.applyMatrix4(camera.matrixWorldInverse))
      }
    }
    if(bounds.isEmpty())return
    const fraction=safe[1]-safe[0],span=Math.max(.001,bounds.max.y-bounds.min.y)
    const horizontalSpan=Math.max(.001,Math.abs(bounds.min.x),Math.abs(bounds.max.x))
    const zoom=Math.min(baseZoom,(2*halfHeight*fraction)/span,.91*halfWidth/horizontalSpan)
    const viewCenter=(bounds.max.y+bounds.min.y)*.5+(safe[0]+safe[1]-1)*halfHeight/zoom
    camera.zoom=1+(zoom-1)*blend
    camera.top+=viewCenter*blend
    camera.bottom+=viewCenter*blend
    camera.updateProjectionMatrix()
  }
  function pose(p:Props,x:number,y:number,phase:number,moving:boolean,arc:number,cameraBlend:number,clock:number,battleAge:number,quietMotion:boolean,wake:()=>void,safe?:readonly [number,number]){
    fieldPeople.sync(p.fieldPeople??[],x,y,wake,!!p.battleView)
    senior.pose(phase,moving&&cameraBlend===0?(p.stepMs===73?'run':'walk'):'idle')
    senior.root.position.set(xOf(x),yAt(x,y),zOf(y))
    senior.root.rotation.y=Math.atan2(p.dx,p.dy)
    if(p.x!==initial.x||p.y!==initial.y||moving)walked=true
    prepare(p.battleView,wake)
    panorama=hasOpenField&&!!p.immersive&&!p.battleView&&cameraBlend===0
    scene.fog=panorama?openFog:null
    scene.background=panorama?openSky:null
    if(panorama){
      const yaw=p.look?.yaw??0,pitch=Math.max(-.16,Math.min(.40,p.look?.pitch??0))
      const cx=senior.root.position.x,cz=senior.root.position.z,cy=senior.root.position.y
      const sx=Math.sin(yaw),sz=Math.cos(yaw)
      const distance=3.78
      follow.position.set(cx+sx*distance,cy+1.68+3*pitch,cz+sz*distance)
      if(annex)follow.position.y=Math.max(follow.position.y,worldHeight(follow.position.x,follow.position.z)+1.31)
      if(!walked)senior.root.rotation.y=Math.atan2(-sx,-sz)
      lookAt.set(cx-sx*2.42,cy+.76-pitch*.32,cz-sz*2.42)
      follow.lookAt(lookAt)
      follow.aspect=Math.max(1,canvas.width)/Math.max(1,canvas.height)
      follow.fov=follow.aspect<1?56:50
      follow.updateProjectionMatrix()
      follow.updateMatrixWorld(true)
    }
    const occlusion=clearView(x,y,cameraBlend,panorama?follow.position:undefined)
    campusOccluded=!!initial.campus&&!initial.regionalAnnex&&Boolean(occlusion)
    focus.set(xOf(Math.max(2,Math.min(12,x))),0,zOf(Math.max(1,Math.min(8,y))))
    focus.y=annex?worldHeight(focus.x,focus.z):hill(y)
    // Models face +Z locally (field convention). The trainer uses the same
    // line as their creature but stays outside the two opposing positions.
    const rightSideX=1.01,rightSideZ=-.28
    const facing=Math.atan2(rightSideX,rightSideZ)
    senior.root.position.x+=(focus.x-1.81-senior.root.position.x)*cameraBlend
    senior.root.position.z+=(focus.z+.56-senior.root.position.z)*cameraBlend
    if(annex)senior.root.position.y=worldHeight(senior.root.position.x,senior.root.position.z)
    senior.root.rotation.y+=Math.atan2(Math.sin(facing-senior.root.rotation.y),Math.cos(facing-senior.root.rotation.y))*cameraBlend
    contact.position.copy(senior.root.position);contact.position.y+=.018
    const cue=p.battleView?.move
    // One restrained in-and-out move per cue, with no abrupt cuts or idle orbit.
    // Hit and support cues share the same actor-aware timing as the visible VFX.
    const sm=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
    const close=cue&&!quietMotion?sm(battleAge/.17)*sm((fieldMoveSeconds-battleAge)/.26):0
    const side=cue?.side==='foe'?1:-1
    battleShot=close>.21?(side>0?'foe-close':'ally-close'):'shoulder'
    // Cheated over the allied shoulder so the near creature never hides its opponent.
    combatElevation.set(-9.4+close*(side>0?4:-2),8.5-close*.95,15.8+close*(side<0?-1:1))
    target.copy(focus);target.x+=-.16+side*.44*close;target.y+=.35+close*.2;target.z-=side*.11*close
    target.multiplyScalar(cameraBlend)
    camera.position.copy(elevation).lerp(combatElevation,cameraBlend).add(target)
    camera.lookAt(target)
    // Keep the exact board projection during exploration (pointer-to-cell math).
    // The battle shot instead uses isotropic projection for its real canvas ratio.
    const aspect=Math.max(1,canvas.width)/Math.max(1,canvas.height)
    const halfHeight=Math.max(2.07,4.3/aspect)
    const halfWidth=halfHeight*aspect
    camera.left=-7.5+(7.5-halfWidth)*cameraBlend
    camera.right=7.5+(halfWidth-7.5)*cameraBlend
    // On a short landscape display, frame the full party between HP and cards.
    // A vertical lens shift and a wider shot keep the same view ratio and terrain.
    const shortLandscape=aspect>1.2&&landscapeScreen.matches?Math.max(0,Math.min(1,(420-canvas.clientHeight)/150)):0
    const fit=landscapeScreen.matches&&safe&&p.battleView
    const verticalShift=fit?0:-.12*shortLandscape*cameraBlend
    camera.top=5.75+(halfHeight-5.75)*cameraBlend+verticalShift
    camera.bottom=-5+(-halfHeight+5)*cameraBlend+verticalShift
    const battleZoom=(1.95-.87*shortLandscape)*(1+close*(1-.57*shortLandscape)*.29)
    camera.zoom=1+cameraBlend*(battleZoom-1)
    camera.updateProjectionMatrix()
    const battleProgress=quietMotion?1:Math.min(1,battleAge/.69)
    for(const {m,root} of combatants){
      const side=root.userData.isFoe?1:-1
      root.position.set(focus.x+side*rightSideX,focus.y+.04,focus.z+side*rightSideZ)
      if(annex)root.position.y=worldHeight(root.position.x,root.position.z)+.04
      root.rotation.y=facing+(side>0?Math.PI:0)
      m.pose(clock,side<0?p.battleView?.action??'idle':'idle',battleProgress)
    }
    if(fit){camera.updateMatrixWorld(true);secureProjection(safe,halfHeight,halfWidth,battleZoom,cameraBlend)}
    if(p.battleView?.move&&!effects)effects=installFieldBattleEffects(T,scene)
    effects?.(p.battleView?.move,combatants.find(c=>!c.root.userData.isFoe)?.root.position,
      combatants.find(c=>c.root.userData.isFoe)?.root.position,camera,battleAge,quietMotion)
    const trail=p.researchTrail
    const legendId=trail?.legendId&&isLegendVisual(trail.legendId)?trail.legendId:undefined
    trace.visible=!!trail&&!p.battleView&&!legendId
    if(trail)trace.position.set(xOf(trail.x),yAt(trail.x,trail.y)+.03,zOf(trail.y))
    if(legendId&&!legendEvidence){legendEvidence=legendEvidenceMeshes(T);scene.add(legendEvidence.root)}
    if(legendEvidence){
      legendEvidence.root.visible=!!legendId&&!p.battleView
      if(trail&&legendId){legendEvidence.show(legendId);legendEvidence.root.position.copy(trace.position)}
    }
    for(const id of life.keys())if(!p.actors.some(a=>a.id===id))removeActor(id)
    for(const a of p.actors){
      if(!isSpecies(a.id))continue
      let item=life.get(a.id)
      if(!item){item=spawn({...a,id:a.id});life.set(a.id,item)}

      const {m,root,ring,shadow,size}=item
      const near=a.near
      root.visible=!p.battleView||a.id!==p.battleView.foeId
      ring.visible=!p.battleView&&!!near
      ring.position.set(xOf(a.x),yAt(a.x,a.y)+.018,zOf(a.y))
      shadow.position.copy(ring.position);shadow.visible=root.visible
      const same=Math.abs(a.x-x)<.7&&Math.abs(a.y-y)<.67
      const toward=a.x>x?-1:1
      const response=!p.battleView?fieldReaction(a.id,near,!!p.dashReaction):undefined
      root.position.set(xOf(a.x)+(same?-.42*toward:0),yAt(a.x,a.y)+.04+(response?.lift??0),zOf(a.y))
      root.scale.setScalar((same?.72:a.id==='lantern'?1.25:1.08)*(response?.scale??1)/size)
      root.rotation.y=toward*((near?.44:.19)+(response?.turn??0))
      root.rotation.x=(a.id==='spore'?-.32:-.52)+(response?.lean??0)
      m.pose(.22+arc*.18,response?.pose??'idle',1)
      if('displayField' in m)m.displayField(near?.65:1,a.id==='lantern'?.97:.68)
    }
  }
  return {get camera(){return panorama?follow:camera},resize,pose,clearTeam,clearPeople:fieldPeople.dispose,peopleState:fieldPeople.state,picker,get battleShot(){return battleShot},get campusOccluded(){return campusOccluded},get immersive(){return panorama}}
}

// Read only accepted Meadow steps; no private navigation, save or game clock.
export default function ForestStage(props:Props){
 const node=useRef<HTMLCanvasElement>(null),live=useRef(props),update=useRef<((p:Props)=>void)|null>(null)
 const [ready,show]=useState(false)
 const layoutKey=(p:Props)=>[p.areaKey,p.boundary?.locked,p.time,p.sky,p.craterLinks?.length,p.immersive,p.mine?.open,p.city?.open,p.volcano?.open,p.snow?.open,p.stars?.open,p.dragon?.open].join(':')
 useEffect(()=>{live.current=props;update.current?.(props)})
 useEffect(()=>{
   const canvas=node.current
   if(!canvas)return
   let stopped=false,teardown=()=>{},hero:Senior|undefined,frame=0
   show(false)
   const timer=window.setTimeout(fail,12000)
   function stop(){
     if(stopped)return
     stopped=true;update.current=null;cancelAnimationFrame(frame);clearTimeout(timer)
     canvas?.removeEventListener('webglcontextlost',fail)
     teardown()
   }
   function fail(){if(!stopped){stop();show(false);live.current.onFailure()}}
   canvas.addEventListener('webglcontextlost',fail)
   async function start(surface:HTMLCanvasElement){
     const [T,models,{loadForestSenior}]=await Promise.all([import('three'),import('./monsterModels'),import('./forestSenior')])
     if(stopped)return
     const context=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
     if(!context)return fail()
     const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
     teardown=release
     const renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
     let scene=new T.Scene()
     let detach=()=>{}
     function disposeScene(){
       if(hero)scene.remove(hero.root)
       const geos=new Set<Three.BufferGeometry>(),mats=new Set<Three.Material>()
       scene.traverse(obj=>{
         if(obj instanceof T.InstancedMesh)obj.dispose()
         if(obj instanceof T.Mesh){
           geos.add(obj.geometry)
           for(const m of [obj.material].flat())mats.add(m)
         }
       })
       geos.forEach(g=>g.dispose());mats.forEach(m=>{if('map' in m&&m.map instanceof T.Texture)m.map.dispose();m.dispose()})
     }
     teardown=()=>{detach();disposeScene();hero?.dispose();renderer.dispose();release()}
     hero=await loadForestSenior()
     if(stopped){hero.dispose();return}
     let current=live.current,prev=current,start=-1,step=0,visible=true,first=true
     const senior=hero
     let stage=forest(T,surface,scene,senior,models,current)
     if(current.pickRef)current.pickRef.current=stage.picker
     let blend=current.battleView?1:0,viewFrom=blend,viewStart=-1,battleStart=current.battleView?performance.now():-1
     const reduced=matchMedia('(prefers-reduced-motion: reduce)')
     let safe:readonly [number,number]|undefined,slot:HTMLElement|null=null,layoutDirty=true
     const invalidateLayout=()=>{layoutDirty=true;wake()}
     const battleLayout=new ResizeObserver(invalidateLayout)
     const game=surface.closest('.gm-game')
     if(game)battleLayout.observe(game)
     function measureSafeArea(){
       if(!layoutDirty)return
       layoutDirty=false
       const next=game?.querySelector<HTMLElement>('.gm-battle[data-seamless-battle] .gm-view')??null
       if(next!==slot){if(slot)battleLayout.unobserve(slot);slot=next;if(slot)battleLayout.observe(slot)}
       if(!slot)return // Results retain the last valid shot.
       const rect=surface.getBoundingClientRect(),opening=slot.getBoundingClientRect()
       if(rect.height<=0)return
       const inTop=Math.max(rect.top,opening.top)+6,inBottom=Math.min(rect.bottom,opening.bottom)-6
       if(inBottom>inTop+20)safe=[(inTop-rect.top)/rect.height,(inBottom-rect.top)/rect.height]
     }
     function draw(now:number){
       frame=0
       if(stopped||document.hidden||!visible)return
       try{
         const [w,h]=stage.resize()
         if(!w||!h)return
         if(surface.width!==w||surface.height!==h)renderer.setSize(w,h,false)
         const t=start<0||reduced.matches?1:Math.max(0,Math.min(1,(now-start)/(current.stepMs||136)))
         const manual=current.battleView?null:current.manualMotionRef?.current
         const x=manual?.x??prev.x+(current.x-prev.x)*t,y=manual?.y??prev.y+(current.y-prev.y)*t
         const transition=reduced.matches||viewStart<0?1:Math.min(1,Math.max(0,(now-viewStart)/420))
         const eased=transition*transition*(3-2*transition)
         blend=viewFrom+((current.battleView?1:0)-viewFrom)*eased
         if(current.battleView)measureSafeArea()
         const age=battleStart<0?1:Math.max(0,(now-battleStart)/1000)
         const pose=manual?{...current,dx:manual.dx,dy:manual.dy,stepMs:manual.running?73:136}:current
         stage.pose(pose,x,y,manual?.phase??(1+step+(t-1)*.5)%1,manual?.moving??t<1,manual?Math.sin(Math.PI*manual.phase):Math.sin(Math.PI*t),blend,reduced.matches?0:age,age,reduced.matches,wake,safe)
         if(current.battleView?.move&&age<fieldMoveSeconds){
           const {side,kind,damaging}=current.battleView.move
           surface.dataset.fieldMoveEffect=side+':'+(damaging?'attack':kind)
         }else delete surface.dataset.fieldMoveEffect
         if(current.battleView)surface.dataset.fieldBattleCamera=stage.battleShot
         else delete surface.dataset.fieldBattleCamera
         surface.dataset.fieldPeople=current.battleView?'':stage.peopleState()
         if(stage.campusOccluded)surface.dataset.campusOcclusion='cutaway'
         else delete surface.dataset.campusOcclusion
         surface.dataset.projection=stage.immersive?'perspective':'board'
         renderer.render(scene,stage.camera)
         if(first&&!context!.isContextLost()){
           first=false;clearTimeout(timer);show(true);live.current.onReady()
         }
         if(t<1||transition<1||(!!current.battleView&&!reduced.matches&&age<.69)||(!!current.battleView?.move&&age<fieldMoveSeconds))wake()
       }catch{fail()}
     }
     function wake(){if(!frame&&!stopped)frame=requestAnimationFrame(draw)}
     if(current.wakeFieldRef)current.wakeFieldRef.current=wake
     update.current=p=>{
       // The quiz can hide this canvas before another frame is drawn.
       if(!p.battleView?.move)delete surface.dataset.fieldMoveEffect
       const areaChanged=p.areaKey!==current.areaKey
       if(layoutKey(p)!==layoutKey(current)){
         try{
           // Swap terrain inside the same renderer/canvas; the previous frame
           // stays visible until the new terrain is ready to render.
           stage.clearTeam();stage.clearPeople();disposeScene()
           scene=new T.Scene()
           stage=forest(T,surface,scene,senior,models,p)
           if(p.pickRef)p.pickRef.current=stage.picker
         }catch{fail();return}
         layoutDirty=true
         wake()
       }
       const moved=p.x!==current.x||p.y!==current.y
       const battleEnteredOrLeft=!!p.battleView!==!!current.battleView
       const newAction=battleEnteredOrLeft||p.battleView?.actionKey!==current.battleView?.actionKey
       // A parent render rebuilds the move and its marks. Only a new action
       // serial can restart the animation clock, not a fresh object.
       const battleChanged=newAction||!!p.battleView?.move!==!!current.battleView?.move||
         p.battleView?.action!==current.battleView?.action||
         p.battleView?.allyId!==current.battleView?.allyId||p.battleView?.foeId!==current.battleView?.foeId
       if(battleEnteredOrLeft){viewFrom=blend;viewStart=performance.now()}
       if(newAction)battleStart=p.battleView?performance.now():-1
       if(battleChanged)layoutDirty=true
       if(!p.battleView){safe=undefined;layoutDirty=true;if(slot){battleLayout.unobserve(slot);slot=null}}
       const lookChanged=p.look?.yaw!==current.look?.yaw||p.look?.pitch!==current.look?.pitch
       const changed=p.fieldPeople!==current.fieldPeople||lookChanged||battleChanged||moved||p.dx!==current.dx||p.dy!==current.dy||p.moving!==current.moving||p.dashReaction!==current.dashReaction||
         p.researchTrail?.x!==current.researchTrail?.x||p.researchTrail?.y!==current.researchTrail?.y||p.researchTrail?.legendId!==current.researchTrail?.legendId||
         p.actors.length!==current.actors.length||p.actors.some((a,i)=>{
           const old=current.actors[i]
           return !old||a.id!==old.id||a.x!==old.x||a.y!==old.y||a.near!==old.near
         })
       if(areaChanged){
         // Neighboring main fields share east/west road at y=5. Finish the
         // stride from the incoming side, never tween across two local grids.
         const adjacent=!reduced.matches&&p.areaKey.endsWith(':main')&&
           current.areaKey.endsWith(':main')&&p.y===5&&(p.x===2||p.x===13)
         prev=adjacent?{...p,x:p.x+(p.x===2?-.65:.65)}:p
         start=adjacent?performance.now():-1;viewStart=-1
         blend=p.battleView?1:0;viewFrom=blend
       }else if(moved){
         prev=current;step=(step+.5)%1
         start=p.moving&&Math.max(Math.abs(current.x-p.x),Math.abs(current.y-p.y))===1?performance.now():-1
       }
       current=p
       if(changed)wake()
     }
     const size=new ResizeObserver(invalidateLayout)
     const viewport=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)wake()}):null
     detach=()=>{if(current.pickRef?.current===stage.picker)current.pickRef.current=null;if(current.wakeFieldRef?.current===wake)current.wakeFieldRef.current=null;battleLayout.disconnect();stage.clearTeam();stage.clearPeople();size.disconnect();viewport?.disconnect();document.removeEventListener('visibilitychange',wake);reduced.removeEventListener('change',wake)}
     size.observe(surface);viewport?.observe(surface);document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',wake)
     wake()
   }
   start(canvas).catch(fail)
   return stop
 },[])
 return <div aria-hidden="true" data-forest-presentation={props.battleView?'battle':'explore'} data-stage={ready?'3d':'loading'} style={{position:'absolute',inset:'-7.5% 0 0',opacity:ready?1:0,pointerEvents:'none'}}>
   <canvas ref={node} style={{display:'block',width:'100%',height:'100%'}}/>
   {props.sky==='fog'&&<div style={{position:'absolute',inset:0,background:'linear-gradient(168deg,#b1f4ff4d,transparent 22%,#b5f9ff27 40%,transparent 54%,#cafcff37 79%,transparent)'}}/>}
   {props.sky==='rain'&&<svg viewBox="0 0 300 215" style={{position:'absolute',inset:0,width:'100%',height:'100%',background:'#17447828'}}>
     {Array.from({length:81},(_,i)=><path key={i} d={'M'+(i*109%300)+' '+(i*37%209)+'l-1.6 4'} stroke="#e1f9ff" opacity=".62" strokeWidth=".9"/>)}
   </svg>}
 </div>
}
