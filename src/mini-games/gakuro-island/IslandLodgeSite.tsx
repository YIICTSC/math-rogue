import {getIslandTraversal} from './islandBridgeTopology';
import type {IslandPoint,IslandState} from './engine';
import {assessIslandLodgePlacement,planIslandLodgePlacement,type IslandLodgePlacement,type IslandLodgeSurvey} from './islandLodgePlacement';
import {lodgeBookmarkOwner,type LodgeBookmarkOwner} from './islandLodgeBookmark';
import type {IslandLodgeBookmark} from './islandLodgeBookmarkData';
import {IslandLodgeView} from './IslandLodgeView';

type MapLayer='water'|'land'|'sand'|'paths'|'bridge'|'high';
export type LodgeSiteSelection='stored'|'fresh';
export type LodgeSiteSnapshot=Readonly<{survey:LodgeSiteSurvey;selection:LodgeSiteSelection;
 owner:LodgeBookmarkOwner;bookmark:IslandLodgeBookmark|null}>;
type Rejection=Exclude<IslandLodgeSurvey,{code:'placeable'}>;
export type LodgeSiteSurvey=Rejection|Readonly<{
 code:'placeable';plan:IslandLodgePlacement;
 map:Readonly<{width:number;height:number;hall:IslandPoint;layers:Record<MapLayer,string>}>;
}>;

/** Pure UI projection of a freshly surveyed, parsed Island slot. No plan is committed. */
export function surveyLodgeSite(state:IslandState,selection:LodgeSiteSelection='stored'):LodgeSiteSnapshot{
 const bookmark=state.lodgeBookmark??null;
 const owner=lodgeBookmarkOwner(state);
 const plan=selection==='stored'&&bookmark?assessIslandLodgePlacement(state,bookmark):planIslandLodgePlacement(state);
 return {owner,bookmark,selection,survey:projectLodgeSurvey(state,plan)};
}
export function projectLodgeSurvey(state:IslandState,result:IslandLodgeSurvey):LodgeSiteSurvey{
 if(result.code!=='placeable')return result;
 const world=getIslandTraversal(state);
 const hall=world.entities.find(e=>e.id==='hall');
 if(!hall)return {code:'invalid-island'};
 const key=(p:IslandPoint)=>p.x+','+p.z;
 const ponds=new Set([...(state.customPonds??[]),...(state.customChannel??[])].map(key));
 const highlands=new Set(state.raisedTerrain?.map(key));
 const layers:Record<MapLayer,string>={water:'',land:'',sand:'',paths:'',bridge:'',high:''};
 for(const p of world.tiles){
  const id=key(p),layer:MapLayer=ponds.has(id)||p.terrain==='sea'||p.terrain==='river'?'water':
   p.terrain==='bridge'?'bridge':highlands.has(id)?'high':
   p.terrain==='path'||Object.hasOwn(state.customPaths,id)?'paths':p.terrain==='sand'?'sand':'land';
  layers[layer]+='M'+p.x+' '+p.z+'h1v1h-1z';
 }
 return {...result,map:{width:world.width,height:world.height,hall:{x:hall.x,z:hall.z},layers}};
}
const fills:Record<MapLayer,string>={water:'#7eb4bc',land:'#b8ca91',sand:'#e6d097',paths:'#c8aa7b',bridge:'#9e7950',high:'#8fa770'};

export function IslandLodgeSite({survey,lang,lowQuality,stale=false,previous,committed=false}:{survey:LodgeSiteSurvey|null;lang:0|1|2;lowQuality:boolean;stale?:boolean;previous?:IslandLodgePlacement;committed?:boolean}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 if(!survey||survey.code!=='placeable')return <div data-island-lodge-site="unavailable">
  <p role="status">{stale?L('記録した候補地は今は使えません。場所は変えていません。','The bookmarked site is unavailable now. Its saved location has not changed.','きろくした ばしょは いまは つかえないよ。ばしょは かえて いないよ。'):L('今は、安全に宿を置ける候補地が見つかりませんでした。島の地形や道を変えずに、案内所の受付と客室見本は引き続き利用できます。',
   'There is no safe lodge site on this island right now. The guide hall desk and guest-room previews are still available, and nothing on the island has changed.',
   'いまは、あんぜんに やどを おける ばしょが みつからなかったよ。しまや みちを かえずに、うけつけや きゃくしつの みほんは みられるよ。')}</p>
 </div>;
 const {plan,map}=survey,front=plan.front;
 const plot=committed?L('移設後の宿','Relocated lodge','いせつした やど'):L('宿の候補地','Proposed lodge footprint','やどの こうほち');
 const door=L('正面の入口','Front approach','しょうめんの いりぐち');
 const route=L('案内所からの道','Route from the guide hall','あんないじょからの みち');
 const label=L('候補地6マス、正面入口、案内所からの経路を示す地図','Map showing the six-tile candidate site, front entrance, and route from the guide hall','こうほの 6マス、しょうめんの いりぐち、あんないじょからの みちの ちず');
 return <div className="island-lodge-site" data-island-lodge-site="placeable">
  <p>{committed?L('保存した宿と、新しい入口までの道です。','Saved lodge and route to its new entrance.','ほぞんした やどと あたらしい いりぐちへの みちだよ。'):previous?L('移設の見取り図です。保存するまでは宿の場所は変わりません。','This is a relocation preview. The lodge stays put until you save.','うつす ばしょの みとりずだよ。ほぞん するまでは かわらないよ。'):L('候補地を見るだけです。宿はまだ建っていません。島や持ち物は変わりません。','This is a site preview only. No lodge has been built, and no island or inventory data changes.','ばしょを みるだけだよ。やどは まだ たって いないよ。しまや もちものは かわらないよ。')}</p>
  <div className="island-lodge-site-grid">
   <div className="island-lodge-site-map">
    <svg viewBox={`0 0 ${map.width} ${map.height}`} role="img" aria-label={label} data-island-lodge-site-map>
     {(Object.keys(fills) as MapLayer[]).map(id=><path key={id} d={map.layers[id]} fill={fills[id]}/>)}
     <polyline points={plan.hallRoute.map(p=>(p.x+.5)+','+(p.z+.5)).join(' ')}
      fill="none" stroke="#1b466d" strokeWidth=".5" strokeLinecap="round" strokeLinejoin="round" data-island-lodge-site-route/>
     <circle cx={map.hall.x+.5} cy={map.hall.z+.5} r=".43" fill="#1b466d" stroke="#fff5db" strokeWidth=".13"/>
     {previous?.footprint.map(p=><rect key={p.x+','+p.z} x={p.x+.05} y={p.z+.05} width=".9" height=".9" rx=".07" fill="#f7ecd2" stroke="#704e75" strokeWidth=".13" data-island-lodge-move-old-cell/>)}
     {plan.footprint.map(p=><rect key={p.x+','+p.z} x={p.x+.035} y={p.z+.035} width=".93" height=".93" rx=".075"
      fill="#79472b" stroke="#fff5dc" strokeWidth=".09" data-island-lodge-site-cell/>)}
     <circle cx={front.x+.5} cy={front.z+.5} r=".41" fill="#fff1a6" stroke="#54311e" strokeWidth=".15" data-island-lodge-site-front/>
    </svg>
    <ul className="island-lodge-site-legend">
     {previous&&<li><span className="island-lodge-move-legend-old" aria-hidden="true"/>{committed?L('前の場所','Previous site','まえの ばしょ'):L('いまの宿','Current lodge','いまの やど')}</li>}
     <li><span className="island-lodge-legend-plot" aria-hidden="true"/>{plot} · 3 × 2</li>
     <li><span className="island-lodge-legend-entrance" aria-hidden="true"/>{door}</li>
     <li><span className="island-lodge-legend-route" aria-hidden="true"/>{route}</li>
    </ul>
   </div>
   <figure className="island-lodge-site-exterior">
    <IslandLodgeView scene="site" theme="lamplight" low={lowQuality}
     label={L('海辺の宿の外観見本','Exterior preview of the seaside lodge','うみべの やどの そとの みほん')}/>
    <figcaption>{L('宿の外観見本','Lodge exterior preview','やどの そとの みほん')}</figcaption>
   </figure>
  </div>
 </div>;
}
