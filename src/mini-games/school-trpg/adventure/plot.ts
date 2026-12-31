import {removeFurnitureDye,transferFurnitureDye,validFurnitureDyes} from './furnitureDye';
import {removeFurnitureOffset,transferFurnitureOffset,validFurnitureOffsets} from './furnitureOffset';
import type {Garden} from './state';
import {WALL_DECOR,wallDecorId,type WallDecorLayer,type WallDecorId,type WallFace} from './wallDecor';
import type {Goods,Text} from './content';

export const SIDE_LENGTH=5;
export const EXPANDED_YARD_SIDE=7;
export const YARD_EXPANSION_PRICE=60;
export const LARGE_YARD_SIDE=9;
export const LARGE_YARD_COST={gold:180,timber:12,ore:8} as const;
export const YARD_SIDES=[5,7,9,11,13,15] as const;
export type YardSide=typeof YARD_SIDES[number];
export type EstateSide=11|13|15;
export const ESTATE_EXPANSION_COST={11:{gold:240,timber:16,ore:10},13:{gold:320,timber:20,ore:12},15:{gold:420,timber:26,ore:16}} as const;
export const nextEstateSide=(side:YardSide):EstateSide|undefined=>side===9?11:side===11?13:side===13?15:undefined;
// All earlier coordinate, boundary and furniture IDs are immutable; append
// east/south rings, never re-index an existing yard when adding space.
export const yardSide=(plot:Garden['plot']):YardSide=>YARD_SIDES.find(side=>plot?.length===side**2)??5;
const MAX_YARD_SIDE=YARD_SIDES.at(-1)!;
const tier=({x,y}:{x:number;y:number})=>YARD_SIDES.findIndex(side=>x<side&&y<side);
const yardCoordinates=Array.from({length:MAX_YARD_SIDE**2},(_,i)=>({x:i%MAX_YARD_SIDE,y:Math.floor(i/MAX_YARD_SIDE)}))
 .sort((a,b)=>tier(a)-tier(b)||a.y-b.y||a.x-b.x);
const coordinateIds=new Map(yardCoordinates.map(({x,y},i)=>[y*MAX_YARD_SIDE+x,i]));
export function cellXY(cell:number){return yardCoordinates[cell]??{x:-1,y:-1};}
export function cellAt(x:number,y:number,side:YardSide=5){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=side||y>=side)return -1;
 return coordinateIds.get(y*MAX_YARD_SIDE+x)??-1;
}
const validCell=(cell:number,side:YardSide)=>Number.isInteger(cell)&&cell>=0&&cell<side**2;
export function yardNeighbor(cell:number,direction:number,side:YardSide=5){
 if(!validCell(cell,side)||!EDGE_DIRECTIONS.includes(direction as EdgeDirection))return -1;
 const {x,y}=cellXY(cell);
 return cellAt(x+(Math.abs(direction)===1?direction:0),y+(Math.abs(direction)===5?direction/5:0),side);
}
export const yardEdgeCount=(side:YardSide)=>2*side*(side+1);
export const LIMIT=5;
export const TERRAIN_MAX=4;
export const TERRAIN_STEP=21;
export type TerrainMode='raise'|'lower'|'level';
export type TerrainRadius=0|1|2;
export const WATER_MAX=3;
export type WaterMode='fill'|'drain'|'dry';
export type EdgeDirection=-5|-1|5|1;
export const EDGE_DIRECTIONS:readonly EdgeDirection[]=[-5,-1,5,1];
export type EdgeWall={material:number;kind:'wall'|'window'}|{material:number;kind:'door';open:boolean};
export type EdgeWalls=Record<number,EdgeWall>;
export type EdgeOperation='place'|'door'|'window'|'plain'|'toggle'|'remove';
export const ROOM_USES=['living','workshop','storage','guest','garden','study','dining','greenhouse','shop'] as const;
export type RoomUse=typeof ROOM_USES[number];
export const BUILD_MATERIALS=[0,1,2,3,4,5,6,7] as const;
export type RoomRoof='auto'|typeof BUILD_MATERIALS[number];
const validMaterial=(n:number)=>Number.isInteger(n)&&n>=0&&n<BUILD_MATERIALS.length;
export type RoomSetting={name:string;purpose:RoomUse;roof:RoomRoof};
export type RoomSettings=Record<string,RoomSetting>;
export const DEFAULT_ROOM:RoomSetting={name:'',purpose:'living',roof:'auto'};
export const supplies=['timber','ore','ore','relic','ore','ore','timber','ore'] as const;
// 0..15 are atlas frames, 16..31 their reverse orientations.
// Stable save IDs, four consecutive clockwise frames per approved sheet.
export const props: {id:number;file:string;name:Text;size:number;cost:number;anchor?:number[];anchorByDirection?:readonly number[][];span?:number[];order?:number[];resource?:'timber'|'ore'|'relic'}[]=[
 {id:32,file:'sun-chair',name:['陽だまりの椅子','Sun chair','ひだまりの いす'],size:76,cost:2},
 {id:36,file:'bakery-sign',name:['パン屋の看板','Bakery sign','ぱんやの かんばん'],size:88,cost:1},
 {id:40,file:'nest-apple',name:['巣箱のリンゴの木','Birdhouse apple tree','すばこの りんごのき'],size:108,cost:3},
{"id":10000004,"file":"wataame/wt-000001","name":["黄灯の街灯","Lantern","がいとう"],"size":112,"cost":2,"anchor":[0.5,0.8771929824561403],"span":[1,1],"order":[0,1,2,3]},
{"id":10000008,"file":"wataame/wt-000002","name":["青屋根の郵便箱","Mailbox","ゆうびんばこ"],"size":83,"cost":2,"anchor":[0.5,0.8452950558213717],"span":[1,1],"order":[1,0,2,3]},
{"id":10000012,"file":"wataame/wt-000003","name":["町の調査掲示板","Notice board","けいじばん"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8771929824561403],"span":[1,1],"order":[1,0,2,3]},
{"id":10000016,"file":"wataame/wt-000004","name":["藍屋根の石井戸","Well","いど"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8293460925039873],"span":[1,1],"order":[0,1,2,3]},
{"id":10000020,"file":"wataame/wt-000005","name":["木工の作業台","Workbench","さぎょうだい"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.7655502392344498],"span":[2,1],"order":[0,1,2,3]},
{"id":10000024,"file":"wataame/wt-000006","name":["庭師の道具棚","Garden tools","どうぐだな"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8771929824561403],"span":[1,1],"order":[1,0,2,3]},
{"id":10000028,"file":"wataame/wt-000007","name":["薬草の小引き出し棚","Herb drawers","くすりだな"],"size":83,"cost":2,"anchor":[0.5,0.8213716108452951],"span":[1,1],"order":[1,0,2,3]},
{"id":10000032,"file":"wataame/wt-000008","name":["穀物の保存戸棚","Grain cabinet","こくもつだな"],"size":83,"cost":2,"anchor":[0.5,0.8213716108452951],"span":[1,1],"order":[0,1,2,3]},
{"id":10000036,"file":"wataame/wt-000009","name":["坂道の休憩長椅子","Bench","ながいす"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.7543859649122807],"span":[2,1],"order":[1,0,2,3]},
{"id":10000040,"file":"wataame/wt-000010","name":["青白縞の露店","Striped stall","しまの みせ"],"size":154,"cost":5,"anchor":[0.49920255183413076,0.8452950558213717],"span":[2,2],"order":[1,0,2,3]},
{"id":10000044,"file":"wataame/wt-000011","name":["花売りの手押し車","Flower cart","はなぐるま"],"size":118,"cost":3,"anchor":[0.5,0.7814992025518341],"span":[2,1],"order":[0,1,2,3]},
{"id":10000052,"file":"wataame/wt-000013","name":["果樹園の収穫梯子","Orchard ladder","はしご"],"size":112,"cost":2,"anchor":[0.49920255183413076,0.8771929824561403],"span":[1,1],"order":[1,0,2,3]},
{"id":10000060,"file":"wataame/wt-000015","name":["雨水の木樽","Rain barrel","あまみずだる"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8070175438596491],"span":[1,1],"order":[1,0,2,3]},
{"id":10000064,"file":"wataame/wt-000016","name":["野外の乾燥棚","Drying rack","ほしだな"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.8133971291866029],"span":[2,1],"order":[0,1,2,3]},
{"id":10000068,"file":"wataame/wt-000017","name":["落ち葉の堆肥箱","Compost bin","たいひばこ"],"size":83,"cost":2,"anchor":[0.5,0.8133971291866029],"span":[1,1],"order":[1,0,2,3]},
{"id":10000072,"file":"wataame/wt-000018","name":["蜜蜂の飼育箱","Beehive","すばこ"],"size":83,"cost":2,"anchor":[0.5,0.8452950558213717],"span":[1,1],"order":[1,0,2,3]},
{"id":10000076,"file":"wataame/wt-000019","name":["木苺の低木","Berry bush","きいちご"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.7017543859649122],"span":[1,1],"order":[0,1,2,3]},
{"id":10000080,"file":"wataame/wt-000020","name":["花咲く梅の木","Plum tree","うめのき"],"size":112,"cost":2,"anchor":[0.49920255183413076,0.8325358851674641],"span":[1,1],"order":[0,1,2,3]},
{"id":10000088,"file":"wataame/wt-000022","name":["石臼の製粉台","Millstone","いしうす"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.773524720893142],"span":[1,1],"order":[0,1,2,3]},
{"id":10000092,"file":"wataame/wt-000023","name":["手織りの織機","Loom","はたおりき"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.759170653907496],"span":[2,1],"order":[0,1,2,3]},
{"id":10000112,"file":"wataame/wt-000028","name":["焼き菓子の小さな窯","Oven","かまど"],"size":83,"cost":2,"anchor":[0.5,0.7974481658692185],"span":[1,1],"order":[1,0,2,3]},
{"id":10000120,"file":"wataame/wt-000030","name":["鍛冶屋の金床","Anvil","かなとこ"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.7607655502392344],"span":[1,1],"order":[0,1,2,3]},
{"id":10000128,"file":"wataame/wt-000032","name":["旅人の革の荷箱","Travel chest","にもつばこ"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.7814992025518341],"span":[1,1],"order":[1,0,2,3]},
{"id":10000132,"file":"wataame/wt-000033","name":["読書用の傾斜書見台","Lectern","しょけんだい"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8532695374800638],"span":[1,1],"order":[1,0,2,3]},
{"id":10000152,"file":"wataame/wt-000038","name":["鶏の小さな巣箱","Nest box","にわとりのす"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8213716108452951],"span":[1,1],"order":[1,0,2,3]},
{"id":10000160,"file":"wataame/wt-000040","name":["収穫野菜の木箱","Vegetable crate","やさいばこ"],"size":83,"cost":2,"anchor":[0.5,0.7496012759170654],"span":[1,1],"order":[0,1,2,3]},
{"id":10000168,"file":"wataame/wt-000042","name":["藁を積んだ荷車","Hay cart","わらぐるま"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.6985645933014354],"span":[2,1],"order":[0,1,2,3]},
{"id":10000180,"file":"wataame/wt-000045","name":["宿屋の受付カウンター","Inn counter","うけつけ"],"size":118,"cost":3,"anchor":[0.5,0.7814992025518341],"span":[2,1],"order":[0,1,2,3]},
{"id":10000184,"file":"wataame/wt-000046","name":["宿の客室用ベッド","Bed","べっど"],"size":118,"cost":3,"anchor":[0.49920255183413076,0.7496012759170654],"span":[2,1],"order":[0,1,2,3]},
{"id":10000196,"file":"wataame/wt-000049","name":["本棚と図書板","Bookcase","ほんだな"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8452950558213717],"span":[1,1],"order":[1,0,2,3]},
{"id":10000200,"file":"wataame/wt-000050","name":["裁縫道具の作業箱","Sewing kit","さいほうばこ"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.7416267942583732],"span":[1,1],"order":[0,1,2,3]},
{"id":10000204,"file":"wataame/wt-000051","name":["陶器を並べた陳列棚","Pottery shelf","うつわだな"],"size":83,"cost":2,"anchor":[0.49920255183413076,0.8293460925039873],"span":[1,1],"order":[1,0,2,3]},
{"id":10000212,"file":"wataame/wt-000053","name":["宿屋の吊り看板","Inn sign","やどの かんばん"],"size":92,"cost":2,"span":[1,1],"anchor":[0.5,0.8771929824561403],"order":[1,0,2,3]},
{"id":10000216,"file":"wataame/wt-000054","name":["交易所の帳簿机","Ledger desk","ちょうぼづくえ"],"size":92,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8389154704944178],"order":[0,1,2,3]},
{"id":10000224,"file":"wataame/wt-000056","name":["街角の石彫り道標","Stone marker","みちしるべ"],"size":92,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7814992025518341],"order":[0,1,2,3]},
{"id":10000228,"file":"wataame/wt-000057","name":["広場の小さな石像","Plaza statue","ひろばの せきぞう"],"size":92,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8692185007974481],"order":[0,1,2,3]},
{"id":10000232,"file":"wataame/wt-000058","name":["通りの石水盤","Basin","みずばち"],"size":92,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7113237639553429],"order":[1,0,2,3]},
{"id":10000248,"file":"wataame/wt-000062","name":["桟橋の係船柱","Mooring post","ふねつなぎ"],"size":92,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7575757575757576],"order":[0,1,2,3]},
{"id":10000252,"file":"wataame/wt-000063","name":["柳の若木","Willow","やなぎ"],"size":115,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8293460925039873],"order":[0,1,2,3]},
{"id":10000256,"file":"wataame/wt-000064","name":["赤葉のカエデ","Maple","かえで"],"size":115,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8293460925039873],"order":[0,1,2,3]},
{"id":10000260,"file":"wataame/wt-000065","name":["岩間のシダ","Fern","しだ"],"size":52,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7974481658692185],"order":[0,1,2,3]},
{"id":10000264,"file":"wataame/wt-000066","name":["黄色い野花の株","Wildflowers","のばな"],"size":52,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8373205741626795],"order":[0,1,2,3]},
{"id":10000272,"file":"wataame/wt-000068","name":["木製の掲示用小立札","Notice stand","たてふだ"],"size":92,"cost":2,"span":[1,1],"anchor":[0.5,0.7974481658692185],"order":[1,0,2,3]},
{"id":10000048,"file":"wataame/revisions/wt-000012-v2","name":["石造りの水飲み樋","Water trough","みずおけ"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7416267942583732],"order":[0,1,2,3]},
{"id":10000056,"file":"wataame/revisions/wt-000014-v2","name":["野菜の育苗トレー","Seedling tray","なえどこ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.6858054226475279],"order":[0,1,2,3]},
{"id":10000084,"file":"wataame/revisions/wt-000021-v2","name":["竹のつる植物棚","Trellis","つるだな"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7814992025518341],"order":[0,1,2,3]},
{"id":10000096,"file":"wataame/revisions/wt-000024-v2","name":["陶工のろくろ","Pottery wheel","ろくろ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.733652312599681],"order":[0,1,2,3]},
{"id":10000100,"file":"wataame/revisions/wt-000025-v2","name":["パンの木製陳列台","Bread shelf","ぱんだな"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7878787878787878],"order":[1,0,3,2]},
{"id":10000104,"file":"wataame/revisions/wt-000026-v2","name":["吊り秤の計量台","Scales","はかり"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.810207336523126],"order":[1,0,3,2]},
{"id":10000116,"file":"wataame/revisions/wt-000029-v2","name":["薪の収納台","Wood rack","まきだな"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7432216905901117],"order":[1,0,3,2]},
{"id":10000136,"file":"wataame/revisions/wt-000034-v2","name":["小さな礼拝堂の供物台","Offering table","そなえだい"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7416267942583732],"order":[0,1,2,3]},
{"id":10000140,"file":"wataame/revisions/wt-000035-v2","name":["植木の木製プランター","Planter","うえきばこ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8293460925039873],"order":[0,1,2,3]},
{"id":10000144,"file":"wataame/revisions/wt-000036-v2","name":["竹垣の低い柵","Bamboo fence","たけがき"],"size":122,"cost":3,"span":[2,1],"anchor":[0.5,0.7496012759170654],"order":[0,1,2,3]},
{"id":10000148,"file":"wataame/revisions/wt-000037-v2","name":["木製の家畜用エサ台","Feed trough","えさだい"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7256778309409888],"order":[0,1,2,3]},
{"id":10000164,"file":"wataame/revisions/wt-000041-v2","name":["果物の籠を載せた台","Fruit stand","くだものだい"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7974481658692185],"order":[0,1,2,3]},
{"id":10000108,"file":"wataame/revisions/wt-000027-v3","name":["魚を冷やす石の販売台","Fish counter","さかなだい"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7256778309409888],"order":[0,1,2,3]},
{"id":10000124,"file":"wataame/revisions/wt-000031-v3","name":["機織り用の糸巻き棚","Thread rack","いとだな"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8325358851674641],"order":[1,0,3,2]},
{"id":10000172,"file":"wataame/revisions/wt-000043-v2","name":["果実の保存甕","Fruit jar","くだものがめ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8213716108452951],"order":[0,1,2,3]},
{"id":10000188,"file":"wataame/revisions/wt-000047-v2","name":["木の長食卓","Dining table","しょくたく"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7017543859649122],"order":[1,0,3,2]},
{"id":10000192,"file":"wataame/revisions/wt-000048-v2","name":["料理用の吊り鍋台","Cooking pot","つりなべ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7974481658692185],"order":[1,0,3,2]},
{"id":10000208,"file":"wataame/revisions/wt-000052-v2","name":["小さな木桶の洗面台","Washstand","せんめんだい"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7496012759170654],"order":[0,1,2,3]},
{"id":10000220,"file":"wataame/revisions/wt-000055-v2","name":["両替所の金貨箱","Coin chest","きんかばこ"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7081339712918661],"order":[1,0,3,2]},
{"id":10000236,"file":"wataame/revisions/wt-000059-v2","name":["漁師の網干し台","Net rack","あみほしだい"],"size":122,"cost":3,"span":[2,1],"anchor":[0.49920255183413076,0.7894736842105263],"order":[0,1,2,3]},
{"id":10000240,"file":"wataame/revisions/wt-000060-v2","name":["釣り竿立て","Rod stand","さおたて"],"size":84,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.8006379585326954],"order":[1,0,3,2]},
{"id":10000276,"file":"wataame/wt-000069","name":["雪を載せた矮性トウヒ","Snow spruce","ゆきの とうひ"],"size":114,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.861244019138756],"order":[0,1,2,3]},
{"id":10000280,"file":"wataame/wt-000070","name":["層状の玄武岩群","Basalt columns","げんぶがん"],"size":95,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7814992025518341],"order":[0,1,2,3]},
{"id":10000284,"file":"wataame/wt-000071","name":["山の岩積みケルン","Mountain cairn","つみいし"],"size":76,"cost":2,"span":[1,1],"anchor":[0.5,0.7974481658692185],"order":[0,1,2,3]},
{"id":10000292,"file":"wataame/wt-000073","name":["林床のキノコ群","Woodland mushrooms","もりの きのこ"],"size":60,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.733652312599681],"order":[2,1,0,3]},
{"id":10000300,"file":"wataame/wt-000075","name":["河原の葦の群生","River reeds","かわべの あし"],"size":81,"cost":2,"span":[1,1],"anchor":[0.49920255183413076,0.7814992025518341],"order":[1,0,3,2]},
 // New original furnishings use a separate save-ID range; the existing WT registry is unchanged.
 {id:20000000,file:'codex/cx-000009',name:['祭りの花紋門','Festival arch','まつりの もん'],size:124,cost:4,anchor:[.5,.815],span:[2,1],order:[0,1,2,3]},
 {id:20000004,file:'codex/cx-000010',name:['月の石噴水','Moon fountain','つきの ふんすい'],size:102,cost:3,resource:'ore',anchorByDirection:[[.5,.81],[.5,.81],[.5,.68],[.5,.68]],span:[1,1],order:[0,1,2,3]},
 {id:20000008,file:'codex/cx-000011',name:['藤棚の読書庭','Wisteria reading arbor','ふじだなの どくしょにわ'],size:158,cost:5,anchor:[.5,.65],span:[2,2],order:[0,1,2,3]},
 {id:20000012,file:'codex/cx-000012',name:['星見の望遠鏡','Stargazing telescope','ほしみの ぼうえんきょう'],size:112,cost:3,resource:'ore',anchorByDirection:[[.51,.77],[.48,.77],[.53,.75],[.47,.76]],span:[1,1],order:[0,1,2,3]},
 {id:20000016,file:'codex/cx-000013',name:['青磁のお茶ワゴン','Jade tea cart','せいじの おちゃワゴン'],size:104,cost:3,anchorByDirection:[[.53,.75],[.47,.76],[.52,.74],[.46,.74]],span:[1,1],order:[0,1,2,3]},
 {id:20000020,file:'codex/cx-000014',name:['赤布の揺り椅子','Crimson rocking chair','あかぬのの ゆりいす'],size:90,cost:3,anchorByDirection:[[.52,.83],[.48,.83],[.51,.81],[.48,.82]],span:[1,1],order:[0,1,2,3]},
 {id:20000024,file:'codex/cx-000015',name:['花彫りの小竪琴','Floral lap harp','はなぼりの こと'],size:96,cost:2,anchorByDirection:[[.45,.85],[.52,.85],[.49,.83],[.48,.83]],span:[1,1],order:[0,1,2,3]},
 {id:20000028,file:'codex/cx-000016',name:['建築家の製図机','Architect drafting desk','けんちくかの せいずづくえ'],size:118,cost:4,anchorByDirection:[[.51,.83],[.50,.85],[.50,.81],[.52,.82]],span:[2,1],order:[0,1,2,3]},
 {id:20000032,file:'codex/cx-000017',name:['星飾りの大時計','Star grandfather clock','ほしかざりの おおどけい'],size:112,cost:4,anchorByDirection:[[.54,.89],[.46,.89],[.55,.90],[.44,.90]],span:[1,1],order:[0,1,2,3]},
 {id:20000036,file:'codex/cx-000018',name:['冒険者の世界球','Adventurer globe','ぼうけんしゃの せかいきゅう'],size:112,cost:3,resource:'ore',anchorByDirection:[[.53,.73],[.48,.75],[.52,.75],[.48,.73]],span:[1,1],order:[0,1,2,3]},
 {id:20000040,file:'codex/cx-000019',name:['青い花絵の衣装だんす','Blue floral wardrobe','あおい はなえの いしょうだんす'],size:108,cost:3,anchorByDirection:[[.53,.87],[.50,.87],[.52,.86],[.47,.86]],span:[1,1],order:[0,1,2,3]},
 {id:20000044,file:'codex/cx-000020',name:['紫檀の薬師棚','Rosewood apothecary','したんの やくしだな'],size:106,cost:4,anchorByDirection:[[.52,.90],[.49,.90],[.51,.87],[.48,.87]],span:[1,1],order:[0,1,2,3]},
 {id:20000048,file:'codex/cx-000021',name:['青金の室内灯','Blue and brass floor lantern','あおきんの しつないとう'],size:108,cost:3,resource:'ore',anchorByDirection:[[.49,.85],[.51,.85],[.50,.88],[.51,.87]],span:[1,1],order:[0,1,2,3]},
 {id:20000052,file:'codex/cx-000022',name:['花彫りの読書台','Floral reading stand','はなぼりの どくしょだい'],size:102,cost:3,anchorByDirection:[[.51,.84],[.51,.84],[.50,.83],[.50,.83]],span:[1,1],order:[0,1,2,3]},
 {id:20000056,file:'codex/cx-000029',name:['手回し印刷機','Hand printing press','てまわし いんさつき'],size:112,cost:4,anchorByDirection:[[.5,.82],[.5,.82],[.52,.81],[.48,.81]],span:[1,1],order:[0,1,2,3]},
 {id:20000060,file:'codex/cx-000030',name:['青葉の小型オルガン','Verdant chamber organ','あおばの オルガン'],size:108,cost:4,anchorByDirection:[[.53,.81],[.48,.81],[.50,.80],[.50,.80]],span:[1,1],order:[0,1,2,3]},
 {id:20000064,file:'codex/cx-000031',name:['花紋の飾り屏風','Floral stained-glass screen','はなもんの かざりびょうぶ'],size:142,cost:5,anchorByDirection:[[.50,.76],[.50,.76],[.50,.75],[.50,.75]],span:[2,1],order:[1,0,2,3]},
 {id:20000068,file:'codex/cx-000032',name:['真鍮の蓄音機','Brass phonograph','しんちゅうの ちくおんき'],size:98,cost:4,anchorByDirection:[[.51,.89],[.48,.89],[.49,.89],[.52,.89]],span:[1,1],order:[0,1,2,3]},
 {id:20000072,file:'codex/cx-000033',name:['学者の顕微鏡机','Scholar microscope desk','がくしゃの けんびきょうづくえ'],size:102,cost:4,resource:'ore',anchorByDirection:[[.50,.85],[.50,.86],[.52,.84],[.48,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000076,file:'codex/cx-000034',name:['苔むす石の日時計','Mossy stone sundial','こけむす いしの ひどけい'],size:105,cost:3,resource:'ore',anchorByDirection:[[.53,.80],[.47,.80],[.52,.77],[.47,.77]],span:[1,1],order:[0,1,2,3]},
 {id:20000080,file:'codex/cx-000035',name:['瑠璃色のアジサイ','Azure hydrangea','るりいろの アジサイ'],size:100,cost:2,anchorByDirection:[[.51,.77],[.49,.77],[.51,.73],[.49,.73]],span:[1,1],order:[0,1,2,3]},
 {id:20000084,file:'codex/cx-000036',name:['石英の苔岩','Quartz moss boulders','せきえいの こけいわ'],size:104,cost:2,resource:'ore',anchorByDirection:[[.53,.70],[.48,.70],[.53,.67],[.48,.67]],span:[1,1],order:[0,1,2,3]},
 {id:20000088,file:'codex/cx-000037',name:['金花のウチワサボテン','Golden prickly pear','きんかの ウチワサボテン'],size:94,cost:2,anchorByDirection:[[.51,.80],[.47,.80],[.50,.77],[.47,.77]],span:[1,1],order:[0,1,2,3]},
 {id:20000092,file:'codex/cx-000038',name:['銅の雨量計','Copper rain gauge','どうの うりょうけい'],size:100,cost:3,resource:'ore',anchorByDirection:[[.5,.88],[.5,.88],[.53,.88],[.48,.88]],span:[1,1],order:[0,1,2,3]},
 {id:20000096,file:'codex/cx-000039',name:['赤瓦の村鐘','Red-tiled village bell','あかがわらの むらがね'],size:109,cost:4,anchorByDirection:[[.5,.85],[.50,.85],[.52,.84],[.48,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000100,file:'codex/cx-000040',name:['木枠の庭ハンモック','Garden frame hammock','きわくの にわハンモック'],size:145,cost:5,anchorByDirection:[[.52,.80],[.48,.80],[.52,.76],[.48,.76]],span:[2,1],order:[0,1,3,2]},
 {id:20000104,file:'codex/cx-000041',name:['足踏みの糸紡ぎ車','Treadle spinning wheel','あしぶみの いとつむぎぐるま'],size:104,cost:4,anchorByDirection:[[.48,.87],[.52,.87],[.50,.85],[.50,.85]],span:[1,1],order:[0,1,2,3]},
 {id:20000108,file:'codex/cx-000042',name:['瑠璃金の給水壺','Lapis-and-gold water urn','るりきんの きゅうすいつぼ'],size:98,cost:3,resource:'ore',anchorByDirection:[[.52,.87],[.48,.87],[.5,.87],[.5,.87]],span:[1,1],order:[0,1,2,3]},
 {id:20000112,file:'codex/cx-000043',name:['湿原のガマ','Marsh cattails','しつげんの ガマ'],size:103,cost:2,anchorByDirection:[[.46,.91],[.54,.91],[.48,.86],[.47,.86]],span:[1,1],order:[0,1,2,3]},
 {id:20000116,file:'codex/cx-000044',name:['火山の玄武岩柱','Volcanic basalt pillars','かざんの げんぶがんちゅう'],size:104,cost:3,resource:'ore',anchorByDirection:[[.48,.89],[.50,.88],[.53,.85],[.48,.86]],span:[1,1],order:[0,1,2,3]},
 {id:20000120,file:'codex/cx-000045',name:['青銅色の森茸','Bronze-capped forest mushrooms','せいどういろの もりきのこ'],size:90,cost:2,anchorByDirection:[[.50,.84],[.49,.87],[.51,.84],[.51,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000124,file:'codex/cx-000046',name:['薬草の乾燥戸棚','Herb drying cabinet','やくそうの かんそうとだな'],size:104,cost:4,anchorByDirection:[[.53,.94],[.47,.94],[.53,.92],[.46,.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000128,file:'codex/cx-000047',name:['花蔓の鳥水盤','Flower-vine bird bath','はなづるの とりすいばん'],size:100,cost:3,resource:'ore',anchorByDirection:[[.52,.89],[.47,.89],[.52,.87],[.49,.87]],span:[1,1],order:[0,1,2,3]},
 {id:20000132,file:'codex/cx-000048',name:['渦紋の古石門','Spiral dolmen','うずもんの こせきもん'],size:102,cost:3,resource:'ore',anchorByDirection:[[.47,.83],[.53,.85],[.49,.86],[.54,.88]],span:[1,1],order:[0,1,2,3]},
 {id:20000136,file:'codex/cx-000049',name:['紫水晶の空晶柱','Amethyst sky crystal','むらさきずいしょうの くうしょうちゅう'],size:108,cost:3,resource:'ore',anchorByDirection:[[.49,.87],[.51,.86],[.49,.87],[.53,.89]],span:[1,1],order:[0,1,2,3]},
 {id:20000140,file:'codex/cx-000050',name:['雪冠のトウヒ','Snow-crowned spruce','せっかんの トウヒ'],size:110,cost:2,anchorByDirection:[[.38,.84],[.63,.84],[.53,.89],[.45,.89]],span:[1,1],order:[0,1,2,3]},
 {id:20000144,file:'codex/cx-000051',name:['風曲がりのネズ','Windswept juniper','かぜまがりの ネズ'],size:105,cost:2,anchorByDirection:[[.35,.91],[.67,.92],[.61,.93],[.44,.94]],span:[1,1],order:[0,1,2,3]},
 {id:20000148,file:'codex/cx-000052',name:['銅羅針の測量標','Copper compass survey stone','どうらしんの そくりょうひょう'],size:103,cost:3,resource:'ore',anchorByDirection:[[.50,.88],[.49,.87],[.51,.90],[.50,.91]],span:[1,1],order:[0,1,2,3]},
 {id:20000152,file:'codex/cx-000053',name:['雪釣りの腰掛け','Ice-fishing stool','ゆきつりの こしかけ'],size:95,cost:2,anchorByDirection:[[.52,.91],[.46,.91],[.43,.86],[.56,.86]],span:[1,1],order:[0,1,2,3]},
 {id:20000156,file:'codex/cx-000054',name:['霜結晶の氷晶岩','Frost crystal boulder','しもけっしょうの ひょうしょうがん'],size:108,cost:3,resource:'ore',anchorByDirection:[[.50,.92],[.47,.92],[.46,.92],[.51,.93]],span:[1,1],order:[0,1,2,3]},
 {id:20000160,file:'codex/cx-000055',name:['ガラス屋根の育苗箱','Glass cold-frame seedbed','ガラスやねの いくびょうばこ'],size:105,cost:3,anchorByDirection:[[.56,.93],[.45,.93],[.57,.83],[.44,.83]],span:[1,1],order:[0,1,2,3]},
 {id:20000164,file:'codex/cx-000056',name:['銅板の村掲示標','Bronze village notice plinth','どうばんの むらけいじひょう'],size:106,cost:3,resource:'ore',anchorByDirection:[[.42,.95],[.58,.95],[.59,.96],[.41,.96]],span:[1,1],order:[0,1,2,3]},
 {id:20000168,file:'codex/cx-000057',name:['竹樋の雨水壺','Bamboo rainwater jar','たけどいの あまみずつぼ'],size:102,cost:3,resource:'ore',anchorByDirection:[[.47,.94],[.53,.94],[.48,.92],[.52,.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000172,file:'codex/cx-000058',name:['灯胞の紫光茸','Lanternspore violet mushrooms','とうほうの しこうたけ'],size:105,cost:2,anchorByDirection:[[.51,.87],[.40,.87],[.47,.85],[.56,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000176,file:'codex/cx-000059',name:['蔓石の湧水祠','Ivy-stone spring shrine','つるいしの わきみずほこら'],size:110,cost:3,resource:'ore',anchorByDirection:[[.54,.83],[.47,.84],[.48,.82],[.52,.81]],span:[1,1],order:[0,1,2,3]},
 {id:20000180,file:'codex/cx-000060',name:['職人の整備道具箱','Artisan maintenance tool chest','しょくにんの せいびどうぐばこ'],size:112,cost:3,anchorByDirection:[[.54,.81],[.46,.81],[.57,.78],[.43,.78]],span:[1,1],order:[0,1,2,3]},
 {id:20000184,file:'codex/cx-000061',name:['琥珀帆の布市場台車','Amber-canopy cloth cart','こはくほの ぬのいちばだいしゃ'],size:115,cost:4,anchorByDirection:[[.44,.87],[.56,.89],[.50,.86],[.57,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000188,file:'codex/cx-000062',name:['花蜜の養蜂箱','Nectar apiary box','はなみつの ようほうばこ'],size:105,cost:4,anchorByDirection:[[.45,.94],[.52,.93],[.46,.94],[.51,.93]],span:[1,1],order:[0,1,2,3]},
 {id:20000192,file:'codex/cx-000063',name:['苔紋の道標石','Moss-spiral milestone','こけもんの みちしるべいし'],size:110,cost:3,resource:'ore',anchorByDirection:[[.48,.83],[.49,.83],[.50,.82],[.50,.83]],span:[1,1],order:[0,1,2,3]},
 {id:20000196,file:'codex/cx-000064',name:['星路の野営幕','Startrail expedition tent','ほしみちの やえいまく'],size:113,cost:4,anchorByDirection:[[.54,.84],[.45,.84],[.46,.83],[.53,.83]],span:[1,1],order:[0,1,2,3]},
 {id:20000200,file:'codex/cx-000065',name:['薬草と布の乾燥棚','Herb and linen drying stand','やくそうと ぬのの かんそうだな'],size:111,cost:3,anchorByDirection:[[.43,.89],[.57,.89],[.45,.89],[.54,.89]],span:[1,1],order:[0,1,2,3]},
 {id:20000204,file:'codex/cx-000066',name:['橙彩の陶焼き窯','Ochre pottery kiln','とうさいの すえやきがま'],size:110,cost:4,resource:'ore',anchorByDirection:[[.52,.84],[.44,.85],[.48,.85],[.52,.84]],span:[1,1],order:[0,1,2,3]},
 {id:20000208,file:'codex/cx-000067',name:['瑠璃海の珊瑚群','Azure-sea coral cluster','るりうみの さんごぐん'],size:111,cost:3,resource:'ore',anchorByDirection:[[.49,.80],[.50,.80],[.49,.80],[.50,.79]],span:[1,1],order:[0,1,2,3]},
 {id:20000212,file:'codex/cx-000068',name:['虹珠の大真珠貝','Rainbow pearl clam','にじたまの おおしんじゅがい'],size:110,cost:3,resource:'ore',anchorByDirection:[[.48,.81],[.48,.81],[.44,.80],[.50,.81]],span:[1,1],order:[0,1,2,3]},
 {id:20000216,file:'codex/cx-000069',name:["星脈の石水門","Starvein stone sluice","せいみゃくの いしすいもん"],size:112,cost:4,resource:'ore',anchorByDirection:[[0.51,0.9],[0.49,0.9],[0.5,0.91],[0.5,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000220,file:'codex/cx-000070',name:["星文字の古碑","Ancient star-script stele","ほしもじの こひ"],size:111,cost:3,resource:'ore',anchorByDirection:[[0.5,0.96],[0.5,0.95],[0.5,0.94],[0.49,0.94]],span:[1,1],order:[0,1,2,3]},
 {id:20000224,file:'codex/cx-000071',name:["おもてなしの星灯ベンチ","Starlit welcome bench","おもてなしの せいとうベンチ"],size:114,cost:3,anchorByDirection:[[0.5,0.92],[0.49,0.93],[0.51,0.94],[0.5,0.95]],span:[1,1],order:[0,1,2,3]},
 {id:20000228,file:'codex/cx-000072',name:["銅器の調合研究机","Copper reagent research desk","どうきの ちょうごうけんきゅうづくえ"],size:114,cost:4,anchorByDirection:[[0.47,0.92],[0.53,0.92],[0.49,0.94],[0.52,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000232,file:'codex/cx-000073',name:["帳簿の供給受付台","Civic supply ledger desk","ちょうぼの きょうきゅううけつけだい"],size:112,cost:3,anchorByDirection:[[0.49,0.95],[0.54,0.96],[0.52,0.89],[0.48,0.91]],span:[1,1],order:[0,1,2,3]},
 {id:20000236,file:'codex/cx-000074',name:["星音の機械式オルゴール","Star-song mechanical music box","ほしおとの きかいしき オルゴール"],size:111,cost:3,anchorByDirection:[[0.51,0.96],[0.5,0.96],[0.5,0.96],[0.49,0.96]],span:[1,1],order:[0,1,2,3]},
 {id:20000240,file:'codex/cx-000075',name:["紺ベルベットの読書椅子","Indigo velvet reading chair","こんベルベットの どくしょいす"],size:104,cost:3,anchorByDirection:[[0.5,0.88],[0.5,0.88],[0.5,0.88],[0.5,0.88]],span:[1,1],order:[0,1,2,3]},
 {id:20000244,file:'codex/cx-000076',name:["花星紋の模様織機","Flower-star pattern loom","はなほしもんの もようおりき"],size:112,cost:4,anchorByDirection:[[0.48,0.93],[0.52,0.93],[0.52,0.92],[0.48,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000248,file:'codex/cx-000077',name:["晶石の博物展示戸棚","Mineral specimen showcase","しょうせきの はくぶつてんじとだな"],size:110,cost:3,anchorByDirection:[[0.51,0.94],[0.49,0.94],[0.51,0.94],[0.5,0.94]],span:[1,1],order:[0,1,2,3]},
 {id:20000252,file:'codex/cx-000078',name:["薬草の標本圧搾棚","Herb specimen press cabinet","やくそうの ひょうほんあっさくたな"],size:110,cost:3,anchorByDirection:[[0.51,0.94],[0.49,0.95],[0.52,0.92],[0.48,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000256,file:'codex/cx-000079',name:["鈴花の薬草群落","Bellflower herb bank","すずばなの やくそうぐんらく"],size:109,cost:2,anchorByDirection:[[0.5,0.85],[0.48,0.84],[0.5,0.83],[0.49,0.82]],span:[1,1],order:[0,1,2,3]},
 {id:20000260,file:'codex/cx-000080',name:["紅葉の実なり低木","Autumn berry thicket","もみじの みなりていぼく"],size:108,cost:2,anchorByDirection:[[0.51,0.82],[0.49,0.82],[0.49,0.82],[0.52,0.82]],span:[1,1],order:[0,1,2,3]},
 {id:20000264,file:'codex/cx-000082',name:["林檎と木苺の果実圧搾台","Apple and berry press","りんごと きいちごの かじつあっさくだい"],size:113,cost:4,anchorByDirection:[[0.52,0.94],[0.45,0.94],[0.5,0.95],[0.51,0.95]],span:[1,1],order:[0,1,2,3]},
 {id:20000268,file:'codex/cx-000083',name:["硝子細工の炉と作業台","Glassblower kiln and bench","がらすざいくの ろと さぎょうだい"],size:115,cost:4,anchorByDirection:[[0.49,0.92],[0.51,0.93],[0.5,0.93],[0.49,0.93]],span:[1,1],order:[0,1,2,3]},
 {id:20000272,file:'codex/cx-000084',name:["バター攪拌と乳加工台","Butter churn and cream bench","バターかくはんと にゅうかこうだい"],size:112,cost:4,anchorByDirection:[[0.5,0.94],[0.5,0.95],[0.49,0.93],[0.5,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000276,file:'codex/cx-000085',name:["花月の街角手回しオルガン","Moonflower street organ","かげつの まちかど てまわしオルガン"],size:117,cost:4,anchorByDirection:[[0.54,0.96],[0.5,0.96],[0.51,0.94],[0.47,0.94]],span:[1,1],order:[0,1,2,3]},
 {id:20000280,file:'codex/cx-000086',name:["共同備蓄の仕分け棚","Community sorting station","きょうどうびちくの しわけだな"],size:117,cost:4,anchorByDirection:[[0.5,0.95],[0.52,0.96],[0.5,0.95],[0.51,0.95]],span:[1,1],order:[0,1,2,3]},
 {id:20000284,file:'codex/cx-000087',name:["旅人の卓上遊戯台","Travelers board-game table","たびびとの たくじょうゆうぎだい"],size:118,cost:4,anchorByDirection:[[0.49,0.85],[0.51,0.85],[0.49,0.87],[0.5,0.86]],span:[1,1],order:[0,1,2,3]},
 {id:20000288,file:'codex/cx-000088',name:["靴職人の修繕台","Cobblers repair bench","くつしょくにんの しゅうぜんだい"],size:112,cost:4,anchorByDirection:[[0.54,0.93],[0.46,0.93],[0.52,0.92],[0.48,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000292,file:'codex/cx-000089',name:["青磁の茶器ワゴン","Celadon tea trolley","せいじの ちゃきワゴン"],size:112,cost:4,anchorByDirection:[[0.48,0.97],[0.52,0.97],[0.51,0.95],[0.51,0.95]],span:[1,1],order:[0,1,2,3]},
 {id:20000296,file:'codex/cx-000090',name:["銅の雨量観測器","Copper rain gauge","どうの うりょうかんそくき"],size:112,cost:4,anchorByDirection:[[0.5,0.94],[0.49,0.94],[0.54,0.92],[0.45,0.92]],span:[1,1],order:[0,1,2,3]},
 {id:20000300,file:'codex/cx-000091',name:["街角の伝言掲示台","Neighborhood notice kiosk","まちかどの でんごんけいじだい"],size:112,cost:4,anchorByDirection:[[0.52,0.94],[0.48,0.94],[0.48,0.94],[0.52,0.94]],span:[1,1],order:[0,1,2,3]},
 {id:20000304,file:'codex/cx-000092',name:["旅灯の整備掛け","Travel lantern rack","たびあかりの せいびがけ"],size:112,cost:4,anchorByDirection:[[0.52,0.93],[0.43,0.93],[0.52,0.89],[0.5,0.89]],span:[1,1],order:[0,1,2,3]},
 {id:20000308,file:'codex/cx-000093',name:["手回しの紙製造圧搾台","Hand-cranked paper press","てまわしの かみせいぞうあっさくだい"],size:112,cost:4,anchorByDirection:[[0.48,0.93],[0.52,0.93],[0.5,0.94],[0.48,0.94]],span:[1,1],order:[0,1,2,3]}
];
const byId=new Map(props.map(p=>[p.id,p]));
export const propFor=(n:number)=>byId.get(n-n%4);
// Keep all 0–31 legacy frame IDs and every furniture ID. The previously
// unavailable south/east stair facings use a narrow reserved range.
const STAIR_TURN_BASE=1000;
const reverseStair=(piece:number)=>Number.isInteger(piece)&&piece>=STAIR_TURN_BASE&&piece<STAIR_TURN_BASE+8;
// Extended structural IDs never overlap legacy 0–31, 1000–1007 or
// furniture IDs. Each added material reserves ten IDs: four normal, four
// mirrored, and two additional stair facings, with no save migration.
const EXTENDED_PIECE_BASE=1100;
const extendedPiece=(piece:number)=>Number.isInteger(piece)&&piece>=EXTENDED_PIECE_BASE&&piece<EXTENDED_PIECE_BASE+(BUILD_MATERIALS.length-4)*10;
const extendedSlot=(piece:number)=>(piece-EXTENDED_PIECE_BASE)%10;
export function structurePiece(material:number,shape:number,flip=false){
 return !validMaterial(material)||!Number.isInteger(shape)||shape<0||shape>3?-1:material<4?material*4+shape+(flip?16:0):EXTENDED_PIECE_BASE+(material-4)*10+shape+(flip?4:0);
}
export type StairDirection=-5|-1|5|1;
export function stairPiece(material:number,direction:StairDirection){
 if(!validMaterial(material)||!EDGE_DIRECTIONS.includes(direction))return -1;
 if(direction===-5||direction===-1)return structurePiece(material,3,direction===-1);
 return material<4?STAIR_TURN_BASE+material*2+(direction===1?1:0):EXTENDED_PIECE_BASE+(material-4)*10+8+(direction===1?1:0);
}
export function stairDirection(piece:number):StairDirection{
 if(extendedPiece(piece)){const slot=extendedSlot(piece);return slot===9?1:slot===8?5:slot===7?-1:-5;}
 return reverseStair(piece)?(piece%2?1:5):piece>=16?-1:-5;
}
export const pieceFlipped=(piece:number)=>extendedPiece(piece)?extendedSlot(piece)>=4&&extendedSlot(piece)<8:piece>=16&&piece<32;
export const materialOf=(piece:number)=>extendedPiece(piece)?4+Math.floor((piece-EXTENDED_PIECE_BASE)/10):reverseStair(piece)?Math.floor((piece-STAIR_TURN_BASE)/2):Math.floor((piece%16)/4);
export const shapeOf=(piece:number)=>extendedPiece(piece)?Math.min(3,extendedSlot(piece)>=8?3:extendedSlot(piece)%4):reverseStair(piece)?3:piece>=32?4:piece%4;
export const frameOf=(piece:number)=>extendedPiece(piece)?materialOf(piece)*4+shapeOf(piece):reverseStair(piece)?Math.floor((piece-STAIR_TURN_BASE)/2)*4+3:piece%16;
export const costOf=(piece:number)=>propFor(piece)?.cost??[1,1,2,2][shapeOf(piece)]+Number([2,5,7].includes(materialOf(piece)));
export const resourceOf=(piece:number)=>shapeOf(piece)===4?(propFor(piece)?.resource??supplies[0]):supplies[materialOf(piece)];
const validPiece=(n:number)=>Number.isInteger(n)&&n>=0&&(n<32||reverseStair(n)||extendedPiece(n)||!!propFor(n));
export function supports(stack:number[],piece:number){
  if(!validPiece(piece)||stack.length>=LIMIT)return false;
  const top=stack.at(-1);
  if(top===undefined)return true;
  if(shapeOf(top)>=3)return false;
  if(shapeOf(piece)===4)return shapeOf(top)!==1;
  if(shapeOf(top)===1)return pieceFlipped(top)===pieceFlipped(piece) && shapeOf(piece)===1;
  return shapeOf(top)!==0||shapeOf(piece)===1;
}
export function spanOf(n:number){
 const [w,h]=propFor(n)?.span??[1,1];
 return n%2?[h,w]:[w,h];
}
export function footprint(cell:number,n:number,side:YardSide=5){
 const {x,y}=cellXY(cell),[w,h]=spanOf(n);
 if(!validCell(cell,side)||x+w>side||y+h>side)return [];
 return Array.from({length:w*h},(_,i)=>cellAt(x+i%w,y+Math.floor(i/w),side));
}
export function owner(plot:Garden['plot'],cell:number){
 return plot?.findIndex((s,i)=>s.length>0&&!!propFor(s[s.length-1])&&footprint(i,s[s.length-1],yardSide(plot)).includes(cell))??-1;
}
const height=(stack:number[])=>stack.reduce((sum,n)=>sum+[5,42,21,21][shapeOf(n)],0);
export function terrainLevel(terrain:Garden['terrain'],cell:number){
 return terrain?.[cell]??0;
}
export function waterDepth(water:Garden['water'],cell:number){return water?.[cell]??0;}
// Only supported decks sit above water. A shallow floor is a low boardwalk;
// a high platform provides a bearing foundation in depths 1–3.
function waterFoundation(depth:number,piece:number|undefined){
 return !depth||(piece!==undefined&&(shapeOf(piece)===2||depth===1&&shapeOf(piece)===0));
}
export function fits(plot:Garden['plot'],cell:number,n:number,terrain?:Garden['terrain'],water?:Garden['water'],walls?:EdgeWalls){
 if(!validPiece(n))return false;
 const cells=footprint(cell,n,yardSide(plot));
 const supported=cells.length>0&&cells.every(i=>{
   const stack=plot?.[i]??[];
   return owner(plot,i)<0&&supports(stack,n)&&waterFoundation(waterDepth(water,i),stack[0]??n)&&height(stack)===height(plot?.[cell]??[])&&terrainLevel(terrain,i)===terrainLevel(terrain,cell);
 });
 if(!supported||!walls||!Object.keys(walls).length)return supported;
 const next=plot?.map(s=>s.slice())??Array.from({length:25},():number[]=>[]);
 next[cell].push(n);
 return validWalls(walls,{plot:next,terrain,water});
}
function occupiedCorrectly(plot:number[][]){
 const used=new Set<number>();
 return plot.every((stack,i)=>{
   const n=stack.at(-1);
   if(n===undefined||!propFor(n))return true;
   const cells=footprint(i,n,yardSide(plot)),base=height(stack.slice(0,-1));
   for(const c of cells){
     if(used.has(c)||(c!==i&&(!supports(plot[c],n)||height(plot[c])!==base)))return false;
     used.add(c);
   }
   return cells.length>0;
 });
}
export function validPlot(plot:unknown){
  return plot===undefined || (Array.isArray(plot)&&YARD_SIDES.some(side=>plot.length===side**2)&&Array.from(plot).every(stack=>
    Array.isArray(stack)&&stack.length<=LIMIT&&stack.every((piece,i)=>supports(stack.slice(0,i),piece))))&&occupiedCorrectly(plot);
}
// Ground remains an independent, optional layer. Legacy yards without it are flat.
export function validTerrain(value:unknown,plot?:Garden['plot']):value is Garden['terrain']{
 if(value===undefined)return true;
 if(!Array.isArray(value)||value.length!==yardSide(plot)**2||
  Array.from(value).some(n=>!Number.isInteger(n)||n<0||n>TERRAIN_MAX))return false;
 return !plot||plot.every((stack,i)=>{
  const n=stack.at(-1);
  return n===undefined||!propFor(n)||footprint(i,n,yardSide(plot)).every(c=>value[c]===value[i]);
 });
}
export function validWater(value:unknown,plot?:Garden['plot']):value is Garden['water']{
 if(value===undefined)return true;
 if(!Array.isArray(value)||value.length!==yardSide(plot)**2||
  Array.from(value).some(n=>!Number.isInteger(n)||n<0||n>WATER_MAX))return false;
 return !plot||plot.every((stack,i)=>{
  if(stack.length&&!waterFoundation(value[i],stack[0]))return false;
  const top=stack.at(-1);
  return top===undefined||!propFor(top)||footprint(i,top,yardSide(plot)).every(c=>!value[c]||waterFoundation(value[c],plot[c][0]));
 });
}
export function terrainBrush(cell:number,radius:TerrainRadius,side:YardSide=5){
 if(!validCell(cell,side)||![0,1,2].includes(radius))return [];
 const {x,y}=cellXY(cell);
 return Array.from({length:side**2},(_,i)=>i).filter(i=>{
  const c=cellXY(i);return Math.abs(c.x-x)<=radius&&Math.abs(c.y-y)<=radius;
 });
}
export function terrainPreview(home:Garden,cell:number,radius:TerrainRadius,mode:TerrainMode){
 if(!validTerrain(home.terrain,home.plot)||!['raise','lower','level'].includes(mode))return null;
 const side=yardSide(home.plot),cells=terrainBrush(cell,radius,side);
 if(!cells.length)return null;
 const next=home.terrain?.slice()??Array<number>(side**2).fill(0);
 const level=next[cell];
 // Never move placed structures or multi-cell furniture: the brush skips occupied ground.
 const changed:number[]=[];
 for(const i of cells){
  if(home.plot?.[i]?.length||owner(home.plot,i)>=0||touchesWall(home.walls,i,side))continue;
  const height=mode==='level'?level:Math.max(0,Math.min(TERRAIN_MAX,next[i]+(mode==='raise'?1:-1)));
  if(height!==next[i]){next[i]=height;changed.push(i)}
 }
 return {next,changed,cells};
}
export function editTerrain(home:Garden,cell:number,radius:TerrainRadius,mode:TerrainMode){
 const result=terrainPreview(home,cell,radius,mode);
 if(!result?.changed.length)return false;
 home.terrain=result.next;
 return true;
}

export function waterPreview(home:Garden,cell:number,radius:TerrainRadius,mode:WaterMode){
 if(!validWater(home.water,home.plot)||!['fill','drain','dry'].includes(mode))return null;
 const side=yardSide(home.plot),cells=terrainBrush(cell,radius,side);
 if(!cells.length)return null;
 const next=home.water?.slice()??Array<number>(side**2).fill(0);
 const changed:number[]=[];
 for(const i of cells){
  // Keep the supporting ground for structures and every square of large props.
  if(home.plot?.[i]?.length||owner(home.plot,i)>=0||touchesWall(home.walls,i,side))continue;
  const depth=mode==='dry'?0:Math.max(0,Math.min(WATER_MAX,next[i]+(mode==='fill'?1:-1)));
  if(depth!==next[i]){next[i]=depth;changed.push(i);}
 }
 return {next,changed,cells};
}
export function editWater(home:Garden,cell:number,radius:TerrainRadius,mode:WaterMode){
 const result=waterPreview(home,cell,radius,mode);
 if(!result?.changed.length)return false;
 home.water=result.next;
 return true;
}
export function canStand(plot:Garden['plot'],cell:number,water?:Garden['water']){
 if(!validCell(cell,yardSide(plot))||owner(plot,cell)>=0)return false;
 const stack=plot?.[cell]??[];
 return !stack.some(n=>shapeOf(n)===1||shapeOf(n)===4)&&waterFoundation(waterDepth(water,cell),stack[0]);
}
/** Connected water never gets a shore border, even across different depth colours.
 * Height transitions, dry land and boundaries expose a distinct bank on that edge. */
export function waterBank(terrain:Garden['terrain'],water:Garden['water'],cell:number,direction:number,side:YardSide=5){
 const next=yardNeighbor(cell,direction,side);
 return next<0||!waterDepth(water,next)||terrainLevel(terrain,cell)!==terrainLevel(terrain,next);
}
// IDs 0..59 stay precisely aligned to the legacy 5×5 yard, including
// boundary walls now shared with annex cells. Novel edges append to the table.
type EdgePosition={x:number;y:number;horizontal:boolean};
const edgePositions:EdgePosition[]=[];
for(const side of YARD_SIDES){
 for(let axis=0;axis<2;axis++)for(let i=0;i<side*(side+1);i++){
  const horizontal=axis===0;
  const x=horizontal?i%side:Math.floor(i/side),y=horizontal?Math.floor(i/side):i%side;
  if(!edgePositions.some(p=>p.x===x&&p.y===y&&p.horizontal===horizontal))edgePositions.push({x,y,horizontal});
 }
}
const edgeKey=(x:number,y:number,horizontal:boolean)=>(y*(MAX_YARD_SIDE+1)+x)*2+Number(horizontal);
const edgeIds=new Map(edgePositions.map(({x,y,horizontal},id)=>[edgeKey(x,y,horizontal),id]));
const vertex=(x:number,y:number)=>x<6&&y<6?y*6+x:x<8&&y<8?36+(y*8+x):x<10&&y<10?100+(y*10+x):200+y*(MAX_YARD_SIDE+1)+x;
export function edgeId(cell:number,direction:EdgeDirection,side:YardSide=5){
 if(!validCell(cell,side)||!EDGE_DIRECTIONS.includes(direction))return -1;
 const c=cellXY(cell),horizontal=Math.abs(direction)===5;
 const x=c.x+(direction===1?1:0),y=c.y+(direction===5?1:0);
 return edgeIds.get(edgeKey(x,y,horizontal))??-1;
}
export function edgeGeometry(id:number,side:YardSide=5){
 if(!Number.isInteger(id)||id<0||id>=yardEdgeCount(side))return null;
 const {x,y,horizontal}=edgePositions[id];
 const a=horizontal?cellAt(x,y-1,side):cellAt(x-1,y,side),b=cellAt(x,y,side);
 const vertices=horizontal?[vertex(x,y),vertex(x+1,y)]:[vertex(x,y),vertex(x,y+1)];
 return {x,y,horizontal,back:a<0?null:a,front:b<0?null:b,vertices};
}
export function wallAt(walls:Garden['walls'],cell:number,direction:EdgeDirection,side:YardSide=5){return walls?.[edgeId(cell,direction,side)];}
function touchesWall(walls:Garden['walls'],cell:number,side:YardSide){return EDGE_DIRECTIONS.some(d=>!!wallAt(walls,cell,d,side));}
type YardSupport=Pick<Garden,'plot'|'terrain'|'water'|'walls'>;
function supportSurface(home:YardSupport,cell:number){
 const stack=home.plot?.[cell]??[];
 if(stack.some(n=>shapeOf(n)===1||shapeOf(n)===3)||!waterFoundation(waterDepth(home.water,cell),stack[0]))return null;
 return terrainLevel(home.terrain,cell)*TERRAIN_STEP+stack.reduce((h,n)=>h+(shapeOf(n)===0?5:shapeOf(n)===2?21:0),0);
}
export function edgeSupport(home:YardSupport,id:number){
 const side=yardSide(home.plot),g=edgeGeometry(id,side);
 if(!g)return null;
 const cells=[g.back,g.front].filter((c):c is number=>c!==null);
 if(cells.length===2){
  const a=owner(home.plot,cells[0]),b=owner(home.plot,cells[1]);
  if(a>=0&&a===b)return null; // A wall must not slice a multi-cell prop.
 }
 const heights=cells.map(c=>supportSurface(home,c));
 if(heights.some(h=>h===null))return null;
 const levels=heights as number[];
 // On the original outside east/south boundary, a retaining wall keeps
 // its higher support when the lower land beside it is purchased.
 const oldBoundary=(side>5&&id<60&&((g.horizontal&&g.y===5)||(!g.horizontal&&g.x===5)))||
   (side>7&&id<112&&((g.horizontal&&g.y===7)||(!g.horizontal&&g.x===7)));
 const retaining=oldBoundary&&!!home.walls?.[id]&&levels[0]>=levels[1];
 return retaining||Math.max(...levels)-Math.min(...levels)<=5?Math.max(...levels):null;
}
export function validWalls(value:unknown,home:YardSupport):value is Garden['walls']{
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>yardEdgeCount(yardSide(home.plot)))return false;
 return Object.entries(value).every(([key,wall])=>{
  const id=Number(key);
  if(String(id)!==key||!edgeGeometry(id,yardSide(home.plot))||!wall||typeof wall!=='object'||Array.isArray(wall)||
    !validMaterial(wall.material)||!['wall','door','window'].includes(wall.kind))return false;
  if(wall.kind==='door'?typeof wall.open!=='boolean':'open' in wall)return false;
  if(Object.keys(wall).some(k=>!['material','kind','open'].includes(k)))return false;
  return edgeSupport({...home,walls:value as EdgeWalls},id)!==null;
 });
}
// Independent wall-face layer, keyed by the permanent canonical edge IDs.
// No standing cells, furniture footprints or collision rules are altered.
type WallDecorHome=YardSupport&Pick<Garden,'wallDecor'>;
export function wallFaceFor(home:YardSupport,cell:number,direction:EdgeDirection):WallFace|null{
 const side=yardSide(home.plot),g=edgeGeometry(edgeId(cell,direction,side),side);
 return g?.front===cell?'front':g?.back===cell?'back':null;
}
export function validWallDecor(value:unknown,home:YardSupport):value is Garden['wallDecor']{
 if(value===undefined)return true;
 const side=yardSide(home.plot);
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.keys(value).length||Object.keys(value).length>yardEdgeCount(side))return false;
 return Object.entries(value).every(([key,faces])=>{
  const id=Number(key),g=edgeGeometry(id,side);
  return String(id)===key&&g&&home.walls?.[id]?.kind==='wall'&&faces&&typeof faces==='object'&&!Array.isArray(faces)&&
   Object.keys(faces).length>0&&Object.entries(faces).every(([face,art])=>(face==='front'||face==='back')&&g[face]!==null&&wallDecorId(art));
 });
}
export function editWallDecor(home:WallDecorHome,goods:Goods,cell:number,direction:EdgeDirection,art:WallDecorId|null){
 const id=edgeId(cell,direction,yardSide(home.plot)),face=wallFaceFor(home,cell,direction);
 if(id<0||!face||home.walls?.[id]?.kind!=='wall'||!validWalls(home.walls,home)||!validWallDecor(home.wallDecor,home)||
  (art!==null&&!wallDecorId(art)))return false;
 const old=home.wallDecor?.[id]?.[face],layer:WallDecorLayer={...home.wallDecor},faces={...layer[id]};
 // Explicit reclamation before replacement prevents accidental loss or refund abuse.
 if(art===null){
  if(!old)return false;
  const {resource,cost}=WALL_DECOR[old];
  if(!Number.isSafeInteger(goods[resource])||goods[resource]<0||!Number.isSafeInteger(goods[resource]+cost))return false;
  goods[resource]+=cost;delete faces[face];
 }else{
  if(old)return false;
  const {resource,cost}=WALL_DECOR[art];
  if(!Number.isSafeInteger(goods[resource])||goods[resource]<cost)return false;
  goods[resource]-=cost;faces[face]=art;
 }
 if(Object.keys(faces).length)layer[id]=faces;else delete layer[id];
 if(Object.keys(layer).length)home.wallDecor=layer;else delete home.wallDecor;
 return true;
}
export function editEdgeWall(home:Garden,goods:Goods,cell:number,direction:EdgeDirection,operation:EdgeOperation,material?:number){
 const id=edgeId(cell,direction,yardSide(home.plot));
 if(id<0||!validWalls(home.walls,home)||!validWallDecor(home.wallDecor,home)||!['place','door','window','plain','toggle','remove'].includes(operation))return false;
 const edges={...home.walls};
 const current=edges[id];
 if(home.wallDecor?.[id]&&['remove','door','window'].includes(operation))return false;
 if(operation==='place'){
  if(current||typeof material!=='number'||!validMaterial(material)||edgeSupport(home,id)===null)return false;
  const piece=structurePiece(material,1),resource=resourceOf(piece),cost=costOf(piece);
  if(goods[resource]<cost)return false;
  goods[resource]-=cost;edges[id]={material,kind:'wall'};
 }else{
  if(!current)return false;
  if(operation==='door'||operation==='window'){
   const good=operation==='door'?'timber':'ore';
   if(current.kind!=='wall'||goods[good]<1)return false;
   goods[good]--;
   edges[id]=operation==='door'?{material:current.material,kind:'door',open:false}:{material:current.material,kind:'window'};
  }else if(operation==='toggle'){
   if(current.kind!=='door')return false;
   edges[id]={...current,open:!current.open};
  }else{
   if(operation==='plain'&&current.kind==='wall')return false;
   if(current.kind!=='wall')goods[current.kind==='door'?'timber':'ore']++;
   if(operation==='plain')edges[id]={material:current.material,kind:'wall'};
   else {
    const piece=structurePiece(current.material,1);
    goods[resourceOf(piece)]+=costOf(piece);delete edges[id];
   }
  }
 }
 home.walls=edges;pruneRoomSettings(home);return true;
}
// Rectangle perimeter: leave existing walls, doors, windows, and their
// materials/open state intact. Every missing edge is validated and charged
// atomically. Only prune room settings after the whole enclosure is complete.
export function wallPerimeterPreview(home:Garden,goods:Goods,from:number,to:number,material:number){
 const side=yardSide(home.plot);
 if(!validCell(from,side)||!validCell(to,side)||!validMaterial(material)||!validPlot(home.plot)||
    !validTerrain(home.terrain,home.plot)||!validWater(home.water,home.plot)||!validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home))return null;
 const a=cellXY(from),b=cellXY(to),left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
 const edges:number[]=[];
 for(let x=left;x<=right;x++){edges.push(edgeId(cellAt(x,top,side),-5,side),edgeId(cellAt(x,bottom,side),5,side));}
 for(let y=top;y<=bottom;y++){edges.push(edgeId(cellAt(left,y,side),-1,side),edgeId(cellAt(right,y,side),1,side));}
 const existing=edges.filter(id=>!!home.walls?.[id]),added=edges.filter(id=>!home.walls?.[id]),blocked=added.filter(id=>edgeSupport(home,id)===null);
 const piece=structurePiece(material,1),resource=resourceOf(piece),cost=costOf(piece)*added.length;
 const walls={...home.walls};
 for(const id of added)walls[id]={kind:'wall',material};
 const next={...home,walls};
 const issue=blocked.length?'blocked':!added.length?'complete':!Number.isSafeInteger(goods[resource])||goods[resource]<cost?'materials':!validWalls(walls,next)?'invalid':undefined;
 return {edges,existing,added,blocked,width:right-left+1,height:bottom-top+1,resource,cost,walls,issue};
}
export function buildWallPerimeter(home:Garden,goods:Goods,from:number,to:number,material:number){
 const plan=wallPerimeterPreview(home,goods,from,to,material);
 if(!plan||plan.issue)return false;
 home.walls=plan.walls;goods[plan.resource]-=plan.cost;pruneRoomSettings(home);return true;
}

export function canEditEdgeWall(home:Garden,goods:Goods,cell:number,direction:EdgeDirection,operation:EdgeOperation,material?:number){
 return editEdgeWall({...home},{...goods},cell,direction,operation,material);
}
export type YardRoom={cells:number[];boundary:number[];material:number;roofHeight:number|null};
export function yardRooms(home:Pick<Garden,'plot'|'terrain'|'water'|'walls'>):YardRoom[]{
 if(!home.walls||!Object.keys(home.walls).length)return [];
 const side=yardSide(home.plot),visited=new Set<number>(),rooms:YardRoom[]=[];
 for(let start=0;start<side**2;start++){
  if(visited.has(start))continue;
  const queue=[start],boundary=new Set<number>();
  let outside=false;visited.add(start);
  for(let k=0;k<queue.length;k++){
   const cell=queue[k];
   for(const direction of EDGE_DIRECTIONS){
    const id=edgeId(cell,direction,side),edge=home.walls[id];
    if(edge){boundary.add(id);continue;} // Open doors still define rooms.
    const next=yardNeighbor(cell,direction,side);
    if(next<0){outside=true;continue;}
    if(!visited.has(next)){visited.add(next);queue.push(next);}
   }
  }
  if(outside||!boundary.size)continue;
  const ids=[...boundary].sort((a,b)=>a-b),surfaces=[...queue.map(c=>supportSurface(home,c)),...ids.map(id=>edgeSupport(home,id))];
  const validHeights=surfaces.filter((h):h is number=>h!==null);
  const roofHeight=validHeights.length===surfaces.length&&Math.max(...validHeights)-Math.min(...validHeights)<=5?Math.max(...validHeights)+42:null;
  const counts=BUILD_MATERIALS.map(()=>0);ids.forEach(id=>counts[home.walls![id].material]++);
  const material=counts.indexOf(Math.max(...counts));
  rooms.push({cells:queue.sort((a,b)=>a-b),boundary:ids,material,roofHeight});
 }
 return rooms;
}
// Names and finishes attach to a complete, exact room footprint. Splitting or
// merging an enclosure does not transfer a name to a different room.
export const roomKey=(room:YardRoom)=>room.cells.join('-');
function validRoomSetting(value:unknown):value is RoomSetting{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const s=value as RoomSetting;
 return typeof s.name==='string'&&s.name===s.name.trim()&&s.name.length<=24&&!/[\u0000-\u001f\u007f]/.test(s.name)&&
  ROOM_USES.includes(s.purpose)&&(s.roof==='auto'||validMaterial(s.roof))&&Object.keys(value).every(k=>['name','purpose','roof'].includes(k));
}
type RoomHome=Pick<Garden,'plot'|'terrain'|'water'|'walls'>;
export function validRoomSettings(value:unknown,home:RoomHome):value is Garden['roomSettings']{
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>yardSide(home.plot)**2)return false;
 const rooms=new Set(yardRooms(home).map(roomKey));
 return Object.entries(value).every(([key,setting])=>rooms.has(key)&&validRoomSetting(setting));
}
function pruneRoomSettings(home:Garden){
 if(!home.roomSettings)return;
 const rooms=new Set(yardRooms(home).map(roomKey));
 const next=Object.fromEntries(Object.entries(home.roomSettings).filter(([key])=>rooms.has(key)));
 if(Object.keys(next).length)home.roomSettings=next;else delete home.roomSettings;
}
export function editRoomSetting(home:Garden,room:string,name:string,purpose:RoomUse,roof:RoomRoof){
 if(typeof room!=='string'||typeof name!=='string'||!yardRooms(home).some(r=>roomKey(r)===room)||!validRoomSettings(home.roomSettings,home))return false;
 const setting={name:name.trim(),purpose,roof};
 if(!validRoomSetting(setting))return false;
 const old=home.roomSettings?.[room]??DEFAULT_ROOM;
 if(old.name===setting.name&&old.purpose===setting.purpose&&old.roof===setting.roof)return false;
 const next={...home.roomSettings};
 if(!setting.name&&setting.purpose===DEFAULT_ROOM.purpose&&setting.roof===DEFAULT_ROOM.roof)delete next[room];
 else next[room]=setting;
 if(Object.keys(next).length)home.roomSettings=next;else delete home.roomSettings;
 return true;
}
export function wallPosts(home:Garden,id:number){
 const side=yardSide(home.plot),g=edgeGeometry(id,side),wall=home.walls?.[id];
 if(!g||!wall)return [true,true] as const;
 const base=edgeSupport(home,id);
 return g.vertices.map(vertex=>{
  const connections=Object.keys(home.walls!).map(Number).filter(other=>{
   const n=edgeGeometry(other,side)!;
   return other!==id&&n.vertices.includes(vertex)&&edgeSupport(home,other)===base;
  });
  if(!connections.length)return true;
  if(connections.length===1&&edgeGeometry(connections[0],side)!.horizontal===g.horizontal&&home.walls![connections[0]].material===wall.material)return false;
  return id===Math.min(id,...connections); // Stable single post at a corner/T-joint.
 });
}
export function editPlot(home:Garden,goods:Goods,cell:number,piece:number|null){
  if(!validCell(cell,yardSide(home.plot)))return false;
  const plot=home.plot?.map(stack=>stack.slice())??Array.from({length:25},():number[]=>[]);
  const anchor=owner(plot,cell);
  const stack=plot[piece===null&&anchor>=0?anchor:cell];
  if(piece===null){
    const top=stack.pop();
    if(top===undefined||!validWalls(home.walls,{...home,plot}))return false;
    goods[resourceOf(top)]+=costOf(top);
    if(anchor>=0&&propFor(top)){removeFurnitureOffset(home,anchor);removeFurnitureDye(home,anchor);}
  }else{
    if(!fits(plot,cell,piece,home.terrain,home.water,home.walls)||goods[resourceOf(piece)]<costOf(piece))return false;
    goods[resourceOf(piece)]-=costOf(piece);
    stack.push(piece);
  }
  home.plot=plot;
  return true;
}

// Session-only room stencil. Copy structural geometry from an existing
// rectangular, level, roofed room. Furniture, property, terrain and contents
// are never copied. Every new part (including doors/windows) is paid for.
type BlueprintWall={x:number;y:number;horizontal:boolean;wall:EdgeWall};
export function roomBlueprint(home:Garden,source:string){
 const side=yardSide(home.plot),room=yardRooms(home).find(r=>roomKey(r)===source);
 if(!room||room.roofHeight===null||!validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home))return null;
 const coords=room.cells.map(cellXY),left=Math.min(...coords.map(c=>c.x)),top=Math.min(...coords.map(c=>c.y));
 const width=Math.max(...coords.map(c=>c.x))-left+1,height=Math.max(...coords.map(c=>c.y))-top+1;
 if(width*height!==room.cells.length)return null;
 const floors:(number|null)[]=[],level=terrainLevel(home.terrain,room.cells[0]);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const cell=cellAt(left+x,top+y,side),stack=home.plot?.[cell]??[];
  if(!room.cells.includes(cell)||waterDepth(home.water,cell)>0||terrainLevel(home.terrain,cell)!==level||
    stack.some(n=>shapeOf(n)!==0&&shapeOf(n)!==4))return null;
  floors.push(stack.find(n=>shapeOf(n)===0)??null);
 }
 const walls:BlueprintWall[]=room.boundary.map(id=>{
  const {x,y,horizontal}=edgeGeometry(id,side)!;return {x:x-left,y:y-top,horizontal,wall:{...home.walls![id]}};
 });
 return {width,height,floors,walls,roof:home.roomSettings?.[source]?.roof??'auto'};
}
export function roomBlueprintPreview(home:Garden,goods:Goods,source:string,target:number){
 const side=yardSide(home.plot),template=roomBlueprint(home,source);
 if(!template||!validCell(target,side)||!validPlot(home.plot)||!validTerrain(home.terrain,home.plot)||!validWater(home.water,home.plot))return null;
 const origin=cellXY(target),cells:number[]=[],blocked:number[]=[],edges:number[]=[],blockedEdges:number[]=[];
 const {width,height}=template,cost={timber:0,ore:0,relic:0},plot=home.plot?.map(s=>s.slice())??Array.from({length:side**2},():number[]=>[]);
 const walls={...home.walls};
 const addCost=(piece:number)=>{cost[resourceOf(piece)]+=costOf(piece);};
 for(const floor of template.floors)if(floor!==null)addCost(floor);
 for(const entry of template.walls){addCost(structurePiece(entry.wall.material,1));if(entry.wall.kind==='door')cost.timber++;else if(entry.wall.kind==='window')cost.ore++;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const cell=cellAt(origin.x+x,origin.y+y,side);if(cell<0)continue;
  cells.push(cell);
  if(plot[cell].length||owner(home.plot,cell)>=0||waterDepth(home.water,cell)>0||terrainLevel(home.terrain,cell)!==terrainLevel(home.terrain,target)||touchesWall(home.walls,cell,side))blocked.push(cell);
  const floor=template.floors[y*width+x];if(floor!==null)plot[cell].push(floor);
 }
 for(const e of template.walls){
  const id=edgePositions.findIndex(p=>p.x===origin.x+e.x&&p.y===origin.y+e.y&&p.horizontal===e.horizontal);
  if(!edgeGeometry(id,side))continue;
  edges.push(id);
  if(home.walls?.[id]||edgeSupport({...home,plot},id)===null)blockedEdges.push(id);
  walls[id]={...e.wall};
 }
 const next={...home,plot,walls},key=[...cells].sort((a,b)=>a-b).join('-');
 const room=yardRooms(next).find(r=>roomKey(r)===key&&r.roofHeight!==null);
 const issue=cells.length!==width*height||edges.length!==template.walls.length?'bounds':blocked.length||blockedEdges.length?'blocked':
  !validPlot(plot)||!validWalls(walls,next)||!room||!validRoomSettings(home.roomSettings,next)?'invalid':
  (Object.keys(cost) as (keyof typeof cost)[]).some(g=>!Number.isSafeInteger(goods[g])||goods[g]<cost[g])?'materials':undefined;
 return {template,cells,blocked,edges,blockedEdges,cost,plot,walls,key,issue};
}
export function stampRoomBlueprint(home:Garden,goods:Goods,source:string,target:number){
 const plan=roomBlueprintPreview(home,goods,source,target);if(!plan||plan.issue)return false;
 home.plot=plan.plot;home.walls=plan.walls;
 if(plan.template.roof!=='auto')home.roomSettings={...home.roomSettings,[plan.key]:{name:'',purpose:'living',roof:plan.template.roof}};
 for(const good of Object.keys(plan.cost) as (keyof typeof plan.cost)[])goods[good]-=plan.cost[good];
 return true;
}
// Two opposite corners define a contiguous floor rectangle. Preview and commit
// share this validator; nothing is reclaimed, skipped or partially charged.
export type FloorAreaIssue='invalid'|'occupied'|'water'|'uneven'|'wall'|'materials';
export function floorAreaPreview(home:Garden,goods:Goods,from:number,to:number,material:number){
 const side=yardSide(home.plot);
 if(!validCell(from,side)||!validCell(to,side)||!validMaterial(material)||
  !validPlot(home.plot)||!validTerrain(home.terrain,home.plot)||!validWater(home.water,home.plot)||
  !validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home))return null;
 const a=cellXY(from),b=cellXY(to),width=Math.abs(a.x-b.x)+1,height=Math.abs(a.y-b.y)+1;
 const cells=Array.from({length:width*height},(_,i)=>cellAt(Math.min(a.x,b.x)+i%width,Math.min(a.y,b.y)+Math.floor(i/width),side));
 const piece=structurePiece(material,0),resource=resourceOf(piece),cost=costOf(piece)*cells.length;
 const issues=new Map<number,FloorAreaIssue>();
 const plot=home.plot?.map(stack=>stack.slice())??Array.from({length:side**2},():number[]=>[]);
 for(const i of cells){
  if(plot[i].length||owner(home.plot,i)>=0)issues.set(i,'occupied');
  else if(waterDepth(home.water,i)>0)issues.set(i,'water');
  else if(terrainLevel(home.terrain,i)!==terrainLevel(home.terrain,from))issues.set(i,'uneven');
  else if(EDGE_DIRECTIONS.some(d=>{
   const id=edgeId(i,d,side);
   if(!home.walls?.[id])return false;
   const neighbor=yardNeighbor(i,d,side);
   // A completed adjacent room already bears this wall. Extending its
   // level floor on the outer side is safe only when the same wall stays
   // supported at the identical elevation. Free-standing/internal walls
   // still require the explicit wall editor rather than a bulk floor edit.
   if(neighbor<0||cells.includes(neighbor)||!home.plot?.[neighbor]?.some(n=>shapeOf(n)===0))return true;
   const oldSupport=edgeSupport(home,id),candidate=plot.map(stack=>stack.slice());
   candidate[i].push(piece);
   return oldSupport===null||edgeSupport({...home,plot:candidate},id)!==oldSupport;
  })||!fits(home.plot,i,piece,home.terrain,home.water,home.walls))issues.set(i,'wall');
  else plot[i].push(piece);
 }
 const next={...home,plot};
 const issue:FloorAreaIssue|undefined=issues.values().next().value??
   (!validPlot(plot)||!validWalls(home.walls,next)||!validRoomSettings(home.roomSettings,next)?'invalid':
    !Number.isSafeInteger(goods[resource])||goods[resource]<cost?'materials':undefined);
 return {cells,width,height,piece,resource,cost,issues,issue,plot};
}
export function layFloorArea(home:Garden,goods:Goods,from:number,to:number,material:number){
 const plan=floorAreaPreview(home,goods,from,to,material);
 if(!plan||plan.issue)return false;
 home.plot=plan.plot;
 goods[plan.resource]-=plan.cost;
 return true;
}

export function canReclaimPlot(home:Garden,goods:Goods,cell:number){return editPlot({...home},{...goods},cell,null);}

// A furniture relocation is one edit, not reclaim then repurchase. The
// original frame, anchor and every supporting stack remain untouched until
// the entire destination (including its rotated footprint) is validated.
export type FurnitureMove={plot:number[][];source:number;target:number;original:number;piece:number};
export function furnitureMovePreview(home:Garden,from:number,target:number,direction:number,expected:number):FurnitureMove|null{
 const side=yardSide(home.plot);
 if(!home.plot||!validCell(from,side)||!validCell(target,side)||!Number.isInteger(direction)||direction<0||direction>3||
  !validPlot(home.plot)||!validTerrain(home.terrain,home.plot)||!validWater(home.water,home.plot)||!validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home))return null;
 const source=owner(home.plot,from);
 if(source<0)return null;
 const original=home.plot[source].at(-1)!;
 const prop=propFor(original);
 if(!prop||expected!==original)return null;
 const piece=prop.id+direction;
 if(source===target&&original===piece)return null;
 const plot=home.plot.map(stack=>stack.slice());
 plot[source].pop();
 if(!fits(plot,target,piece,home.terrain,home.water,home.walls))return null;
 plot[target].push(piece);
 const next={...home,plot};
 if(!validPlot(plot)||!validTerrain(home.terrain,plot)||!validWater(home.water,plot)||!validWalls(home.walls,next)||!validRoomSettings(home.roomSettings,next))return null;
 return {plot,source,target,original,piece};
}
export function moveFurniture(home:Garden,from:number,target:number,direction:number,expected:number){
 const move=furnitureMovePreview(home,from,target,direction,expected);
 if(!move)return false;
 home.plot=move.plot;
 transferFurnitureOffset(home,move.source,move.target);
 transferFurnitureDye(home,move.source,move.target);
 return true;
}

// Refinish a placed structural layer or edge without demolition. The existing
// material frame IDs encode the new finish, so legacy saves need no migration.
export type FinishTarget={kind:'piece';cell:number;layer:number;expected:number}|{kind:'edge';edge:number;expected:number};
export type FinishPreview={home:Garden;goods:Goods;charge:number;refund:number;pay:typeof supplies[number];recover:typeof supplies[number]};
export function finishPreview(home:Garden,goods:Goods,target:FinishTarget,material:number):FinishPreview|null{
 if(!target||typeof target!=='object'||!validMaterial(material)||
  !validPlot(home.plot)||!validTerrain(home.terrain,home.plot)||!validWater(home.water,home.plot)||!validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home))return null;
 let old:number,next:number;const h={...home};
 if(target.kind==='piece'){
  if(!validCell(target.cell,yardSide(home.plot))||!Number.isInteger(target.layer)||target.layer<0)return null;
  old=home.plot?.[target.cell]?.[target.layer]??-1;
  if(old<0||old!==target.expected||shapeOf(old)>3)return null;
  next=shapeOf(old)===3?stairPiece(material,stairDirection(old)):structurePiece(material,shapeOf(old),pieceFlipped(old));
  if(old===next)return null;
  h.plot=home.plot!.map(stack=>stack.slice());h.plot[target.cell][target.layer]=next;
 }else if(target.kind==='edge'){
  const wall=home.walls?.[target.edge];
  if(!Number.isInteger(target.edge)||!wall||wall.material!==target.expected||wall.material===material)return null;
  old=structurePiece(wall.material,1);next=structurePiece(material,1);h.walls={...home.walls,[target.edge]:{...wall,material}};
 }else return null;
 if(!validPlot(h.plot)||!validWalls(h.walls,h)||!validRoomSettings(h.roomSettings,h))return null;
 const pay=resourceOf(next),recover=resourceOf(old),charge=costOf(next),refund=costOf(old);
 const result={...goods};
 if(!Number.isSafeInteger(result[pay])||!Number.isSafeInteger(result[recover])||
  result[pay]<0||result[recover]<0||result[pay]+(pay===recover?refund:0)<charge)return null;
 result[recover]+=refund;result[pay]-=charge;
 if(!Number.isSafeInteger(result[recover]))return null;
 return {home:h,goods:result,charge,refund,pay,recover};
}
export function finishYard(home:Garden,goods:Goods,target:FinishTarget,material:number){
 const p=finishPreview(home,goods,target,material);if(!p)return false;
 if(target.kind==='edge')home.walls=p.home.walls;else home.plot=p.home.plot;
 goods[p.pay]=p.goods[p.pay];goods[p.recover]=p.goods[p.recover];
 return true;
}

export function canWalk(plot:Garden['plot'],from:number,to:number,terrain?:Garden['terrain'],water?:Garden['water'],walls?:Garden['walls']){
 if(!canStand(plot,from,water)||!canStand(plot,to,water))return false;
 const side=yardSide(plot),delta=EDGE_DIRECTIONS.find(d=>yardNeighbor(from,d,side)===to);
 if(delta===undefined)return false;
 const wall=wallAt(walls,from,delta,side);
 if(wall&&(wall.kind!=='door'||!wall.open))return false;
 const a=plot?.[from]??[],b=plot?.[to]??[];
 function edge(stack:number[],step:number,cell:number){
   const last=stack.at(-1);
   const level=terrainLevel(terrain,cell)+stack.filter(n=>shapeOf(n)===2).length;
   if(last===undefined||shapeOf(last)!==3)return level;
   const up=stairDirection(last);
   return step===up?level+1:step===-up?level:null;
 }
 const height=edge(a,delta,from);
 return ![...a,...b].some(n=>shapeOf(n)===1||shapeOf(n)===4)&&height!==null&&height===edge(b,-delta,to);
}

// Land acquisition is permanent: the engine treats it as a non-edit action,
// so no earlier build history can undo its purchase/refund materials.
export function expandYard(home:Garden,target:Exclude<YardSide,5>=7){
 if(!YARD_SIDES.includes(target)||yardSide(home.plot)!==target-2||!validPlot(home.plot)||!validTerrain(home.terrain,home.plot)||
  !validWater(home.water,home.plot)||!validWalls(home.walls,home)||!validRoomSettings(home.roomSettings,home)||
  !validFurnitureDyes(home.furnitureDyes,home.plot)||!validFurnitureOffsets(home.furnitureOffsets,home.plot)||!validWallDecor(home.wallDecor,home))return false;
 const plot=Array.from({length:target*target},(_,i)=>home.plot?.[i]?.slice()??[]);
 const terrain=home.terrain?Array.from({length:target*target},(_,i)=>home.terrain?.[i]??0):undefined;
 const water=home.water?Array.from({length:target*target},(_,i)=>home.water?.[i]??0):undefined;
 const next={...home,plot,terrain,water};
 if(!validPlot(plot)||!validTerrain(terrain,plot)||!validWater(water,plot)||!validWalls(home.walls,next)||!validRoomSettings(home.roomSettings,next)||
  !validFurnitureDyes(home.furnitureDyes,plot)||!validFurnitureOffsets(home.furnitureOffsets,plot)||!validWallDecor(home.wallDecor,next))return false;
 home.plot=plot;if(terrain)home.terrain=terrain;if(water)home.water=water;
 return true;
}
