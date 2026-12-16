import {RETAIL_FURNITURE,type RetailFurnitureItem} from './islandRetailData';

export const FURNITURE_BROWSE_PAGE_SIZE=12;
export const FURNITURE_QUERY_LIMIT=80;

/** Normalize legacy spellings and easy-Japanese names without stripping kana voicing. */
export function normalizeFurnitureQuery(value:string){
 return value.normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
  .replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60))
  .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
}
const compact=(s:string)=>s.replaceAll(' ','');
const aliases=new Map((Object.keys(RETAIL_FURNITURE) as RetailFurnitureItem[]).map(id=>[
 id,[...new Set(RETAIL_FURNITURE[id].names.map(label=>compact(normalizeFurnitureQuery(label))))],
] as const));

/** Search only when the display or query changes; page navigation need not scan aliases. */
export function furnitureBrowseMatches(display:readonly RetailFurnitureItem[],query:string){
 const tokens=normalizeFurnitureQuery(query.slice(0,FURNITURE_QUERY_LIMIT)).split(' ').filter(Boolean);
 return tokens.length?display.filter(id=>tokens.every(token=>aliases.get(id)?.some(name=>name.includes(token)))):display;
}

export function furnitureBrowseSlice(matches:readonly RetailFurnitureItem[],requestedPage:number){
 const total=matches.length,pageCount=Math.max(1,Math.ceil(total/FURNITURE_BROWSE_PAGE_SIZE));
 const page=Math.max(0,Math.min(pageCount-1,Number.isFinite(requestedPage)?Math.trunc(requestedPage):0));
 const first=page*FURNITURE_BROWSE_PAGE_SIZE;
 return {items:matches.slice(first,first+FURNITURE_BROWSE_PAGE_SIZE),total,pageCount,page};
}

/** Compatibility entry point for callers without React's two memoized stages. */
export function furnitureBrowsePage(display:readonly RetailFurnitureItem[],query:string,requestedPage:number){
 return furnitureBrowseSlice(furnitureBrowseMatches(display,query),requestedPage);
}
