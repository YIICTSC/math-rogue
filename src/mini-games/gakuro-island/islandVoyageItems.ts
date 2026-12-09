export const VOYAGE_ITEMS={
 'voyage-mushroom':{name:'旅きのこ',price:25,names:['旅きのこ','Voyage mushroom','たびきのこ']},
 'voyage-snow-glass':{name:'霜の記念片',price:30,names:['霜の記念片','Frost keepsake','しもの きねんへん']},
 'voyage-tide-glass':{name:'潮の記念片',price:30,names:['潮の記念片','Tide keepsake','しおの きねんへん']},
 'survey-fossil':{name:'地層の拓本',price:0,names:['地層の拓本','Outcrop rubbing','ちそうの たくほん']},
 'survey-rune':{name:'ルーンの写し',price:0,names:['ルーンの写し','Rune folio','るーんの うつし']},
 'survey-star':{name:'高原の星図',price:0,names:['高原の星図','Highland star chart','こうげんの せいず']},
 'survey-maze':{name:'角灯の道しるべ',price:0,names:['角灯の道しるべ','Lantern waymark','かくとうの みちしるべ']},
 'survey-tide':{name:'潮だまりの観察札',price:0,names:['潮だまりの観察札','Tide-pool field card','しおだまりの かんさつふだ']},
} as const;
export type VoyageItem=keyof typeof VOYAGE_ITEMS;
export function voyageItemLabel(id:string,lang:0|1|2):string|undefined{
 return Object.hasOwn(VOYAGE_ITEMS,id)?VOYAGE_ITEMS[id as VoyageItem].names[lang]:undefined;
}
