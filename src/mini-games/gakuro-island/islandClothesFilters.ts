import {LOOK_IDS,LOOKS,type Look} from './islandClothesData';

export const CLOTHES_QUERY_LIMIT=80;
const normalize=(text:string)=>text.normalize('NFKC').toLowerCase().normalize('NFD')
 .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
 .replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60))
 .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const aliases=new Map(LOOK_IDS.map(id=>[id,LOOKS[id].names.map(n=>normalize(n).replaceAll(' ',''))]));
/** Browse in the original shop order. Filtering must never change the active fitting. */
export function filterIslandClothes(raw:string,owned?:readonly Look[]):readonly Look[]{
 const tokens=normalize(raw.slice(0,CLOTHES_QUERY_LIMIT)).split(' ').filter(Boolean);
 if(!tokens.length&&!owned)return LOOK_IDS;
 const ownedSet=owned&&new Set(owned);
 return LOOK_IDS.filter(id=>(!ownedSet||ownedSet.has(id))&&tokens.every(token=>aliases.get(id)?.some(label=>label.includes(token))));
}
