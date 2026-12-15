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
   rock(x-.08,y,.37,.73,.68,.65,0x5b4357,i*.97)
   rock(x+.17,y-.06,.64,.47,.65,.45,0x814e53,.46+i)
   rock(x+.14,y+.09,.24,.37,.48,.51,0x9b675b,i)
   gem(x+.07,y+.198,.58,.147,.255,.157,i%3===1?0xa0efe7:0xffbf5b,i)
 })
 const [cx,cy]=sites.cave
 // Dark inset and contrasting support timbers frame the opening as in Scenery.
 for(const a of [-1,1]){
   rock(cx+a*.59,cy-.492,.62,.69,1.33,.9,0x483848,a*.6)
   item(cx+a*.43,cy-.295,.48,.118,.958,.136,0xa76a43)
   gem(cx+a*.45,cy-.195,.56,.086,.128,.083,0xffe48d)
 }
 rock(cx,cy-.55,1.03,1.4,.62,.91,0x5f4853,.31)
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
 }
 batch(boxes,new T.BoxGeometry())
 batch(crags,new T.DodecahedronGeometry(.68))
 batch(crystals,new T.OctahedronGeometry(.66))
 return ()=>{}
}
