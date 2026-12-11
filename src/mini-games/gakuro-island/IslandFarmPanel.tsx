import type {ReactNode} from 'react';
import type {Season} from './engine';
import {FARM_SEASON_NAMES,ISLAND_CROP_SEASON} from './islandFarmSeasons';
import {CROP_CATALOG,DISH_CATALOG,KITCHEN_DISH_IDS,type CropId} from './farmCatalog';
import {Droplet,Shovel,Sprout} from 'lucide-react';
import type {IslandFarmMarker} from './islandSceneTypes';
import './islandFarm.css';
import {IslandTomatoGrowth} from './IslandTomatoGrowth';

type JaEnHi=readonly [string,string,string];
export type FarmPanelCrop={id:CropId;label:JaEnHi;seeds:number;color:string;required:number};
const stageLabels:Record<IslandFarmMarker['stage'],JaEnHi>={
 empty:['空いている畑','Empty plot','あいている はたけ'],
 planted:['種をまいた','Seed planted','たねを まいた'],
 sprout:['芽が出た','Sprouting','めが でた'],
 ripe:['収穫できます','Ready to harvest','しゅうかく できるよ'],
};
type Props={season?:Season;plot:IslandFarmMarker;lang:0|1|2;crops:readonly FarmPanelCrop[];growth:number;notice:string;hasCan:boolean;robot?:ReactNode;harvestReceipt?:{crop:CropId;count:number};onSow:(crop:string)=>void;onWater:()=>void;onHarvest:()=>void};
export function IslandFarmPanel({season,plot,lang,crops,growth,notice,hasCan,robot,harvestReceipt,onSow,onWater,onHarvest}:Props){
 const L=(...s:JaEnHi)=>s[lang];
 const crop=crops.find(c=>c.id===plot.crop);
 const required=crop?.required??0;
 const suggestion=harvestReceipt&&KITCHEN_DISH_IDS.find(id=>{
  const ingredients=DISH_CATALOG[id].ingredients;
  return ingredients.length===1&&ingredients[0][0]===harvestReceipt.crop&&ingredients[0][1]<=harvestReceipt.count;
 });
 return <div className="island-farm-panel" data-island-farm-panel={plot.id} data-farm-stage={plot.stage}>
  <div className="island-farm-status">
   <span className="island-farm-emblem" style={{color:crop?.color}}>{plot.stage==='empty'?<Shovel size={28}/>:<Sprout size={29}/>}</span>
   <div><strong>{crop?.label[lang]??L('畑の区画','Garden plot','はたけの くかく')}</strong><small>{stageLabels[plot.stage][lang]}</small></div>
   {required>0&&<div className="island-farm-water" aria-label={L('水やりの日数','Watered days','みずを あげた ひ')}><Droplet size={17}/><b>{growth} / {required}</b></div>}
  </div>
  {season&&<p className="island-farm-season" data-farm-season={season}>
   <strong>{FARM_SEASON_NAMES[season][lang]}</strong>{' · '}
   {L('畑は一年中使えます。旬に収穫すると2個とれます。','Plant year-round. Harvest in season for two crops.','はたけは いちねんじゅう つかえるよ。しゅんに とると 2こ。')}
   {crop&&<> {L('この作物の旬：','In season: ','この さくもつの しゅん：')}{FARM_SEASON_NAMES[ISLAND_CROP_SEASON[crop.id]][lang]}</>}
  </p>}
  <p role="status">{notice}</p>
  {harvestReceipt&&<aside className="island-farm-harvest-note" data-farm-harvest-receipt={harvestReceipt.crop}>
   <strong>{CROP_CATALOG[harvestReceipt.crop].names[lang]} × {harvestReceipt.count}</strong>
   {suggestion&&<p>🍳 {L('案内所の料理台で「'+DISH_CATALOG[suggestion].names[0]+'」を作れます。','Make '+DISH_CATALOG[suggestion].names[1]+' at the hall cooking station.','あんないじょで「'+DISH_CATALOG[suggestion].names[2]+'」を つくれるよ。')}</p>}
   <p>📦 {L('商店で売るか、出荷して翌日以降に代金を受け取れます。','Sell at the shop, or ship a crop and collect the payment the next day or later.','おみせで うるか、しゅっかして、つぎの ひから コインを うけとれるよ。')}</p>
  </aside>}
  {plot.crop==='tomato'&&plot.stage!=='empty'&&<IslandTomatoGrowth lang={lang} stage={plot.stage}/>}
  {plot.stage==='empty'?<>
   <p>{L('植える種を選びます。初めてなら案内所で種がもらえます。','Choose a seed. Pick up your first seeds at the hall.','うえる たねを えらぼう。はじめは あんないじょで たねを もらえるよ。')}</p>
   <ul className="island-list">{crops.map(c=><li key={c.id}><span><Sprout size={15} color={c.color}/>{c.label[lang]} × {c.seeds} {season&&<small>· {L('旬：','Season: ','しゅん：')}{FARM_SEASON_NAMES[ISLAND_CROP_SEASON[c.id]][lang]}</small>}</span><button data-farm-sow={c.id} disabled={c.seeds===0} onClick={()=>onSow(c.id)}>{L('種をまく','Sow','たねを まく')}</button></li>)}</ul>
  </>:plot.stage==='ripe'?<button className="island-primary" data-farm-harvest onClick={onHarvest}>{L('収穫する','Harvest','しゅうかく する')}</button>:<>
   <p>{hasCan?L('水やりは1日1回。日を変えて水をあげると育ちます。','Water once a day. Each different day helps the crop grow.','みずやりは 1にち 1かい。ひを かえて みずを あげると そだつよ。'):L('案内所の工作台でじょうろを作りましょう。','Craft a watering can at the hall workshop.','あんないじょで じょうろを つくろう。')}</p>
   <button className="island-primary" data-farm-water disabled={!hasCan||plot.wet} onClick={onWater}><Droplet size={16}/>{plot.wet?L('今日は水やり済み','Watered today','きょうは みずやりずみ'):L('水をやる','Water crop','みずを やる')}</button>
  </>}
  {robot}
 </div>;
}
