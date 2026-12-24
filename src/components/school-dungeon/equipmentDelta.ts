import {equipmentResonance, type SchoolItem} from './adventure';

type Gear = Partial<Record<'weapon'|'armor'|'ranged'|'accessory', SchoolItem|null>>;
const power = (i?:SchoolItem|null) => (i?.power??0)+(i?.plus??0);
const signed = (n:number) => n>0 ? '+'+n : n<0 ? String(n) : '±0';

function stats(gear:Gear) {
  const bonus=equipmentResonance(gear);
  const ring=gear.accessory;
  return {
    attack: power(gear.weapon)+bonus.attack+(ring?.type==='RING_POWER'?ring.power??0:0),
    defense: power(gear.armor)+bonus.defense+(ring?.type==='RING_GUARD'?ring.power??0:0),
  };
}

// A/D match the dungeon HUD. Include lost set bonuses as well as new ones.
export function getEquipmentSwitchDiffLabel(item:SchoolItem, gear:Gear={}) {
  if(item.category==='RANGED') return signed(power(item)-power(gear.ranged));
  const slot=item.category==='WEAPON'?'weapon':item.category==='ARMOR'?'armor':
    item.category==='ACCESSORY'?'accessory':null;
  if(!slot) return null;
  const before=stats(gear), after=stats({...gear,[slot]:item});
  const a=after.attack-before.attack, d=after.defense-before.defense;
  if(slot==='weapon'&&!d) return signed(a);
  if(slot==='armor'&&!a) return signed(d);
  return [a?'A'+signed(a):'',d?'D'+signed(d):''].filter(Boolean).join(' ')||'±0';
}
