import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';

/** Caller selects only authoritative built sites, never survey/bookmark candidates. */
export type IslandLodgeWorldSite=Readonly<{origin:Readonly<{x:number;z:number}>;facing:'south'}>;
type View=Readonly<{visible:boolean;quality:'low'|'normal'}>;
type ModelKind='inn'|'sign'|'planter';
type AssetState='off'|'loading'|'ready'|'failed';
export type IslandLodgeWorldVisualStatus=Readonly<{building:AssetState|'fallback';sign:AssetState;planter:AssetState}>;
type Options=Readonly<{
 props?:'none'|'sign'|'sign-and-planter';
 onChange?:()=>void;
 /** Dependency seam for renderer tests. Each call transfers ownership of one fresh scene. */
 loadModel?:(url:string,signal:AbortSignal)=>Promise<T.Object3D>;
}>;

const models={
 inn:'models/gakuro-island/housing/island-hotel-seaside-inn.glb',
 sign:'models/gakuro-island/landscape/island-landscape-wayfinding-sign.glb',
 planter:'models/gakuro-island/landscape/island-landscape-flower-planter.glb',
} as const;

async function fetchModel(url:string,signal:AbortSignal){
 const r=await fetch(url,{signal});
 if(!r.ok)throw Error('Island lodge visual unavailable');
 const bytes=await r.arrayBuffer();
 if(signal.aborted)throw new DOMException('Lodge visual aborted','AbortError');
 return (await new GLTFLoader().parseAsync(bytes,'')).scene;
}
function release(root:T.Object3D){
 const geometry=new Set<T.BufferGeometry>(),material=new Set<T.Material>(),textures=new Set<T.Texture>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  geometry.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   material.add(m);
   for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);
  }
 });
 root.removeFromParent();
 for(const g of geometry)g.dispose();
 for(const m of material)m.dispose();
 for(const x of textures)x.dispose();
}
function fallbackLodge(){
 const model=new T.Group();model.name='island-lodge-visual-fallback';
 const paint=(c:number)=>new T.MeshStandardMaterial({color:c,roughness:.89});
 const cream=paint(0xf2dfb4),mint=paint(0x77aa90),roof=paint(0x4a8482),wood=paint(0xc39154),dark=paint(0x4f7881);
 const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number)=>{
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);model.add(m);return m;
 };
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material)=>add(new T.BoxGeometry(w,h,d),mat,x,y,z);
 box(0,.54,-.16,2.52,1.08,1.22,cream);box(0,.18,.46,2.5,.23,.08,mint);
 box(0,.06,.72,.76,.12,.55,wood);box(0,.50,.484,.58,.79,.11,mint);
 for(const x of [-.82,.82])box(x,.65,.464,.40,.31,.075,dark);
 const g=new T.CylinderGeometry(.50,1,.47,4,1,false,Math.PI/4);
 g.scale(1.98,1,.996);add(g,roof,0,1.29,-.19);
 box(0,1.03,.565,.82,.07,.36,wood);
 return model;
}
const acceptsOrigin=(s:IslandLodgeWorldSite|null):s is IslandLodgeWorldSite=>
 !!s&&s.facing==='south'&&Number.isSafeInteger(s.origin?.x)&&Number.isSafeInteger(s.origin?.z)
 &&s.origin.x>=0&&s.origin.z>=0&&s.origin.x<=100&&s.origin.z<=100;

function checkModel(model:T.Object3D,kind:ModelKind) {
 const box=new T.Box3().setFromObject(model,true);
 if(box.isEmpty()||![...box.min,...box.max].every(Number.isFinite)||Math.abs(box.min.y)>.002)throw Error('Invalid lodge bounds');
 if(kind==='inn'){
  const entry=model.getObjectByName('socket_entrance'),walk=model.getObjectByName('socket_walkway');
  const pos=entry?.getWorldPosition(new T.Vector3());
  if(!pos||!walk||Math.abs(pos.x)>.002||Math.abs(pos.z-.94)>.004
     ||box.min.x<-1.5||box.max.x>1.5||box.min.z<-1||box.max.z>1||box.max.y>1.9)throw Error('Lodge visual misaligned');
 }else if(kind==='sign'){
  if(!model.getObjectByName('socket_sign_content')||!model.getObjectByName('socket_sign_pointer')
    ||box.min.x<-.28||box.max.x>.27||box.min.z<-.135||box.max.z>.135||box.max.y>.60)throw Error('Sign visual misaligned');
 }else if(box.min.x<-.42||box.max.x>.42||box.min.z<-.25||box.max.z>.25||box.max.y>.51){
  throw Error('Planter visual misaligned');
 }
}

/**
 * Opt-in presentation only. Island terrain uses integer tile centers. A 3×2
 * footprint starting at its NW tile (x,z) has center (x+1,0,z+0.5);
 * the inn faces +Z, with its walkway ending at the southern tile seam.
 * The owning scene supplies effective visibility/quality and takes no
 * occupancy or placement guidance from this visual.
 */
export function createIslandLodgeWorldVisual({props='none',onChange,loadModel=fetchModel}:Options={}){
 const root=new T.Group();root.name='island-lodge-world-visual';root.visible=false;
 const loaded=new Map<ModelKind,T.Object3D>();
 let building: IslandLodgeWorldVisualStatus['building']='off',sign:AssetState='off',planter:AssetState='off';
 let active:AbortController|undefined, fallback:T.Group|undefined,key='',closed=false;
 const setState=(kind:ModelKind,state:AssetState)=>{
  if(kind==='inn')building=state;else if(kind==='sign')sign=state;else planter=state;
 };
 const clear=()=>{
  active?.abort();active=undefined;
  for(const o of loaded.values())release(o);
  loaded.clear();fallback?.removeFromParent();
  building='off';sign='off';planter='off';
 };
 const showFallback=()=>{
  fallback??=fallbackLodge();root.add(fallback);
 };
 const current=(job:AbortController)=>!closed&&active===job&&!job.signal.aborted;
 const request=async(kind:ModelKind,job:AbortController)=>{
  if(!current(job))return;
  setState(kind,'loading');
  let model:T.Object3D|undefined;
  try{
   model=await loadModel(assetUrl(models[kind]),job.signal);
   if(!current(job)){release(model);return;}
   checkModel(model,kind);
  }catch{
   if(model)release(model);
   if(current(job)){setState(kind,'failed');onChange?.();}
   return;
  }
  if(kind==='inn')fallback?.removeFromParent();
  // This is the measured freestanding arrangement, never the house sign socket.
  if(kind==='sign')model.position.set(-1.020,0,.775);
  if(kind==='planter'){model.position.set(1.015,0,.780);model.scale.setScalar(.8);}
  model.name='island-lodge-world-'+kind;
  loaded.set(kind,model);root.add(model);setState(kind,'ready');
  if(kind==='inn'&&props!=='none'){
   void request('sign',job);
   if(props==='sign-and-planter')void request('planter',job);
  }
  onChange?.();
 };
 return {
  root,
  update(site:IslandLodgeWorldSite|null, view:View){
   if(closed)return;
   const show=view.visible&&acceptsOrigin(site);
   const next=show?site.origin.x+','+site.origin.z+':'+view.quality:'';
   if(next===key)return;
   clear();key=next;
   root.visible=show;
   if(!show)return;
   root.position.set(site.origin.x+1,0,site.origin.z+.5);
   showFallback();
   if(view.quality==='normal'){
    const job=new AbortController();active=job;void request('inn',job);
   }else building='fallback';
  },
  status():IslandLodgeWorldVisualStatus{return {building,sign,planter};},
  dispose(){
   if(closed)return;
   closed=true;clear();root.visible=false;root.removeFromParent();
   if(fallback)release(fallback);
   fallback=undefined;
  },
 };
}
