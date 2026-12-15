import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'
type Engine=typeof Three
type Piece=[number,number,number,number,number,number,number,number]
/** The frozen stream is walkable, just as in Meadow's existing map. */
export function installShiroganeLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,pines:readonly(readonly number[])[],sites:{
 cave:FieldSite;school:FieldSite;fluff:FieldSite;floe:FieldSite;exit:FieldSite;open:boolean
}){
 const d=new T.Object3D(),color=new T.Color(),root=new T.Group()
 const blocks:Piece[]=[],ice:Piece[]=[],needles:Piece[]=[]
 const depth=g.zOf(1)-g.zOf(0)
 scene.add(root)
 function part(x:number,y:number,h:number,w:number,v:number,l:number,c:number,a=0,out=blocks){
  out.push([g.xOf(x),g.hill(y)+h,g.zOf(y),w,v,l,c,a])
 }
 const stream=[6,6,6,6,6,6.2,6.5,7.07,7.67,8.14,8.04,7.61,7.19,7,7]
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
  const path=y===5&&x>=1&&x<=12||(x===3&&y>=2&&y<=5)||(x===7&&y>=3&&y<=5)||
    (x===8&&y>=5&&y<=7)||(x===11&&y>=5&&y<=6)||(x===12&&y>=1&&y<=5)
  part(x,y,-.088,1.003,.169,depth+.004,path?0xdce9ee:[0xb2ccd9,0xbad4e0,0xc0d7e3][(x+y*2)%3])
 }
 for(let x=0;x<15;x++){
  const row=stream[x]
  part(x,row,.001,1.13,.014,.77,0x457c9b,0)
  if(x%3===1)part(x,row-.14,.013,.61,.007,.24,0x68a6bc,.15,ice)
  if(x%2===0)part(x,row-.12,.012,.62,.01,.045,0x99dbdc,.17)
 }
 for(const [x,y] of pines){
  const h=.68+((x*5+y)%3)*.1
  part(x,y,.18,.12,.41,.12,0x4f6779)
  part(x,y,h*.49,.88,h*.74,.88,0x327287,x*.51,needles)
  part(x,y,h*.71,.74,h*.58,.74,0xbde0eb,x*.51+.52,needles)
  part(x,y,h*.93,.53,h*.58,.53,0xcce8ed,x*.51+.18,needles)
 }
 // Low timber/rime markers distinguish the compact snow route without
 // pretending it is a new collision barrier or a cure for the slick ice.
 for(const x of [1.4,3.3,5.2,7.45,9.28,11.18,12.45]){
  part(x,4.58,.111,.078,.223,.075,0x62748b)
  part(x,4.58,.232,.087,.048,.085,0xe4d298)
  part(x,5.43,.045,.156,.072,.144,0x94adbd,0,ice)
 }
 // Original layered silhouettes outside the walkable grid.
 for(let i=0;i<13;i++){
  const x=-4.5+i*1.89,y=-2.78-(i*5%7)*.31,h=.7+(i*7%5)*.28
  part(x,y,-.13+h*.54,2.53,h*1.13,2.02,0x7c9bb4,i*.61,ice)
  part(x+.32,y-.22,.04+h*.83,1.73,h*.73,1.18,0xd0e2eb,i*.72,ice)
 }
 const [cx,cy]=sites.cave
 for(const a of [-1,1]){
  part(cx+a*.58,cy-.53,.40,.64,.9,.87,0x79bdd5,a*.7,ice)
  part(cx+a*.39,cy-.78,.62,.69,.97,.76,0xcbe9f3,a*.4,ice)
 }
 part(cx,cy-.64,.79,1.16,.58,.78,0x8fc9dd,.41,ice)
 part(cx,cy-.92,1.047,1.27,.192,.81,0xd9eaf1,.23,ice)
 part(cx,cy-.40,.27,.71,.53,.073,sites.open?0x42988d:0x2d557b)
 for(let i=0;i<5;i++)part(cx+(i-2)*.155,cy-.354,.64-(i%2)*.066,.081,.208,.081,0xe5fcff,i,ice)
 const [sx,sy]=sites.school
 part(sx,sy-.55,.355,1.51,.72,.85,0x7f9fb9)
 part(sx,sy-.55,.777,1.62,.14,.97,0xeffaff)
 part(sx,sy-.175,.217,.334,.417,.094,0x3f627a)
 for(const side of [-1,1])part(sx+side*.47,sy-.16,.439,.249,.24,.056,0xc5eeef)
 const [fx,fy]=sites.fluff,[ox,oy]=sites.floe
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  part(fx+.36*Math.cos(a),fy-.21+.15*Math.sin(a),.054,.14,.11,.15,0xf4fbff,a,ice)
  part(ox+.41*Math.cos(a),oy-.17+.22*Math.sin(a),.067,.129,.153,.116,0x93cddc,a,ice)
 }
 for(let i=0;i<5;i++)part(fx-.42+i*.11,fy-.28+i*.04,.009,.16,.008,.075,0xd1e5eb,-.32)
 for(const s of [-1,1])part(fx+.16,fy-.11+s*.032,.015,.073,.008,.045,0xa5c2d4,.21)
 part(ox-.125,oy-.36,.029,.66,.047,.30,0xb7e6e7,.28)
 const [ex,ey]=sites.exit
 part(ex,ey-.33,.25,.073,.5,.075,0x606883)
 part(ex,ey-.31,.474,.58,.145,.118,0xdeedf6)
 function batch(items:Piece[],geom:Three.BufferGeometry){
  const m=new T.InstancedMesh(geom,new T.MeshLambertMaterial({flatShading:true}),items.length)
  for(let i=0;i<items.length;i++){
   const [x,y,z,w,h,l,c,a]=items[i]
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,a,0);d.updateMatrix()
   m.setMatrixAt(i,d.matrix);m.setColorAt(i,color.setHex(c))
  }
  root.add(m);return m
 }
 batch(blocks,new T.BoxGeometry());batch(ice,new T.OctahedronGeometry(.61))
 const boughs=batch(needles,new T.ConeGeometry(.67,1,7))
 let key=''
 return (x:number,y:number,blend=0)=>{
  // Pine crowns beside the party lower in the battle sight lane; trunks remain.
  const cx=Math.max(2,Math.min(12,x)),cy=Math.max(1,Math.min(8,y))
  const changed=blend>0?cx+':'+cy+':'+blend:'field'
  if(changed===key)return
  key=changed
  for(let i=0;i<needles.length;i++){
   const [px,py]=pines[(i/3)|0],base=g.hill(py)
   const [wx,wy,wz,w,h,l,,a]=needles[i]
   const factor=Math.abs(px-cx)<2.03&&py>=cy-.35&&py<cy+4.1?1-.77*blend:1
   d.position.set(wx,base+(wy-base)*factor,wz);d.scale.set(w,h*factor,l);d.rotation.set(0,a,0);d.updateMatrix()
   boughs.setMatrixAt(i,d.matrix)
  }
  boughs.instanceMatrix.needsUpdate=true
 }
}
