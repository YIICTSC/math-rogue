export const CLOTHES_PAGE_SIZE=24;

/** Page an already filtered catalog; never change its order or the fitting selection. */
export function clothesPage<T>(matches:readonly T[],requested: number){
 const total=matches.length;
 const pages=Math.max(1,Math.ceil(total/CLOTHES_PAGE_SIZE));
 const index=Math.min(pages-1,Math.max(0,Number.isFinite(requested)?Math.trunc(requested):0));
 const offset=index*CLOTHES_PAGE_SIZE;
 return {index,pages,total,first:total?offset+1:0,last:Math.min(total,offset+CLOTHES_PAGE_SIZE),items:matches.slice(offset,offset+CLOTHES_PAGE_SIZE)};
}
