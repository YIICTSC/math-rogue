export const FRUIT={
 apple:{names:['リンゴ','Apple','リンゴ'],sapling:'appleSapling',cost:28,price:18,color:'#e35c59',wait:2},
 pear:{names:['ナシ','Pear','ナシ'],sapling:'pearSapling',cost:30,price:20,color:'#c7b950',wait:2},
 peach:{names:['モモ','Peach','モモ'],sapling:'peachSapling',cost:34,price:23,color:'#f389a1',wait:3},
 orange:{names:['ミカン','Mandarin','ミカン'],sapling:'orangeSapling',cost:32,price:21,color:'#f19643',wait:3},
} as const;
export type Fruit=keyof typeof FRUIT;
export type Sapling=(typeof FRUIT)[Fruit]['sapling'];
export const FRUITS=Object.keys(FRUIT) as Fruit[];
export const ORCHARD_SITES=[{x:1,z:1},{x:3,z:1},{x:5,z:1},{x:1,z:4},{x:3,z:4},{x:5,z:4}] as const;
export const ORCHARD_ENTRY={x:3,z:6};
export const ORCHARD_COUNTER={x:6,z:3};
export type OrchardTree={fruit:Fruit;planted:number;watered:number;lastWater:number;harvested:number};
export type Orchard={version:1;maxDay:number;trees:Record<string,OrchardTree>};
export const isFruit=(v:unknown):v is Fruit=>typeof v==='string'&&Object.hasOwn(FRUIT,v);
const object=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
export function parseOrchard(raw:unknown):Orchard|undefined{
 if(!object(raw)||raw.version!==1||!integer(raw.maxDay,1,100_000)||!object(raw.trees))return;
 const trees:Orchard['trees']={};
 for(const [id,t] of Object.entries(raw.trees).sort(([a],[b])=>a.localeCompare(b))){
  if(!/^[0-5]$/.test(id)||!object(t)||!isFruit(t.fruit)||!integer(t.planted,1,raw.maxDay)||
   !integer(t.watered,0,2)||!integer(t.lastWater,0,raw.maxDay)||!integer(t.harvested,0,raw.maxDay))return;
  if((t.watered===0)!==(t.lastWater===0)||t.watered>0&&t.lastWater<t.planted+t.watered-1||
     t.harvested>0&&(t.watered!==2||t.harvested<=t.lastWater))return;
  trees[id]={fruit:t.fruit,planted:t.planted,watered:t.watered,lastWater:t.lastWater,harvested:t.harvested};
 }
 return {version:1,maxDay:raw.maxDay,trees};
}
export const sameOrchard=(a:Orchard|undefined,b:Orchard|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export const fruitStage=(t:OrchardTree,day:number)=>t.watered<2?'sapling':day<(t.harvested?t.harvested+FRUIT[t.fruit].wait:t.lastWater+1)?'growing':'ripe';
