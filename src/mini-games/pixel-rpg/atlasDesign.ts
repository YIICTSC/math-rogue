import type { Copy } from './campaign';

// Visual and environmental identity is keyed to the existing region/site indices.
// The artwork is independently drawn; these keys never replace the saved map IDs.
export const SITE_SHAPES = [
  ['lamproot','lesson-grove','sunleaf','thread-shrine','forgotten-cave'],
  ['cogcourt','library','canal','clocktower','engine-ruin'],
  ['academy','spirit-grove','quartz-cave','spell-city','prism-tower'],
  ['harbor','pirate-refuge','wreck','coral-island','sunken-shrine'],
  ['sky-city','cloud-isles','hanging-garden','aerodrome','cloud-ruin'],
  ['marginal-city','interval-maze','memory-gallery','meridian','archive'],
  ['bookmark-haven','star-cape','lost-shrine','last-palace','oblivion-garden'],
] as const;
export type SiteShape=typeof SITE_SHAPES[number][number];

export const SITE_DETAILS: readonly (readonly Copy[])[] = [
  [['灯火と赤屋根の村','Warm lanterns and tiled cottages'],['花のアーチと旅の道標','A flower arch and trail marker'],['木漏れ日に包まれた小さな集落','A hamlet beneath the canopy'],['織り糸の紋章を掲げた石造りの神殿','A stone shrine bearing woven emblems'],['割れた岩の奥に灯る洞窟の入口','A lit passage between fractured crags']],
  [['歯車と煙突が並ぶ城下町','Clockwork rooftops and chimneys'],['開いた書物の紋章と列柱の書庫','A pillared hall with an open-book emblem'],['水門と地下へ続く階段','A sluice gate over steps below'],['二つの時計のある高い塔','A tall tower with twin clockfaces'],['止まった機関の残る遺跡','Ruins containing a silent engine']],
  [['水晶の尖塔をもつ学園','Academy with crystal spires'],['精霊の標が光る木立','A grove with a spirit beacon'],['結晶のアーチに開く洞窟','A cave framed by quartz'],['色とりどりの魔法灯が並ぶ都市','A city of colored magical lamps'],['七彩の光が昇る試練の塔','A trial tower lit in seven hues']],
  [['灯台と桟橋のある港','A harbor with a lighthouse and dock'],['崖の影にひそむ船乗りの隠れ家','A hidden sailors’ refuge under a cliff'],['傾いたマストと船体の残る沈没船','A wreck with a tilted mast and hull'],['珊瑚とヤシが目印の島','An island marked by palms and coral'],['波紋の下に沈む鐘の神殿','A bell shrine beneath the ripples']],
  [['雲を渡る石橋の空中都市','Stone bridges across the clouds'],['雲の輪に囲まれた浮遊庭','A floating meadow ringed by cloud'],['空に吊られた緑と花の庭園','A suspended garden of flowers'],['風見塔と飛空艇の発着桟橋','A wind tower and aerial dock'],['雲海に突き出た石造りの門','A stone gateway above the cloudsea']],
  [['崩れた城門と古い街灯','A fractured city gate and old lamps'],['時間を刻む石の環と迷宮の入口','A time-marked ring and maze entrance'],['折れた列柱が並ぶ記憶の回廊','A gallery of weathered columns'],['核の光を集める中心柱','A central pillar gathering core light'],['空白の書物を刻んだ大書庫','An archive marked by blank volumes']],
  [['しおりのような旗と小さな家','Bookmark pennants and quiet cottages'],['星が落ちる岬と観測の印','A star-fall headland and survey marker'],['星明かりの中の古い祠','A quiet shrine beneath starlight'],['観測窓が開く離宮','A palace with a great observation window'],['星砂を照らす庭の奥の門','A garden gate glowing above star-sand']],
];

export const VISTAS: readonly {name:Copy;line:Copy;offset:readonly [number,number]}[]=[
  {name:['風車の丘','Windmill Hill'],line:['草原を渡る風が、旅のしるしの小旗をゆらしている。村の鐘が遠くから聞こえた。','Wind across the meadow stirs the trail pennants. The village bell carries faintly.'],offset:[-1,-2]},
  {name:['歯車の花壇','Clockwork Garden'],line:['静かな歯車の間から芽が伸びている。機械の王国にも、季節を待つ時間がある。','A shoot grows between idle gears. Even this kingdom makes time for the seasons.'],offset:[2,3]},
  {name:['七色の水晶柱','Prism Overlook'],line:['陽の光を受けた水晶が七色に分かれる。向こうの学園の窓にも同じ光が届く。','Sunlight divides through the crystal. The same colors reach the academy windows.'],offset:[-2,2]},
  {name:['潮待ちの日時計','Tide Sundial'],line:['潮が満ちると石の目盛りが隠れる。港の人は風と水の時間を読んでいる。','The tide hides the stone markings. Harbor folk read the time in wind and water.'],offset:[1,-3]},
  {name:['渡り風の係留柱','Windswept Mooring'],line:['古い係留索の小さな旗が雲へ向かってはためく。昨日の風を覚えるための場所だ。','A weathered flag streams toward the clouds. Here the wind of yesterday is recorded.'],offset:[-2,-1]},
  {name:['余白の記念碑','Marginal Memorial'],line:['石碑には何も刻まれていない。忘れた名前を、いつでも思い出せるように余白を残したのだ。','No names mark this stone. Its empty space is kept for anyone who remembers one.'],offset:[2,-2]},
  {name:['星砂の観測器','Star-Sand Lens'],line:['星の光を集める小さなレンズが静かに空を向く。地図の余白に、まだ道が続いている。','A small lens gathers starlight. Beyond the margins of the chart, the road continues.'],offset:[-2,2]},
];
export const VISTA_FLAG='world-vista:';
