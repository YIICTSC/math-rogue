import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {disposeFossilModel} from './IslandFossilPreview';
import type {IslandHomeExterior,IslandScenePoint} from './islandSceneTypes';

// Keep the front socket at the tile centre and the whole silhouette inside
// that same terrain tile, even at the wider cottage level.
const SCALE=.53;
const MODELS={
  0:{id:'island-home-canvas-tent',doorZ:.471},
  1:{id:'island-home-starter-house',doorZ:.487},
} as const;
const SOLID_OUTSIDE=1.37,HIDE_INSIDE=1.02,LOAD_DISTANCE=8;
const hypot=(p:IslandScenePoint,x:number,z:number)=>Math.hypot(p.x-x,p.z-z);

/** Presentation only: the real reachable door tile is never replaced by a wall. */
export function createIslandHomeExterior(low:boolean) {
  const root=new T.Group();
  const exterior=new T.Group();
  const baseGeo=new T.CylinderGeometry(.23,.255,.028,18);
  const signGeo=new T.CylinderGeometry(.158,.158,.013,3);
  const basePaint=new T.MeshBasicMaterial({color:0x317761});
  const signPaint=new T.MeshBasicMaterial({color:0xe6f8c1});
  const base=new T.Mesh(baseGeo,basePaint);
  const sign=new T.Mesh(signGeo,signPaint);
  base.position.y=.019;sign.position.y=.040;
  // Always keep the same home-anchor marker even when the exterior fades.
  root.add(base,sign,exterior);
  root.visible=false;

  const loader=low?null:new GLTFLoader();
  const cache=new Map<0|1,{scene:T.Object3D;materials:Set<T.Material>}|null>();
  let active:0|1|null=null,disposed=false,lastOpacity=-1,data='';

  const status=()=>data;
  const request=(level:0|1)=>{
    if(!loader||cache.has(level))return;
    cache.set(level,null);
    void loader.loadAsync(assetUrl('models/gakuro-island/housing/'+MODELS[level].id+'.glb')).then(({scene})=>{
      if(disposed){disposeFossilModel(scene);return;}
      const box=new T.Box3().setFromObject(scene,true);
      const socket=scene.getObjectByName('socket_home_door'),door=socket?.getWorldPosition(new T.Vector3());
      // Never add geometry that would spill into a neighbouring terrain tile.
      if(box.isEmpty()||!door||Math.abs(door.x)>.001||Math.abs(door.z-MODELS[level].doorZ)>.001||
        Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z-door.z),Math.abs(box.max.z-door.z))*SCALE>.5||
        Math.abs(box.min.y)>.002){
        disposeFossilModel(scene);return;
      }
      const materials=new Set<T.Material>();
      scene.traverse(obj=>{
        if(obj instanceof T.Mesh)for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m);
      });
      cache.set(level,{scene,materials});
    },()=>{/* Marker stays visible on a failed load. */});
  };

  function update(site:IslandHomeExterior|undefined,y:number,player:IslandScenePoint,residents:Iterable<IslandScenePoint>) {
    if(!site){
      root.visible=false;data='';
      return;
    }
    root.visible=true;
    root.position.set(site.x,y,site.z);
    const model=MODELS[site.level];
    // Translate north so its +Z door socket projects precisely onto the unchanged anchor.
    const centerZ=site.z-model.doorZ*SCALE;
    if(hypot(player,site.x,site.z)<=LOAD_DISTANCE)request(site.level);
    const entry=cache.get(site.level);
    if(active!==site.level||exterior.children[0]!==entry?.scene){
      exterior.clear();active=site.level;lastOpacity=-1;
      if(entry){exterior.add(entry.scene);entry.scene.scale.setScalar(SCALE);entry.scene.position.z=centerZ-site.z;}
    }
    if(!entry){exterior.visible=false;data=low?'low':'marker';return;}
    let distance=hypot(player,site.x,centerZ);
    for(const resident of residents)distance=Math.min(distance,hypot(resident,site.x,centerZ));
    // The model remains within its anchor tile. Hide before a
    // walking character can reach the rendered footprint, without blocking the tile.
    const alpha=T.MathUtils.smoothstep(distance,HIDE_INSIDE,SOLID_OUTSIDE);
    exterior.visible=alpha>0;
    data=alpha===0?'near':alpha>=1?'glb':'fading';
    if(alpha===0||lastOpacity===alpha||(alpha<1&&lastOpacity<1&&Math.abs(lastOpacity-alpha)<.015))return;
    lastOpacity=alpha;
    for(const m of entry.materials){
      const transparent=alpha<1;
      if(m.transparent!==transparent){m.transparent=transparent;m.depthWrite=!transparent;m.needsUpdate=true;}
      m.opacity=alpha;
    }
  }

  return {root,update,status,dispose(){
    disposed=true;
    for(const entry of cache.values())if(entry)disposeFossilModel(entry.scene);
    cache.clear();exterior.clear();root.clear();
    baseGeo.dispose();signGeo.dispose();basePaint.dispose();signPaint.dispose();
  }};
}
