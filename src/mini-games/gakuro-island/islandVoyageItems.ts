export const VOYAGE_ITEMS={
 'voyage-mushroom':{name:'旅きのこ',price:25,names:['旅きのこ','Voyage mushroom','たびきのこ']},
 'voyage-snow-glass':{name:'霜の記念片',price:30,names:['霜の記念片','Frost keepsake','しもの きねんへん']},
 'voyage-tide-glass':{name:'潮の記念片',price:30,names:['潮の記念片','Tide keepsake','しおの きねんへん']},
 'survey-fossil':{name:'地層の拓本',price:0,names:['地層の拓本','Outcrop rubbing','ちそうの たくほん']},
 'survey-rune':{name:'ルーンの写し',price:0,names:['ルーンの写し','Rune folio','るーんの うつし']},
 'survey-star':{name:'高原の星図',price:0,names:['高原の星図','Highland star chart','こうげんの せいず']},
 'survey-maze':{name:'角灯の道しるべ',price:0,names:['角灯の道しるべ','Lantern waymark','かくとうの みちしるべ']},
 'survey-tide':{name:'潮だまりの観察札',price:0,names:['潮だまりの観察札','Tide-pool field card','しおだまりの かんさつふだ']},
 'island-honey-apple':{name:'蜜りんご',price:35,names:['蜜りんご','Honey apple','みつりんご']},
 'island-orchard-tag':{name:'果樹番の標本札',price:0,names:['果樹番の標本札','Orchard specimen tag','かじゅの ひょうほんふだ']},
 'island-cicada-shell':{name:'草原の抜け殻',price:28,names:['草原の抜け殻','Meadow cicada shell','そうげんの ぬけがら']},
 'island-insect-tag':{name:'草原の観察札',price:0,names:['草原の観察札','Meadow observation tag','そうげんの かんさつふだ']},
 'island-petal-cutting':{name:'花風の花枝',price:33,names:['花風の花枝','Petalwind cutting','はなかぜの はなえだ']},
 'island-flower-tag':{name:'花守りの標本札',price:0,names:['花守りの標本札','Flower specimen tag','はなの ひょうほんふだ']},
 'island-mica-flake':{name:'岩浜の雲母',price:43,names:['岩浜の雲母','Shore mica flake','いわはまの うんも']},
 'island-mineral-tag':{name:'岩浜の観察札',price:0,names:['岩浜の観察札','Mineral observation tag','いわはまの かんさつふだ']},
 'island-woodcap-sporeprint':{name:'木陰の胞子紋',price:39,names:['木陰の胞子紋','Woodland spore print','こかげの ほうしもん']},
 'island-mushroom-tag':{name:'胞子紋の標本札',price:0,names:['胞子紋の標本札','Spore-print specimen tag','ほうしもんの ひょうほんふだ']},
} as const;
export type VoyageItem=keyof typeof VOYAGE_ITEMS;
export function voyageItemLabel(id:string,lang:0|1|2):string|undefined{
 return Object.hasOwn(VOYAGE_ITEMS,id)?VOYAGE_ITEMS[id as VoyageItem].names[lang]:undefined;
}
