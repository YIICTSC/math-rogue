import type {SalonCreativeMark} from './islandSalonCreativeMarks';
type LocalNames=readonly [string,string,string];
export type SalonMakeupRecipe=Readonly<{
 names:LocalNames;
 opacity?:number;
 cheek?:string;
 lip?:string;
 eye?:string;
 mark?:'freckles'|'stars'|'highlights'|SalonCreativeMark;
 detail?:string;
}>;
/** Chosen for visibly different palettes, with a distinct lighter/deeper accent
 * for highlights rather than painting every block the same color. */
export const SALON_NEW_HAIR_TONES={
 espresso:{names:['エスプレッソ','Espresso','エスプレッソ'],hue:'#382923',tip:'#715249'},
 ashBrown:{names:['アッシュブラウン','Ash brown','アッシュ ブラウン'],hue:'#796b63',tip:'#ada099'},
 copper:{names:['カッパーオレンジ','Copper orange','カッパー オレンジ'],hue:'#ad502d',tip:'#f6ad60'},
 linen:{names:['リネンベージュ','Linen beige','リネン ベージュ'],hue:'#ba895b',tip:'#e4c9a3'},
 ivory:{names:['アイボリーブロンド','Ivory blonde','アイボリー ブロンド'],hue:'#dfcbaa',tip:'#fff5d9'},
 bordeaux:{names:['ボルドー','Bordeaux','ボルドー'],hue:'#713148',tip:'#c66c82'},
 sakura:{names:['さくらミルク','Sakura milk','さくら ミルク'],hue:'#eeb4c6',tip:'#fff0f5'},
 amber:{names:['サンセットアンバー','Sunset amber','サンセット アンバー'],hue:'#bf7427',tip:'#ffc774'},
 teal:{names:['深海ティール','Deep sea teal','しんかい ティール'],hue:'#216d73',tip:'#76b9b2'},
 lavender:{names:['ラベンダーミスト','Lavender mist','ラベンダー ミスト'],hue:'#a995d1',tip:'#edd9ff'},
 seaGlass:{names:['シーグラス','Sea glass','シーグラス'],hue:'#79b7aa',tip:'#ccedd6'},
 orchid:{names:['オーキッド','Orchid','オーキッド'],hue:'#9a479c',tip:'#f296d2'},
} as const satisfies Record<string,{names:LocalNames;hue:string;tip:string}>;
export const SALON_WAVE_THREE_HAIR_TONES={
 burntUmber:{names:['アンバーウッド','Amberwood','アンバーウッド'],hue:'#55362b',tip:'#c88054'},
 wetSlate:{names:['雨あがりスレート','Rainwashed slate','あめあがり スレート'],hue:'#52606b',tip:'#a9bdc7'},
 marigold:{names:['マリーゴールド','Marigold','マリーゴールド'],hue:'#d59135',tip:'#fff0a1'},
 guava:{names:['グァバピンク','Guava pink','グァバ ピンク'],hue:'#c45465',tip:'#ffe1bc'},
 glacier:{names:['氷河ブルー','Glacier blue','ひょうが ブルー'],hue:'#5795c5',tip:'#dceff5'},
 violetInk:{names:['すみれインク','Violet ink','すみれ インク'],hue:'#51416d',tip:'#d8a0e2'},
 springFern:{names:['若葉グリーン','Spring fern','わかば グリーン'],hue:'#74893e',tip:'#e9f4b9'},
 aurora:{names:['オーロラグリーン','Aurora green','オーロラ グリーン'],hue:'#287566',tip:'#f1b8d3'},
} as const satisfies Record<string,{names:LocalNames;hue:string;tip:string}>;

export const SALON_NEW_MAKEUP_LOOKS={
 freckles:{names:['そばかす＆コーラル','Freckles and coral','そばかす アンド コーラル'],cheek:'#db8c68',lip:'#c47d6f',mark:'freckles',detail:'#8a533b',opacity:.56},
 glassGlow:{names:['透明感ハイライト','Glass highlights','とうめいかん ハイライト'],mark:'highlights',detail:'#fff1d9',lip:'#d2888a',opacity:.56},
 classicRed:{names:['クラシック赤リップ','Classic red lip','クラシック あか リップ'],lip:'#ad3044',opacity:.83},
 bronze:{names:['ブロンズアイ','Bronze eyes','ブロンズ アイ'],eye:'#a35b35',cheek:'#ca875d',lip:'#9f654c',opacity:.62},
 tealLiner:{names:['翡翠のアイライン','Jade liner','ひすいの アイライン'],eye:'#258a79',opacity:.82},
 smoky:{names:['スモーキーアイ','Smoky eyes','スモーキー アイ'],eye:'#4d405c',lip:'#92677c',opacity:.70},
 stardust:{names:['星くずフェイス','Stardust face','ほしくず フェイス'],mark:'stars',detail:'#b37ac8',eye:'#8b69c1',lip:'#c878ab',opacity:.76},
 petal:{names:['花びらメイク','Petal blush','はなびら メイク'],cheek:'#e794ac',eye:'#c975a0',lip:'#d16987',opacity:.59},
} as const satisfies Record<string,SalonMakeupRecipe>;
