export type IslandWaveFifteenCut='potteryGuard'|'sawdustChore'|'solderBib'|'weaverCanvas'|'frostfieldBib'|'woodlotQuilt'|'slopeLead'|'warmBenchWrap';
export type IslandWaveFifteenDecoration='kilnButton'|'iceHook'|'toolRack'|'warpLoop';
const palettes={
 moss:['#728267','#485842','#e0dcaa','#495448'],
 slate:['#71869a','#4a586c','#e2e8ed','#404c58'],
 marine:['#397a82','#2c5861','#cce9e7','#3c5659'],
 apricot:['#ba8165','#805348','#f6e0af','#4e4142'],
 ink:['#5c587a','#3c3758','#dfd5ea','#4d445b'],
 plum:['#926c82','#654659','#f0d6e3','#4f3b4a'],
 bark:['#9e815f','#6c573d','#f4dcb2','#534739'],
 rust:['#a55743','#76453b','#ffd4b6','#533b3c'],
} as const;
const look=<C extends IslandWaveFifteenCut,D extends IslandWaveFifteenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_FIFTEEN={
 potteryGuardKilnButton:look(['朝の窯の窯焼き釦窯場の前ガード服','Morning kiln kiln button kiln guard layer','あさの かまの かまやきボタン かまばの まえガードふく'],'potteryGuard','kilnButton','moss',57),
 potteryGuardIceHook:look(['釉掛け場の氷鉤窯場の前ガード服','Glaze hall ice hook kiln guard layer','うわぐすりがけばの こおりかぎ かまばの まえガードふく'],'potteryGuard','iceHook','slate',58),
 potteryGuardToolRack:look(['土練り舎の工具差し窯場の前ガード服','Clay shed tool rack kiln guard layer','つちねりしゃの こうぐさし かまばの まえガードふく'],'potteryGuard','toolRack','marine',59),
 potteryGuardWarpLoop:look(['温かな作業台の縦糸環窯場の前ガード服','Warm worktable warp loops kiln guard layer','あたたかな さぎょうだいの たていとわ かまばの まえガードふく'],'potteryGuard','warpLoop','apricot',60),
 sawdustChoreKilnButton:look(['丸鋸台の窯焼き釦木くずの作業ジャケット','Saw bench kiln button sawdust chore jacket','まるのこだいの かまやきボタン きくずの さぎょうジャケット'],'sawdustChore','kilnButton','apricot',56),
 sawdustChoreIceHook:look(['木型棚の氷鉤木くずの作業ジャケット','Wood mould shelves ice hook sawdust chore jacket','きがただなの こおりかぎ きくずの さぎょうジャケット'],'sawdustChore','iceHook','ink',57),
 sawdustChoreToolRack:look(['削り花の工具差し木くずの作業ジャケット','Wood curls tool rack sawdust chore jacket','けずりばなの こうぐさし きくずの さぎょうジャケット'],'sawdustChore','toolRack','plum',58),
 sawdustChoreWarpLoop:look(['木槌の時間の縦糸環木くずの作業ジャケット','Mallet hour warp loops sawdust chore jacket','きづちの じかんの たていとわ きくずの さぎょうジャケット'],'sawdustChore','warpLoop','bark',59),
 solderBibKilnButton:look(['ラジオ直しの窯焼き釦細工修理の工具服','Radio repair kiln button repair bench cross-bib','ラジオなおしの かまやきボタン さいくしゅうりの こうぐふく'],'solderBib','kilnButton','bark',58),
 solderBibIceHook:look(['時計の裏蓋の氷鉤細工修理の工具服','Clock backing ice hook repair bench cross-bib','とけいの うらぶたの こおりかぎ さいくしゅうりの こうぐふく'],'solderBib','iceHook','rust',59),
 solderBibToolRack:look(['豆電球の卓の工具差し細工修理の工具服','Torchbulb desk tool rack repair bench cross-bib','まめでんきゅうの たくの こうぐさし さいくしゅうりの こうぐふく'],'solderBib','toolRack','moss',60),
 solderBibWarpLoop:look(['修理工房の縦糸環細工修理の工具服','Repair workshop warp loops repair bench cross-bib','しゅうりこうぼうの たていとわ さいくしゅうりの こうぐふく'],'solderBib','warpLoop','slate',61),
 weaverCanvasKilnButton:look(['染め上がりの窯焼き釦布屋の帆布作業着','Dyed lengths kiln button weaver canvas layer','そめあがりの かまやきボタン ぬのやの はんぷさぎょうぎ'],'weaverCanvas','kilnButton','slate',54),
 weaverCanvasIceHook:look(['布裁ちの小部屋の氷鉤布屋の帆布作業着','Cutting room ice hook weaver canvas layer','ぬのたちの こべやの こおりかぎ ぬのやの はんぷさぎょうぎ'],'weaverCanvas','iceHook','marine',55),
 weaverCanvasToolRack:look(['見本帳の棚の工具差し布屋の帆布作業着','Swatch shelf tool rack weaver canvas layer','みほんちょうの たなの こうぐさし ぬのやの はんぷさぎょうぎ'],'weaverCanvas','toolRack','apricot',56),
 weaverCanvasWarpLoop:look(['布工房の夕暮れの縦糸環布屋の帆布作業着','Weavery evening warp loops weaver canvas layer','ぬのこうぼうの ゆうぐれの たていとわ ぬのやの はんぷさぎょうぎ'],'weaverCanvas','warpLoop','ink',57),
 frostfieldBibKilnButton:look(['雪かきの道の窯焼き釦雪原の綿入りつなぎ','Snow clearing kiln button frostfield quilted bib','ゆきかきの みちの かまやきボタン せつげんの わたいりつなぎ'],'frostfieldBib','kilnButton','ink',69),
 frostfieldBibIceHook:look(['冬の餌台の氷鉤雪原の綿入りつなぎ','Winter feeder ice hook frostfield quilted bib','ふゆの えさだいの こおりかぎ せつげんの わたいりつなぎ'],'frostfieldBib','iceHook','plum',70),
 frostfieldBibToolRack:look(['凍る野原の工具差し雪原の綿入りつなぎ','Frozen meadow tool rack frostfield quilted bib','こおる のはらの こうぐさし せつげんの わたいりつなぎ'],'frostfieldBib','toolRack','bark',71),
 frostfieldBibWarpLoop:look(['日暮れの白い庭の縦糸環雪原の綿入りつなぎ','White garden dusk warp loops frostfield quilted bib','ひぐれの しろい にわの たていとわ せつげんの わたいりつなぎ'],'frostfieldBib','warpLoop','rust',72),
 woodlotQuiltKilnButton:look(['冬薪の窯焼き釦冬林の中綿半纏','Winter kindling kiln button woodlot quilted coat','ふゆまきの かまやきボタン ふゆばやしの なかわたはんてん'],'woodlotQuilt','kilnButton','rust',65),
 woodlotQuiltIceHook:look(['凍枝拾いの氷鉤冬林の中綿半纏','Frozen twigs ice hook woodlot quilted coat','こおりえだひろいの こおりかぎ ふゆばやしの なかわたはんてん'],'woodlotQuilt','iceHook','moss',66),
 woodlotQuiltToolRack:look(['垣根直しの工具差し冬林の中綿半纏','Fence mending tool rack woodlot quilted coat','かきねなおしの こうぐさし ふゆばやしの なかわたはんてん'],'woodlotQuilt','toolRack','slate',67),
 woodlotQuiltWarpLoop:look(['冬庭作りの縦糸環冬林の中綿半纏','Winter yardwork warp loops woodlot quilted coat','ふゆにわづくりの たていとわ ふゆばやしの なかわたはんてん'],'woodlotQuilt','warpLoop','marine',68),
 slopeLeadKilnButton:look(['白い坂道の窯焼き釦雪坂誘導上着','Snow slope kiln button snow slope guide layer','しろい さかみちの かまやきボタン ゆきざかゆうどううわぎ'],'slopeLead','kilnButton','marine',66),
 slopeLeadIceHook:look(['夕焼けコースの氷鉤雪坂誘導上着','Sunset course ice hook snow slope guide layer','ゆうやけコースの こおりかぎ ゆきざかゆうどううわぎ'],'slopeLead','iceHook','apricot',67),
 slopeLeadToolRack:look(['霜の運動場の工具差し雪坂誘導上着','Frosted playfield tool rack snow slope guide layer','しもの うんどうじょうの こうぐさし ゆきざかゆうどううわぎ'],'slopeLead','toolRack','ink',68),
 slopeLeadWarpLoop:look(['雪道の旗屋の縦糸環雪坂誘導上着','Slope flag post warp loops snow slope guide layer','ゆきみちの はたやの たていとわ ゆきざかゆうどううわぎ'],'slopeLead','warpLoop','plum',69),
 warmBenchWrapKilnButton:look(['夕方の釘箱の窯焼き釦休憩ベンチの巻き上着','Evening nail box kiln button break bench wrap','ゆうがたの くぎばこの かまやきボタン きゅうけいベンチの まきうわぎ'],'warmBenchWrap','kilnButton','plum',55),
 warmBenchWrapIceHook:look(['工房の珈琲の氷鉤休憩ベンチの巻き上着','Workshop coffee ice hook break bench wrap','こうぼうの コーヒーの こおりかぎ きゅうけいベンチの まきうわぎ'],'warmBenchWrap','iceHook','bark',56),
 warmBenchWrapToolRack:look(['棚卸しの日の工具差し休憩ベンチの巻き上着','Inventory day tool rack break bench wrap','たなおろしの ひの こうぐさし きゅうけいベンチの まきうわぎ'],'warmBenchWrap','toolRack','rust',57),
 warmBenchWrapWarpLoop:look(['朝の工具箱の縦糸環休憩ベンチの巻き上着','Morning toolbox warp loops break bench wrap','あさの こうぐばこの たていとわ きゅうけいベンチの まきうわぎ'],'warmBenchWrap','warpLoop','moss',58),
} as const;
export type IslandTailoredWaveFifteenId=keyof typeof ISLAND_TAILORED_WAVE_FIFTEEN;
export const ISLAND_TAILORED_WAVE_FIFTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_FIFTEEN) as IslandTailoredWaveFifteenId[];
export const tailoredWaveFifteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_FIFTEEN,id)?ISLAND_TAILORED_WAVE_FIFTEEN[id as IslandTailoredWaveFifteenId]:undefined;
