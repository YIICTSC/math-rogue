import {FESTIVAL_RIBBONS} from './islandFestivalEvents';
export const TAILOR='facility-tailor' as const;
export const TAILOR_NAME=['潮風の仕立て屋','Sea Breeze Tailor','しおかぜの したてや'] as const;
export const TAILOR_LOTS=[[9,-4],[11,-4],[7,-5],[10,2],[8,3],[6,-2],[4,2],[3,4],[13,-4],[13,3],[1,2],[2,-4]] as const;
export type TailorSite=number|'deferred';
export const validTailorSite=(n:unknown):n is TailorSite=>n==='deferred'||typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<TAILOR_LOTS.length;
const ribbon=(id:keyof typeof FESTIVAL_RIBBONS)=>({names:FESTIVAL_RIBBONS[id].name,tone:FESTIVAL_RIBBONS[id].tone,trim:FESTIVAL_RIBBONS[id].trim,price:0});
export const SCARVES={
 wave:{names:['波もよう','Wave stripe','なみ もよう'],tone:'#287b92',trim:'#f9e0a2',price:45},
 petal:{names:['花もよう','Petal dots','はな もよう'],tone:'#b94964',trim:'#ffe7ce',price:55},
 forest:{names:['森もよう','Forest checks','もり もよう'],tone:'#48714c',trim:'#ffda78',price:60},
 'festival-sakura':ribbon('sakura'),'festival-fireworks':ribbon('fireworks'),
 'festival-autumn':ribbon('autumn'),'festival-winter-festival':ribbon('winter-festival'),
} as const;
export type Scarf=keyof typeof SCARVES;
export const isScarf=(v:unknown):v is Scarf=>typeof v==='string'&&Object.hasOwn(SCARVES,v);
export type Wardrobe=Readonly<{version:1;revision:number;owned:readonly Scarf[];wear?:Scarf}>;
export function parseWardrobe(v:unknown):Wardrobe|undefined{
 if(!v||typeof v!=='object'||Array.isArray(v))return;
 const d=v as Record<string,unknown>,owned=d.owned;
 if(d.version!==1||typeof d.revision!=='number'||!Number.isSafeInteger(d.revision)||d.revision<1||d.revision>1e6||
  !Array.isArray(owned)||!owned.every(item=>isScarf(item)&&!item.startsWith('festival-'))||new Set(owned).size!==owned.length||
  d.wear!==undefined&&(!isScarf(d.wear)||!owned.includes(d.wear)))return;
 return {version:1,revision:d.revision,owned:[...owned],...(isScarf(d.wear)?{wear:d.wear}:{})};
}
