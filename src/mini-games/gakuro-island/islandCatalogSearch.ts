/** Shared text search for localized in-game catalogs; keep kana voicing exact. */
export const ISLAND_CATALOG_QUERY_LIMIT=80;
export function normalizeIslandCatalogQuery(text:string){
 return text.normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
  .replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60))
  .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
}
export function islandCatalogIndex<T extends string>(ids:readonly T[],labels:(id:T)=>readonly string[]){
 const names=new Map(ids.map(id=>[id,labels(id).map(n=>normalizeIslandCatalogQuery(n).replaceAll(' ',''))]));
 return (query:string,allowed?:readonly T[]):readonly T[]=>{
  const tokens=normalizeIslandCatalogQuery(query.slice(0,ISLAND_CATALOG_QUERY_LIMIT)).split(' ').filter(Boolean);
  if(!tokens.length&&!allowed)return ids;
  const selected=allowed&&new Set(allowed);
  return ids.filter(id=>(!selected||selected.has(id))&&tokens.every(token=>names.get(id)?.some(n=>n.includes(token))));
 };
}
