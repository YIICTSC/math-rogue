import type * as Three from 'three'
import {circuitDoorOffsetY} from './schoolDoorways'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'
type Engine=typeof Three
type Piece=[number,number,number,number,number,number,number]
/** Decorative city on Meadow's actual tower and road cells. */
export function installRaimeiLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,towers:readonly(readonly number[])[],sites:{
 circuit:FieldSite;school:FieldSite;spark:FieldSite;coil:FieldSite;exit:FieldSite;open:boolean
}){
 const d=new T.Object3D(),color=new T.Color(),group=new T.Group(),boxes:Piece[]=[],lamps:Piece[]=[]
 scene.add(group)
 const landmarks:{x:number;y:number;boxA:number;boxB:number;lightA:number;lightB:number;factor:number}[]=[]
 const dz=g.zOf(1)-g.zOf(0),current=sites.open?0xffdf5e:0x53eadd
 function put(x:number,y:number,high:number,w:number,h:number,l:number,c:number,out=boxes){
  out.push([g.xOf(x),g.hill(y)+high,g.zOf(y),w,h,l,c])
 }
 function segment(x:number,y:number,xx:number,yy:number,c:number,out=boxes){
  put((x+xx)/2,(y+yy)/2,.018,Math.abs(x-xx)+.068,.029,Math.abs(y-yy)*dz+.075,c,out)
 }
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
  const road=y===5||x===4||(x===12&&y<=5)||(x===10&&y>=5)||((y===2||y===7)&&x>=4&&x<=12)
  put(x,y,-.083,1.002,.158,dz+.005,road?0x374c68:[0x628398,0x64879c,0x688b9f][(x+y*4)%3])
  if(y===5){
   put(x,y-.35,.011,.95,.018,.04,0x84aeac)
   put(x,y+.35,.011,.95,.018,.04,0x84aeac)
   if(x%2===0)for(const side of [-1,1])put(x+.20,y+side*.43,.049,.077,.081,.075,0xd5d2a0,lamps)
  }
  if(road)put(x,y,.003,y===5||y===2||y===7?.48:.044,.012,y===5||y===2||y===7?.04:.43,0xacbfcb)
 }
 const lines=[[1,4.59,3.56,4.59],[3.56,4.59,3.56,1.52],[3.56,1.52,4.5,1.52],
  [4.5,1.52,4.5,4.47],[4.5,4.47,9.53,4.47],[9.53,4.47,9.53,6.52],[9.53,6.52,11.22,6.52]]
 for(const [x,y,xx,yy] of lines)segment(x,y,xx,yy,current,lamps)
 for(const [x,y] of towers){
  const boxA=boxes.length,lightA=lamps.length
  const h=.48+((x*11+y*7)%5)*.138
  put(x,y,h/2,.69,h,.65,0x244361)
  put(x,y,h+.067,.79,.13,.76,0x536b90)
  put(x-.18,y,h+.173,.12,.222,.16,0x879eae)
  for(const side of [-1,1])for(let row=1;row<Math.round(h/.30);row++)
   put(x+side*.157,y+.287,row*.27,.078,.103,.051,row%2?0x9ce5e6:0x5e91ba,lamps)
  landmarks.push({x,y,boxA,boxB:boxes.length,lightA,lightB:lamps.length,factor:1})
 }
 // Lit pedestals set low along the existing thoroughfare. Keep the view
 // clear and reserve the tallest forms for the distant science campus.
 for(const x of [2.55,5.25,8.65,10.75,12.75]){
  put(x,4.54,.07,.231,.13,.191,0x476970)
  put(x,4.54,.145,.184,.041,.152,0x84b6aa,lamps)
 }
 const [cx,cy]=sites.circuit
 put(cx,cy-.61,.43,1.52,.89,1.07,0x142e51)
 put(cx,cy-.61,.914,1.65,.115,1.12,0x326085)
 put(cx,cy-.61,.985,.73,.086,.62,current,lamps)
 put(cx,cy+circuitDoorOffsetY,.425,.58,.71,.08,0x466f84)
 put(cx,cy+circuitDoorOffsetY+.14,.022,.71,.07,.34,0xa4c9bc)
 for(const a of [-1,1])put(cx+a*.56,cy-.124,.42,.133,.557,.09,current,lamps)
 const [sx,sy]=sites.school
 put(sx,sy-.65,.558,1.84,1.12,1.11,0x91a9bd)
 put(sx,sy-.65,1.17,1.95,.13,1.19,0x385973)
 put(sx,sy-.123,.276,.37,.543,.063,0x183857)
 for(const f of [-1,1]){
  put(sx+f*.61,sy-.12,.63,.38,.369,.063,0x70ccdb,lamps)
  put(sx+f*.61,sy-.09,.58,.408,.053,.057,0x527990)
 }
 const [px,py]=sites.spark,[lx,ly]=sites.coil
 segment(px-.38,py-.31,px+.29,py-.31,current,lamps)
 segment(px-.38,py-.20,px+.29,py-.20,0x778d9e)
 put(px+.25,py-.31,.08,.14,.15,.14,0xffe8b0,lamps)
 segment(lx-.32,ly-.14,lx-.32,ly-.45,current,lamps)
 segment(lx+.32,ly-.14,lx+.32,ly-.45,current,lamps)
 segment(lx-.32,ly-.45,lx+.32,ly-.45,current,lamps)
 for(const [x,y] of [sites.spark,sites.coil]){
  for(let i=0;i<6;i++){
   const a=i*2*Math.PI/6
   put(x+.35*Math.cos(a),y+.29*Math.sin(a),.035,.09,.069,.12,current,lamps)
  }
 }
 // The arrival foreground ends in long low terraces. A distinct
 // three-pronged survey beacon occupies a distant hill, not a walkable tile.
 for(let i=0;i<7;i++){
  const x=-.9+i*2.65,y=-3.8-((i*3)%4)*.46,h=.3+(i%3)*.3
  put(x,y,h/2-.09,1.85,h,1.1,[0x658294,0x7992a0,0x6c8a97][i%3])
  put(x,y,h-.06,1.93,.06,1.16,0x9dafb1)
 }
 const towerX=10.75,towerY=-7.6
 put(towerX,towerY,1.82,1.54,2.92,1.24,0x536b82)
 put(towerX,towerY,3.28,1.81,.28,1.51,0x779aa4)
 put(towerX,towerY,3.62,.66,.42,.69,0xa0bbaf)
 for(const side of [-1,0,1]){
  put(towerX+side*.47,towerY,3.67+(side===0?.31:0),.12,side===0?1.08:.63,.13,0x506f8a)
  put(towerX+side*.47,towerY,4.05+(side===0?.56:0),.17,.18,.16,0xb2e0d0,lamps)
 }
 const [ex,ey]=sites.exit
 put(ex,ey-.35,.37,.083,.75,.09,0x796055)
 put(ex,ey-.35,.68,.66,.17,.11,0xf6a76c)
 function batch(items:Piece[],emissive:boolean){
  const m=new T.InstancedMesh(new T.BoxGeometry(),emissive?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),items.length)
  for(let i=0;i<items.length;i++){
   const [x,y,z,w,h,l,c]=items[i]
   d.position.set(x,y,z);d.scale.set(w,h,l);d.updateMatrix()
   m.setMatrixAt(i,d.matrix);m.setColorAt(i,color.setHex(c))
  }
  group.add(m)
  return m
 }
 const blocks=batch(boxes,false),lights=batch(lamps,true)
 return (x:number,y:number,blend=0,eye?:Three.Vector3)=>{
  // Lower only the columns between the camera and the three combatants.
  // Keep their footprints (and associated windows) and restore normal height.
  const cx=Math.max(2,Math.min(12,x)),cy=Math.max(1,Math.min(8,y))
  function shrink(mesh:Three.InstancedMesh,items:Piece[],from:number,to:number,base:number,factor:number){
   for(let i=from;i<to;i++){
    const [x,y,z,w,h,l]=items[i]
    d.position.set(x,base+(y-base)*factor,z);d.scale.set(w,h*factor,l);d.updateMatrix()
    mesh.setMatrixAt(i,d.matrix)
   }
   if(to>from)mesh.instanceMatrix.needsUpdate=true
  }
  const ax=g.xOf(x),az=g.zOf(y),ay=g.hill(y)+.47
  const vx=(eye?.x??ax)-ax,vz=(eye?.z??az)-az,distance=vx*vx+vz*vz
  for(const t of landmarks){
   const inSight=Math.abs(t.x-cx)<2.06&&t.y>=cy-.36&&t.y<=cy+4.2
   const tx=g.xOf(t.x)-ax,tz=g.zOf(t.y)-az,along=distance?(vx*tx+vz*tz)/distance:0
   const blocked=eye&&along>.06&&along<1.17&&Math.hypot(tx-along*vx,tz-along*vz)<.82&&
    ay+(eye.y-ay)*Math.min(along,1)<g.hill(t.y)+1.32
   const factor=eye?(blocked?.39:1):inSight?1-.86*blend:1
   if(t.factor===factor)continue
   t.factor=factor
   const base=g.hill(t.y)
   shrink(blocks,boxes,t.boxA,t.boxB,base,factor)
   shrink(lights,lamps,t.lightA,t.lightB,base,factor)
  }
 }
}
