import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'
type Engine=typeof Three
type Shape=[number,number,number,number,number,number,number,number]
/** Dragon ruins share Meadow coordinates. Visible water is not a new obstacle. */
export function installRyuseiLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,spires:readonly(readonly number[])[],sites:{
 relic:FieldSite;school:FieldSite;scale:FieldSite;fang:FieldSite;exit:FieldSite;open:boolean
}){
 const root=new T.Group(),d=new T.Object3D(),color=new T.Color(),dz=g.zOf(1)-g.zOf(0)
 const slabs:Shape[]=[],rocks:Shape[]=[],marks:Shape[]=[],clouds:Shape[]=[]
 scene.add(root)
 function put(x:number,y:number,h:number,w:number,v:number,l:number,c:number,a=0,b=slabs){
  b.push([g.xOf(x),g.hill(y)+h,g.zOf(y),w,v,l,c,a])
 }
 function line(x:number,y:number,xx:number,yy:number,width:number,c:number,h=.02){
  const dx=xx-x,dzWorld=g.zOf(yy)-g.zOf(y)
  put((x+xx)/2,(y+yy)/2,h,Math.hypot(dx,dzWorld),.014,width,c,Math.atan2(-dzWorld,dx),marks)
 }
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
  const path=(y===5&&x>=1&&x<=12)||(x===12&&y>=2&&y<=5)||(x===3&&y>=5&&y<=7)||
   (x===11&&y>=5&&y<=7)||(x===8&&y>=1&&y<=5)||(y===1&&x===7)
  put(x,y,-.098-.006*(x<2||x>12?1:0),1.002,.185,dz+.006,path?0xd4ba8a:[0x92a77b,0x89a379,0x8ea67c][(x+y*2)%3])
  if(y===0||y===9||x===0||x===14)put(x,y,-.48,1.005,.72,dz+.005,0x7c827e)
 }
 for(const x of [6.36,7,7.62])for(let y=0;y<10;y++){
  if(y===5)continue // the original east–west path lies above the channel
  put(x,y,.004,.433,.013,dz+.008,sites.open?0x72aeb3:0x5286a3)
  if(y%2===0)put(x,y-.09,.016,.292,.009,.053,0xa9cfcb)
 }
 for(let i=0;i<6;i++)put(7+(i-2.5)*.30,5,.016,.29,.047,1.12,i%2?0xc2ad98:0xe0c7aa)
 for(const [x,y] of spires){
  const h=.39+((x*13+y)%5)*.073
  put(x,y,h*.48,.69,h,.69,0x7c716e,.59*x+y,rocks)
  put(x+.13,y+.08,h*.39,.44,h*.57,.49,0xa49b8a,y*.41,rocks)
 }
 // Outlying islets stay far below the walkable slab. No collision or extra destinations.
 for(const [x,y,s] of [[-1.3,1.2,1.24],[15.0,3.2,1.39],[.5,10.6,.96],[13.2,10.5,.85],[13.1,-1.3,1.27]]){
  put(x,y,-1.45,s,1.11,s*.83,0x8e9b9d,1.3,rocks)
  put(x,y,-1.055,s*.73,.23,s*.63,0x9bb5a2,.41,rocks)
  put(x+.24,y-.15,-1.55,s*1.83,.14,s*.86,0xe1eff4,.72,clouds)
 }
 const [rx,ry]=sites.relic
 const relic=sites.open?0xffe49b:0xa694ac
 for(const side of [-1,1]){
  put(rx+side*1.28,ry-.59,.28,.36,.61,.44,0x927862)
  put(rx+side*1.28,ry-.59,.61,.27,.15,.32,0xb39c7b)
 }
 put(rx,ry-.78,.034,.88,.069,.77,0x785d69)
 for(let i=0;i<5;i++){
  const a=(i/5-.25)*Math.PI*2,b=((i+2)/5-.25)*Math.PI*2
  line(rx+.305*Math.cos(a),ry-.78+.26*Math.sin(a),rx+.305*Math.cos(b),ry-.78+.26*Math.sin(b),.036,relic,.078)
 }
 const [sx,sy]=sites.scale
 // A low spiral trace beside an oval stone and a square dry trough.
 for(let i=0;i<11;i++){
  const a=i*.62,b=(i+1)*.62,r=.05+i*.019,q=r+.019
  line(sx-.31+r*Math.cos(a),sy-.23+r*.86*Math.sin(a),sx-.31+q*Math.cos(b),sy-.23+q*.86*Math.sin(b),.026,0xe7cf9c)
 }
 put(sx+.35,sy-.25,.095,.31,.227,.279,0x9a8276,.47,rocks)
 put(sx-.82,sy-.19,.014,.18,.022,.3,0x9b8e7b)
 const [fx,fy]=sites.fang
 const diamond=[[fx-.27,fy-.19],[fx,fy-.47],[fx+.27,fy-.19],[fx,fy+.09]]
 for(let i=0;i<4;i++)line(diamond[i][0],diamond[i][1],diamond[(i+1)%4][0],diamond[(i+1)%4][1],.038,relic)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  put(fx+.56,fy-.34+.195*Math.sin(a),.21+.21*Math.cos(a),.16,.091,.11,0xb68d59,a,rocks)
 }
 const [tx,ty]=sites.school
 put(tx,ty-.51,.38,1.52,.8,.95,0xbfc5b7)
 put(tx,ty-.51,.838,1.65,.116,1.02,0x687f92)
 for(const a of [-1,1])put(tx+a*.49,ty-.101,.48,.284,.252,.08,0x688d9d)
 put(tx,ty-.092,.229,.319,.46,.074,0x505b70)
 // Worn low marker stones border the existing east/west path. Leave the
 // water crossing itself unobstructed and keep the usable y=5 corridor.
 for(const x of [1.8,3.25,4.7,8.8,10.25,11.8])for(const side of [-1,1]){
  put(x,5+side*.418,.048,.209,.104,.143,0x9c8e79,.38,rocks)
  put(x,5+side*.434,.095,.129,.043,.101,0xc1ad87,.26,rocks)
 }
 // A damaged sentinel and broken amphitheatre read as distant backdrop,
 // not as extra navigation. Their bases sit behind the open chasm.
 const depthRow=-12.7,reliefX=9.1
 for(let i=0;i<13;i++){
  const a=Math.PI*(.19+i*.051),x=5.8+6.5*Math.cos(a),y=depthRow-2.9*Math.sin(a)
  const h=1.05+(i%4)*.32
  put(x,y,.58+h*.4,.66,h,.63,i%3?0x8c9d9f:0xa3aeaa)
  if(i!==4&&i!==5&&i!==10)put(x,y,.65+h*.9,.80,.20,.72,0xb6bcb0)
 }
 put(reliefX,depthRow-.48,1.29,2.18,1.82,2.09,0x829a9d,.47,rocks)
 put(reliefX-.45,depthRow-.62,2.57,.91,1.87,.76,0x9ba9a3,.27,rocks)
 put(reliefX+.08,depthRow-.47,3.50,1.34,1.07,.87,0xabb6ab,-.44,rocks)
 put(reliefX+.42,depthRow-.30,3.46,.40,.13,.47,0x667f87,.13,rocks)
 put(reliefX-.84,depthRow-.52,3.79,.32,.98,.37,0x99aaa7,.25,rocks)
 const [ex,ey]=sites.exit
 put(ex,ey-.32,.25,.076,.5,.08,0x615575)
 put(ex,ey-.29,.50,.61,.15,.11,0x9b9bd2)
 function batch(a:Shape[],geo:Three.BufferGeometry,flat=false){
  const mesh=new T.InstancedMesh(geo,flat?new T.MeshBasicMaterial():new T.MeshLambertMaterial({flatShading:true}),a.length)
  for(let i=0;i<a.length;i++){
   const [x,y,z,w,h,l,c,yaw]=a[i]
   d.position.set(x,y,z);d.rotation.set(0,yaw,0);d.scale.set(w,h,l);d.updateMatrix()
   mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,color.setHex(c))
  }
  root.add(mesh)
 }
 batch(slabs,new T.BoxGeometry());batch(rocks,new T.DodecahedronGeometry(.68))
 batch(marks,new T.BoxGeometry(),true);batch(clouds,new T.IcosahedronGeometry(.61),true)
 return ()=>{}
}
