import {useState} from 'react';
import {CalendarDays,Package,Sprout} from 'lucide-react';
import {getConditions,type IslandState} from './engine';
import {CROP_CATALOG,CROP_IDS,type CropId} from './farmCatalog';
import {FARM_SEASON_NAMES,ISLAND_CROP_SEASON} from './islandFarmSeasons';
import {inspectProduceShipping,type ProduceShippingAction,type ProduceShippingCode,type ProduceShippingTicket} from './islandProduceShipping';
import {IslandProduceShippingPanel} from './IslandProduceShippingPanel';
import './islandMarketHarvestBoard.css';

export function IslandMarketHarvestBoard({state,lang,onApply}:{state:IslandState;lang:0|1|2;
 onApply:(ticket:ProduceShippingTicket,action:ProduceShippingAction)=>ProduceShippingCode|'save-failed';
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const {season}=getConditions(state);
 const seasonal=CROP_IDS.filter(id=>ISLAND_CROP_SEASON[id]===season);
 const view=inspectProduceShipping(state);
 const [chosen,choose]=useState<CropId|null>(null);
 // A selected crate is only a view. If the island season changes, do not
 // suggest an old crop as seasonal or silently select/ship a different crop.
 const crop=chosen&&seasonal.includes(chosen)?chosen:null;
 return <section className="island-market-harvest" data-market-harvest={season} data-market-harvest-shipping={view.code}>
  <header className="island-market-harvest-title"><CalendarDays size={19} aria-hidden="true"/>
   <strong>{FARM_SEASON_NAMES[season][lang]} · {L('島の旬だより','Island harvest board','しまの しゅんだより')}</strong>
  </header>
  <p>{L('旬の作物は島の畑で2個収穫できます。出荷は1個ずつ。値段は季節で変わりません。',
   'In-season crops yield two from an outdoor island plot. Ship one at a time. Prices do not change with the season.',
   'しゅんの さくもつは しまの はたけで ふたつ とれるよ。しゅっかは ひとつずつ。ねだんは きせつで かわらないよ。')}</p>
  <div className="island-market-harvest-crates" role="group" aria-label={L('旬の作物の箱','Seasonal crop crates','しゅんの さくもつの はこ')}>
   {seasonal.map(id=>{
    const meta=CROP_CATALOG[id],inBag=state.inventory[id];
    return <button key={id} type="button" data-market-harvest-crop={id} aria-pressed={id===crop} onClick={()=>choose(id)}>
     <span className="island-market-harvest-emblem" style={{backgroundColor:meta.color}} aria-hidden="true"><Sprout size={18}/></span>
     <span><strong>{meta.names[lang]}</strong>
      <small>{L('持ち物','In your bag','もちもの')} {inBag} · {meta.price} {L('コイン','coins','コイン')}</small></span>
    </button>;
   })}
  </div>
  {crop&&<section className="island-market-harvest-details" data-market-harvest-details={crop}>
   <h4><Package size={17} aria-hidden="true"/> {CROP_CATALOG[crop].names[lang]}</h4>
   <p>{L('畑の水やり','Watering the outdoor plot','はたけの みずやり')} {CROP_CATALOG[crop].wateringDays}
    {L('日',' days','にち')} · {L('種','Seed','たね')} {CROP_CATALOG[crop].seedPrice} {L('コイン','coins','コイン')}</p>
   {view.code==='available'&&!state.inventory[crop]&&<p role="status">{L('持ち物にありません。種を買って育てられます。','Not in your bag. Buy seeds and grow it first.','もちものに ないよ。たねを そだててみよう。')}</p>}
  </section>}
  {(crop||view.code==='pending'||view.code==='ready'||view.code==='rollback')&&
   <IslandProduceShippingPanel key={crop??'existing'} state={state} lang={lang} onApply={onApply} featuredCrop={crop??undefined}/>}
 </section>;
}
