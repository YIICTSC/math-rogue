import {Droplet,Shovel,Sprout} from 'lucide-react';
import type {IslandFarmMarker} from './islandSceneTypes';
import './islandFarm.css';
import {IslandTomatoGrowth} from './IslandTomatoGrowth';

type JaEnHi=readonly [string,string,string];
export type FarmPanelCrop={id:string;label:JaEnHi;seeds:number;color:string;required:number};
const stageLabels:Record<IslandFarmMarker['stage'],JaEnHi>={
 empty:['空いている畑','Empty plot','あいている はたけ'],
 planted:['種をまいた','Seed planted','たねを まいた'],
 sprout:['芽が出た','Sprouting','めが でた'],
 ripe:['収穫できます','Ready to harvest','しゅうかく できるよ'],
};
type Props={plot:IslandFarmMarker;lang:0|1|2;crops:readonly FarmPanelCrop[];growth:number;notice:string;hasCan:boolean;onSow:(crop:string)=>void;onWater:()=>void;onHarvest:()=>void};
export function IslandFarmPanel({plot,lang,crops,growth,notice,hasCan,onSow,onWater,onHarvest}:Props){
 const L=(...s:JaEnHi)=>s[lang];
 const crop=crops.find(c=>c.id===plot.crop);
 const required=crop?.required??0;
 return <div className="island-farm-panel" data-island-farm-panel={plot.id} data-farm-stage={plot.stage}>
  <div className="island-farm-status">
   <span className="island-farm-emblem" style={{color:crop?.color}}>{plot.stage==='empty'?<Shovel size={28}/>:<Sprout size={29}/>}</span>
   <div><strong>{crop?.label[lang]??L('畑の区画','Garden plot','はたけの くかく')}</strong><small>{stageLabels[plot.stage][lang]}</small></div>
   {required>0&&<div className="island-farm-water" aria-label={L('水やりの日数','Watered days','みずを あげた ひ')}><Droplet size={17}/><b>{growth} / {required}</b></div>}
  </div>
  <p role="status">{notice}</p>
  {plot.crop==='tomato'&&plot.stage!=='empty'&&<IslandTomatoGrowth lang={lang} stage={plot.stage}/>}
  {plot.stage==='empty'?<>
   <p>{L('植える種を選びます。初めてなら案内所で種がもらえます。','Choose a seed. Pick up your first seeds at the hall.','うえる たねを えらぼう。はじめは あんないじょで たねを もらえるよ。')}</p>
   <ul className="island-list">{crops.map(c=><li key={c.id}><span><Sprout size={15} color={c.color}/>{c.label[lang]} × {c.seeds}</span><button data-farm-sow={c.id} disabled={c.seeds===0} onClick={()=>onSow(c.id)}>{L('種をまく','Sow','たねを まく')}</button></li>)}</ul>
  </>:plot.stage==='ripe'?<button className="island-primary" data-farm-harvest onClick={onHarvest}>{L('収穫する','Harvest','しゅうかく する')}</button>:<>
   <p>{hasCan?L('水やりは1日1回。日を変えて水をあげると育ちます。','Water once a day. Each different day helps the crop grow.','みずやりは 1にち 1かい。ひを かえて みずを あげると そだつよ。'):L('案内所の工作台でじょうろを作りましょう。','Craft a watering can at the hall workshop.','あんないじょで じょうろを つくろう。')}</p>
   <button className="island-primary" data-farm-water disabled={!hasCan||plot.wet} onClick={onWater}><Droplet size={16}/>{plot.wet?L('今日は水やり済み','Watered today','きょうは みずやりずみ'):L('水をやる','Water crop','みずを やる')}</button>
  </>}
 </div>;
}
