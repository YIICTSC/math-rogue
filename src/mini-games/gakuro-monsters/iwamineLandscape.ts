import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'

type Engine=typeof Three
type Piece=[number,number,number,number,number,number,number,number]

/** Exact Meadow cells; geom is decorative and never guides collision. */
export function installIwamineLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,ores:readonly(readonly number[])[],sites:{
 cave:FieldSite;school:FieldSite;geode:FieldSite;mole:FieldSite;exit:FieldSite;open:boolean
}){
 const world=new T.Group(),d=new T.Object3D(),tint=new T.Color()
 scene.add(world)
 const boxes:Piece[]=[],crags:Piece[]=[],crystals:Piece[]=[]
 const veins:{x:number;y:number;a:number;b:number;c:number;e:number;f:number}[]=[]
 const depth=g.zOf(1)-g.zOf(0)
 const item=(x:number,y:number,h:number,sx:number,sy:number,sz:number,color:number,angle=0,out=boxes)=>
  out.push([g.xOf(x),g.hill(y)+h,g.zOf(y),sx,sy,sz,color,angle])
 const rock=(x:number,y:number,h:number,sx:number,sy:number,sz:number,c:number,angle=0)=>item(x,y,h,sx,sy,sz,c,angle,crags)
 const gem=(x:number,y:number,h:number,sx:number,sy:number,sz:number,c:number,angle=0)=>item(x,y,h,sx,sy,sz,c,angle,crystals)
 for(let x=0;x<15;x++)for(let y=0;y<10;y++){
   const trail=(y===5&&x>=1&&x<=12)||x===3&&y>=2&&y<=5||x===5&&y>=5&&y<=7||
       x===7&&y>=4&&y<=5||x===11&&y>=5&&y<=7||x===12&&y>=2&&y<=5
   item(x,y,-.092,1.003,.173,depth+.005,trail?0xbd8967:[0x8e6971,0x936d71,0x916b70,0x946d6e][(x+y*3)%4])
 }
 // Mine-cart tracks sit on the main walkable path, not inside its collision grid.
 for(const side of [-1,1])item(6.58,5+side*.196,.026,11.29,.046,.039,0xd8c5bf)
 for(let i=0;i<34;i++)item(1.08+i*.329,5,.008,.105,.028,.587,0x593d4d)
 ores.forEach(([x,y],i)=>{
   const a=crags.length,c=crystals.length
   rock(x-.08,y,.37,.73,.68,.65,0x5b4357,i*.97)
   rock(x+.17,y-.06,.64,.47,.65,.45,0x814e53,.46+i)
   rock(x+.14,y+.09,.24,.37,.48,.51,0x9b675b,i)
   gem(x+.07,y+.198,.58,.147,.255,.157,i%3===1?0xa0efe7:0xffbf5b,i)
   veins.push({x,y,a,b:crags.length,c,e:crystals.length,f:1})
 })
 // Scoured valley outside the playable grid. There are no extra walkable
 // plains behind the edge; the ridge falls in separated banks and shelves.
 for(let i=0;i<16;i++){
   const x=-4+i*1.7,y=-2.7-.36*(i%3),h=1.6+(i*7%5)*.45
   rock(x,y,-.43+h*.39,2.63,h,2.88,[0x7d645d,0x82645a,0x9e7866][i%3],i*.67)
   rock(x+.39,y-.81,-.31+h*.72,1.82,h*1.14,1.93,0xab8e77,i*.79)
 }
 for(let i=0;i<11;i++){
   const x=-6+i*3.3,h=2.75+(i*3%7)*.42
   rock(x,-10.8-(i%4)*.89,-1.2+h*.62,4.25,h*1.2,5.7,[0xb3a099,0x9e8a89,0xa5978f][i%3],i*.49)
 }
 // Sparse ochre scrub, well off the rail corridor; bound strictly to ground.
 for(let i=0;i<20;i++){
   const x=.22+(i*3.41)%14,y=1.44+(i*2.15)%7.45
   if(Math.abs(y-5)<.54||Math.hypot(x-7,y-4)<1.2||Math.abs(x-12)<.65&&y<3)continue
   rock(x,y,.082,.22,.21,.195,0x887f58,i*.42)
   rock(x+.105,y+.052,.056,.138,.143,.122,0xa38d5c,i*.51)
 }
 const [cx,cy]=sites.cave
 // Dark inset and contrasting support timbers frame the opening as in Scenery.
 for(const a of [-1,1]){
   rock(cx+a*.59,cy-.492,.62,.69,1.33,.9,0x483848,a*.6)
   item(cx+a*.43,cy-.295,.48,.118,.958,.136,0xa76a43)
   gem(cx+a*.45,cy-.195,.56,.086,.128,.083,0xffe48d)
 }
 rock(cx,cy-.55,1.03,1.4,.62,.91,0x5f4853,.31)
 for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=cx+side*(.74+i*.24),row=cy-.81-i*.47
   rock(x,row,.22+i*.16,.66,.56+i*.15,.61,0x936f65,i*.81)
   if(i<2)item(x,row-.091,.24,.49,.085,.17,0xad8870)
 }
 item(cx,cy-.37,.417,.814,.837,.068,sites.open?0x329d9f:0x221c2b)
 item(cx,cy-.256,.958,1.18,.103,.17,0xcd9261)
 const [sx,sy]=sites.school
 item(sx,sy-.6,.505,1.55,1.025,.99,0xcebca8)
 item(sx,sy-.6,1.065,1.73,.136,1.1,0x675266)
 item(sx,sy-.13,.278,.31,.557,.074,0x3a3d51)
 for(const a of [-1,1])item(sx+a*.49,sy-.13,.52,.282,.25,.069,0x76bac2)
 const [gx,gy]=sites.geode,[mx,my]=sites.mole
 for(let i=0;i<6;i++){
   const sign=i%2?1:-1
   gem(gx+sign*(.24+i*.054),gy-.30-i*.025,.115,.14,.22,.145,0x89e0d4,i)
   rock(mx+(i-2.5)*.183,my-.37,.09,.21,.16,.083,0xcb9267,i)
 }
 const [ex,ey]=sites.exit
 item(ex,ey-.37,.37,.092,.74,.105,0x775042)
 item(ex,ey-.36,.65,.64,.19,.117,0x8fe2e7)
 function batch(items:Piece[],geometry:Three.BufferGeometry){
   const o=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({flatShading:true}),items.length)
   for(let i=0;i<items.length;i++){
     const [x,y,z,sx,sy,sz,c,a]=items[i]
     d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(0,a,0);d.updateMatrix()
     o.setMatrixAt(i,d.matrix);o.setColorAt(i,tint.setHex(c))
   }
   world.add(o)
   return o
 }
 batch(boxes,new T.BoxGeometry())
 const cliffs=batch(crags,new T.DodecahedronGeometry(.68))
 const ore=batch(crystals,new T.OctahedronGeometry(.66))
 return (px:number,py:number,blend=0,eye?:Three.Vector3)=>{
   const ax=g.xOf(px),az=g.zOf(py),ay=g.hill(py)+.32
   const vx=(eye?.x??ax)-ax,vz=(eye?.z??az)-az,len=vx*vx+vz*vz
   function resize(mesh:Three.InstancedMesh,items:Piece[],a:number,b:number,base:number,f:number){
    for(let i=a;i<b;i++){
     const [x,y,z,w,h,l,,ang]=items[i]
     d.position.set(x,base+(y-base)*f,z);d.scale.set(w,h*f,l);d.rotation.set(0,ang,0);d.updateMatrix()
     mesh.setMatrixAt(i,d.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
   }
   for(const rock of veins){
    const tx=g.xOf(rock.x)-ax,tz=g.zOf(rock.y)-az,base=g.hill(rock.y)
    const t=len>0?(tx*vx+tz*vz)/len:0
    const blocked=eye&&t>.06&&t<1.14&&Math.hypot(tx-t*vx,tz-t*vz)<.77&&ay+(eye.y-ay)*Math.min(t,1)<base+.98
    const f=eye?(blocked?.48:1):Math.abs(rock.x-px)<2.04&&rock.y>=py-.31&&rock.y<py+4?1-.52*blend:1
    if(rock.f===f)continue
    rock.f=f;resize(cliffs,crags,rock.a,rock.b,base,f);resize(ore,crystals,rock.c,rock.e,base,f)
   }
 }
}
