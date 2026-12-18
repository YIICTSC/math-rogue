/** Field spoils enhance the existing hero's weapon instead of changing their learned moves. */
export const EQUIPMENT_SLOTS = ['weapon','armor','charm'] as const;
export type EquipmentSlot = typeof EQUIPMENT_SLOTS[number];
export type FieldItem = {id:string;slot:EquipmentSlot;nameJa:string;nameEn:string;descriptionJa:string;descriptionEn:string;attack:number;defense:number};
const item=(id:string,slot:EquipmentSlot,nameJa:string,nameEn:string,descriptionJa:string,descriptionEn:string,attack:number,defense:number):FieldItem=>({id,slot,nameJa,nameEn,descriptionJa,descriptionEn,attack,defense});
export const FIELD_ITEMS:readonly FieldItem[]=[
  item('quillNib','weapon','筆先の銀金具','Silver Nib','愛用の武器に留める小さな銀の穂先。','A silver point fitted to the hero’s own weapon.',1,0),
  item('tuningPin','weapon','鳴石のくさび','Singing Wedge','武器に差すと、一撃ごとに澄んだ余韻が響く。','A resonant fitting rings with each blow.',2,0),
  item('folioVest','armor','折本の胴衣','Foldleaf Vest','何重にも折った布が打撃を受け流す。','Folds of pressed cloth soften heavy impacts.',0,1),
  item('ceramicCape','armor','窯彩の肩衣','Kilnglaze Mantle','焼き物の薄片を重ねた守りの肩衣。','Overlapping ceramic scales extend recovery after impact.',0,2),
  item('reedSeal','charm','水綴りの印','Reedbound Seal','しなう葦を輪に編んだ守りのお守り。','A woven reed loop offers a little protection.',0,1),
  item('lanternSeed','charm','灯綿の種','Lamploom Seed','灯の花粉が技と通常攻撃の威力を高める。','Luminous pollen lends force to field attacks.',1,0),
];
export type FieldGear = {owned:string[];equipped:Record<EquipmentSlot,string|null>};
export const emptyFieldGear=():FieldGear=>({owned:[],equipped:{weapon:null,armor:null,charm:null}});
type Holder={fieldGear?:FieldGear};
const byId=new Map(FIELD_ITEMS.map(i=>[i.id,i]));
export function restoreFieldGear(raw:unknown):FieldGear {
  const clean=emptyFieldGear();
  if(!raw||typeof raw!=='object')return clean;
  const gear=raw as Partial<FieldGear>;
  if(Array.isArray(gear.owned)) clean.owned=FIELD_ITEMS.filter(i=>gear.owned!.includes(i.id)).map(i=>i.id);
  for(const slot of EQUIPMENT_SLOTS){
    const id=gear.equipped?.[slot];
    if(id&&clean.owned.includes(id)&&byId.get(id)?.slot===slot)clean.equipped[slot]=id;
  }
  return clean;
}
export const getOwnedEquipment=(p:Holder,slot:EquipmentSlot):FieldItem[]=>FIELD_ITEMS.filter(i=>i.slot===slot&&p.fieldGear?.owned.includes(i.id));
export function getEquippedItem(p:Holder,slot:EquipmentSlot):FieldItem|null {
  const id=p.fieldGear?.equipped[slot];return id&&p.fieldGear?.owned.includes(id)&&byId.get(id)?.slot===slot?byId.get(id)!:null;
}
const tally=(items:(FieldItem|null)[])=>items.reduce((s,i)=>({attack:s.attack+(i?.attack??0),defense:s.defense+(i?.defense??0)}),{attack:1,defense:0});
export const getEquipmentStats=(p:Holder)=>tally(EQUIPMENT_SLOTS.map(s=>getEquippedItem(p,s)));
export function previewEquipment(p:Holder,slot:EquipmentSlot,id:string|null) {
  if(id!==null&&(!p.fieldGear?.owned.includes(id)||byId.get(id)?.slot!==slot))return getEquipmentStats(p);
  return tally(EQUIPMENT_SLOTS.map(s=>s===slot?(id?byId.get(id)!:null):getEquippedItem(p,s)));
}
export function equipFieldItem(p:Holder,slot:EquipmentSlot,id:string|null):boolean {
  if(!EQUIPMENT_SLOTS.includes(slot)||(id!==null&&(!p.fieldGear?.owned.includes(id)||byId.get(id)?.slot!==slot)))return false;
  const gear=p.fieldGear??(p.fieldGear=emptyFieldGear());gear.equipped[slot]=id;return true;
}
export function grantFieldItem(p:Holder,id:string):boolean {
  if(!byId.has(id))return false;
  const gear=p.fieldGear??(p.fieldGear=emptyFieldGear());
  if(gear.owned.includes(id))return false;gear.owned.push(id);return true;
}
