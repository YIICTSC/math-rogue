// Pure transitions: the caller owns location checks, clock and persistence.
export type Slot = 'hand'|'body'|'charm';
export interface Item {
  name:string; price:number; weight:number; slot?:Slot;
  attack?:number; armor?:number; stamina?:number; heal?:number;
}
export const items = {
  twig:{name:'風鳴りの枝',price:3,weight:1},
  herb:{name:'露ひかり草',price:4,weight:1},
  ore:{name:'雲母鉄',price:7,weight:2},
  thread:{name:'茜糸',price:5,weight:1},
  shard:{name:'星のかけら',price:15,weight:1},
  tea:{name:'露ひかり茶',price:10,weight:1,heal:12},
  draught:{name:'星明かりの秘薬',price:27,weight:1,heal:36},
  stick:{name:'旅の杖',price:6,weight:2,slot:'hand',attack:1},
  blade:{name:'雲切りの剣',price:24,weight:4,slot:'hand',attack:4},
  bow:{name:'風渡りの弓',price:22,weight:3,slot:'hand',attack:3,stamina:4},
  coat:{name:'茜染めの外套',price:19,weight:3,slot:'body',armor:2,stamina:5},
  vest:{name:'雲母の胸当て',price:38,weight:6,slot:'body',armor:5},
  charm:{name:'宵星の首飾り',price:32,weight:1,slot:'charm',attack:1,stamina:10},
} as const satisfies Record<string,Item>;
export type ItemId = keyof typeof items;
export type Bag = Partial<Record<ItemId,number>>;
export const itemIds = Object.keys(items) as ItemId[];
const catalog:Record<ItemId,Item> = items;
export const recipes:Partial<Record<ItemId,Bag>> = {
  tea:{herb:2}, draught:{tea:1,shard:1}, blade:{ore:2,twig:1},
  bow:{twig:3,thread:2}, coat:{thread:3}, vest:{ore:3,thread:2}, charm:{shard:1,thread:2}
};
export const loot = {
  village:{thread:2,herb:2}, woods:{twig:4,herb:3}, ridge:{ore:3,thread:1}, ruin:{shard:2,ore:1}
} satisfies Record<string,Bag>;
export type CacheId = keyof typeof loot;
export interface Inventory {
  version:1; coins:number; bag:Bag; equipped:Partial<Record<Slot,ItemId>>;
  stock:Bag; claimed:CacheId[];
}
export function newInventory():Inventory {
  return {version:1,coins:22,bag:{stick:1,tea:1},equipped:{hand:'stick'},
    stock:{twig:6,herb:8,ore:4,thread:8,tea:3,coat:1,bow:1},claimed:[]};
}
export function inventoryStats(s:Inventory) {
  const stats={weight:0,capacity:40,attack:0,armor:0,stamina:0};
  for(const id of itemIds) stats.weight+=(s.bag[id]??0)*items[id].weight;
  for(const id of Object.values(s.equipped)) {
    const gear=catalog[id];
    stats.attack+=gear.attack??0;
    stats.armor+=gear.armor??0;
    stats.stamina+=gear.stamina??0;
  }
  return stats;
}
const owns=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const dict=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
function isBag(b:unknown):b is Bag {
  return dict(b)&&Object.entries(b).every(([id,n])=>owns(items,id)&&typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=999);
}
const slots=['hand','body','charm'];
export function readInventory(raw:unknown):Inventory|null {
  if(!dict(raw)||raw.version!==1||!isBag(raw.bag)||!isBag(raw.stock)||!dict(raw.equipped)
    ||typeof raw.coins!=='number'||!Number.isSafeInteger(raw.coins)||raw.coins<0||raw.coins>999999
    ||!Array.isArray(raw.claimed)||raw.claimed.length>Object.keys(loot).length
    ||new Set(raw.claimed).size!==raw.claimed.length
    ||!raw.claimed.every(k=>typeof k==='string'&&owns(loot,k)))return null;
  const equipped:Inventory['equipped']={};
  for(const [slot,id] of Object.entries(raw.equipped)){
    if(!slots.includes(slot)||typeof id!=='string'||!owns(items,id))return null;
    const key=id as ItemId;
    if(catalog[key].slot!==slot||!raw.bag[key])return null;
    equipped[slot as Slot]=key;
  }
  const state:Inventory={version:1,coins:raw.coins,bag:{...raw.bag},equipped,
    stock:{...raw.stock},claimed:[...raw.claimed]};
  return inventoryStats(state).weight<=40?state:null;
}
export type InventoryAction =
  |{type:'loot';id:CacheId}
  |{type:'buy'|'sell'|'equip'|'craft'|'use';id:ItemId}
  |{type:'unequip';id:Slot};
export const inventoryErrors = {
  invalid:'その操作はできません',claimed:'すでに受け取りました',funds:'コインが足りません',
  stock:'売り切れです',missing:'持っていません',worn:'先に装備を外してください',
  materials:'材料が足りません',heavy:'持ち物が重すぎます',limit:'保管上限です'
};
export interface InventoryResult {ok:boolean;state:Inventory;error?:keyof typeof inventoryErrors;heal?:number}
export function salePrice(id:ItemId){return Math.floor(items[id].price/2);}
function change(bag:Bag,id:ItemId,delta:number){
  const n=(bag[id]??0)+delta;
  if(n===0)delete bag[id]; else bag[id]=n;
}
export function inventoryAction(state:Inventory,a:InventoryAction):InventoryResult {
  const fail=(error:keyof typeof inventoryErrors):InventoryResult=>({ok:false,state,error});
  const s=readInventory(state);
  if(!s||!a||typeof a.id!=='string')return fail('invalid');
  let heal=0;
  if(a.type==='loot'){
    if(!owns(loot,a.id))return fail('invalid');
    if(s.claimed.includes(a.id))return fail('claimed');
    const gains:Bag=loot[a.id];
    for(const id of itemIds)if(gains[id])change(s.bag,id,gains[id]!);
    s.claimed.push(a.id);
  }else if(a.type==='unequip'){
    if(!slots.includes(a.id)||!s.equipped[a.id])return fail('invalid');
    delete s.equipped[a.id];
  }else{
    const id=a.id;
    if(!owns(items,id))return fail('invalid');
    const item=catalog[id];
    switch(a.type){
      case 'buy':
        if(!s.stock[id])return fail('stock');
        if(s.coins<item.price)return fail('funds');
        change(s.stock,id,-1);change(s.bag,id,1);s.coins-=item.price;
        break;
      case 'sell':
        if(!s.bag[id])return fail('missing');
        if(item.slot&&s.equipped[item.slot]===id&&s.bag[id]===1)return fail('worn');
        if((s.stock[id]??0)>=999||s.coins+salePrice(id)>999999)return fail('limit');
        change(s.stock,id,1);change(s.bag,id,-1);s.coins+=salePrice(id);
        break;
      case 'craft': {
        const cost=recipes[id];
        if(!cost)return fail('invalid');
        for(const key of itemIds){
          const n=cost[key]??0;
          if((s.bag[key]??0)<n)return fail('materials');
          if(n)change(s.bag,key,-n);
        }
        change(s.bag,id,1);break;
      }
      case 'equip':
        if(!item.slot)return fail('invalid');
        if(!s.bag[id])return fail('missing');
        s.equipped[item.slot]=id;break;
      case 'use':
        if(!item.heal)return fail('invalid');
        if(!s.bag[id])return fail('missing');
        change(s.bag,id,-1);heal=item.heal;break;
      default:return fail('invalid');
    }
  }
  const stats=inventoryStats(s);
  if(stats.weight>stats.capacity)return fail('heavy');
  return heal?{ok:true,state:s,heal}:{ok:true,state:s};
}
