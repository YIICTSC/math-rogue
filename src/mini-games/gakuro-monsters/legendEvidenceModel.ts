import type * as Three from 'three'
import {legendVisualIds,type LegendVisualId} from './legendCreature'
type Engine=typeof import('three')
type P=readonly [number,number,number]

/** Handcrafted evidence at the actual habitat slot, also used by the observation camera. */
export function legendEvidenceMeshes(T:Engine){
 const root=new T.Group()
 const palettes={
  ember:0xffbb73, mist:0xffe5af, rock:0x715267, river:0x72cbd9, foam:0xb2f2e8,
  bark:0x6f4e36, amber:0xa17c4c, snow:0xecf5f8, print:0x476a8e,
  cloud:0x596280, light:0xffdb90, night:0x292e54, masonry:0xe0b9a1, roof:0x625981,
 }
 const materials=new Map<number,Three.MeshBasicMaterial>()
 const geo=new Map<string,Three.BufferGeometry>()
 const g=(k:string,create:()=>Three.BufferGeometry)=>{let m=geo.get(k);if(!m){m=create();geo.set(k,m)}return m}
 const material=(color:number)=>{let m=materials.get(color);if(!m){m=new T.MeshBasicMaterial({color,side:T.DoubleSide});materials.set(color,m)}return m}
 const group=(id:LegendVisualId)=>{const v=new T.Group();v.name=id;v.visible=false;root.add(v);return v}
 const make=(v:Three.Group,k:string,p:P,s:P,c:number)=>{
  const m=new T.Mesh(g(k,()=>k==='sphere'?new T.SphereGeometry(1,11,7):k==='box'?new T.BoxGeometry(2,2,2):k==='cone'?new T.ConeGeometry(1,2,10):k==='crystal'?new T.OctahedronGeometry(1):new T.TorusGeometry(1,.045,5,32)),material(c))
  m.position.set(...p);m.scale.set(...s);v.add(m);return m
 }
 const stroke=(v:Three.Group,points:P[],r:number,color:number)=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const path=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,points.length*4),r,5,false),material(color))
  v.add(path)
  geo.set(v.name+'-path-'+v.children.length,path.geometry)
 }
 const up=group('legend-dawnkite')
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.24,z=(i%2)*.17
  make(up,'crystal',[x,-.01,z],[.23,.13,.19],palettes.rock)
  stroke(up,[[x-.14,.08,z],[x-.18,.31,z],[x-.02,.56,z],[x+.27,1.01+i*.13,z-.08]],.013,i%2?palettes.ember:palettes.mist)
  for(let j=0;j<2;j++){
   const y=.38+j*.45+i*.055
   make(up,'crystal',[x-.19+y*.39,y,z],[.035,.048,.031],j?palettes.mist:palettes.ember)
  }
 }
 const tide=group('legend-tidewhale')
 make(tide,'sphere',[0,.012,0],[.49,.035,.40],0x244863)
 for(let i=0;i<4;i++){
  const r=.14+i*.125
  make(tide,'torus',[0,.05-i*.005,0],[r,r*.79,1],i%2?palettes.river:palettes.foam).rotation.x=-Math.PI/2
 }
 for(let i=0;i<6;i++){const x=-.69+i*.25;make(tide,'sphere',[x,.044,-.41+.31*Math.sin(i*.88)],[.125,.06,.087],0x587777)}
 const trail=group('legend-rootcolossus')
 for(let i=0;i<4;i++){
  const x=-.52+i*.32
  stroke(trail,[[x-.12,.014,.59],[x+.021,.026,.26],[x-.07,.055,-.06],[x+.13,.115,-.37]],.041,palettes.bark)
  stroke(trail,[[x-.12,.056,.51],[x+.028,.063,.23],[x-.060,.086,-.034],[x+.126,.155,-.36]],.011,palettes.amber)
 }
 make(trail,'sphere',[.32,.15,-.42],[.31,.19,.17],0x536b43)
 const boot=group('legend-aurorastag')
 for(let i=0;i<6;i++){
  const x=.28-i*.106,z=.64-i*.234
  for(const toe of [-1,1])make(boot,'sphere',[x+toe*.037+(i%2?.17:0),.025,z],[.040,.023,.089],palettes.print).rotation.y=.2
  make(boot,'crystal',[x-.23,.054,z+.03],[.102,.073,.19],palettes.snow)
 }
 const sky=group('legend-stardragon')
 for(let i=0;i<5;i++){
  const x=(i-2)*.34,y=1.17+(i%2)*.11
  make(sky,'sphere',[x,y,-.34],[.32,.13,.16],i%2?palettes.cloud:palettes.night)
 }
 const nodes:P[]=[[-.61,1.19,-.19],[-.18,1.38,-.19],[.23,1.22,-.19],[.62,1.40,-.19]]
 stroke(sky,nodes,.017,palettes.light)
 for(const i of [0,2,3])make(sky,'crystal',nodes[i],[.052,.062,.035],palettes.light)
 make(sky,'box',[.37,.27,-.57],[.26,.27,.16],palettes.masonry)
 make(sky,'sphere',[.37,.60,-.57],[.28,.21,.22],palettes.roof)
 make(sky,'box',[.35,.18,-.397],[.062,.135,.013],palettes.night)
 const dish=make(sky,'sphere',[.50,.77,-.56],[.26,.05,.23],palettes.masonry);dish.rotation.z=-.48
 make(sky,'crystal',[.61,.87,-.55],[.034,.10,.044],palettes.light)
 return {
  root,
  show(id:LegendVisualId|undefined){for(const [i,child] of root.children.entries())child.visible=id===legendVisualIds[i]},
  dispose(){root.removeFromParent();for(const m of materials.values())m.dispose();for(const g of geo.values())g.dispose()},
 }
}
