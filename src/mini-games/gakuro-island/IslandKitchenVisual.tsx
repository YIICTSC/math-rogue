import {IslandRecipeLearning} from './IslandRecipeLearning';
import {CHAPTER_NAMES,CHAPTER_NOTES,COOKBOOK_CHAPTERS,type CookbookChapter} from './islandCookbookChapters';
import type {RecipeJournal} from './islandRecipeJournal';
import {useEffect,useRef,useState} from 'react';
import {CookingPot} from 'lucide-react';
import type {BufferGeometry,Material,Object3D,Texture} from 'three';
import {assetUrl} from '../../utils/assetPaths';
import {DISH_BATCHES,DISH_CATALOG,DISH_GROUPS,DISH_IDS,KITCHEN_DISH_IDS,type DishIngredient,type DishId,type DishGroup} from './farmCatalog';
import './islandKitchenVisual.css';

const DISH_MODELS:Partial<Record<DishId,string>>={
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
  const model=DISH_MODELS[id];
  const selected=dish?Promise.resolve(dish):(model?get(model,request.signal):
   import('./islandKitchenDish3d').then(({makeIslandKitchenDish})=>{
    if(request.signal.aborted||disposed)throw Error('Preview no longer needed');
    return makeIslandKitchenDish(id);
   })).then(root=>{dishes.set(id,ownModel(root));return root;});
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

export function Preview({dish,label,lang,lowQuality}:{dish:DishId;label:string;lang:0|1|2;lowQuality:boolean}){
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
 lang:0|1|2;lowQuality:boolean;notice:string;inventory:Readonly<Partial<Record<DishIngredient[0]|DishId,number>>>;
 journal?:RecipeJournal;
 itemName(id:DishIngredient[0]):string;
 onCook(id:DishId,quantity:number):boolean;
}
const groups:Record<DishGroup|'all',readonly [string,string,string]>={
 all:['すべて','All','すべて'],fresh:['サラダ','Salads','サラダ'],soup:['スープ','Soups','スープ'],
 rice:['ごはん','Rice','ごはん'],side:['おかず','Sides','おかず'],drink:['飲み物','Drinks','のみもの'],set:['給食・定食','Lunch trays','きゅうしょく・ていしょく'],
 sea:['魚介','Seafood','さかな・うみの さち'],noodle:['麺','Noodles','めん'],season:['季節のおやつ','Seasonal sweets','きせつの おやつ'],
 hot:['温かい料理','Hot dishes','あたたかい りょうり'],sweet:['おやつ','Desserts','おやつ'],
};
export function IslandKitchenVisual({lang,lowQuality,notice,inventory,journal,itemName,onCook}:KitchenProps){
 const [chapter,setChapter]=useState<CookbookChapter|'all'>('all');
 const [selected,setSelected]=useState<DishId|null>(null),[group,setGroup]=useState<DishGroup|'all'>('all');
 const [quantity,setQuantity]=useState<number>(1),[onlyReady,setOnlyReady]=useState(false),[query,setQuery]=useState(''),[onlyNew,setOnlyNew]=useState(false);
 const previewAnchor=useRef<HTMLDivElement>(null),filterButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(selected)previewAnchor.current?.scrollIntoView({block:'nearest',inline:'nearest'});},[selected]);
 const speak=['3Dで見る','Show in 3D','3Dで みる'][lang];
 const ready=(id:DishId)=>DISH_CATALOG[id].ingredients.every(([ingredient,n])=>(inventory[ingredient]??0)>=n*quantity)&&
  (inventory[id]??0)+quantity<=999;
 const normalized=query.normalize('NFKC').toLocaleLowerCase().trim();
 const ids=KITCHEN_DISH_IDS.filter(id=>(chapter==='all'||('chapter'in DISH_CATALOG[id]&&DISH_CATALOG[id].chapter===chapter))&&(group==='all'||DISH_CATALOG[id].group===group)&&(!onlyReady||ready(id))&&(!onlyNew||!journal?.made.includes(id))&&(!normalized||
  [DISH_CATALOG[id].names[lang],...DISH_CATALOG[id].ingredients.map(([item])=>itemName(item))].some(label=>label.normalize('NFKC').toLocaleLowerCase().includes(normalized))));
 return <>
  <p className="island-kitchen-help">{['畑の作物や商店の食材で料理を作れます。給食は作った料理を組み合わせます。料理は1皿につきエネルギー1。','Cook with garden crops and pantry ingredients. Lunch trays use prepared dishes. Each serving costs one energy.','はたけや おみせの ざいりょうで りょうりを つくろう。きゅうしょくは りょうりを くみあわせるよ。1さら エネルギー1。'][lang]}</p>
  <section className="island-kitchen-chapters" aria-label={['献立ノート','Recipe collections','こんだて ノート'][lang]}>
   <strong>{['献立ノート','Recipe collections','こんだて ノート'][lang]}</strong>
   <div role="group" aria-label={['献立で絞り込む','Filter by collection','こんだてで しぼる'][lang]}>
    {(['all',...COOKBOOK_CHAPTERS] as const).map(key=><button type="button" key={key} aria-pressed={chapter===key} data-kitchen-chapter={key}
     onClick={()=>{setChapter(key);setGroup('all');setSelected(null);}}>{key==='all'?groups.all[lang]:CHAPTER_NAMES[key][lang]}</button>)}
   </div>
   {chapter!=='all'&&<p data-kitchen-chapter-tip>{CHAPTER_NOTES[chapter][lang]}</p>}
  </section>
  <div className="island-kitchen-filters" data-kitchen-filters>
   <div role="group" aria-label={['料理の種類','Recipe category','りょうりの しゅるい'][lang]}>
    {(['all',...DISH_GROUPS] as const).map(category=><button type="button" key={category} data-kitchen-group={category} aria-pressed={group===category}
     onClick={()=>{setGroup(category);setSelected(null);}}>{groups[category][lang]}</button>)}
   </div>
   <div role="group" aria-label={['作る皿数','Number of servings','つくる さらの かず'][lang]}>
    {DISH_BATCHES.map(n=><button type="button" key={n} data-kitchen-batch={n} aria-pressed={n===quantity} onClick={()=>setQuantity(n)}>
     {lang===1?n+(n===1?' serving':' servings'):n+(lang===2?' さら':'皿')}</button>)}
    <button type="button" data-kitchen-new-only aria-pressed={onlyNew} onClick={()=>{setOnlyNew(old=>!old);setSelected(null);}}>{['まだ作っていない料理','Not yet made','まだ つくっていない りょうり'][lang]}</button>
    <button type="button" ref={filterButton} data-kitchen-ready aria-pressed={onlyReady} onClick={()=>{setOnlyReady(old=>!old);setSelected(null);}}>
     {['材料がそろった料理だけ','Only recipes with ingredients','ざいりょうが そろった もの'][lang]}</button>
   </div>
   <label className="island-kitchen-search"><span>{['料理・食材を検索','Find a recipe or ingredient','りょうり・しょくざいを さがす'][lang]}</span>
     <input type="search" data-island-kitchen-search value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);}}/>
   </label>
   <small data-kitchen-display-count>{ids.length} / {KITCHEN_DISH_IDS.length} {['件','recipes','しゅるい'][lang]}</small>
   <small data-island-recipes-total={DISH_IDS.length}>{[
    '島の料理：全'+DISH_IDS.length+'品（パン工房 '+(DISH_IDS.length-KITCHEN_DISH_IDS.length)+'品を含む）',
    'All island dishes: '+DISH_IDS.length+' (including '+(DISH_IDS.length-KITCHEN_DISH_IDS.length)+' from the bakehouse)',
    'しまの りょうり：'+DISH_IDS.length+'しゅるい（パンこうぼうの '+(DISH_IDS.length-KITCHEN_DISH_IDS.length)+'しゅるいも ふくむ）',
   ][lang]}</small>
  </div>
  <details className="island-cookbook" data-island-cookbook>
    <summary>{['作った料理の記録','My cooking journal','つくった りょうりの きろく'][lang]} <b data-cookbook-made={journal?.made.length??0}>{journal?.made.length??0} / {DISH_IDS.length}</b></summary>
    {journal?.made.length?<ul>{journal.made.map(id=><li key={id} data-cookbook-dish={id}>{DISH_CATALOG[id].names[lang]}</li>)}</ul>:
     <p>{['次に作った料理から記録します。','Dishes you make from now on are recorded here.','つぎに つくった りょうりから きろくするよ。'][lang]}</p>}
  </details>
  <p role="status" className="island-kitchen-notice">{notice}</p>
  <div className="island-kitchen-body">
  {selected&&<div ref={previewAnchor}><Preview dish={selected} label={DISH_CATALOG[selected].names[lang]} lang={lang} lowQuality={lowQuality}/>
   <IslandRecipeLearning dish={selected} servings={quantity} lang={lang} itemName={itemName}/></div>}
  {!ids.length&&<p>{['表示できる料理がありません。条件を変えてください。','No matching recipes. Try a different filter.','この じょうけんでは みつからないよ。さがしかたを かえよう。'][lang]}</p>}
  <ul className="island-list island-kitchen-recipes">{ids.map(id=>{
   const recipe=DISH_CATALOG[id],name=recipe.names[lang];
   return <li key={id}>
    <span className="island-kitchen-name"><CookingPot size={17} aria-hidden="true"/><strong>{name}</strong>
     {recipe.ingredients.map(([ingredient,count])=><small key={ingredient} data-kitchen-ingredient={ingredient}>
      {itemName(ingredient)} × {count*quantity}（{['所持','Have','もちもの'][lang]} {inventory[ingredient]??0}）</small>)}
    </span>
    <span className="island-kitchen-controls">
     <button type="button" data-kitchen-preview={id} aria-pressed={selected===id} aria-label={speak+'：'+name} onClick={()=>setSelected(id)}>{['見る','View','みる'][lang]}</button>
     <button type="button" data-farm-cook={id} disabled={!ready(id)} onClick={()=>{if(onCook(id,quantity)){setSelected(id);if(onlyReady)requestAnimationFrame(()=>filterButton.current?.focus({preventScroll:true}));}}}>{['料理する','Cook','りょうり する'][lang]}</button>
    </span>
   </li>;
  })}</ul>
  </div>
 </>;
}
