import {useState} from 'react';
import {FurniturePreview} from './FurnitureCatalog';
import { GOODS, GOOD_IDS } from './content';
import { affordable, type Adventure, type Gear } from './state';
import { serviceAvailable,serviceMaterials,serviceFee,SERVICE_EFFECT,SERVICE_NAME } from './gearService';
import type { Local,Send } from './ui';

export function GearServicePanel({s,gear,t,send}:{s:Adventure;gear:Gear;t:Local;send:Send}){
 const [open,setOpen]=useState(false);
 const equipped=s.equipment[gear.slot]===gear.id;
 if(!equipped&&!gear.serviced)return null;
 const costs=serviceMaterials(gear),fee=serviceFee(s);
 return <section className="sa-temper-panel" data-service-panel={gear.slot}>
  <button type="button" data-service-toggle aria-expanded={open} style={{width:"100%",textAlign:"start",whiteSpace:"normal"}} onClick={()=>setOpen(v=>!v)}>{t(SERVICE_NAME[gear.slot])} · {gear.serviced?t(['準備済み','Ready','じゅんびずみ']):t(['一回の効果','One use','いっかいの こうか'])}</button>
  {open&&<>
  <div style={{display:"flex",alignItems:"center",gap:7}}><span data-gear-service-art style={{width:48,height:48,flex:"0 0 48px"}}><FurniturePreview id={20000180}/></span><p>{t(SERVICE_EFFECT[gear.slot])}</p></div>
  {gear.serviced?<small className="sa-gold" data-service-ready>{t(['有効な時に消費。装備性能は元のまま。','Consumed when effective. Base stats remain unchanged.','こうかが あるとき つかう。せいのうは そのまま。'])}</small>:<>
   <small>{GOOD_IDS.filter(id=>costs[id]).map(id=>t(GOODS[id].name)+' '+s.goods[id]+'/'+costs[id]).join(' · ')} · {fee} G · 1h</small>
   {fee===1&&<small className="sa-gold">{t(['公共補修工房割引 −2 G','Public repair workshop −2 G','こうきょう ほしゅうこうぼう −2 G'])}</small>}
   <div className="sa-temper-choices"><button type="button" data-service-apply disabled={!serviceAvailable(s,gear)||!affordable(s,costs)||s.gold<fee} onClick={()=>send({type:'service-gear',id:gear.id,revision:s.revision})}>{t(['手入れする','Prepare for battle','ていれする'])}</button></div>
  </>}
 </>}
 </section>;
}
