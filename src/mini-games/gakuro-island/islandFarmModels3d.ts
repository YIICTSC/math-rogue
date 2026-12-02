import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {disposeFossilModel} from './IslandFossilPreview';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandFarmMarker} from './islandSceneTypes';

const cropAssetStem:Readonly<Partial<Record<string,string>>>={
 carrot:'farm-carrot',tomato:'farm-tomato',tomisatoWatermelon:'farm-tomisato-watermelon',
};
const farmSurfaceY=.1485; // Top of the procedural furrows, relative to the plot origin.
function cropAssetKey(plot:IslandFarmMarker):string|undefined{
 if(plot.stage==='empty')return;
 if(plot.stage==='planted')return 'farm-crop-planted';
 const stem=plot.crop&&Object.hasOwn(cropAssetStem,plot.crop)?cropAssetStem[plot.crop]:undefined;
 return stem?stem+'-'+plot.stage:undefined;
}

export function createFarmMarkerFactory(
 own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(m:T.Material)=>T.Material,useGlb:boolean,
){
 // Each scene loads an in-use crop/stage once and shares its materials and geometries across clones.
 const loader=useGlb?new GLTFLoader():undefined;
 const templates=new Map<string,T.Object3D|null>(); // null = requested or unavailable; keep the fallback.
 let revision=0,disposed=false;
 function modelFor(plot:IslandFarmMarker){
  const key=loader?cropAssetKey(plot):undefined;
  if(!key||!loader||disposed)return;
  if(!templates.has(key)){
   templates.set(key,null);
   void loader.loadAsync(assetUrl('models/gakuro-island/farm/'+key+'.glb')).then(({scene})=>{
    if(disposed){disposeFossilModel(scene);return;}
    templates.set(key,scene);revision++;
   },()=>{/* Procedural growth remains visible; do not retry every frame. */});
  }
  return templates.get(key);
 }

 const clay=own(new RoundedBoxGeometry(1,1,1,1,.11)),round=own(new T.SphereGeometry(1,10,7)),stripe=own(new T.CylinderGeometry(1,1,1,8));
 const mats=new Map<string,T.Material>();
 const material=(color:string)=>{let m=mats.get(color);if(!m){m=paint(new T.MeshLambertMaterial({color}));mats.set(color,m);}return m;};
 const make=(root:T.Group,geometry:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
  const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);root.add(m);return m;
 };
 const soils=new Map<boolean,T.Group>();
 const shapes=new Map<string,T.Group>();
 function create(plot:IslandFarmMarker){
  const model=modelFor(plot),wet=!!plot.wet;
  let soil=soils.get(wet);
  if(!soil){
   soil=new T.Group();
   make(soil,clay,wet?'#795441':'#a16d4d',0,.057,0,.84,.112,.79);
   for(const dx of [-.225,0,.225])make(soil,clay,wet?'#9a7058':'#bb895f',dx,.12,0,.12,.057,.60);
   soils.set(wet,soil);
  }
  const marker=new T.Group();marker.add(soil.clone(true));
  if(model){
   const crop=model.clone(true);crop.position.y=farmSurfaceY;marker.add(crop);
   return {marker,hasModel:true};
  }
  const key=plot.stage+':'+plot.crop;
  if(!shapes.has(key)){
   const root=new T.Group();
   if(plot.stage==='planted')make(root,round,'#fff0c5',0,.158,0,.056,.038,.053);
   if(plot.stage==='sprout'||plot.stage==='ripe'){
    const ripe=plot.stage==='ripe',plantY=ripe?.34:.26;
    make(root,stripe,'#4d8255',0,plantY-.070,0,.027,plantY*.9,.027);
    for(const x of [-.09,.09])make(root,round,'#69a865',x,plantY+.025,.015,.12,.038,.06).rotation.z=x>0?.35:-.32;
    if(ripe){
     if(plot.crop==='tomisatoWatermelon'){
      make(root,round,'#477b52',.045,.215,-.015,.22,.129,.175);
      for(const i of [-.10,0,.10])make(root,round,'#83a96a',.045+i,.325,-.015,.035,.014,.12);
     }else if(plot.crop==='carrot'){
      make(root,round,'#e28f53',.03,.205,.07,.079,.126,.078);
     }else for(const x of [-.10,.10])make(root,round,'#d87b65',x,.232,.07,.067,.074,.069);
    }
   }
   shapes.set(key,root);
  }
  marker.add(shapes.get(key)!.clone(true));
  return {marker,hasModel:false};
 }
 return {
  create,
  get revision(){return revision;},
  dispose(){
   disposed=true;
   for(const template of templates.values())if(template)disposeFossilModel(template);
   templates.clear();soils.clear();shapes.clear();
  },
 };
}
