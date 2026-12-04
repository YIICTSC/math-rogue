export const GARDEN_SPECIES={
 cosmos:['コスモス','Cosmos','コスモス'],
 tulip:['チューリップ','Tulip','チューリップ'],
 viola:['ビオラ','Viola','ビオラ'],
} as const;
export const GARDEN_COLORS={
 red:{label:['赤','Red','あか'],ink:'#d95c67',symbol:'●'},
 white:{label:['白','White','しろ'],ink:'#fff6d8',symbol:'◇'},
 yellow:{label:['黄','Yellow','きいろ'],ink:'#f2be59',symbol:'▲'},
 pink:{label:['桃色','Pink','ももいろ'],ink:'#e682b0',symbol:'♡'},
 orange:{label:['橙色','Orange','だいだいいろ'],ink:'#e88b4a',symbol:'◆'},
 violet:{label:['すみれ色（希少）','Violet (rare)','すみれいろ（めずらしい）'],ink:'#9d75d9',symbol:'★'},
} as const;
export type GardenSpecies=keyof typeof GARDEN_SPECIES;
export type GardenColor=keyof typeof GARDEN_COLORS;
export const GARDEN_KINDS=Object.keys(GARDEN_SPECIES) as GardenSpecies[];
export const BASE_COLORS=['red','white','yellow'] as const;
export type BaseColor=(typeof BASE_COLORS)[number];
export const FLOWER_POTS=Array.from({length:9},(_,i)=>({x:1+2*(i%3),z:1+2*Math.floor(i/3)}));
export const FLOWER_DOOR={x:3,z:6};
export const GARDEN_PRICE=9;
export const gardenKey=(species:GardenSpecies,color:GardenColor)=>species+':'+color;
export type GardenPlant={species:GardenSpecies;color:GardenColor;planted:number;watered:number;firstWater:number;parent:boolean};
export type FlowerGarden={version:1;maxDay:number;plants:Record<string,GardenPlant>;discovered:string[]};
export const isSpecies=(v:unknown):v is GardenSpecies=>typeof v==='string'&&Object.hasOwn(GARDEN_SPECIES,v);
export const isColor=(v:unknown):v is GardenColor=>typeof v==='string'&&Object.hasOwn(GARDEN_COLORS,v);
const data=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const num=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
function discoveredColor(v:unknown):v is string{
 if(typeof v!=='string')return false;
 const [s,c,rest]=v.split(':');return rest===undefined&&isSpecies(s)&&isColor(c);
}
export function parseFlowerGarden(raw:unknown):FlowerGarden|undefined{
 if(!data(raw)||raw.version!==1||!num(raw.maxDay,1,100_000)||!data(raw.plants)||!Array.isArray(raw.discovered)||
  raw.discovered.length>18||!raw.discovered.every(discoveredColor)||new Set(raw.discovered).size!==raw.discovered.length)return;
 const plants:FlowerGarden['plants']={};
 for(const [id,t] of Object.entries(raw.plants)){
  if(!/^[0-8]$/.test(id)||!data(t)||!isSpecies(t.species)||!isColor(t.color)||!num(t.planted,1,raw.maxDay)||
   !num(t.watered,0,raw.maxDay)||!num(t.firstWater,0,t.watered)||(t.watered===0)!==(t.firstWater===0)||t.firstWater>0&&t.firstWater<t.planted||typeof t.parent!=='boolean'||
   t.parent!==!(BASE_COLORS as readonly string[]).includes(t.color))return;
  plants[id]={species:t.species,color:t.color,planted:t.planted,watered:t.watered,firstWater:t.firstWater,parent:t.parent};
 }
 return {version:1,maxDay:raw.maxDay,plants,discovered:[...raw.discovered].sort()};
}
export const sameFlowerGarden=(a:FlowerGarden|undefined,b:FlowerGarden|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
