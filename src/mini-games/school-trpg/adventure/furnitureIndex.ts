import type {Text} from './content';
import {props} from './plot';
export type FurnitureCategory='living'|'work'|'display'|'garden'|'outdoor'|'facility';
export const FURNITURE_CATEGORIES:readonly FurnitureCategory[]=['living','work','display','garden','outdoor','facility'];
export const FURNITURE_LABELS:Record<FurnitureCategory,Text>={
 living:['住居・くつろぎ','Home & comfort','すまい・くつろぎ'],
 work:['作業・工房','Work & craft','さぎょう・こうぼう'],
 display:['収納・展示','Storage & display','しゅうのう・てんじ'],
 garden:['庭木・栽培','Garden & growing','にわき・さいばい'],
 outdoor:['屋外・景観','Outdoor & scenery','おくがい・けしき'],
 facility:['町・施設','Town & facilities','まち・しせつ'],
};
// Stable IDs cover the existing registry. A new asset is still immediately
// discoverable under a best-fit category until it receives a curated category.
const classified:Record<FurnitureCategory,number[]>={
 living:[32,10000036,10000132,10000184,10000188,10000192,10000208,20000016,20000020,20000024,20000032,20000048,20000060,20000068,20000100,20000108,20000224,20000240,20000284,20000292],
 work:[10000020,10000024,10000052,10000064,10000088,10000092,10000096,10000104,10000112,10000120,10000124,10000200,10000236,10000240,20000012,20000028,20000052,20000056,20000072,20000104,20000124,20000152,20000180,20000200,20000204,20000228,20000244,20000252,20000264,20000268,20000272,20000288,20000308],
 display:[10000028,10000032,10000100,10000108,10000116,10000128,10000160,10000164,10000172,10000196,10000204,10000220,20000036,20000040,20000044,20000064,20000236,20000248],
 garden:[40,10000056,10000068,10000072,10000076,10000080,10000084,10000140,10000148,10000152,10000252,10000256,10000260,10000264,10000276,10000292,10000300,20000080,20000088,20000112,20000120,20000128,20000140,20000144,20000160,20000168,20000172,20000188,20000256,20000260,20000296],
 outdoor:[10000004,10000048,10000060,10000144,10000168,10000224,10000228,10000232,10000248,10000272,10000280,10000284,20000000,20000004,20000008,20000076,20000084,20000092,20000116,20000132,20000136,20000148,20000156,20000176,20000192,20000196,20000208,20000212,20000216,20000220],
 facility:[36,10000008,10000012,10000016,10000040,10000044,10000136,10000180,10000212,10000216,20000096,20000164,20000184,20000232,20000276,20000280,20000300,20000304]
};
export const CURATED_FURNITURE=new Map<number,FurnitureCategory>(FURNITURE_CATEGORIES.flatMap(c=>classified[c].map(id=>[id,c] as const)));
type CatalogProp=typeof props[number];
export function furnitureCategory(prop:CatalogProp):FurnitureCategory{
 const saved=CURATED_FURNITURE.get(prop.id);
 if(saved)return saved;
 const name=prop.name.join(' ');
 if(/作業|工房|鍛冶|炉|製図|紡|work|forge|tool|craft/i.test(name))return 'work';
 if(/収納|戸棚|陳列|棚|収納箱|本棚|chest|shelf|cabinet|display/i.test(name))return 'display';
 if(/花|低木|野菜|栽培|植木|樹|菜園|tree|flower|crop|plant/i.test(name))return 'garden';
 if(/役場|看板|受付|掲示|交易|郵便|stall|town|trade|sign|counter/i.test(name))return 'facility';
 if(/屋外|噴水|街灯|石像|岩|池|灯|outdoor|fountain|lantern|rock|statue/i.test(name))return 'outdoor';
 return 'living';
}
function normalized(value:string){return value.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/\s+/g,' ').trim();}
export function filterFurniture(category:FurnitureCategory|'all',query:string){
 const tokens=normalized(query).split(' ').filter(Boolean);
 return props.filter(p=>{
  const c=furnitureCategory(p);
  return (category==='all'||category===c)&&tokens.every(token=>normalized([...p.name,...FURNITURE_LABELS[c],String(p.id)].join(' ')).includes(token));
 });
}
