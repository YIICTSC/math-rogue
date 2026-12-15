import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'

type Engine=typeof Three
type Piece=[number,number,number,number,number,number,number,number]
/** Guren's surface. Height stays low in traversable and combat foreground cells. */
export function installGurenLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,rocks:readonly(readonly number[])[],sites:{
 thermal:FieldSite;school:FieldSite;spring:FieldSite;cinder:FieldSite;exit:FieldSite;open:boolean
}){
 const d=new T.Object3D(),c=new T.Color(),root=new T.Group(),ground:Piece[]=[],stones:Piece[]=[],drops:Piece[]=[]
 scene.add(root)
 const dz=g.zOf(1)-g.zOf(0)
 function piece(x:number,y:number,h:number,w:number,v:number,l:number,tint:number,a=0,out=ground){
  out.push([g.xOf(x),g.hill(y)+h,g.zOf(y),w,v,l,tint,a])
 }
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
  const trail=y===5&&x>=1&&x<=12||x===12&&y>=1&&y<=5||x===11&&y>=5&&y<=8||
   x===7&&y>=5&&y<=6||x===4&&y>=3&&y<=5||x===10&&y>=4&&y<=5
  piece(x,y,-.10,1.003,.191,dz+.004,trail?0xd4a274:(x<5?[0xcb8969,0xc7886b,0xc18669]:[0xa55b57,0xa65d58,0xa96156])[(x+y*2)%3])
 }
 // Relate the northern warm cone to existing impassable basalt columns, not the path.
 for(const [x,y] of rocks){
  const cone=x>=6&&x<=8&&y<=2
  const h=cone?.88+.27*(2-y):.30+((x+y*5)%3)*.074
  piece(x,y,h*.45,.79,h,.72,cone?0x573746:0x684754,x*1.24+y,stones)
  piece(x+.19,y+.085,h*.35,.35,h*.61,.37,cone?0x875553:0x8a5c5b,x+y,stones)
  if(cone)piece(x+.02,y+.07,h*.62,.119,.24,.102,0xd07b4d,.49,stones)
 }
 piece(7,1.15,1.076,.77,.26,.75,0xd17b50,.37,stones)
 piece(7,1.14,1.209,.50,.046,.49,sites.open?0xc99663:0xdf9860,0,drops)
 const [px,py]=sites.spring
 // Water remains subdued and rocky, not a flashing effect.
 piece(px-.84,py-.03,.003,2.02,.048,.796,0x6b545f,0,drops)
 piece(px-.84,py-.03,.029,1.77,.014,.624,0x6db5b7,0,drops)
 piece(px-.9,py-.08,.037,1.30,.009,.395,0x9acebf,0,drops)
 for(let i=0;i<7;i++){
  const a=i*6.283/7
  piece(px-.83+Math.sin(a)*.83,py-.03+Math.cos(a)*.385,.084,.184,.15,.161,0x84646f,a,stones)
 }
 const [rx,ry]=sites.cinder
 for(let i=0;i<5;i++){
  const x=rx-.39+i*.16,y=ry-.32+(i%2)*.115
  piece(x,y,.009,.158,.035,.19,0xc48059,.63,stones)
  piece(x,y,.033,.062,.01,.092,0xe6ad6c,.63,drops)
 }
 piece(rx+.31,ry-.31,.107,.36,.26,.36,0xab6a55,.71,stones)
 const [tx,ty]=sites.thermal
 piece(tx,ty+.49,.286,1.39,.58,.88,0xd2b3a0)
 piece(tx,ty+.48,.641,1.52,.15,.97,0x674754)
 piece(tx,ty+.093,.245,.36,.49,.08,0x65505b)
 piece(tx,ty+.099,.535,.3,.074,.085,sites.open?0x86b98b:0xc87a54)
 for(const a of [-1,1])piece(tx+a*.42,ty+.10,.37,.33,.241,.08,0x6a8893)
 piece(tx+.53,ty+.624,.738,.14,.46,.15,0x775153)
 const [sx,sy]=sites.school
 piece(sx,sy-.5,.38,1.54,.78,.81,0xe0b37e)
 piece(sx,sy-.49,.823,1.66,.107,.89,0x855666)
 piece(sx,sy-.115,.221,.28,.43,.07,0x664856)
 const [ex,ey]=sites.exit
 piece(ex,ey-.35,.28,.08,.57,.1,0x674951)
 piece(ex,ey-.34,.51,.61,.17,.11,0x91c7c4)
 function mesh(items:Piece[],geo:Three.BufferGeometry){
  const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),items.length)
  for(let i=0;i<items.length;i++){
   const [x,y,z,w,h,l,t,a]=items[i]
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,a,0);d.updateMatrix()
   m.setMatrixAt(i,d.matrix);m.setColorAt(i,c.setHex(t))
  }
  root.add(m)
 }
 mesh(ground,new T.BoxGeometry());mesh(stones,new T.DodecahedronGeometry(.63));mesh(drops,new T.CylinderGeometry(.62,.62,1,15))
 return ()=>{}
}
