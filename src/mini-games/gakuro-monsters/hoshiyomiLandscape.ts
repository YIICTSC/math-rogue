import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'
type Engine=typeof Three
type Item=[number,number,number,number,number,number,number,number]

/** Moonlit forest; decorative ring and stones never add new blockers. */
export function installHoshiyomiLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,trees:readonly(readonly number[])[],sites:{
 runes:FieldSite;school:FieldSite;wisp:FieldSite;veil:FieldSite;exit:FieldSite;open:boolean
}){
 const d=new T.Object3D(),c=new T.Color(),group=new T.Group()
 const boxes:Item[]=[],stones:Item[]=[],leaves:Item[]=[],lights:Item[]=[]
 const dz=g.zOf(1)-g.zOf(0),runes=sites.open?0xf7d995:0xb8a3ce
 scene.add(group)
 function at(x:number,y:number,h:number,sx:number,sy:number,sz:number,color:number,a=0,out=boxes){
  out.push([g.xOf(x),g.hill(y)+h,g.zOf(y),sx,sy,sz,color,a])
 }
 function line(x:number,y:number,xx:number,yy:number,width:number,color:number,out=lights){
  const dx=xx-x,dzWorld=g.zOf(yy)-g.zOf(y)
  at((x+xx)/2,(y+yy)/2,.023,Math.hypot(dx,dzWorld),.011,width,color,Math.atan2(-dzWorld,dx),out)
 }
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
  const path=y===5&&x>=1&&x<=12||x===4&&y>=2&&y<=5||x===11&&y>=1&&y<=5||
    x===9&&y>=5&&y<=7||x===7&&y>=4&&y<=5
  const blue=y>7.4+.49*Math.sin(x*.53)
  at(x,y,-.088,1.003,.168,dz+.005,path?0x7a759b:blue?0x3e6d80:[0x393c62,0x3d4167,0x424169][(x+2*y)%3])
 }
 for(const [x,y] of trees){
  const h=.60+((x*7+y)%4)*.09
  at(x,y,.212,.13,.416,.145,0x423751)
  at(x-.09,y,h*.65,.7,h*.95,.62,0x344a67,(x+y)*.67,leaves)
  at(x+.12,y+.08,h*.82,.55,h*.73,.54,0x585382,x*.81,leaves)
 }
 // Low chamfered stones make the main pedestrian path readable under dusk.
 for(let x=1;x<=12;x++)for(const side of [-1,1]){
  at(x,5+side*.42,.008,.82,.013,.043,0x8b85a6)
  if(x%2===1)at(x+.28,5+side*.42,.045,.13,.093,.105,0xc0b8b4,x*.67,stones)
 }
 // Far academy silhouette split from the playable map. Keep the horizon
 // visible on the central approach and use small static lights only.
 const ox=2.30,oy=-6.52
 at(ox,oy,2.25,1.54,3.53,1.56,0x514969)
 at(ox,oy,4.19,1.63,.32,1.59,0x73759c)
 at(ox,oy,4.50,.91,.75,.92,0xa5a3b2,.37,stones)
 at(ox,oy-.078,5.17,.097,.77,.111,0x7e83a8)
 at(ox,oy-.078,5.55,.21,.22,.214,0xe3d0ad,.12,stones)
 for(const side of [-1,1]){
  at(ox+side*.54,oy+.72,2.32,.15,.42,.055,0xc1bca8,0,lights)
  at(ox+side*1.43,oy+.32,1.12,1.51,1.68,1.34,0x635c7c)
 }
 for(let i=0;i<8;i++){
  const x=-3+i*2.61,y=-3.2-(i*3%4)*.43,h=.69+(i%3)*.28
  at(x,y,.21+h*.43,2.19,h,1.76,0x565a81,i*.83,stones)
 }
 // The paired horizon points echo the carved triangles without flashing.
 for(const [x,y,h] of [[-5,-13.3,8.2],[-4.2,-13.2,9],[-3.6,-13.1,8.48],[12,-15.1,9.8],[13.4,-15.1,10.4],[14.3,-15.1,9.54]])
  at(x,y,h,.123,.143,.123,0xc8becf,.44,stones)
 const [rx,ry]=sites.runes
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12
  line(rx+1.17*Math.cos(a),ry+.959*Math.sin(a),rx+1.17*Math.cos(b),ry+.959*Math.sin(b),.039,runes)
 }
 const vertex=Array.from({length:5},(_,i)=>{
  const a=(i/5-.25)*2*Math.PI;return [rx+.91*Math.cos(a),ry+.772*Math.sin(a)]
 })
 for(let i=0;i<5;i++)line(vertex[i][0],vertex[i][1],vertex[(i+2)%5][0],vertex[(i+2)%5][1],.039,runes)
 for(const s of [-1,1]){
  at(rx+s*1.44,ry-.59,.26,.37,.56,.35,0x8d7fab,.147,stones)
  at(rx+s*1.44,ry-.59,.57,.14,.15,.148,runes,.15,stones)
  at(rx+s*1.24,ry+.27,.094,.34,.2,.34,0x6c6385,.31,stones)
 }
 const [sx,sy]=sites.school
 at(sx,sy-.48,.351,1.46,.71,.88,0xa69ab2)
 at(sx,sy-.48,.772,1.59,.146,1.0,0x635881)
 at(sx,sy-.102,.212,.32,.43,.063,0x3b3256)
 for(const s of [-1,1])at(sx+s*.457,sy-.095,.42,.241,.22,.041,0x92b7c3)
 const [wx,wy]=sites.wisp,[vx,vy]=sites.veil
 // Opposite cues stay near, but never cover, the real encounter markers.
 for(let i=0;i<7;i++){
  const a=i*2.4,r=.22+i*.028
  at(wx+r*Math.cos(a),wy-.15+r*Math.sin(a),.05+(i%3)*.02,.077,.082,.077,0xc3d99e,a,stones)
 }
 for(let i=0;i<7;i++){
  const a=(i-3)*.38
  at(vx+.35*Math.cos(a)-.25,vy-.21+.29*Math.sin(a),.052,.131,.095,.14,0x9c86b1,a,stones)
 }
 const triangle=(x:number,y:number,s:number)=>{
   line(x,y-.21*s,x-.16,y+.105*s,.035,runes)
   line(x-.16,y+.105*s,x+.16,y+.105*s,.035,runes)
   line(x+.16,y+.105*s,x,y-.21*s,.035,runes)
 }
 triangle(wx-.39,wy-.14,1);triangle(vx-.40,vy-.14,-1)
 at(wx-.39,wy-.14,.003,.43,.024,.43,0x706989)
 at(vx-.40,vy-.14,.006,.43,.041,.43,0x675d83)
 const [ex,ey]=sites.exit
 at(ex,ey-.31,.25,.084,.509,.09,0x5b4c73)
 at(ex,ey-.3,.50,.62,.155,.106,0x8fb5c6)
 function mesh(data:Item[],geo:Three.BufferGeometry,basic=false){
  const m=new T.InstancedMesh(geo,basic?new T.MeshBasicMaterial():new T.MeshLambertMaterial({flatShading:true}),data.length)
  for(let i=0;i<data.length;i++){
   const [x,y,z,w,h,l,color,a]=data[i]
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,a,0);d.updateMatrix()
   m.setMatrixAt(i,d.matrix);m.setColorAt(i,c.setHex(color))
  }
  group.add(m);return m
 }
 mesh(boxes,new T.BoxGeometry());mesh(stones,new T.OctahedronGeometry(.68));mesh(lights,new T.BoxGeometry(),true)
 const crown=mesh(leaves,new T.DodecahedronGeometry(.70))
 let fingerprint=''
 return (x:number,y:number,blend=0)=>{
  const cx=Math.max(2,Math.min(12,x)),cy=Math.max(1,Math.min(8,y))
  const key=blend>0?[cx,cy,blend].join('/'):'normal'
  if(key===fingerprint)return
  fingerprint=key
  for(let i=0;i<leaves.length;i++){
   const [tx,ty]=trees[i>>1],base=g.hill(ty),[wx,wy,wz,w,h,l,,a]=leaves[i]
   const factor=Math.abs(tx-cx)<2.04&&ty>=cy-.36&&ty<cy+4.2?1-.78*blend:1
   d.position.set(wx,base+(wy-base)*factor,wz);d.scale.set(w,h*factor,l);d.rotation.set(0,a,0);d.updateMatrix()
   crown.setMatrixAt(i,d.matrix)
  }
  crown.instanceMatrix.needsUpdate=true
 }
}
