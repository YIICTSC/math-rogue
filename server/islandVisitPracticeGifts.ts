import {GARDEN_OP} from '../src/mini-games/gakuro-island/islandSharedGarden';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
const OFFER_MS=45_000;
const MAX_OFFERS=32;
type Offer={id:number;from:number;to:number;until:number};

/** Trial-only stock. Closing the room ends all gifts; it never touches a personal save. */
export function createVisitPracticeGifts(){
 const stock=new Map<number,number>(),events=new Set<string>(),offers=new Map<number,Offer>();
 let sequence=0;
 function open(id:number){if(!stock.has(id))stock.set(id,1);}
 function cancel(id:number){
  const offer=offers.get(id);if(!offer)return false;
  offers.delete(id);if(stock.has(offer.from))stock.set(offer.from,stock.get(offer.from)!+1);return true;
 }
 function remove(id:number){
  stock.delete(id);for(const o of offers.values())if(o.from===id||o.to===id)cancel(o.id);
 }
 function sweep(now:number){
  let changed=false;for(const o of offers.values())if(now>=o.until)changed=cancel(o.id)||changed;
  return changed;
 }
 function change(actor:number,raw:unknown,now:number){
  const d=visitRecord(raw);
  if(!d||!stock.has(actor)||typeof d.op!=='string'||!GARDEN_OP.test(d.op)||events.has(d.op)||events.size>=MAX_OFFERS*4)return false;
  if(d.type==='gift-offer'&&typeof d.to==='number'&&d.to!==actor&&stock.has(d.to)&&(stock.get(actor)??0)>0&&sequence<MAX_OFFERS
   &&![...offers.values()].some(o=>o.from===actor)){
   stock.set(actor,stock.get(actor)!-1);const id=++sequence;offers.set(id,{id,from:actor,to:d.to,until:now+OFFER_MS});
  }else if(typeof d.id==='number'){
   const o=offers.get(d.id);if(!o||now>=o.until)return false;
   if(d.type==='gift-answer'&&o.to===actor&&typeof d.accept==='boolean'){
    if(d.accept){offers.delete(o.id);stock.set(actor,stock.get(actor)!+1);}else cancel(o.id);
   }else if(d.type==='gift-cancel'&&o.from===actor){cancel(o.id);}else return false;
  }else return false;
  events.add(d.op);return true;
 }
 function view(actor:number,online:ReadonlySet<number>){
  if(!stock.has(actor))return null;
  return {count:stock.get(actor)!,recipients:[...stock.keys()].filter(x=>x!==actor&&online.has(x)),
   offers:[...offers.values()].filter(o=>o.from===actor||o.to===actor).map(o=>({id:o.id,peer:o.from===actor?o.to:o.from,incoming:o.to===actor}))};
 }
 return {open,remove,sweep,change,view};
}
export type IslandVisitPracticeGifts=ReturnType<typeof createVisitPracticeGifts>;
