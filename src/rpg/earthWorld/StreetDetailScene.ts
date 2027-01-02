import * as THREE from 'three';
import type {World} from '../engine';
import {type EarthProject} from './atlas';
import {activeEarthChunks,earthColumn} from './atlasRuntime';
import {MISSING_HEIGHT} from './rasterAtlas';
import {photoGroundHeight} from './atlasMesh';
import {earthStreetShapes,selectStreetDetails,type StreetLocal} from './streetDetails';
type SignObject={root:THREE.Group;label?:THREE.Sprite};
const material=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.7,metalness:.15});
const poleMat=material('#a6adae'),caseMat=material('#3c4146'),benchMat=material('#956943'),whiteMat=material('#f5f0e8'),blueMat=material('#4079a0');
const lightMat=[new THREE.MeshBasicMaterial({color:'#704b44'}),new THREE.MeshBasicMaterial({color:'#d09b2b'}),new THREE.MeshBasicMaterial({color:'#408367'})];
function cube(w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number){const r=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);r.position.set(x,y,z);return r;}
function pole(h:number,x=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(.045,.062,h,8),poleMat);m.position.set(x,h/2,0);return m;}
function label(name:string,kind:string,estimated:boolean,scale:number){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');if(!c)return;
 c.fillStyle=estimated?'#1f5465':kind==='bus'?'#f6efdc':'#2d4855';c.fillRect(2,2,508,124);c.strokeStyle=estimated?'#b9e1ec':kind==='bus'?'#37556e':'#d9e8e8';c.lineWidth=8;c.strokeRect(6,6,500,116);
 const n=name||({signal:'信号',bus:'バス停',guide:'案内',sign:'道路標識'}[kind]??'');
 c.font='bold 43px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=kind==='bus'&&!estimated?'#26465b':'#fff';c.fillText(n,256,51,474);
 c.font='25px system-ui,sans-serif';c.fillText(estimated?'OSM · LOCATION GUIDE':'OSM · MAPPED LOCATION',256,101,475);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:true}));s.scale.set(scale,scale*.25,1);return s;
}
function make(p:StreetLocal):SignObject{
 const root=new THREE.Group();let billboard:THREE.Sprite|undefined;
 if(p.kind==='signal'){
  root.add(pole(4.25,-1.25),cube(2.5,.08,.08,poleMat,0,4.1,0),cube(.98,.35,.33,caseMat,0,4.1,0));
  for(let i=0;i<3;i++){const light=new THREE.Mesh(new THREE.CylinderGeometry(.116,.116,.04,12),lightMat[i]);light.rotation.x=Math.PI/2;light.position.set((i-1)*.29,4.1,.186);root.add(light);}
  if(p.name){billboard=label(p.name,p.kind,false,2.8);if(billboard){billboard.position.y=4.76;root.add(billboard);}}
 }else if(p.kind==='lamp'){
  root.add(pole(4),cube(.56,.13,.27,whiteMat,.22,4,0));
 }else if(p.kind==='bench'){
  root.add(cube(1.4,.1,.43,benchMat,0,.53,0),cube(1.4,.45,.08,benchMat,0,.86,.24),cube(.08,.48,.35,caseMat,-.54,.24,0),cube(.08,.48,.35,caseMat,.54,.24,0));
 }else{
  const elevated=p.kind==='place',estimated=p.placement==='guide-estimate'||elevated;
  if(!elevated)root.add(pole(p.kind==='bus'?2.35:2.55),cube(p.kind==='bus'?.46:1.55,p.kind==='bus'?.6:.42,.08,p.kind==='bus'?whiteMat:blueMat,0,p.kind==='bus'?2.12:2.35,0));
  billboard=label(p.name,p.kind,estimated,p.kind==='place'?3.6:p.kind==='bus'?2.4:3.2);
  if(billboard){billboard.position.y=elevated?1.1:p.kind==='bus'?2.65:2.78;root.add(billboard);}
 }
 return {root,label:billboard};
}
function remove(s:SignObject){
 s.root.removeFromParent();s.root.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();if(o instanceof THREE.Sprite){o.material.map?.dispose();o.material.dispose();}});
}
/** A cosmetic, bounded nearby overlay. Actual map points remain attached to coordinates;
 * all plates/fixtures are modeled approximations, never exact signs/logos or live traffic phases. */
export class StreetDetailScene {
 readonly group=new THREE.Group();private objects=new Map<string,SignObject>();private disposed=false;private revision=-1;private last=-1000;private x=Infinity;private z=Infinity;
 constructor(_project:EarthProject,private low:boolean){
  this.group.name='OSM documentary street detail';
 }
 update(w:World,x:number,z:number,camera:THREE.Camera,now:number){
  const chunks=activeEarthChunks(w);
  // Bounding the mesh pool and scan frequency keeps this usable on phones.
  if(now-this.last>=450&&(this.revision!==(chunks?.revision??0)||Math.hypot(x-this.x,z-this.z)>5||now-this.last>2000)){
   this.last=now;this.x=x;this.z=z;this.revision=chunks?.revision??0;
   const radius=this.low?95:140;
   const rows:StreetLocal[]=[];
   if(chunks)for(const c of chunks.values())if(Math.hypot(c.cx*16+8-x,c.cz*16+8-z)<radius+12)rows.push(...earthStreetShapes(c));
   // A mapped named POI has priority over an estimated duplicate nearby.
   const eligible=rows.filter(p=>{
    const col=earthColumn(w,p.x,p.z);if(!col)return false;
    const {chunk:c,index:i}=col;
    return !(c.water[i]!==MISSING_HEIGHT&&c.deck[i]===MISSING_HEIGHT||c.track[i]&&p.kind!=='place'||c.building[i]&&p.kind!=='place');
   });
   const limit=this.low?20:34;
   const mapped=selectStreetDetails(eligible.filter(p=>p.placement==='mapped-node'),x,z,radius,Math.floor(limit/2));
   const ready=[...mapped,...selectStreetDetails(eligible.filter(p=>p.placement!=='mapped-node'&&!mapped.some(q=>q.id===p.id)),x,z,radius,limit-mapped.length)];
   const wanted=new Set<string>();
   for(const p of ready){
    const column=earthColumn(w,p.x,p.z);if(!column)continue;const {chunk:c,index:i}=column;
    if(c.water[i]!==MISSING_HEIGHT&&c.deck[i]===MISSING_HEIGHT||c.track[i]&&p.kind!=='place')continue;
    if(c.building[i]&&p.kind!=='place')continue;
    let y=photoGroundHeight(w,p.x,p.z,c.heights[i]);
    if(c.deck[i]!==MISSING_HEIGHT)y=Math.max(y,c.deck[i]+1);
    if(p.kind==='place'&&c.building[i])y=Math.max(y,c.roof[i]+1);
    if(!Number.isFinite(y))continue;
    wanted.add(p.id);let object=this.objects.get(p.id);
    if(!object){object=make(p);this.objects.set(p.id,object);this.group.add(object.root);}
    object.root.position.set(p.x,y,p.z);object.root.userData={id:p.id,kind:p.kind,name:p.name,placement:p.placement};
   }
   for(const [id,object] of this.objects)if(!wanted.has(id)){remove(object);this.objects.delete(id);}
  }
  for(const s of this.objects.values()){
   // The guide lettering faces the observer, as a wayfinding cue rather than a replica logo.
   // Actual sign facing is not supplied by most OSM records and is not claimed.
   if(s.label)s.label.visible=Math.hypot(s.root.position.x-x,s.root.position.z-z)<(this.low?65:100);
  }
  return {count:this.objects.size,mapped:[...this.objects.values()].filter(o=>o.root.userData.placement==='mapped-node').length,names:[...this.objects.values()].map(o=>o.root.userData.name).filter(Boolean).slice(0,10).join('|')};
 }
 dispose(){this.disposed=true;for(const o of this.objects.values())remove(o);this.objects.clear();this.group.removeFromParent();}
}
