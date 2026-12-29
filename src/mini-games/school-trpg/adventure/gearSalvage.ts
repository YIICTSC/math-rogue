import {materialBasePower} from './regionalMaterials';
import { GOODS, type Good, type Slot } from './content';
import { gearName, gearValue } from './inventory';
import { advance, note, type Adventure, type Gear } from './state';

const RECOVERED = {weapon:'timber',coat:'thread',charm:'relic'} satisfies Record<Slot,Good>;
export const SALVAGE_RECOVER_HOURS = 1;

/** The original quick-dismantle rule. Keep old saves/actions economically identical. */
export const quickSalvageOre=(gear:Gear)=>Math.ceil(materialBasePower(gear)/2);

/**
 * Turn part of the original ore return into one slot-specific material (two from
 * relic-rank gear). Conversion uses the full list price, with a small service
 * fee for any shortfall. We never mint additional value relative to ordinary
 * salvage or a sale: useful materials are a choice, not a repeatable profit loop.
 */
export function recoveryQuote(gear:Gear) {
  const material=RECOVERED[gear.slot], amount=gear.rarity==='relic'?2:1;
  const materialPrice=GOODS[material].price*amount;
  const originalOre=quickSalvageOre(gear);
  const spentOre=Math.min(originalOre,Math.ceil(materialPrice/GOODS.ore.price));
  const ore=originalOre-spentOre;
  const returnValue=ore*GOODS.ore.price+materialPrice;
  const fee=Math.max(2,returnValue-Math.min(originalOre*GOODS.ore.price,gearValue(gear))+2);
  return {material,amount,ore,fee,hours:SALVAGE_RECOVER_HOURS};
}
export function canRecoverGear(s:Adventure,gear:Gear) {
  return !s.delve&&!s.journey.expedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&
    !s.travelerTrail&&!s.shelterTrail&&s.fallenAt===null&&s.hp>0&&!gear.masterwork&&
    !Object.values(s.equipment).includes(gear.id)&&s.frontier.offhand!==gear.id&&
    !Object.values(s.frontier.lent).includes(gear.id);
}
export function recoverGear(s:Adventure,id:string,revision:number) {
  const item=s.gear.find(g=>g.id===id);
  if(revision!==s.revision||!item||!canRecoverGear(s,item))return false;
  const quote=recoveryQuote(item);
  if(s.gold<quote.fee)return false;
  const name=gearName(item),material=GOODS[quote.material].name;
  s.gear=s.gear.filter(g=>g.id!==id);
  s.gold-=quote.fee;
  s.goods.ore+=quote.ore;
  s.goods[quote.material]+=quote.amount;
  advance(s,quote.hours);
  note(s,[
    name[0]+'を精密分解。'+(quote.ore?'鉱石×'+quote.ore+'・':'')+material[0]+'×'+quote.amount+'、−'+quote.fee+' G。',
    'Carefully dismantled '+name[1]+': '+(quote.ore?'Ore ×'+quote.ore+' · ':'')+material[1]+' ×'+quote.amount+', −'+quote.fee+' G.',
    'せいみつぶんかいで '+(quote.ore?'こうせき×'+quote.ore+'・':'')+({timber:'もくざい',thread:'まいと',relic:'いぶつへん'} as const)[quote.material]+'×'+quote.amount+'、−'+quote.fee+' G。',
  ],'good');
  return true;
}
