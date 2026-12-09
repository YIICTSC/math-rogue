export const VOYAGE_ITEMS={
 'voyage-mushroom':{name:'旅きのこ',price:25,names:['旅きのこ','Voyage mushroom','たびきのこ']},
 'voyage-snow-glass':{name:'霜の記念片',price:30,names:['霜の記念片','Frost keepsake','しもの きねんへん']},
 'voyage-tide-glass':{name:'潮の記念片',price:30,names:['潮の記念片','Tide keepsake','しおの きねんへん']},
} as const;
export type VoyageItem=keyof typeof VOYAGE_ITEMS;
export function voyageItemLabel(id:string,lang:0|1|2):string|undefined{
 return Object.hasOwn(VOYAGE_ITEMS,id)?VOYAGE_ITEMS[id as VoyageItem].names[lang]:undefined;
}
