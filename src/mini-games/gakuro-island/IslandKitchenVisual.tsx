import {useEffect,useRef,useState} from 'react';
import {CookingPot} from 'lucide-react';
import type {BufferGeometry,Material,Object3D,Texture} from 'three';
import {assetUrl} from '../../utils/assetPaths';
import {DISH_CATALOG,DISH_IDS,type CropId,type DishId} from './farmCatalog';
import './islandKitchenVisual.css';

const DISH_MODELS:Record<DishId,string>={
 tomatoSalad:'dish-tomato-salad',carrotSoup:'dish-carrot-soup',watermelonSorbet:'dish-watermelon-sorbet',
};
type Status='loading'|'ready'|'fallback';
const path=(id:string)=>assetUrl('models/gakuro-island/cooking/'+id+'.glb');
interface Stage {show(id:DishId,notify:(status:Status)=>void):()=>void;dispose():void;}

async function createStage(host:HTMLDivElement,lost:()=>void,signal:AbortSignal):Promise<Stage>{
 // The kitchen does not create another WebGL context on the island until a dish is chosen.
 const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
 if(signal.aborted)throw Error('Preview no longer needed');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0x000000,0);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));
 renderer.domElement.setAttribute('aria-hidden','true');
 host.appendChild(renderer.domElement);
 const scene=new T.Scene();
 const camera=new T.OrthographicCamera(-1,1,.56,-.56,.01,12);
 camera.position.set(.78,1.33,2.20);camera.lookAt(0,.37,0);
 scene.add(new T.HemisphereLight('#fff3da','#a1b2ab',2.25));
 const lamp=new T.DirectionalLight('#fff4e1',2.05);lamp.position.set(1.8,4,2.2);scene.add(lamp);
 const loader=new GLTFLoader();
 const owned=new Set<Object3D>(), dishes=new Map<DishId,Object3D>();
 let displayed:Object3D|undefined,station:Promise<Object3D>|undefined,haveScene=false,disposed=false;
 const stationAbort=new AbortController();
 const disposeModel=(root:Object3D)=>{
  const gs=new Set<BufferGeometry>(),ms=new Set<Material>(),ts=new Set<Texture>();
  root.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return;
   gs.add(obj.geometry);
   for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
    ms.add(m);for(const v of Object.values(m))if(v instanceof T.Texture)ts.add(v);
   }
  });
  for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();
 };
 const get=async(id:string,request:AbortSignal)=>{
  const url=path(id),r=await fetch(url,{signal:request});
  if(!r.ok)throw Error('Model could not be loaded');
  const bytes=await r.arrayBuffer();
  if(request.aborted||disposed)throw Error('Preview no longer needed');
  const gltf=await loader.parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
  if(request.aborted||disposed){disposeModel(gltf.scene);throw Error('Preview no longer needed');}
  return gltf.scene;
 };
 const ownModel=(root:Object3D)=>{
  if(disposed){disposeModel(root);throw Error('Preview no longer needed');}
  owned.add(root);
  return root;
 };
 const draw=()=>{
  if(disposed||!haveScene)return;
  const w=host.clientWidth,h=host.clientHeight;
  if(w<1||h<1)return;
  const half=Math.max(.50,.62/(w/h));
  camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);renderer.render(scene,camera);
 };
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):undefined;
 resize?.observe(host);
 const onLost=(ev:Event)=>{ev.preventDefault();lost();};
 renderer.domElement.addEventListener('webglcontextlost',onLost);
 const windowResize=()=>draw();
 if(!resize)window.addEventListener('resize',windowResize);

 return {show(id,notify){
  const request=new AbortController();
  notify('loading');
  haveScene=false;
  displayed?.removeFromParent();displayed=undefined;
  // Start both models only for this choice. The station and completed dish models
  // are reused while the preview is on screen. Rapid switches abort stale requests.
  station??=get('island-kitchen-station',stationAbort.signal).then(root=>{scene.add(ownModel(root));return root;});
  const dish=dishes.get(id);
  const selected=dish?Promise.resolve(dish):get(DISH_MODELS[id],request.signal).then(root=>{dishes.set(id,ownModel(root));return root;});
  void Promise.all([station,selected]).then(([counter,meal])=>{
   if(request.signal.aborted||disposed)return;
   const dock=counter.getObjectByName('socket_kitchen_plate');
   if(!dock)throw Error('Missing serving position');
   meal.position.set(0,0,0);meal.scale.setScalar(.68);dock.add(meal);displayed=meal;
   haveScene=true;draw();notify('ready');
  }).catch(()=>{if(!request.signal.aborted&&!disposed)notify('fallback');});
  return()=>request.abort();
 },dispose(){
  if(disposed)return;
  disposed=true;stationAbort.abort();resize?.disconnect();window.removeEventListener('resize',windowResize);
  renderer.domElement.removeEventListener('webglcontextlost',onLost);
  displayed?.removeFromParent();
  for(const root of owned)disposeModel(root);
  owned.clear();dishes.clear();scene.clear();
  renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 }};
}

function Preview({dish,label,lang,lowQuality}:{dish:DishId;label:string;lang:0|1|2;lowQuality:boolean}){
 const host=useRef<HTMLDivElement>(null);
 const [visible,setVisible]=useState(false),[failed,setFailed]=useState(false),[api,setApi]=useState<Stage|null>(null);
 const [display,setDisplay]=useState<{dish:DishId;status:Status}>({dish,status:'loading'});
 useEffect(()=>{
  const node=host.current;if(!node)return;
  let intersects=false;
  const sync=()=>setVisible(intersects&&!document.hidden);
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{intersects=entries[0]?.isIntersecting??false;sync();}):undefined;
  if(observer)observer.observe(node);else{intersects=true;sync();}
  document.addEventListener('visibilitychange',sync);
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',sync);};
 },[]);
 useEffect(()=>{
  const node=host.current;
  if(lowQuality||!visible||failed||!node)return;
  const lifetime=new AbortController();
  let stage:Stage|undefined;
  void createStage(node,()=>setFailed(true),lifetime.signal).then(next=>{
   if(lifetime.signal.aborted){next.dispose();return;}
   stage=next;setApi(next);
  }).catch(()=>{if(!lifetime.signal.aborted)setFailed(true);});
  return()=>{lifetime.abort();stage?.dispose();setApi(null);};
 },[lowQuality,visible,failed]);
 useEffect(()=>api?.show(dish,status=>setDisplay({dish,status})),[api,dish]);
 const state=lowQuality?'low':failed?'fallback':!api||display.dish!==dish?'loading':display.status;
 const caption=state==='low'?['軽い画質では名前で表示します。','Showing the dish name in performance mode.','かるい がしつでは なまえを ひょうじするよ。'][lang]:
   state==='fallback'?['3Dを表示できません。料理は続けられます。','The 3D view is unavailable. You can still cook.','3Dは みられないけど、りょうりは できるよ。'][lang]:
   state==='loading'?['料理の見本を読み込み中…','Loading the dish preview…','りょうりの みほんを よみこみちゅう…'][lang]:'';
 return <div className="island-kitchen-preview" data-kitchen-visual={state} data-kitchen-dish={dish}>
  <div className="island-kitchen-picture" ref={host} role={state==='ready'?'img':undefined} aria-label={state==='ready'?label:undefined}/>
  <div className="island-kitchen-caption"><CookingPot size={15} aria-hidden="true"/><strong>{label}</strong>{caption&&<small>{caption}</small>}</div>
 </div>;
}

interface KitchenProps {
 lang:0|1|2;lowQuality:boolean;notice:string;inventory:Readonly<Partial<Record<CropId,number>>>;
 itemName(id:CropId):string;
 onCook(id:DishId):boolean;
}
export function IslandKitchenVisual({lang,lowQuality,notice,inventory,itemName,onCook}:KitchenProps){
 const [selected,setSelected]=useState<DishId|null>(null);
 const speak=['3Dで見る','Show in 3D','3Dで みる'][lang];
 return <>
  <p className="island-kitchen-help">{['畑の作物で料理を作れます。できた料理は商店で売れます。','Cook with your garden crops and sell the dishes at the market.','はたけで とれた やさいや くだもので りょうりを つくろう。おみせで うれるよ。'][lang]}</p>
  <p role="status" className="island-kitchen-notice">{notice}</p>
  <div className="island-kitchen-body">
  {selected&&<Preview dish={selected} label={DISH_CATALOG[selected].names[lang]} lang={lang} lowQuality={lowQuality}/>}
  <ul className="island-list island-kitchen-recipes">{DISH_IDS.map(id=>{
   const recipe=DISH_CATALOG[id],count=inventory[recipe.ingredient]??0,name=recipe.names[lang];
   return <li key={id}>
    <span className="island-kitchen-name"><CookingPot size={17} aria-hidden="true"/><strong>{name}</strong><small>{itemName(recipe.ingredient)} × 1（{count}）</small></span>
    <span className="island-kitchen-controls">
     <button type="button" data-kitchen-preview={id} aria-pressed={selected===id} aria-label={speak+'：'+name} onClick={()=>setSelected(id)}>{['見る','View','みる'][lang]}</button>
     <button type="button" data-farm-cook={id} disabled={count===0} onClick={()=>{if(onCook(id))setSelected(id);}}>{['料理する','Cook','りょうり する'][lang]}</button>
    </span>
   </li>;
  })}</ul>
  </div>
 </>;
}
