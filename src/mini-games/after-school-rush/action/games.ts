import type { ArtName } from '../art';
import type { Original, Local } from '../originals/model';
import type { Prop } from '../rules';
import { makeActionMechanic } from './physics';
import type { ActionSpec, Family } from './types';
const L = (ja: string, en: string, hira?: string): Local => [ja, en, hira];
const MOVE = L('移動', 'Move', 'いどう'), JUMP = L('ジャンプ', 'Jump'), DASH = L('ダッシュ', 'Dash');
const SETTINGS: Record<Family, Pick<ActionSpec, 'a' | 'b' | 'stick' | 'axis' | 'item' | 'hazard'> & { cue: Local; goal: number; seconds: number; icon: Prop }> = {
  run: { a: JUMP, b: DASH, stick: MOVE, axis: 'horizontal', item: 'door', hazard: 'cone', cue: L('ドアまで走れ！', 'Reach the door!', 'ドアまではしれ！'), goal: 1, seconds: 7.5, icon: 'wind' },
  hurdles: { a: JUMP, b: L('しゃがむ', 'Duck'), stick: MOVE, axis: 'horizontal', item: 'rope', hazard: 'cone', cue: L('跳んで、くぐれ！', 'Over and under!', 'とんで、くぐれ！'), goal: 1, seconds: 6.5, icon: 'shield' },
  climb: { a: JUMP, b: DASH, stick: MOVE, axis: 'horizontal', item: 'bell', hazard: 'wind', cue: L('てっぺんへ！', 'Reach the top!'), goal: 1, seconds: 8, icon: 'gem' },
  catch: { a: L('つかむ', 'Catch'), b: DASH, stick: MOVE, axis: 'horizontal', item: 'bell', hazard: 'mimic', cue: L('落ちる前につかめ！', 'Catch before it drops!', 'おちるまえにつかめ！'), goal: 2, seconds: 7.5, icon: 'gem' },
  collect: { a: L('ころがる', 'Roll'), b: L('ガード', 'Guard'), stick: MOVE, axis: 'free', item: 'coin', hazard: 'slime', cue: L('ぜんぶ集めろ！', 'Collect them all!', 'ぜんぶあつめろ！'), goal: 3, seconds: 8, icon: 'coin' },
  dodge: { a: L('ころがる', 'Roll'), b: L('ガード', 'Guard'), stick: MOVE, axis: 'free', item: 'shield', hazard: 'slime', cue: L('ぶつかるな！', 'Dodge everything!'), goal: 1, seconds: 6.5, icon: 'shield' },
  aim: { a: L('撃つ', 'Shoot', 'うつ'), b: L('ねらい補助', 'Steady aim', 'ねらいほじょ'), stick: L('ねらう', 'Aim'), axis: 'free', item: 'target', hazard: 'crystal', cue: L('まとを撃て！', 'Hit the target!', 'まとをうて！'), goal: 2, seconds: 7.5, icon: 'target' },
  timing: { a: L('キャッチ', 'Catch'), b: L('ゆっくり', 'Slow down'), stick: L('見きわめる', 'Watch', 'みきわめる'), axis: 'none', item: 'orange', hazard: 'wind', cue: L('重なったらつかめ！', 'Catch as they line up!', 'かさなったらつかめ！'), goal: 2, seconds: 6.5, icon: 'orange' },
  balance: { a: L('立て直す', 'Steady', 'たてなおす'), b: L('ふんばる', 'Brace'), stick: L('バランス', 'Balance'), axis: 'horizontal', item: 'books', hazard: 'wind', cue: L('たおすな！', 'Keep your balance!'), goal: 1, seconds: 6.5, icon: 'books' },
  push: { a: L('押す', 'Push', 'おす'), b: L('引く', 'Pull', 'ひく'), stick: MOVE, axis: 'horizontal', item: 'box', hazard: 'mimic', cue: L('箱を枠へ！', 'Push into the outline!', 'はこをわくへ！'), goal: 1, seconds: 7.5, icon: 'shield' },
  flap: { a: L('はばたく', 'Flap'), b: L('急降下', 'Dive', 'きゅうこうか'), stick: L('飛行', 'Fly', 'ひこう'), axis: 'free', item: 'glider', hazard: 'windsock', cue: L('すき間をぬけろ！', 'Fly through the gaps!', 'すきまをぬけろ！'), goal: 1, seconds: 6.5, icon: 'wind' },
  duel: { a: L('アタック', 'Attack'), b: L('ガード', 'Guard'), stick: MOVE, axis: 'horizontal', item: 'mimic', hazard: 'mimic', cue: L('近づいて倒せ！', 'Close in and strike!', 'ちかづいてたおせ！'), goal: 2, seconds: 8, icon: 'mimic' },
  throw: { a: L('投げる', 'Throw', 'なげる'), b: L('やり直す', 'Retry', 'やりなおす'), stick: L('角度・強さ', 'Angle / power', 'かくど・つよさ'), axis: 'aim', item: 'volleyball', hazard: 'hoop', cue: L('輪に入れろ！', 'Into the hoop!', 'わにいれろ！'), goal: 1, seconds: 7.5, icon: 'target' },
  rhythm: { a: L('左の太鼓', 'Left drum', 'ひだりのたいこ'), b: L('右の太鼓', 'Right drum', 'みぎのたいこ'), stick: L('リズム', 'Rhythm'), axis: 'none', item: 'mic', hazard: 'bell', cue: L('線でたたけ！', 'Hit on the line!', 'せんでたたけ！'), goal: 4, seconds: 6.5, icon: 'crystal' },
  chase: { a: L('つかまえる', 'Catch'), b: DASH, stick: MOVE, axis: 'free', item: 'ghost-cat', hazard: 'wind', cue: L('追いついてつかめ！', 'Chase and catch!', 'おいついてつかめ！'), goal: 1, seconds: 7.5, icon: 'ghost-cat' },
  brake: { a: L('アクセル', 'Accelerate'), b: L('ブレーキ', 'Brake'), stick: L('ハンドル', 'Steer'), axis: 'free', item: 'truck', hazard: 'cone', cue: L('緑の中で止まれ！', 'Stop in the green!', 'みどりのなかでとまれ！'), goal: 1, seconds: 7.5, icon: 'wind' },
  sweep: { a: L('はらう', 'Sweep'), b: L('吸いこむ', 'Vacuum', 'すいこむ'), stick: MOVE, axis: 'free', item: 'slime', hazard: 'egg', cue: L('よごれを消せ！', 'Clear the mess!', 'よごれをけせ！'), goal: 3, seconds: 8, icon: 'slime' },
  carry: { a: L('持つ・届ける', 'Pick up / Deliver', 'もつ・とどける'), b: L('そっと歩く', 'Tiptoe', 'そっとあるく'), stick: MOVE, axis: 'free', item: 'egg', hazard: 'slime', cue: L('大事に運べ！', 'Carry it safely!', 'だいじにはこべ！'), goal: 1, seconds: 8, icon: 'egg' },
  bat: { a: L('スイング', 'Swing'), b: L('バント', 'Bunt'), stick: L('左右のねらい', 'Aim left / right', 'さゆうのねらい'), axis: 'horizontal', item: 'volleyball', hazard: 'target', cue: L('ボールを打ち返せ！', 'Hit the pitches!', 'ボールをうちかえせ！'), goal: 2, seconds: 9, icon: 'target' },
  rally: { a: L('返球', 'Return', 'へんきゅう'), b: L('ロブ', 'Lob'), stick: MOVE, axis: 'horizontal', item: 'volleyball', hazard: 'rope', cue: L('追いついて返せ！', 'Reach it and return!', 'おいついてかえせ！'), goal: 2, seconds: 9, icon: 'target' },
  soccer: { a: L('キック', 'Kick'), b: DASH, stick: MOVE, axis: 'free', item: 'volleyball', hazard: 'cone', cue: L('運んでゴール！', 'Dribble and score!', 'はこんでゴール！'), goal: 1, seconds: 9, icon: 'target' },
  golf: { a: L('ゲージ決定', 'Set gauge', 'ゲージけってい'), b: L('やり直す', 'Retry', 'やりなおす'), stick: L('ねらう', 'Aim'), axis: 'aim', item: 'volleyball', hazard: 'hoop', cue: L('ゲージを合わせろ！', 'Time your shot!', 'ゲージをあわせろ！'), goal: 1, seconds: 10, icon: 'target' },
  kart: { a: L('ブースト', 'Boost'), b: L('ブレーキ', 'Brake'), stick: L('ハンドル', 'Steer'), axis: 'horizontal', item: 'truck', hazard: 'cone', cue: L('抜けて駆けぬけろ！', 'Weave through and race!', 'ぬけてかけぬけろ！'), goal: 1, seconds: 9, icon: 'wind' },
  parry: { a: L('追撃', 'Follow-up', 'ついげき'), b: L('ジャストガード', 'Perfect guard'), stick: MOVE, axis: 'horizontal', item: 'mimic', hazard: 'shield', cue: L('受け止めて、反撃！', 'Parry, then counter!', 'うけとめて、はんげき！'), goal: 2, seconds: 9, icon: 'shield' },
  grapple: { a: L('フック', 'Hook'), b: L('解除', 'Release', 'かいじょ'), stick: L('方向', 'Direction', 'ほうこう'), axis: 'free', item: 'hook', hazard: 'wind', cue: L('つないで渡れ！', 'Hook across the gap!', 'つないでわたれ！'), goal: 1, seconds: 9, icon: 'wind' },
  fishing: { a: L('巻く', 'Reel', 'まく'), b: L('ゆるめる', 'Loosen'), stick: L('魚に合わせる', 'Track the fish', 'さかなにあわせる'), axis: 'horizontal', item: 'hook', hazard: 'splash', cue: L('魚に合わせて巻け！', 'Track it and reel!', 'さかなにあわせてまけ！'), goal: 1, seconds: 9, icon: 'gem' },
  mining: { a: L('採掘', 'Mine', 'さいくつ'), b: L('まとめて砕く', 'Shatter', 'まとめてくだく'), stick: MOVE, axis: 'free', item: 'crystal', hazard: 'block', cue: L('岩を砕いて集めろ！', 'Mine the crystals!', 'いわをくだいてあつめろ！'), goal: 3, seconds: 9, icon: 'crystal' },
  volley: { a: L('レシーブ', 'Receive'), b: L('スパイク', 'Spike'), stick: MOVE, axis: 'horizontal', item: 'volleyball', hazard: 'rope', cue: L('つないで、打ち返せ！', 'Receive, then spike!', 'つないで、うちかえせ！'), goal: 2, seconds: 9, icon: 'target' },
};
type Design = readonly [title: string, english: string, family: Family, item?: ArtName, hazard?: ArtName];
// Every row is a playable physical challenge. The last in each chapter is its boss.
const CHAPTERS: readonly (readonly Design[])[] = [
  [ ['閉門ダッシュ','Closing-time dash','run'],['なわのトンネル','Rope tunnel','hurdles'],['チャイムをつかめ','Chime catch','catch'],['門前のおつり','Gate coins','collect'],['門柱のてっぺん','Gatepost climb','climb'],['カバンのシーソー','Bag seesaw','balance','satchel'],['通行証を追え','Runaway pass','chase','notebook'],['門の大きな荷物','Gate delivery','push'],['合図の鈴','Signal bell','timing','bell'],['門番ミミック','Gatekeeper Mimic','duel'] ],
  [ ['机から机へ','Desk hop','climb'],['消しゴムの雨','Eraser rain','dodge','shield','block'],['消しゴムシュート','Eraser toss','throw','block'],['プリント回収','Paper pickup','collect','notebook'],['そっと運ぶ花瓶','Careful vase','carry','vase'],['黒板クリーナー','Board cleaner','sweep'],['教室を飛び出せ','Classroom escape','run'],['飛んでくるノート','Flying notebooks','catch','notebook'],['教室の的あて','Classroom targets','aim'],['黒板の大あらし','Blackboard storm','dodge','shield','notebook'] ],
  [ ['焼きたてキャッチ','Fresh-baked catch','catch','toast'],['おやつを届けて','Snack delivery','carry','toast'],['おつり大回収','Pocket the change','collect'],['購買カート','Store cart','brake'],['大箱を動かせ','Moving day','push'],['パンの空中キャッチ','Bread in the air','timing','toast'],['フルーツシュート','Fruit toss','throw','orange'],['暴れるミミック','Snack thief','duel'],['棚の上まで','Shelf scramble','climb'],['閉店前の大注文','Last Call Orders','catch','toast'] ],
  [ ['放課後ハードル','After-school hurdles','hurdles'],['ボールの雨をよけて','Ball shower','dodge','shield','volleyball'],['校庭コインリレー','Yard coin relay','collect'],['空き缶シュート','Can shot','aim','cylinder'],['風の本タワー','Windy book tower','balance'],['草むらを追え','Grassland chase','chase'],['用具庫までダッシュ','Shed sprint','run'],['みどりに駐車','Green parking','brake'],['ボールを輪へ','Ball in the hoop','throw'],['つむじ風の通り道','Whirlwind Crossing','hurdles'] ],
  [ ['本棚アスレチック','Bookshelf scramble','climb'],['本をキャッチ','Book catch','catch','books'],['静かに運ぼう','Quiet delivery','carry','books'],['しおりを追え','Bookmark chase','chase','notebook'],['本の山をたおすな','Book balance','balance'],['図書ワゴン','Library wagon','push','books'],['ホコリ大そうじ','Dust patrol','sweep'],['本のすき間','Between the shelves','flap'],['返却のリズム','Return-desk rhythm','rhythm'],['屋根まで本棚登り','The Towering Library','climb'] ],
  [ ['実験室の電撃','Lab sparks','dodge','shield','crystal'],['フラスコのバランス','Flask balance','balance','flask'],['結晶をねらえ','Crystal targets','aim','crystal'],['泡をキャッチ','Bubble catch','timing','splash'],['試験管を運べ','Test-tube delivery','carry','flask'],['実験グライダー','Lab glider','flap'],['こぼれた液体','Spill patrol','sweep'],['実験室のミミック','Lab mimic','duel'],['装置の上へ','Machine climb','climb'],['暴走する回路盤','Runaway Circuit','aim'] ],
  [ ['バスケット・ワン','Basket one','throw'],['体育館ハードル','Gym hurdles','hurdles'],['ドッジの特訓','Dodge training','dodge','shield','volleyball'],['リバウンドキャッチ','Rebound catch','catch','volleyball'],['移動するまと','Moving targets','aim'],['ボールを追いかけろ','Loose ball','chase','volleyball'],['マット運び','Mat delivery','push','rug'],['平均台の風','Windy beam','balance'],['ホイッスルダッシュ','Whistle dash','run'],['三列ターゲット決戦','Three-Lane Showdown','aim'] ],
  [ ['左右の太鼓','Twin drums','rhythm'],['音符のキャッチ','Note catch','catch','crystal'],['指揮者の合図','Conductor timing','timing'],['楽器は大事に','Precious instrument','carry','mic'],['音符を追え','Runaway note','chase','crystal'],['ステージを駆けろ','Stage sprint','run'],['ゆれるマイクスタンド','Mic sway','balance','mic'],['ドラム缶ジャンプ','Drum hop','climb'],['光のスポット','Spotlight dodge','dodge','shield','lantern'],['消えかけの合奏','Fading Ensemble','rhythm'] ],
  [ ['屋上グライダー','Rooftop glider','flap'],['屋根づたい','Rooftop hop','run'],['風見計のリズム','Vane rhythm','rhythm'],['強風バランス','Gust balance','balance'],['風の小包','Windborne parcel','carry','satchel'],['アンテナの先へ','Antenna climb','climb'],['流れ星をキャッチ','Shooting-star catch','timing','gem'],['空飛ぶ猫を追え','Flying-cat chase','chase'],['屋上のまと','Rooftop targets','aim'],['風見計の大暴走','Storm Vane','flap'] ],
  [ ['開幕ダッシュ','Opening dash','run'],['屋台カーを止めろ','Festival cart','brake'],['景品をキャッチ','Prize catch','catch','gem'],['金色の紙ふぶき','Golden confetti','collect'],['おまつり太鼓','Festival drums','rhythm'],['お祭りの大そうじ','Festival cleanup','sweep'],['看板のてっぺん','Banner climb','climb'],['ミミック最終勝負','Mimic rematch','duel'],['空へシュート','Sky shot','throw'],['放課後の点灯式','Festival Lighting Ceremony','aim','lantern'] ],
];


type Expansion = readonly [title: string, english: string, reading: string, family: Family, item?: ArtName, hazard?: ArtName];
// Fourteen additional short challenges per chapter draw on the sports, GP,
// Dungeons, Star Tide, RPG, Craft and Survivor systems. Each family has its own
// simulation; variants change trajectories, timing, targets and obstacle layouts.
const EXPANSIONS: readonly (readonly Expansion[])[] = [
  [
    ["校門ホームラン","Gate home run","こうもんホームラン","bat"],
    ["門前ラリー","Gate rally","もんぜんラリー","rally"],
    ["校門ドリブル","Gate dribble","こうもんドリブル","soccer"],
    ["通学路アプローチ","School-road approach","つうがくろアプローチ","golf"],
    ["GP・校門スタート","GP: gate start","GP・こうもんスタート","kart"],
    ["ダンジョンズ・門の盾","Dungeons: gate shield","ダンジョンズ・もんのたて","parry"],
    ["航路・門を越えて","Star Tide: over the gate","こうろ・もんをこえて","grapple"],
    ["RPG・門前の池","RPG: gate pond","RPG・もんぜんのいけ","fishing"],
    ["クラフト・石畳採掘","Craft: paving crystals","クラフト・いしだたみさいくつ","mining"],
    ["門前レシーブ","Gate receive","もんぜんレシーブ","volley"],
    ["忘れ物スライド","Lost-and-found slide","わすれものスライド","hurdles"],
    ["鐘楼へのひと跳び","Bell-tower leap","しょうろうへのひととび","climb"],
    ["門番の反撃修行","Gatekeeper counter drill","もんばんのはんげきしゅぎょう","parry"],
    ["帰宅便フック","Homebound hook","きたくびんフック","grapple"],
  ],
  [
    ["チョークの強打","Chalk slugger","チョークのきょうだ","bat"],
    ["教室ミニコート","Classroom mini court","きょうしつミニコート","rally"],
    ["机間ドリブル","Desk dribble","つくえかんドリブル","soccer"],
    ["廊下の一打","Hallway approach","ろうかのいちだ","golf"],
    ["GP・机間スラローム","GP: desk slalom","GP・つくえかんスラローム","kart"],
    ["ダンジョンズ・黒板の盾","Dungeons: blackboard shield","ダンジョンズ・こくばんのたて","parry"],
    ["航路・机からフック","Star Tide: desk hooks","こうろ・つくえからフック","grapple"],
    ["RPG・教室アクアリウム","RPG: classroom aquarium","RPG・きょうしつアクアリウム","fishing"],
    ["クラフト・机の結晶","Craft: desk crystals","クラフト・つくえのけっしょう","mining"],
    ["黒板前のアタック","Blackboard attack","こくばんまえのアタック","volley"],
    ["窓ぎわコイン便","Window coin run","まどぎわコインびん","collect"],
    ["消しゴムのリターン","Eraser return","けしゴムのリターン","rally"],
    ["ノートを運ぶ橋","Notebook bridge","ノートを はこぶ はし","grapple","notebook"],
    ["黒板鉱山","Blackboard mine","こくばんこうざん","mining"],
  ],
  [
    ["パン屋のフルスイング","Bakery full swing","パンやのフルスイング","bat"],
    ["おやつ返球リレー","Snack return relay","おやつへんきゅうリレー","rally"],
    ["購買部カップ","School-store cup","こうばいぶカップ","soccer"],
    ["パンかごアプローチ","Bread-basket approach","パンかごアプローチ","golf"],
    ["GP・購買カート便","GP: store cart express","GP・こうばいカートびん","kart"],
    ["ダンジョンズ・おやつ防衛","Dungeons: snack defense","ダンジョンズ・おやつぼうえい","parry"],
    ["航路・棚から棚へ","Star Tide: shelf hooks","こうろ・たなからたなへ","grapple"],
    ["RPG・お昼の釣り便","RPG: lunchtime fishing","RPG・おひるのつりびん","fishing"],
    ["クラフト・氷の倉庫","Craft: ice-store mining","クラフト・こおりのそうこ","mining"],
    ["おやつのトス","Snack toss","おやつのトス","volley"],
    ["小銭の大そうじ","Change cleanup","こぜにのおおそうじ","sweep"],
    ["閉店ドリブル","Closing-time dribble","へいてんドリブル","soccer"],
    ["ラストオーダー便","Last-order express","ラストオーダーびん","kart"],
    ["釣れたらいただきます","Catch of the day","つれたらいただきます","fishing"],
  ],
  [
    ["校庭ホームラン競争","Yard home-run challenge","こうていホームランきょうそう","bat"],
    ["校庭センターラリー","Center-court rally","こうていセンターラリー","rally"],
    ["サッカー・突破の一歩","Soccer: break through","サッカー・とっぱのいっぽ","soccer"],
    ["ゴルフ・風の一打","Golf: breeze shot","ゴルフ・かぜのいちだ","golf"],
    ["GP・校庭サーキット","GP: schoolyard circuit","GP・こうていサーキット","kart"],
    ["ダンジョンズ・砂の反撃","Dungeons: sand counter","ダンジョンズ・すなのはんげき","parry"],
    ["航路・校庭横断","Star Tide: yard crossing","こうろ・こうていおうだん","grapple"],
    ["RPG・校庭の釣り堀","RPG: yard fishing pond","RPG・こうていのつりぼり","fishing"],
    ["クラフト・校庭採石場","Craft: schoolyard quarry","クラフト・こうていさいせきじょう","mining"],
    ["バレー・校庭アタック","Volley: schoolyard attack","バレー・こうていアタック","volley"],
    ["帰宅ダッシュ・連続段差","Home Dash: stepping stones","きたくダッシュ・れんぞくだんさ","climb"],
    ["ドッジの回避リレー","Dodgeball escape relay","ドッジのかいひリレー","dodge"],
    ["サッカー・用具庫カップ","Soccer: shed cup","サッカー・ようぐこカップ","soccer"],
    ["野球・風向き勝負","Baseball: wind challenge","やきゅう・かざむきしょうぶ","bat"],
  ],
  [
    ["本棚のすき間打ち","Bookshelf batting gap","ほんだなのすきまうち","bat"],
    ["しおりラリー","Bookmark rally","しおりラリー","rally"],
    ["静かなドリブル","Quiet dribble","しずかなドリブル","soccer"],
    ["図書室アプローチ","Library approach","としょしつアプローチ","golf"],
    ["GP・本の回廊","GP: book corridor","GP・ほんのかいろう","kart"],
    ["ダンジョンズ・古書の盾","Dungeons: ancient-book shield","ダンジョンズ・こしょのたて","parry"],
    ["航路・高い本棚へ","Star Tide: high shelves","こうろ・たかいほんだなへ","grapple"],
    ["RPG・図鑑の魚","RPG: field-guide fish","RPG・ずかんのさかな","fishing"],
    ["クラフト・石の書庫","Craft: stone archive","クラフト・いしのしょこ","mining"],
    ["本を落とすな","Keep the book aloft","ほんをおとすな","volley"],
    ["司書のキャッチ修行","Librarian catch drill","ししょのキャッチしゅぎょう","catch"],
    ["図書館の月釣り","Library moon fishing","としょかんのつきつり","fishing"],
    ["書庫の守り手","Archive guardian","しょこのまもりて","parry"],
    ["返却口のワンショット","Return-slot one shot","へんきゃくぐちのワンショット","golf"],
  ],
  [
    ["結晶スラッガー","Crystal slugger","けっしょうスラッガー","bat"],
    ["実験ラリー","Experiment rally","じっけんラリー","rally"],
    ["磁力ドリブル","Magnet dribble","じりょくドリブル","soccer"],
    ["実験室のホールイン","Lab hole-in challenge","じっけんしつのホールイン","golf"],
    ["GP・実験コース","GP: lab course","GP・じっけんコース","kart"],
    ["ダンジョンズ・結晶反射","Dungeons: crystal counter","ダンジョンズ・けっしょうはんしゃ","parry"],
    ["航路・浮遊装置","Star Tide: floating devices","こうろ・ふゆうそうち","grapple"],
    ["RPG・水槽の大物","RPG: aquarium catch","RPG・すいそうのおおもの","fishing"],
    ["クラフト・結晶ラッシュ","Craft: crystal rush","クラフト・けっしょうラッシュ","mining"],
    ["実験室の反発ボール","Lab rebound ball","じっけんしつのはんぱつボール","volley"],
    ["泡の空中散歩","Bubble air walk","あわのくうちゅうさんぽ","flap"],
    ["化石を掘り出せ","Unearth the fossil","かせきをほりだせ","mining"],
    ["ロケットの航跡","Rocket trail","ロケットの こうせき","grapple","crystal"],
    ["実験室の反射鏡","Lab mirrors","じっけんしつの はんしゃきょう","parry","crystal"],
  ],
  [
    ["野球・決めろ強打","Baseball: power hit","やきゅう・きめろきょうだ","bat"],
    ["テニス・二球ラリー","Tennis: quick rally","テニス・にきゅうラリー","rally"],
    ["サッカー・体育館カップ","Soccer: gym cup","サッカー・たいいくかんカップ","soccer"],
    ["ゴルフ・インドアショット","Golf: indoor shot","ゴルフ・インドアショット","golf"],
    ["GP・体育館ジムカーナ","GP: gymkhana","GP・たいいくかんジムカーナ","kart"],
    ["ダンジョンズ・特訓の盾","Dungeons: shield drill","ダンジョンズ・とっくんのたて","parry"],
    ["航路・リング横断","Star Tide: ring crossing","こうろ・リングおうだん","grapple"],
    ["RPG・遠征の釣り","RPG: expedition fishing","RPG・えんせいのつり","fishing"],
    ["クラフト・体育館の鉱脈","Craft: gym ore vein","クラフト・たいいくかんのこうみゃく","mining"],
    ["バレー・速攻アタック","Volley: quick attack","バレー・そっこうアタック","volley"],
    ["バスケ・空中フィニッシュ","Basketball: air finish","バスケ・くうちゅうフィニッシュ","throw"],
    ["テニス・ロブの達人","Tennis: lob master","テニス・ロブのたつじん","rally"],
    ["野球・送りバント","Baseball: sacrifice bunt","やきゅう・おくりバント","bat"],
    ["バレー・つなぐ二球","Volley: keep it alive","バレー・つなぐにきゅう","volley"],
  ],
  [
    ["音速バッティング","Sonic batting","おんそくバッティング","bat"],
    ["音符のリターン","Musical-note return","おんぷのリターン","rally"],
    ["ビートでドリブル","Beat dribble","ビートでドリブル","soccer"],
    ["メロディーショット","Melody shot","メロディーショット","golf"],
    ["GP・リズムレーン","GP: rhythm lanes","GP・リズムレーン","kart"],
    ["ダンジョンズ・拍子の盾","Dungeons: rhythmic shield","ダンジョンズ・ひょうしのたて","parry"],
    ["航路・音のかけ橋","Star Tide: sound bridge","こうろ・おとのかけはし","grapple"],
    ["RPG・音楽室の釣り便","RPG: music-room fishing","RPG・おんがくしつのつりびん","fishing"],
    ["クラフト・音の原石","Craft: musical ore","クラフト・おとのげんせき","mining"],
    ["アンコールスパイク","Encore spike","アンコールスパイク","volley"],
    ["合奏のビートラッシュ","Ensemble beat rush","がっそうのビートラッシュ","rhythm"],
    ["演奏会のリバウンド","Concert rebound","えんそうかいのリバウンド","volley"],
    ["タクトの反撃","Baton counter","タクトのはんげき","parry"],
    ["ステージの一振り","Stage swing","ステージのひとふり","bat"],
  ],
  [
    ["天空ホームラン","Sky home run","てんくうホームラン","bat"],
    ["風のラリー","Wind rally","かぜのラリー","rally"],
    ["屋上ドリブル決戦","Rooftop dribble challenge","おくじょうドリブルけっせん","soccer"],
    ["雲までアプローチ","Cloud approach","くもまでアプローチ","golf"],
    ["GP・屋上スカイレーン","GP: rooftop sky lanes","GP・おくじょうスカイレーン","kart"],
    ["ダンジョンズ・風の反撃","Dungeons: wind counter","ダンジョンズ・かぜのはんげき","parry"],
    ["航路・空渡りフック","Star Tide: sky hooks","こうろ・そらわたりフック","grapple"],
    ["RPG・屋上の星釣り","RPG: rooftop star fishing","RPG・おくじょうのほしつり","fishing"],
    ["クラフト・空の結晶","Craft: sky crystals","クラフト・そらのけっしょう","mining"],
    ["空中レシーブ","Air receive","くうちゅうレシーブ","volley"],
    ["雲間のフックリレー","Cloud hook relay","くもまのフックリレー","grapple"],
    ["帰宅ダッシュ・屋根の階段","Home Dash: roof steps","きたくダッシュ・やねのかいだん","climb"],
    ["風を読むナイスショット","Read-the-wind shot","かぜをよむナイスショット","golf"],
    ["星空グライド","Starlight glide","ほしぞらグライド","flap"],
  ],
  [
    ["文化祭ホームラン","Festival home run","ぶんかさいホームラン","bat"],
    ["テニス・お祭りラリー","Tennis: festival rally","テニス・おまつりラリー","rally"],
    ["サッカー・文化祭カップ","Soccer: festival cup","サッカー・ぶんかさいカップ","soccer"],
    ["ゴルフ・屋台ホール","Golf: festival hole","ゴルフ・やたいホール","golf"],
    ["GP・文化祭グランプリ","GP: festival grand prix","GP・ぶんかさいグランプリ","kart"],
    ["ダンジョンズ・祭りの奥義","Dungeons: festival counter","ダンジョンズ・まつりのおうぎ","parry"],
    ["航路・灯りのかけ橋","Star Tide: lantern bridge","こうろ・あかりのかけはし","grapple"],
    ["RPG・お祭り釣り大会","RPG: festival fishing","RPG・おまつりつりたいかい","fishing"],
    ["クラフト・宝石屋台","Craft: gem stall","クラフト・ほうせきやたい","mining"],
    ["バレー・文化祭マッチ","Volley: festival match","バレー・ぶんかさいマッチ","volley"],
    ["サバイバー・おばけ包囲網","Survivor: ghost ring","サバイバー・おばけほういもう","dodge"],
    ["バスケ・花火シュート","Basketball: firework shot","バスケ・はなびシュート","throw"],
    ["文化祭アンコール便","Festival encore express","ぶんかさいアンコールびん","kart"],
    ["最後の星をつれ","Catch the final star","さいごのほしをつれ","fishing"],
  ],
];

function makeGame(row: Design, id: string, variant: number, boss = false, reading?: string): Original {
  const [ja, en, family, item, hazard] = row, settings = SETTINGS[family];
  const spec: ActionSpec = { ...settings, item: item ?? settings.item, hazard: hazard ?? settings.hazard, family, variant, boss,
    goal: boss ? family === 'rhythm' ? 6 : ['aim', 'catch', 'duel', 'collect', 'sweep'].includes(family) ? 4 : family === 'throw' || family === 'chase' ? 2 : 1 : settings.goal,
    seconds: boss ? 12 : settings.seconds };
  const courseChoice = family === 'rally' && id === 'cross-2' && variant === 101;
  if (courseChoice) Object.assign(spec, {
    courseChoice: true, axis: 'none',
    a: L('→ 右へ返す', '→ Return right', '→ みぎへ かえす'),
    b: L('← 左へ返す', '← Return left', '← ひだりへ かえす'),
    stick: L('守備がいない側へ', 'Return away from the defender', 'まもりが いない ほうへ'),
  });
  const cloudRelease = family === 'golf' && id === 'cross-4' && variant === 215;
  if (cloudRelease) { spec.cloudRelease = true; spec.axis = 'none'; }
  const notebookRoute = family === 'grapple' && id === 'cross-13' && variant === 126;
  if (notebookRoute) { spec.notebookRoute=true; spec.axis='none'; spec.seconds=12; spec.goal=2; }
  const rocketTrace = family==='grapple' && id==='cross-13' && variant===182;
  if(rocketTrace){spec.rocketTrace=true;spec.axis='none';spec.seconds=12;}
  const labMirror = family==='parry' && id==='cross-14' && variant===183;
  if(labMirror){spec.labMirror=true;spec.axis='none';spec.seconds=15;spec.goal=1;}
  return { id, title:L(ja,en,reading), cue: labMirror
    ? L('鏡を切り替え、すべての★へ光を届けよう！','Flip the mirrors and send light to every ★!','かがみを きりかえ、すべての ★へ ひかりを とどけよう！')
    : rocketTrace
    ? L('★から出発。番号順に一筆でなぞろう！','Draw one line from ★, following the numbers!','★から しゅっぱつ。ばんごうじゅんに ひとふでで なぞろう！')
    : notebookRoute
    ? L('橋の部品をつかみ、左から道をつなごう！','Drag bridge pieces to build a path from left to right!','はしの ぶひんを つかみ、ひだりから みちを つなごう！')
    : cloudRelease
    ? L('押し続けて気球を上げ、指定の雲で離そう！', 'Hold to raise the balloon. Release at the marked cloud!', 'おしつづけて ききゅうを あげ、しるしの くもで はなそう！')
    : courseChoice
    ? L('「返せ！」で守備がいない側へ', 'On “Return!”, choose the open side', '「かえせ！」で まもりが いない ほうへ') : settings.cue, genre: boss ? 'boss' : family === 'rhythm' ? 'rhythm' : 'motion',
    icon: settings.icon, seconds: spec.seconds, boss: boss || undefined, quick: true,
    action: spec, mechanic: makeActionMechanic(spec) };
}

export const ACTION_CHAPTERS: readonly Original[][] = CHAPTERS.map((games, chapter) => [
  ...games.slice(0, -1).map((row, index) => makeGame(row, `action-${index + 1}`, chapter * 3 + index)),
  ...EXPANSIONS[chapter].map(([ja, en, hira, family, item, hazard], index) =>
    makeGame([ja, en, family, item, hazard], `cross-${index + 1}`, 100 + chapter * 14 + index, false, hira)),
  makeGame(games[games.length - 1], 'action-10', chapter * 3 + 9, true),
]);
