import type {Season} from './engine';

export const GARDEN_SHRUBS={
 azalea:{label:['ツツジ','Azalea','ツツジ'],season:'spring',ink:'#ed719a'},
 hydrangea:{label:['アジサイ','Hydrangea','アジサイ'],season:'summer',ink:'#81a5ee'},
 osmanthus:{label:['キンモクセイ','Sweet osmanthus','キンモクセイ'],season:'autumn',ink:'#edaa43'},
 camellia:{label:['ツバキ','Camellia','ツバキ'],season:'winter',ink:'#dc5274'},
} as const satisfies Record<string,{label:readonly [string,string,string];season:Season;ink:string}>;
export type GardenShrubId=keyof typeof GARDEN_SHRUBS;
export type GardenShrub={species:GardenShrubId;planted:number;firstWater:number;watered:number};
export const GARDEN_SHRUB_IDS=Object.keys(GARDEN_SHRUBS) as GardenShrubId[];
export const GARDEN_SHRUB_PRICE=12;
export const SHRUB_SEASONS=['spring','summer','autumn','winter'] as const satisfies readonly Season[];
export const isShrub=(v:unknown):v is GardenShrubId=>typeof v==='string'&&Object.hasOwn(GARDEN_SHRUBS,v);
export const shrubMature=(p:GardenShrub,day:number)=>p.firstWater>0&&day-p.firstWater>=2;
export const shrubBloomed=(p:GardenShrub,day:number,season:Season)=>shrubMature(p,day)&&GARDEN_SHRUBS[p.species].season===season;

export const GARDEN_SPECIES={
 cosmos:['コスモス','Cosmos','コスモス'],
 tulip:['チューリップ','Tulip','チューリップ'],
 viola:['ビオラ','Viola','ビオラ'],
 sunflower:['ヒマワリ','Sunflower','ヒマワリ'],
 lily:['ユリ','Lily','ユリ'],
 lavender:['ラベンダー','Lavender','ラベンダー'],
 poppy:['ポピー','Poppy','ポピー'],
 iris:['アヤメ','Iris','アヤメ'],
 daisy:['デージー','Daisy','デージー'],
 bellflower:['ホタルブクロ','Bellflower','ホタルブクロ'],
 lotus:['ハス','Lotus','ハス'],
 snowdrop:['スノードロップ','Snowdrop','スノードロップ'],
 columbine:['オダマキ','Columbine','オダマキ'],
 foxglove:['ジギタリス','Foxglove','ジギタリス'],
 dahlia:['ダリア','Dahlia','ダリア'],
 birdOfParadise:['ゴクラクチョウカ','Bird of paradise','ゴクラクチョウカ'],
 redHotPoker:['トリトマ','Red hot poker','トリトマ'],
 bleedingHeart:['タイツリソウ','Bleeding heart','タイツリソウ'],
 anthurium:['アンスリウム','Anthurium','アンスリウム'],
 spiderLily:['ヒガンバナ','Spider lily','ヒガンバナ'],
 mothOrchid:['コチョウラン','Moth orchid','コチョウラン'],
 globeThistle:['ルリタマアザミ','Globe thistle','ルリタマアザミ'],
 passionflower:['トケイソウ','Passionflower','トケイソウ'],
 morningGlory:['アサガオ','Morning glory','アサガオ'],
 wisteria:['フジ','Wisteria','フジ'],
 kingProtea:['キングプロテア','King protea','キングプロテア'],
 waterHyacinth:['ホテイアオイ','Water hyacinth','ホテイアオイ'],
 callaLily:['カラー','Calla lily','カラー'],
 kangarooPaw:['カンガルーポー','Kangaroo paw','カンガルーポー'],
 venusFlytrap:['ハエトリグサ','Venus flytrap','ハエトリグサ'],
 capeSundew:['アフリカナガバノモウセンゴケ','Cape sundew','アフリカナガバノモウセンゴケ'],
 globeAmaranth:['センニチコウ','Globe amaranth','センニチコウ'],
 saffronCrocus:['サフラン','Saffron crocus','サフラン'],
 cockscomb:['ケイトウ','Cockscomb','ケイトウ'],
 cyclamen:['シクラメン','Cyclamen','シクラメン'],
 nasturtium:['キンレンカ','Nasturtium','キンレンカ'],
 snakeHeadFritillary:['フリチラリア・メレアグリス','Snake’s head fritillary','フリチラリア'],
 sweetPea:['スイートピー','Sweet pea','スイートピー'],
 bottlebrush:['ブラシノキ','Bottlebrush','ブラシノキ'],
 nightCereus:['ゲッカビジン','Queen of the night cactus','ゲッカビジン'],
 pineappleLily:['パイナップルリリー','Pineapple lily','パイナップルリリー'],
 spiderFlower:['セイヨウフウチョウソウ','Spider flower','セイヨウフウチョウソウ'],
 yarrow:['セイヨウノコギリソウ','Yarrow','セイヨウノコギリソウ'],
 edelweiss:['エーデルワイス','Edelweiss','エーデルワイス'],
 jadeVine:['ヒスイカズラ','Jade vine','ヒスイカズラ'],
 batFlower:['タッカ・シャントリエリ','Black bat flower','クロバナタシロイモ'],
 pitcherPlant:['ウツボカズラ','Tropical pitcher plant','ウツボカズラ'],
 lithops:['リトープス','Living stones','いしに にた リトープス'],
 balloonFlower:['キキョウ','Balloon flower','キキョウ'],
 stapelia:['スタペリア','Starfish flower','スタペリア'],
 hareTailGrass:['ラグラス','Hare’s tail grass','ウサギの しっぽそう'],
 blackBamboo:['クロチク','Black bamboo','くろい たけ'],
 sensitivePlant:['オジギソウ','Sensitive plant','おじぎそう'],
 lunaria:['ルナリア','Silver dollar plant','ぎんいろの みの ルナリア'],
 beehiveGinger:['ハチノスショウガ','Beehive ginger','はちのす しょうが'],
 alpineGentian:['チャボリンドウ','Stemless gentian','チャボリンドウ'],
 staghornFern:['ビカクシダ','Staghorn fern','しかのつの シダ'],
 purpleOxalis:['ムラサキノマイ','Purple shamrock','むらさきの まい'],
 jadeTree:['カネノナルキ','Jade succulent','かねのなるき'],
 pricklyPear:['ウチワサボテン','Prickly pear cactus','うちわサボテン'],
 fuchsia:['フクシア','Fuchsia','フクシア'],
 inchPlant:['シマムラサキツユクサ','Inch plant','しま むらさきつゆくさ'],
 fanFlower:['クサトベラ','Beach fan flower','くさとべら'],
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
export const GARDEN_DISCOVERY_COUNT=GARDEN_KINDS.length*Object.keys(GARDEN_COLORS).length;
export const GARDEN_GROWTH_DAYS={
 cosmos:1,tulip:1,viola:1,sunflower:2,lily:2,lavender:2,poppy:1,iris:2,daisy:1,bellflower:1,lotus:3,
 snowdrop:1,columbine:2,foxglove:3,dahlia:2,birdOfParadise:3,redHotPoker:3,bleedingHeart:2,anthurium:2,
 spiderLily:2,mothOrchid:3,globeThistle:2,passionflower:3,morningGlory:1,wisteria:4,kingProtea:4,waterHyacinth:2,
 callaLily:2,kangarooPaw:3,venusFlytrap:4,capeSundew:4,globeAmaranth:2,saffronCrocus:1,cockscomb:3,cyclamen:2,
 nasturtium:1,snakeHeadFritillary:2,sweetPea:2,bottlebrush:3,nightCereus:4,pineappleLily:3,spiderFlower:2,yarrow:2,
 edelweiss:3,jadeVine:4,batFlower:4,pitcherPlant:3,lithops:2,balloonFlower:2,stapelia:3,hareTailGrass:1,
 blackBamboo:3,sensitivePlant:2,lunaria:2,beehiveGinger:4,alpineGentian:2,staghornFern:3,purpleOxalis:1,jadeTree:3,pricklyPear:4,fuchsia:3,inchPlant:1,fanFlower:2,
} as const satisfies Record<GardenSpecies,1|2|3|4>;
export const BASE_COLORS=['red','white','yellow'] as const;
export type BaseColor=(typeof BASE_COLORS)[number];
export const FLOWER_POTS=Array.from({length:9},(_,i)=>({x:1+2*(i%3),z:1+2*Math.floor(i/3)}));
export const FLOWER_DOOR={x:3,z:6};
export const GARDEN_PRICE=9;
export const gardenKey=(species:GardenSpecies,color:GardenColor)=>species+':'+color;
export type GardenPlant={species:GardenSpecies;color:GardenColor;planted:number;watered:number;firstWater:number;parent:boolean};
export type FlowerGarden={version:1;maxDay:number;plants:Record<string,GardenPlant>;discovered:string[];shrubs?:Record<string,GardenShrub>;stamps?:Season[]};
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
  raw.discovered.length>GARDEN_DISCOVERY_COUNT||!raw.discovered.every(discoveredColor)||new Set(raw.discovered).size!==raw.discovered.length)return;
 const plants:FlowerGarden['plants']={};
 for(const [id,t] of Object.entries(raw.plants)){
  if(!/^[0-8]$/.test(id)||!data(t)||!isSpecies(t.species)||!isColor(t.color)||!num(t.planted,1,raw.maxDay)||
   !num(t.watered,0,raw.maxDay)||!num(t.firstWater,0,t.watered)||(t.watered===0)!==(t.firstWater===0)||t.firstWater>0&&t.firstWater<t.planted||typeof t.parent!=='boolean'||
   t.parent!==!(BASE_COLORS as readonly string[]).includes(t.color))return;
  plants[id]={species:t.species,color:t.color,planted:t.planted,watered:t.watered,firstWater:t.firstWater,parent:t.parent};
 }
 const shrubs:Record<string,GardenShrub>={};
 if(raw.shrubs!==undefined){
  if(!data(raw.shrubs))return;
  for(const [id,t] of Object.entries(raw.shrubs)){
   if(!/^[0-8]$/.test(id)||Object.hasOwn(plants,id)||!data(t)||!isShrub(t.species)||!num(t.planted,1,raw.maxDay)||
     !num(t.watered,0,raw.maxDay)||!num(t.firstWater,0,t.watered)||(t.watered===0)!==(t.firstWater===0)||t.firstWater>0&&t.firstWater<t.planted)return;
   shrubs[id]={species:t.species,planted:t.planted,watered:t.watered,firstWater:t.firstWater};
  }
 }
 const list=raw.stamps;
 if(list!==undefined&&(!Array.isArray(list)||list.length>4||new Set(list).size!==list.length||!list.every(x=>SHRUB_SEASONS.some(s=>s===x))))return;
 const stamps=Array.isArray(list)?SHRUB_SEASONS.filter(s=>list.includes(s)):[];
 return {version:1,maxDay:raw.maxDay,plants,discovered:[...raw.discovered].sort(),...(Object.keys(shrubs).length?{shrubs}:{}),...(stamps.length?{stamps}:{})};
}
export function sameFlowerGarden(a:FlowerGarden|undefined,b:FlowerGarden|undefined){
 if(a===undefined||b===undefined)return a===b;
 const left=parseFlowerGarden(a),right=parseFlowerGarden(b);
 return Boolean(left&&right&&JSON.stringify(left)===JSON.stringify(right));
}
