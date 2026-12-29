// Optional paid maintenance: a single use, never ordinary equipment decay.
import type { Goods, Slot, Text } from './content';
import { affordable, advance, equipped, note, spendGoods, type Adventure, type Gear } from './state';
import { publicProject } from './publicWorks';
import { freightHere } from './trailFreight';

export const SERVICE_EFFECT:Record<Slot,Text>={
 weapon:['次に武器で与える有効ダメージが最大2増える。','Next effective weapon hit adds up to 2 damage.','つぎの ぶきの こうげきで ダメージが さいだい2 ふえる。'],
 coat:['次に主人公が受けるダメージを最大2軽減（最低1）。','Next damaging hit on the hero is reduced by up to 2 (minimum 1).','つぎに しゅじんこうが うける ダメージを さいだい2 へらす（さいてい1）。'],
 charm:['集中2以上を使う次の戦闘行動で集中1を返還。必要な集中は変わらない。','Returns 1 Focus on the next combat action costing at least 2. Full cost is required.','しゅうちゅう2いじょうの つぎの せんとうこうどうで 1もどる。ひつような しゅうちゅうは おなじ。']
};
export const SERVICE_NAME:Record<Slot,Text>={
 weapon:['刃・柄の手入れ','Weapon tuning','ぶきの ていれ'],
 coat:['外套の補修','Coat mending','がいとうの ほしゅう'],
 charm:['護符の清め','Charm cleansing','ごふの きよめ']
};
export function serviceMaterials(gear:Gear):Partial<Goods>{
 if(gear.slot==='weapon')return gear.weapon==='wand'||gear.weapon==='bow'||gear.weapon==='staff'?{timber:1,thread:1}:{ore:1,timber:1};
 return gear.slot==='coat'?{thread:1,herb:1}:{herb:1,relic:1};
}
export function serviceFee(s:Adventure){
 const work=publicProject(s);
 return work?.kind==='workshop'&&work.openedAt!==undefined?1:3;
}
export function serviceAvailable(s:Adventure,gear:Gear){
 return s.fallenAt===null&&!s.delve&&!s.journey.expedition&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!freightHere(s)
  &&s.equipment[gear.slot]===gear.id&&!gear.serviced&&!Object.values(s.frontier.lent).includes(gear.id)&&s.frontier.offhand!==gear.id;
}
export function serviceGear(s:Adventure,id:string,revision:number){
 const gear=s.gear.find(item=>item.id===id);
 if(!gear||revision!==s.revision||!serviceAvailable(s,gear)||s.gold<serviceFee(s)||!affordable(s,serviceMaterials(gear)))return false;
 spendGoods(s,serviceMaterials(gear));
 s.gold-=serviceFee(s);
 gear.serviced=true;
 advance(s,1);
 note(s,[SERVICE_NAME[gear.slot][0]+'を終えた。次の有効な戦闘効果を準備。',SERVICE_NAME[gear.slot][1]+' completed. One combat benefit ready.',SERVICE_NAME[gear.slot][2]+'を おえた。つぎの せんとうに そなえた。'],'good');
 return true;
}
function spendService(s:Adventure,slot:Slot,amount:number,message:Text){
 const gear=equipped(s,slot);
 if(!gear?.serviced)return false;
 delete gear.serviced;
 note(s,message,'good');
 // An ordinary journal entry persists through saves; the battle HUD can
 // distinguish this real consumed charge from generic damage or recovery.
 s.journal[0].serviceOutcome={slot,amount};
 return true;
}
export function servicedWeaponDamage(s:Adventure,damage:number,enemyHp:number){
 const bonus=Math.min(2,enemyHp-damage);
 if(bonus<=0)return damage;
 return spendService(s,'weapon',bonus,[`武器の手入れを使用：追加ダメージ＋${bonus}！`,`Weapon tuning used: +${bonus} damage!`,`ぶきの ていれを つかった：ダメージ＋${bonus}！`])?damage+bonus:damage;
}
export function servicedCoatDamage(s:Adventure,damage:number){
 const reduced=Math.max(1,damage-2),saved=Math.min(s.hp,damage)-Math.min(s.hp,reduced);
 if(saved<=0)return damage;
 return spendService(s,'coat',saved,[`外套の補修を使用：被ダメージ−${saved}！`,`Coat mending used: −${saved} incoming damage!`,`がいとうの ほしゅうを つかった：うける ダメージ−${saved}！`])?reduced:damage;
}
export function servicedFocusCost(s:Adventure,cost:number){
 return cost>=2&&spendService(s,'charm',1,['護符の清めを使用：集中＋1。','Charm cleansing used: +1 Focus.','ごふの きよめを つかった：しゅうちゅう＋1。'])?cost-1:cost;
}
export function validServiceOutcome(value:unknown){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as {slot?:Slot;amount?:number};
 return Object.keys(v).length===2&&(v.slot==='weapon'||v.slot==='coat'||v.slot==='charm')&&
  (v.amount===1||v.amount===2&&v.slot!=='charm');
}
export function serviceOutcomesForRevision(s:Adventure){
 return s.journal.filter(j=>j.serviceOutcome&&j.eventId?.startsWith(s.revision+':')).map(j=>j.serviceOutcome!);
}
