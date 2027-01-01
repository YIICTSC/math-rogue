import {useState} from 'react';
import {Package,ArrowDown,ArrowUp} from 'lucide-react';
import {DUNGEON_SUPPLIES,SUPPLY_LIMIT,SUPPLY_TIMBER,SUPPLY_ORE,SUPPLY_NAMES,supplyCount,supplyStatus,type DungeonSupplyGood} from './dungeonSupply';
import {carriedWeight} from './frontierState';
import {cellPoint} from './world';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
export function DungeonSupplyPanel({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const status=supplyStatus(s),[good,setGood]=useState<DungeonSupplyGood>('tonic'),[requested,setRequested]=useState(1);
 if(!status||!s.delve)return null;
 const {cache,site,atCache,canBuild}=status,d=s.delve;
 const amount=Math.min(requested,SUPPLY_LIMIT),count=cache?supplyCount(cache):0;
 const storeMax=Math.min(s.goods[good],SUPPLY_LIMIT-count),takeMax=cache?.goods[good]??0;
 const p=cache?cellPoint(cache.cell):null;
 return <section className="sa-find sa-dungeon-supply" data-dungeon-supply={cache?atCache?'here':'away':'empty'}>
  <h3><Package size={18}/> {t(['補給箱','Supply cache','ほきゅうばこ'])} {cache&&<small>{count}/{SUPPLY_LIMIT}</small>}</h3>
  {!cache?<><p className="sa-hint">{t(['1階につき1基。探索した乾いた普通の通路に設置し、遠征用の携行品を預けられます。','One per floor. Build on a mapped dry passage and store expedition supplies.','1かいに 1こ。しらべた かわいた みちに おいて、もちものを あずけられる。'])}</p>
  <button type="button" className="sa-primary" data-supply-build disabled={!canBuild} onClick={()=>send({type:'dungeon-supply',operation:'build',cell:d.cell,depth:d.floor,revision:s.revision})}>{t(['設置する','Build cache','せっちする'])} · {t(['木材','Timber','もくざい'])} {SUPPLY_TIMBER} / {t(['鉱石','Ore','こうせき'])} {SUPPLY_ORE} · 1h</button>
  {!site&&<small>{t(['設置できる通路へ移動してください。','Move to an eligible passage.','せっちできる みちへ いこう。'])}</small>}</>:<>
  <p className="sa-hint">{p&&'('+ (p.x+1)+','+(p.y+1)+') · '}{t(['預けた物は再訪しても残ります。','Stored goods remain on later visits.','あずけた ものは あとで きても のこる。'])}</p>
  {!atCache?<><small>{DUNGEON_SUPPLIES.filter(id=>cache.goods[id]>0).map(id=>t(SUPPLY_NAMES[id])+' ×'+cache.goods[id]).join(' · ')||t(['空です','Empty','からです'])}</small><small>{t(['補給箱の場所でのみ操作できます。見取り図から行き先を選べます。','Use it at its location only. Select it on the itinerary.','はこの ばしょでだけ つかえる。みとりずから えらべる。'])}</small></>:<>
  <div className="sa-supply-grid" role="group" aria-label={t(['品物','Supplies','しなもの'])}>{DUNGEON_SUPPLIES.map(id=><button type="button" key={id} data-supply-good={id} aria-pressed={good===id} onClick={()=>{setGood(id);setRequested(1)}}><b>{t(SUPPLY_NAMES[id])}</b><small>{t(['携行','Bag','もちもの'])} {s.goods[id]} · {t(['箱','Cache','はこ'])} {cache.goods[id]}</small></button>)}</div>
  <div className="sa-supply-quantity"><button type="button" data-supply-less aria-label={t(['数を減らす','Fewer','へらす'])} onClick={()=>setRequested(n=>Math.max(1,n-1))}>−</button><strong data-supply-amount>{amount}</strong><button type="button" data-supply-more aria-label={t(['数を増やす','More','ふやす'])} onClick={()=>setRequested(n=>Math.min(SUPPLY_LIMIT,n+1))}>＋</button></div>
  <div className="sa-supply-grid sa-supply-transfers">
   <button type="button" data-supply-store disabled={scopeInvalid(storeMax,amount)} onClick={()=>send({type:'dungeon-supply',operation:'store',cell:d.cell,depth:d.floor,revision:s.revision,good,amount})}><ArrowDown size={16}/> {t(['預ける','Store','あずける'])} ×{amount}</button>
   <button type="button" data-supply-take disabled={scopeInvalid(takeMax,amount)} onClick={()=>send({type:'dungeon-supply',operation:'take',cell:d.cell,depth:d.floor,revision:s.revision,good,amount})}><ArrowUp size={16}/> {t(['取り出す','Take','とりだす'])} ×{amount}</button>
  </div>
  <small>{t(['携行重量','Carried weight','もちものの おもさ'])} {carriedWeight(s)}</small>
  </>}
  </>}
 </section>;
}
const scopeInvalid=(max:number,n:number)=>n>max;
