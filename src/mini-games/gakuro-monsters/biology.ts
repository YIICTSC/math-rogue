import {validAnnexWildCaptures,type AnnexWildCaptures} from './annexWild'
import {isLegend,legendSpecies,type LegendId} from './legendaryResearch'
import {validRegionalAnnex,type RegionalAnnexIndex} from './regionalAnnex'
import {validSideEventRecords} from './sideEvents'
import {fieldIsVisible,validFieldCaptures,type FieldCaptures} from './fieldSpawns'
import {craterLinks,craterObservations,craterWalkable,type CraterObservationId} from './craterAnnex'
import {ridgeObservations,ridgeWalkable} from './forestAnnex'
import {batFamily,batSolution,batSpecies} from './batSpecies'
import {coneFamily,coneSpecies} from './coneSpecies'
import {expansionSpecies,expansionFamilies,type ExpansionId} from './expansionSpecies'
import {expansionMoveNames} from './expansionMoveNames'
import {expansionMoveEffects} from './expansionMoveEffects'
import {isStarterEvolution,starterEvolutionRoot,starterEvolutionSpecies,type StarterEvolutionId} from './starterEvolutions'
import {validReports,restoreReports,type Reports} from './clubReports'
import {validSilkTrail, restoreTrail, type SilkTrail} from './silkTrail'
import {CardType, type Card} from '../../types'
import {getCardDamage, getCardPlayCost} from '../../utils/cardDamage'

export const species = {
  ember: ['ヒバナリ','炎','岩の上で足踏み。尾の火花で仲間を呼ぶ。','火傷を重ねて速攻','blaze',29],
  leaf: ['コノハネ','草','朝露を角に集め、乾いた芽へ水を運ぶ。','回復と連続攻撃','grove',35],
  aqua: ['アワヒレ','水','流れの速い川で、泡を鎧にして眠る。','守りを攻撃に変える','tide',33],
  silk: ['イトマユ','虫','葉の裏で糸を張る。夜露が集まると虹色に光る。','毒と弱体の糸','wing',26],
  blaze: ['ホムラドリ','炎','熱い上昇気流に翼をのせ、遠くの山へ渡る。','炎上と大技','homuragale',43],
  grove: ['モリツノ','草','巨木のような角に、小さな鳥たちが巣をつくる。','森を育む長期戦','morikozue',50],
  tide: ['シオナギ','水','満潮に歌う。大きな波さえ鎮める低い声。','潮をためて反撃','shiosuberi',47],
  wing: ['アヤバネ','虫','翅の鮮やかな眼状紋で天敵を驚かす。','毒と一撃離脱','',39],
  glint: ['コモレッコ','光','木の根もとで光って仲間の返事を待つ。強い光に弱い。','弱体を光の力に','lantern',31],
  lantern: ['トウロウガ','光','金の灯りを翅で包み、迷った仲間を森の奥へ導く。','弱体と光の連鎖','',45],
  spore: ['キノコモリ','菌','落ち葉を横歩きで進み、振動を感じると赤い傘の下に隠れる。','胞子を育てて吸収','cap',37],
  cap: ['タケトリデ','菌','木の皮のよろいで仲間を守る。大きな傘は雨の日の休み場。','毒を育てる重装甲','',54],
  ripple: ['ツユオト','水','波紋で透き通ったかさを鳴らす。二本のひもで流れを読む。','澄んだ音で浄化・反撃','chime',38],
  chime: ['ミナモベル','水','水面に浮かぶ鈴。澄んだ音で水のにごりを払い、仲間を癒やす。','防御・浄化・回復と反撃','',53],
  reed: ['アシブエ','水','長いあしで川底をつかみ、羽を鳴らして魚の群れを追う。','攻撃をつなぎ急流を作る','crane',32],
  crane: ['ヨシツル','水','川辺のアシにまぎれ、羽音で水路を飛ぶ仲間に合図する。','速攻と連続技','',49],
  geode: ['イシツブ','岩','しまの間の結晶で光を返す。丸まると小石そっくり。','守って蓄え、反撃する','basalt',42],
  basalt: ['ゴウガン','岩','両腕の結晶に光を蓄える。地鳴りで仲間に危険を伝える。','守りを持ち越す堅い岩の鎧','',61],
  mole: ['ホリヒゲ','岩','鼻先で地面の変化を読み、青い爪でトンネルを掘る。','相手を弱らせ、手数で押す','miner',34],
  miner: ['ドリモグ','岩','地層の模様が浮かんだ爪で小石をかき分ける。','弱体から掘り進む連撃','',50],
  spark: ['ピカリス','雷','ほお袋に電気をため、しっぽを伸ばして光の道を調べる。','小さな放電をつなぐ速攻','volt',32],
  volt: ['ライリス','雷','青いほお袋が明滅すると、街の明かりと同じリズムで空を舞う。','低コスト攻撃と連鎖放電','',49],
  coil: ['コイラ','雷','ぜんまいの殻を巻きながら、切れ目のない道を一周する。','充電して攻守を切り替える','dynamo',41],
  dynamo: ['デンメカ','雷','殻の中の発電機から小さな光の粒を生み、仲間に分ける。','電光の粒を生む、充電と連鎖','',59],
  spring: ['ユノユラ','炎','あたたかい湯から出ると、冷たい岩にのって体を休める。','湯けむりで防御と回復','geyser',42],
  geyser: ['フンセン','炎','湯の花に囲まれた岩棚で、白い蒸気の襟をふくらませる。','蒸気の反撃と回復','',62],
  cinder: ['スミイモリ','炎','しっぽの先に小さな火をともし、暗い道に光る足あとを残す。','火傷と高火力の反動技','caldera',36],
  caldera: ['カザンショウ','炎','背中の小さな火口に熱をためる。力を使い切ると温泉で休む。','自分のHPと引き換えに大噴火','',57],
  fluff: ['ユキマリ','氷','大きな足で氷をすべり、ふかふかの雪でぴたりと止まる。','軽やかな守りと凍結','drift',41],
  drift: ['ハクトセ','氷','長い耳で風の音を聞き分け、吹雪の中から家族を見つける。','吹雪で凍結、雪で回復','',60],
  floe: ['コオラッコ','氷','流れがおだやかな浅瀬に氷の石をあて、細い氷の道をつくる。','氷の盾で長期戦','berg',44],
  berg: ['ラッコウリ','氷','大きな氷の盾をいかだにして、流された子どもたちを岸に運ぶ。','凍結と堅い守り','',65],
  wisp: ['ホタルメ','魔','星の光で花びらの羽を広げ、石板に小さな星座を描く。','精霊召喚と守り','bloom',40],
  bloom: ['セイカラン','魔','月の満ちる夜にだけ花をひらき、迷った精霊に帰り道を示す。','召喚で次の一撃を強化','',63],
  veil: ['カゲフク','魔','遺跡の森にすむ。月明かりに羽の三日月を映すと、もう一羽の姿が浮かぶ。','幻影で攻撃をかわす','eclipse',39],
  eclipse: ['ヨルミヅキ','魔','宙をめぐる三日月の輪から星の精霊を呼び、古い森を守ってきた。','幻影と星の連携','',61],
  scale: ['イワコロネ','岩','渦巻きの化石を背負った古代生物。水の引いた道を選んで石を動かす。','重い甲羅で防御','shell',45],
  shell: ['チソウガメ','岩','いくつもの地層が重なる大きな甲羅。背中の池には小さな生き物が暮らす。','地層の守りと水の技','',68],
  fang: ['ソラキバ','魔','強い流れが水車を回すと、額の星が石門といっしょに光る。','雷の一撃と古代の鱗','wyrm',40],
  wyrm: ['リュウセイリュウ','魔','かつて空の遺跡を守っていた大型竜。なかまと心を重ねると、翼は黄金に輝く。','魔力２で共鳴覚醒','',63],
  // Original Learning Rogue elementary foes (constants.ts): the relationship
  // and conservation story are specific to this minigame, not the main RPG.
  chalk: ['チョークの精','光','夜の黒板に絵を描く小さな妖精。鏡のような模様を描くと、安心して近づいてくる。','守りの線から星よび','golem',38],
  golem: ['チョーク・ゴーレム','岩','黒板の精のまわりにたくさんのチョークが集まった姿。粉を固めて絵を守る。','白い壁で守って反撃','',63],
  oak: ['トコヨジカ','草','消えた森の灯を見守る古代の鹿。カシの実をたくわえ、枝角に宿る光で道を照らす。','種を３つまでためて、光か守りに変える','',61],
  crab:['ナミコガニ','水','満ち引きに合わせて砂と岩の間を歩く。背中に白い月が浮かぶ。','干潟で潮石を使うと２つの道へ','',48],
  pincer:['ツキバサミ','水','引き潮で現れる貝を、三日月形の大きなはさみで割る。','弱体と連続攻撃','',62],
  bulwark:['カサダテガニ','岩','波に向けてかさのような甲羅を立て、小さな仲間を守る。','反撃と防御からの一撃','',69],
  schoolwyrm:['校舎の古龍','岩','開校以来、地下に眠っていたドラゴン。背びれは赤い屋根、うろこは光る五つの窓に似ている。','強振の前に防御４を用意すると揺れが弱まる','',57],
  stray:['野良犬','草','腹をすかせて校庭を歩く犬。小さな耳を立て、塀の切れ目をぬけて木かげで休む。','身を守り、反撃のあとに駆け出す','',43],
  crow:['意地悪なカラス','光','光るものにひかれるカラス。羽ばたいた後は翼を広げたまま塀を飛び越える。','手札を整えてから急降下','',38],
  hornet:['スズメバチ','光','羽を動かしながら同じ位置にとどまり、向きを変えて飛ぶ姿を記録。実物には近づかず、大人に知らせよう。','一度守りを整えてから、弱体を生かす','',38],
  goldfish:['水槽の金魚','水','尾を左右に振って水を押す。この映像では、尾を広げたあともしばらく進んだ。','流れに乗って守り、傷をいやす','',42],
  gremlin:['グレムリン','魔','いたずら好きの小悪魔。機械の記録を入れ替えたあと、２本の足で逃げ出した。','弱体にして攻撃札を先頭に呼びよせる','',39],
  caddis:['イシツヅリ','虫','糸で小石をつないだ筒を背負う。水草の根のかげで、次の石を選んでいる。','守りをほどいて一撃に','weaver',36],
  weaver:['カワオリバ','虫','石の筒を出て、透き通るはねを広げる。水面に糸の輪を残して飛び立つ。','守りを攻撃に変えて幻影でかわす','',51],
  rootlet:['ネツナギ','草','水の中で根を広げ、流れをゆるめる。小石のすき間から芽がのぞく。','種をためて回復と弱体を選ぶ','reedveil',37],
  reedveil:['ミオノスダレ','草','すだれのような根が水路をこす。小さな仲間はその下で強い流れをしのぐ。','種を守りに変えて浄化','',54],
  twinfin:['フタヒラ','雷','２枚のうすい羽で、回路室の光と床のゆれを感じ取る。','充電と振動を重ねて攻撃','layerbee',34],
  layerbee:['カサネバチ','雷','２枚の大きな羽をぴたりと重ねると、鈴のような音がひびく。','両方をそろえて大技と守り','',51],
  pendhorn:['フリコヅノ','虫','左右の角の先に小さな振り子がある。別々の合図に耳をすます。','片方の合図だけで攻撃を強化','tiltguard',38],
  tiltguard:['カタヨロイ','虫','振り子の傾きに合わせ、片側のよろいだけを開いて飛び出す。','片方だけを選んで一撃','',55],
  sledbug:['セオイムシ','虫','木の実をそりに積む。雪の上で足先を開いて、仲間の歩いたあとをたどる。','１組積んだ小そりに防御で１組追加','fanfoot',38],
  fanfoot:['オウギグツ','虫','足先が扇のように広がる。小さな足あとを見つけると、荷を積んだそりを止める。','防御３で１組ずつ積む大運搬','',56],
  ...coneSpecies,
  ...batSpecies,
  starroller:['ホシコロ','虫','苔の玉を後ろ脚で転がす。ときどき玉の上で回り、夜空の光の帯を確かめる。','身を丸めて反撃し、連撃で勢いをつける','skybeetle',39],
  skybeetle:['テンキュウコガネ','虫','大きな苔玉を押して進む。道が曲がると、夜空の光の帯を見て向きを直す。','守りを残したまま、連撃の最後に大回転','',56],
  glidlet:['マクヒラ','草','石門の木立にすむ。ろっ骨で広げた膜の前のふちに、前あしをつけて滑空する。','攻撃予告には着地で守り、補助予告には滑空で攻める','skysail',40],
  skysail:['ソラオウギ','草','扇形の膜で谷を渡る。木に着く直前、膜から前あしを離して幹へ伸ばす。','予告を読み、大滑空で攻守を切り替える','',57],
  ...expansionSpecies,
  ...starterEvolutionSpecies,
  ...legendSpecies,
} as const
export type Id=keyof typeof species
export const ids=Object.keys(species) as Id[]
export const starters:Id[]=['ember','leaf','aqua']
export const name=(id:Id)=>species[id][0]
export const nextForm=(id:Id)=>species[id][4]
export const nicknameLimit=12
/** Normalize display text, never turn it into a key. Count code points, not UTF-16 units. */
export function normalizeNickname(value:string) {
 const clean=value.replace(/\s+/gu,' ').replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu,'').trim().replace(/ +/g,' ').normalize('NFC')
 return Array.from(clean).slice(0,nicknameLimit).join('').trim()
}

export type Friend={id:Id;battleWins?:number;variant?:true;nickname?:string;favorite?:true; xp:number; bond:number; pick:number; nature:number; slots?:Slots}
export const friend=(id:Id):Friend=>({id,xp:0,bond:0,battleWins:0,pick:0,nature:Math.floor(Math.random()*3)})
export const level=(p:Friend)=>Math.min(20,1+Math.floor(p.xp/10))
export const life=(p:Friend)=>species[p.id][5]+2*(level(p)-1)+(p.nature===2?3:0)
export const nature=['勇敢','慎重','元気']
// Legacy records lacked the tally: credit up to three from existing growth.
export const trainingWins=(p:Friend)=>p.battleWins??Math.min(3,p.bond,Math.floor(p.xp/15))
function recordTrainingWin(p:Friend){p.battleWins=Math.min(1e8,trainingWins(p)+1)}
export function evolutionRequirements(id:Id){
 if(!nextForm(id))return
 if(id==='chalk')return {level:3,wins:0,bond:2}
 if(id==='blaze'||id==='grove'||id==='tide')return {level:12,wins:9,bond:3}
 if(isStarterEvolution(id))return {level:16,wins:14,bond:4}
 const middle=ids.some(other=>nextForm(other)===id)
 return {level:middle?12:8,wins:middle?9:6,bond:2}
}
export function canEvolve(p:Friend){
 const rule=evolutionRequirements(p.id)
 return !!rule&&level(p)>=rule.level&&trainingWins(p)>=rule.wins&&p.bond>=rule.bond
}

import type {FieldMoveCue} from './fieldBattleEffects'

type Effect=FieldMoveCue['kind']
export type Move={glide?:'grip'|'reach'|'both';packed?:0|1;sense?:'both'|'one';pulse?:boolean;spendGuard?:number;seedHeal?:number;seedWeak?:boolean;quake?:boolean;seed?:number;sprout?:number;shelter?:number;mana?:number;element?:Element;breath?:boolean;summon?:boolean;mirage?:boolean;freeze?:boolean;burn?:number;recoil?:number;charge?:number;discharge?:boolean;generate?:boolean;chain?:boolean;cleanse?:boolean;counter?:number;flash?:boolean;absorb?:boolean}&Pick<Card,'name'|'cost'|'damage'|'block'|'draw'|'poison'|'weak'|'heal'|'damageBasedOnBlock'|'damagePerCardPlayed'|'damagePerAttackPlayed'|'exhaust'|'description'|'type'>
function move(name:string,cost:number,damage:number,block=0,extra:Partial<Move>={},description=''):Move{
 return {name,cost,damage,block,type:damage?CardType.ATTACK:CardType.SKILL,...extra,description}
}
// Slot identities 0–3 carry over. Each branch grows a new tool and a finisher.
const crabMoves=[move('ちびばさみ',1,6),move('砂のかべ',1,0,7),move('砂にもぐる',0,0,2,{draw:1}),move('波に乗る',1,5,3,{element:'水'})]
const crescent=move('貝割り',1,8,0,{weak:1}),canopy=move('波よけ',1,0,8,{counter:5},'反撃５')
const families={
 glidlet:[
  move('枝けり',1,5,1),
  move('幹に着地',1,0,5,{glide:'grip'},'相手の攻撃予告で守り＋４'),
  move('風を読む',0,0,2,{draw:1},'１枚引く'),
  move('すきま滑空',1,5,0,{glide:'reach'},'相手の補助予告で威力＋４'),
  move('木立の旋回',1,4,2,{glide:'grip'},'相手の攻撃予告で守り＋４'),
  move('扇の大滑空',2,11,3,{glide:'both',exhaust:true},'攻撃予告なら守り＋４、補助予告なら威力＋４。一戦に１回')
 ],
 starroller:[
  move('苔玉押し',1,5,1),
  move('まるまり返し',1,0,5,{counter:4},'次の攻撃に反撃４'),
  move('向き直り',0,1,1,{draw:1},'１枚引き、連撃の起点に'),
  move('一直線ころがり',1,4,0,{damagePerAttackPlayed:2},'このターンの先行攻撃１回につき＋２'),
  move('星帯の構え',1,0,6,{counter:7},'次の攻撃に反撃７。反撃は重ならない'),
  move('天球大回転',2,10,4,{damagePerAttackPlayed:3,exhaust:true},'このターンの先行攻撃１回につき＋３。一戦に１回')
 ],
 earbat:batFamily(move),
 conelet:coneFamily(move),
 sledbug:[
  move('雪押し',1,5),move('広足がまえ',1,0,8),move('荷ならし',0,0,2,{draw:1}),
  move('小そり便',1,3,0,{packed:1},'積載１組。防御３で１組追加。１組＋４'),
  move('雪道を固める',1,5,4),
  move('扇足の大運搬',2,10,0,{packed:0,exhaust:true},'空荷。防御３で１組、最大２組。１組＋４')],
 twinfin:[
  move('灯点し',1,5,0,{charge:1},'充電＋1'),move('羽の壁',1,0,7),
  move('光集め',0,0,0,{charge:1,draw:1},'充電＋1'),
  move('重ね拍',1,4,2,{sense:'both',pulse:true},'振動印・両方＋4 消灯'),
  move('静かな共鳴',1,7,0,{sense:'both'},'両方＋4 消灯'),
  move('重奏の大羽',2,12,4,{sense:'both',pulse:true,exhaust:true},'振動印・両方＋4 消灯')],
 pendhorn:[
  move('角灯り',1,5,0,{charge:1},'充電＋1'),move('片盾',1,0,7),
  move('振り子打ち',1,4,2,{sense:'one',pulse:true},'振動印・片方＋4 消灯'),
  move('無音づき',1,6,0,{sense:'one'},'片方＋4 消灯'),
  move('光分け',0,0,0,{charge:1,draw:1},'充電＋1'),
  move('片翼の一振り',2,13,0,{sense:'one',exhaust:true},'片方＋4 消灯')],
 caddis:[
  move('小石押し',1,6),move('石囲い',1,0,7),move('糸巻き',0,0,2,{draw:1}),
  move('ほどいて飛ぶ',1,5,0,{spendGuard:6},'防御を最大６使い、同じだけ加算'),
  move('継ぎ石',2,7,7),move('石織り旋回',2,11,0,{spendGuard:6,mirage:true,exhaust:true},'防御を最大６使い、同じだけ加算')
 ],
 rootlet:[
  move('根押し',1,5,0,{seed:1},'種＋１'),move('砂受け',1,0,6,{seed:1},'種＋１'),
  move('根分け',0,0,0,{seed:1,draw:1},'種＋１'),move('こし水',1,5,0,{seedHeal:3},'種をすべて使い、１個につき３回復'),
  move('根の絡み',2,9,0,{weak:1,seedWeak:true},'種をすべて使い、１個につき弱体＋１'),
  move('水路のれん',2,8,5,{shelter:3,cleanse:true,exhaust:true},'浄化・種をすべて使い、１個につき防御＋３')
 ],
 crab:[...crabMoves,crescent,canopy],
 pincer:[...crabMoves,crescent,move('月の連刃',2,14,0,{damagePerAttackPlayed:5,exhaust:true},'先に攻撃すると加算')],
 bulwark:[...crabMoves,canopy,move('大がさ返し',2,8,4,{damageBasedOnBlock:true,exhaust:true},'守りを加算')],
 ember:[move('火の粉',1,5,0,{poison:2}),move('炭の盾',1,1,6),move('火走り',0,3,0,{draw:1}),move('追い火',1,5,0,{damagePerAttackPlayed:3},'攻撃ごと+3'),move('爆ぜる火種',2,12,0,{poison:3}),move('炎の翼',2,17,5,{exhaust:true})],
 leaf:[move('若葉斬り',1,6),move('葉の傘',1,0,7,{heal:2}),move('新芽',0,1,2,{draw:1}),move('つる伸ばし',1,4,0,{damagePerCardPlayed:3},'使用ごと+3'),move('光合成',2,9,4,{heal:6}),move('樹冠の角',2,15,6,{heal:4,exhaust:true})],
 aqua:[move('水流',1,6,2),move('泡の鎧',1,0,8),move('潜水',0,0,3,{draw:1}),move('波返し',1,3,0,{damageBasedOnBlock:true},'守りを加算'),move('湧き水',2,7,6,{heal:6}),move('大潮',2,12,5,{damageBasedOnBlock:true,exhaust:true},'守りを加算')],
 silk:[move('毒針',1,3,0,{poison:4}),move('糸の壁',1,0,6,{weak:1}),move('しびれ糸',0,1,0,{weak:1,draw:1}),move('森の奇襲',1,7),move('まゆの罠',2,6,3,{poison:6}),move('虹色の風',2,11,6,{poison:5,exhaust:true})],
 glint:[move('点滅',1,4,0,{weak:1}),move('木陰の灯',1,0,6,{draw:1}),move('ひとすじの光',0,2,0,{flash:true},'弱体に+4'),move('明滅の輪',1,5,0,{flash:true},'弱体に+4'),move('こだまの灯',2,9,2,{weak:2,draw:1}),move('星明かり',2,14,4,{flash:true,exhaust:true},'弱体に+4')],
 spore:[move('胞子まき',1,2,1,{poison:3}),move('根の盾',1,0,8,{poison:1}),move('落ち葉の罠',0,1,0,{poison:1}),move('菌糸の爪',1,7,0,{absorb:true},'毒の数だけ回復'),move('森の循環',2,11,3,{absorb:true},'毒の数だけ回復'),move('大樹の傘',2,10,10,{absorb:true,exhaust:true},'毒の数だけ回復')],
 ripple:[move('鈴の波',1,5,2),move('水鏡の構え',1,0,6,{counter:4},'次の攻撃に反撃4'),move('澄んだ音',0,0,2,{cleanse:true,draw:1},'毒・弱体・火傷・凍結を浄化'),move('波紋返し',1,4,0,{damageBasedOnBlock:true},'守りを加算'),move('清流の歌',2,6,4,{heal:4,cleanse:true},'毒・弱体・火傷・凍結を浄化'),move('水鏡の鐘',2,9,7,{heal:4,counter:6,exhaust:true},'次の攻撃に反撃6')],
 reed:[move('かわせみ突き',1,6),move('アシのしなり',1,2,6),move('早瀬',0,3,0,{draw:1}),move('流れ矢',1,5,0,{damagePerAttackPlayed:4},'攻撃ごと+4'),move('笛の合図',2,10,3,{draw:1,weak:1}),move('奔流の舞',2,14,5,{damagePerAttackPlayed:4,exhaust:true},'攻撃ごと+4')],
 geode:[move('小石打ち',1,5,1),move('石の盾',1,0,7),move('結晶集め',0,0,3,{draw:1}),move('大地の力',1,3,0,{damageBasedOnBlock:true},'守りを加算'),move('岩石反撃',2,0,6,{counter:10},'次の攻撃に反撃10'),move('地殻振動',2,14,5,{counter:12,exhaust:true},'次の攻撃に反撃12')],
 mole:[move('穴ほり',1,5),move('地層のかべ',1,0,6,{weak:1}),move('ひげ探知',0,2,0,{weak:1,draw:1}),move('青い爪',1,5,0,{flash:true},'弱体の相手に+4'),move('砂けむり',2,9,3,{weak:2}),move('岩盤ドリル',2,13,3,{damagePerAttackPlayed:4,exhaust:true},'攻撃ごと+4')],
 spark:[move('しっぽ打ち',1,5,0,{charge:1},'充電+1'),move('静電毛',1,0,6,{charge:1},'充電+1'),move('ほお袋',0,0,0,{generate:true},'粒を生成'),move('火花つなぎ',1,4,0,{chain:true},'連鎖+2'),move('ほとばしり',1,5,0,{discharge:true},'放電×2'),move('青天の雷',2,12,0,{chain:true,discharge:true,exhaust:true},'連鎖+2 放電×2')],
 coil:[move('からの回転',1,5,0,{charge:1},'充電+1'),move('粒の盾',1,0,5,{generate:true},'粒を生成'),move('ぜんまい',0,0,2,{charge:2},'充電+2'),move('電光リレー',1,5,0,{discharge:true,chain:true},'連鎖+2 放電×2'),move('電磁の輪',1,5,3,{charge:1,generate:true},'充電+1 粒を生成'),move('大発電',2,12,4,{discharge:true,generate:true,exhaust:true},'放電×2 粒を生成')],
 spring:[move('ひれ打ち',1,6),move('湯けむり',1,0,6,{heal:2}),move('ひと涼み',0,0,2,{cleanse:true},'状態を浄化'),move('あついしずく',1,4,0,{burn:2}),move('湯の花',2,7,5,{heal:4}),move('大間欠泉',2,13,4,{counter:5,exhaust:true},'次の攻撃に反撃5')],
 cinder:[move('炭のつめ',1,6),move('火山灰',1,0,7,{weak:1}),move('火の足あと',0,0,1,{burn:1}),move('熱風',1,5,0,{burn:2}),move('噴火',2,16,0,{recoil:5}),move('大噴火',2,19,0,{burn:2,recoil:7,exhaust:true})],
 fluff:[move('雪足',1,6),move('わた雪',1,0,7),move('雪ごもり',0,0,2,{cleanse:true},'浄化'),move('雪のこな',1,5,0,{freeze:true}),move('雪にかくれる',1,0,5,{heal:3}),move('耳の吹雪',2,15,3,{freeze:true,exhaust:true})],
 floe:[move('ひれ押し',1,6),move('氷の盾',1,0,9),move('流氷の休み場',1,0,5,{heal:3}),move('凍る流れ',1,5,0,{freeze:true}),move('氷山押し',2,9,5),move('凍波の盾',2,11,8,{freeze:true,exhaust:true})],
 wisp:[move('芽の先',1,6),move('花のしずく',1,0,5,{heal:2}),move('花の精霊',1,0,4,{summon:true}),move('星あかり',1,6,2),move('光の花粉',1,0,3,{mirage:true}),move('花ひらく夜',2,15,0,{heal:6,exhaust:true})],
 veil:[move('羽打ち',1,6),move('幻影生成',1,0,3,{mirage:true}),move('星よび',1,0,4,{summon:true}),move('幻惑',1,5,0,{weak:1}),move('月の影',2,10,0,{mirage:true}),move('幻想領域',2,16,0,{mirage:true,exhaust:true})],
 scale:[move('石の足音',1,6),move('甲羅のかべ',1,0,8),move('地層の水',1,4,4,{element:'水'}),move('化石の渦',1,5,0,{weak:1}),move('岩のなだれ',2,10,5),move('うず潮の池',2,14,6,{element:'水',exhaust:true})],
 gremlin:[move('二歩とび',1,5,1),move('目くらましの耳',1,0,5,{weak:1},'弱体１'),move('いたずら札',0,0,0,{weak:1,draw:1},'弱体１'),move('記録の入れ替え',1,0,2,{summon:true},'精霊をよび、攻撃札を先頭へ'),move('すきまの光',1,5,0,{flash:true},'弱体の相手に+4'),move('大いたずら',2,12,0,{flash:true,mirage:true,exhaust:true},'弱体の相手に+4')],
 hornet:[move('羽音',1,5,2),move('空中停止',1,0,7,{draw:1}),move('進路変更',0,0,0,{weak:1},'弱体１'),move('旋回',1,4,4),move('光のうず',1,7,0,{weak:1},'弱体１'),move('黄金の軌跡',2,12,0,{weak:2,exhaust:true},'弱体２')],
 goldfish:[move('ひれ打ち',1,5,2),move('水のゆりかご',1,0,5,{heal:2}),move('すいすい',0,0,2,{draw:1}),move('流れに乗る',1,4,0,{damageBasedOnBlock:true},'守りを加算'),move('水草のかげ',1,0,7,{heal:3}),move('錦の波',2,11,5,{heal:5,exhaust:true},'回復５')],
 stray:[move('かけっこ',1,5,2),move('立ち耳',1,0,5,{counter:3},'反撃３'),move('においを追う',0,0,2,{draw:1}),move('ひなたぼっこ',1,0,3,{heal:3}),move('草むらダッシュ',1,4,0,{damageBasedOnBlock:true},'守りを加算'),move('校庭一周',2,12,6,{counter:5,exhaust:true},'反撃５')],
 crow:[move('羽ばたき',1,6),move('風を読む',1,0,5,{draw:1}),move('光る名札',0,0,0,{draw:2}),move('目くらまし',1,4,0,{weak:1},'弱体１'),move('急降下',1,4,0,{damagePerCardPlayed:3},'先に使った枚数×３を加算'),move('銀のつばさ',2,10,3,{damagePerCardPlayed:4,exhaust:true},'先に使った枚数×４を加算')],
 schoolwyrm:[move('しっぽ打ち',1,6),move('瓦のよろい',1,0,7),move('校内放送',0,0,2,{draw:1}),move('窓あかり',1,5,0,{element:'光',weak:1},'光・弱体１'),move('チャイム',2,8,5,{cleanse:true},'状態異常を浄化'),move('校舎の強振',2,19,0,{quake:true,exhaust:true},'相手の防御４以上で威力が６に下がる')],
 // Based on the main game's OAK_SEED and GREAT_OAK, but uses seeds
 // instead of the garden. The guardian is original to this investigation.
 oak:[move('種まき',1,4,0,{seed:1},'種＋1'),move('カシの種',1,0,3,{seed:2},'種＋2'),move('葉のしずく',0,0,0,{draw:1,seed:1},'種＋1'),move('樹冠の光',1,4,0,{sprout:3},'種×3を加算'),move('根の道',2,7,2,{shelter:3},'種×3を防御に'),move('大樹のカシ',2,0,5,{shelter:10,exhaust:true},'種×10を防御に')],
 chalk:[move('白い線',1,5,2),move('粉の壁',1,0,6,{counter:3},'次の攻撃に反撃3'),move('下書き',0,0,2,{draw:1}),move('星の落書き',1,0,3,{summon:true}),move('一筆書き',2,7,3,{damageBasedOnBlock:true},'守りを加算'),move('石灰の城',2,12,9,{counter:8,exhaust:true},'次の攻撃に反撃8')],
 fang:[move('竜の爪',1,6),move('古代の鱗',1,0,8),move('魔力蓄積',1,0,6,{mana:1}),move('竜の咆哮',1,5,0,{mana:1,element:'雷'}),move('天空への飛翔',2,11,3,{element:'魔'}),move('流星の翼',2,13,3,{element:'炎'})],
}
const line={glidlet:'glidlet',skysail:'glidlet',starroller:'starroller',skybeetle:'starroller',earbat:'earbat',sonarwing:'earbat',conelet:'conelet',skycone:'conelet',sledbug:'sledbug',fanfoot:'sledbug',twinfin:'twinfin',layerbee:'twinfin',pendhorn:'pendhorn',tiltguard:'pendhorn',caddis:'caddis',weaver:'caddis',rootlet:'rootlet',reedveil:'rootlet',gremlin:'gremlin',hornet:'hornet',goldfish:'goldfish',stray:'stray',crow:'crow',schoolwyrm:'schoolwyrm',crab:"crab",pincer:"pincer",bulwark:"bulwark",oak:"oak",chalk:'chalk',golem:'chalk',ember:'ember',blaze:'ember',leaf:'leaf',grove:'leaf',aqua:'aqua',tide:'aqua',silk:'silk',wing:'silk',glint:'glint',lantern:'glint',spore:'spore',cap:'spore',ripple:'ripple',chime:'ripple',reed:'reed',crane:'reed',geode:'geode',basalt:'geode',mole:'mole',miner:'mole',spark:'spark',volt:'spark',coil:'coil',dynamo:'coil',spring:'spring',geyser:'spring',cinder:'cinder',caldera:'cinder',fluff:'fluff',drift:'fluff',floe:'floe',berg:'floe',wisp:'wisp',bloom:'wisp',veil:'veil',eclipse:'veil',scale:'scale',shell:'scale',fang:'fang',wyrm:'fang'} as const
// Family-local slots keep saved decks stable. Both battle modes use these cards.
function expansionMoves(f:typeof expansionFamilies[number]):readonly Move[]{
 const names=expansionMoveNames[f.family]
 return expansionMoveEffects[f.family].map((entry,index)=>{
  const {cost,damage,block,description,...effects}=entry
  return move(names[index],cost,damage,block,{element:f.element,...effects},description)
 })
}
const expansionDecks=new Map<ExpansionId,readonly Move[]>()
for(const family of expansionFamilies){
 const deck=expansionMoves(family)
 for(const form of family.forms)expansionDecks.set(form.id,deck)
}
const legendDecks:Record<LegendId,readonly Move[]>={
 'legend-dawnkite':[move('暁の羽根',1,8,0,{element:'炎',burn:1},'火傷1'),move('陽炎の羽衣',1,0,9,{cleanse:true},'状態異常を浄化'),move('昇風の輪',0,0,2,{draw:1},'守り＋2、1枚引く'),move('火口旋回',1,5,4,{element:'炎'},'攻撃と防御'),move('朝焼けの尾光',1,7,0,{element:'炎',burn:2},'火傷2'),move('暁照・天環',2,17,0,{element:'炎',burn:1},'火傷1')],
 'legend-tidewhale':[move('潮紋波',1,7,3,{element:'水'},'攻撃と防御'),move('凪のうた',1,0,7,{cleanse:true,heal:2},'浄化と回復2'),move('深海の息',0,0,0,{draw:1,heal:2},'1枚引く、回復2'),move('うねり返し',1,0,8,{counter:4},'反撃4'),move('渦底のしらべ',1,8,0,{element:'水',weak:1},'弱体1'),move('海原・無音波',2,15,5,{element:'水'},'攻撃と防御')],
 'legend-rootcolossus':[move('深根のつた',1,7,0,{element:'草',seed:1},'種1'),move('森の冠',1,0,10,{},'守り10'),move('倒木の芽',0,0,2,{seed:1},'種1'),move('根宮の休息',1,0,5,{heal:4,seedHeal:2},'種から回復'),move('千年の梢',1,8,0,{element:'草',weak:1},'弱体1'),move('森王・百年樹陣',2,13,3,{element:'草',sprout:2},'種を芽吹かせる')],
 'legend-aurorastag':[move('霜を蹴る',1,8,0,{element:'氷'},'氷の攻撃'),move('白稜の足跡',1,0,8,{draw:1},'1枚引く'),move('雪風を読む',0,0,3,{},'守り3'),move('三日月のこおり角',1,6,0,{element:'氷',freeze:true},'凍結'),move('白夜の反射',1,0,8,{counter:5},'反撃5'),move('極光・銀稜閃',2,15,0,{element:'氷',freeze:true},'凍結')],
 'legend-stardragon':[move('星渡り',1,8,0,{element:'雷',charge:1},'帯電1'),move('雲をすべる',1,0,8,{draw:1},'1枚引く'),move('雷紋',0,0,2,{charge:1},'帯電1'),move('流星のすじ',1,6,2,{element:'雷',chain:true},'攻撃をつなぐ'),move('瞬雷の円',1,7,0,{element:'雷',discharge:true},'放電'),move('天穹・星橋',2,16,0,{element:'雷',discharge:true},'放電')],
}
const legacyLine=(id:Id)=>isStarterEvolution(id)?starterEvolutionRoot[id]:line[id as keyof typeof line]
const starterFinisher:Record<StarterEvolutionId,Move>={
 homuragale:move('熾火つばめ',2,13,1,{element:'炎',burn:2,damagePerAttackPlayed:2,exhaust:true},'火傷２。先行攻撃１回につき威力＋２'),
 suncrest:move('暁の三日輪',2,15,2,{element:'炎',burn:3,damagePerAttackPlayed:3,exhaust:true},'火傷３。先行攻撃１回につき威力＋３'),
 morikozue:move('露の木もれ日',2,12,6,{element:'草',heal:5,draw:1,exhaust:true},'５回復し、１枚引く'),
 midorioh:move('王冠の花守り',2,14,8,{element:'草',heal:7,cleanse:true,exhaust:true},'７回復し、状態異常を浄化'),
 shiosuberi:move('入江すべり',2,10,4,{element:'水',damageBasedOnBlock:true,draw:1,exhaust:true},'ガードを威力に加算し、１枚引く'),
 uminagi:move('海原の潮門',2,13,7,{element:'水',damageBasedOnBlock:true,cleanse:true,exhaust:true},'ガードを威力に加算し、状態異常を浄化'),
}
const familyMoves=(id:Id):readonly Move[]=>isLegend(id)?legendDecks[id]:isStarterEvolution(id)?[...families[starterEvolutionRoot[id]].slice(0,5),starterFinisher[id]]:expansionDecks.get(id as ExpansionId)??families[legacyLine(id)]
// Stage two already had a fixed finisher in existing saves. Keep it usable.
export const hasFinisher=(id:Id)=>id!=='crab'&&(!nextForm(id)||id==='blaze'||id==='grove'||id==='tide'||isStarterEvolution(id))
// Archived pre-evolution pages show the form's learnable skills, not the
// current partner's evolved deck or an invented specimen.
export const formMoves=(id:Id)=>familyMoves(id).slice(0,id==='crab'?4:hasFinisher(id)?6:5)
export const moves=(p:Friend)=>familyMoves(p.id).slice(0,p.id==='crab'?4:hasFinisher(p.id)?6:level(p)>=2?5:4)
// Slots are family-local indexes, not global card IDs. Slots 0–5 remain
// stable across evolutions and old saves; 6–7 are earned common techniques.
export type Slots=[number,number,number]
const shared=[move('きずな突き',1,5,4,{},'無属性'),move('ひらめき',1,0,4,{cleanse:true,draw:2},'毒・弱体・火傷・凍結を浄化')]
// Temporary technique lives only in battle. It cannot be equipped or saved.
export const particle=8
const sparkCard=move('電光の粒',0,3,0,{charge:1,chain:true,exhaust:true},'連鎖+2 充電+1')
export const trainingTechnique=9
const trainingMoves:Record<Element,Move>={
 '炎':move('ともし火の連撃',1,7,0,{damagePerAttackPlayed:2},'先行攻撃１回につき威力＋２'),
 '水':move('しぶきの輪',1,5,3,{heal:2},'体力を２回復'),
 '草':move('朝露の庭',1,4,4,{heal:3},'体力を３回復'),
 '虫':move('羽音の合図',1,5,2,{weak:1},'弱体１'),
 '光':move('ひかりの合図',1,4,2,{draw:1},'１枚引く'),
 '菌':move('こもれび胞子',1,3,2,{poison:2},'毒２'),
 '岩':move('岩場のかまえ',1,0,7,{counter:3},'次の攻撃に反撃３'),
 '雷':move('雷光の尾',1,5,1,{charge:1},'充電＋１'),
 '氷':move('しも柱',1,5,1,{freeze:true},'相手の次の攻撃を弱める'),
 '魔':move('星図のしるし',1,6,1,{weak:1},'弱体１')
}
const trainingMoveFor=(p:Friend)=>trainingMoves[species[p.id][1]]
export const catalog=(p:Friend)=>[...familyMoves(p.id),...shared,sparkCard,trainingMoveFor(p)]
export const trainingTechniqueLevel=5
export const trainingTechniqueWins=3
export function knowsTrainingTechnique(p:Friend){
 return p.battleWins!==undefined&&!isCrab(p.id)&&!isChalk(p.id)&&
  level(p)>=trainingTechniqueLevel&&trainingWins(p)>=trainingTechniqueWins
}
export function learnedBattleTechniques(p:Friend){
 const learned=new Map<number,string>()
 if(p.id!=='crab'&&level(p)>=2)learned.set(4,familyMoves(p.id)[4].name)
 if(knowsTrainingTechnique(p))learned.set(trainingTechnique,trainingMoveFor(p).name)
 return learned
}
export const defaults=(p:Friend):Slots=>[0,1,p.pick]
export const slots=(p:Friend):Slots=>p.slots??defaults(p)
export function editable(p:Friend,study:number,index:number){
 if(index===trainingTechnique)return knowsTrainingTechnique(p)
 if(index===6)return p.bond>=2
 // Retain the technique in legacy saves without requiring the retired study menu.
 if(index===7)return study>=1||p.xp>=10
 return Number.isInteger(index)&&index>=0&&index<Math.min(moves(p).length,5)
}
export function validSlots(p:Friend,study:number,list:unknown):list is Slots{
 return Array.isArray(list)&&list.length===3&&[0,1,2].every(i=>editable(p,study,list[i]))
}
export function equip(p:Friend,study:number,list:unknown){
 if(!validSlots(p,study,list))return false
 p.slots=[...list]
 return true
}
export const styles=['balanced','rush','defense','element','combo'] as const
export type Style=typeof styles[number]
export function build(p:Friend,study:number,style:Style):Slots{
 const mastered=moves(p).length>=5
 switch(style){
  case 'balanced':return [0,1,mastered?4:3]
  case 'rush':return [0,0,3]
  case 'defense':return [1,1,p.bond>=2?6:0]
  case 'element':return [3,mastered?4:2,3]
  case 'combo':return [2,editable(p,study,7)?7:2,3]
 }
}
export const deck=(p:Friend)=>[0,1,0,2,3,...slots(p),...(p.id!=='crab'&&(level(p)>=2||isBranch(p.id))?[4]:[]),...(hasFinisher(p.id)?[5]:[]),...(knowsTrainingTechnique(p)?[trainingTechnique]:[])]
export type School='rival'|'member'|'captain'|'waterMember'|'waterCaptain'|'mineMember'|'mineCaptain'|'cityMember'|'cityCaptain'|'volcanoMember'|'volcanoCaptain'|'snowMember'|'snowCaptain'|'starsMember'|'starsCaptain'|'dragonMember'|'dragonCaptain'
export type Outcome='victory'|'caught'|'defeat'|'escape'
export const wildlife=['silk','leaf','aqua','ember','glint','spore','ripple','reed','geode','mole','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'] as const
export type Wild=typeof wildlife[number]
export type Region='school'|'forest'|'water'|'mine'|'city'|'volcano'|'snow'|'stars'|'dragon'
export type Save={
 sideEventRecords?:import('./sideEvents').SideEventRecords;
 version:3; annexWildCaptures?:AnnexWildCaptures; regionalAnnex?:RegionalAnnexIndex; volcanoArea?:'crater'; craterNotes?:CraterObservationId[]; forestArea?:'ridge'; ridgeNotes?:Array<(typeof ridgeObservations)[number]['id']>; fieldCaptures?:FieldCaptures; snowLoad?:1|2; senses?:number; redPen?:Reports; silkTrail?:SilkTrail; river?:1|2; riverTrials?:number; echo?:EchoStep; diel?:Diel; machine?:1|2; lab?:Partial<Record<LabId,1|2>>; yard?:Partial<Record<YardId,1|2>>; cellar?:1|2|3|4; shore?:Shore; walk?:number; nursery?:Partial<Record<Habitat,Nest>>; tower?:Tower; incident?:Incident; rivals?:Partial<Record<Rival,RivalHistory>>; classroom?:1|2|3|4; cup?:number; relic?:true; runes?:true; ice?:true; thermal?:true; circuit?:true; cave?:true; gates:boolean; region:Region; caught:Id[]; observed:Wild[]; alert:Wild[]; dew:boolean; x:number; y:number; roster:Friend[]; squad:number[]; seen:Id[];
 coins:number; potions:number; net:number; study:number; wins:School[]; herbs:boolean
}
export function start(id:Id):Save{
 return {version:3,gates:false,region:'school',observed:[],alert:[],dew:false,caught:[id],x:4,y:5,roster:[friend(id)],squad:[0],seen:[id],coins:30,potions:3,net:1,study:0,wins:[],herbs:false}
}
export const storageKey='learning_rogue.gakuro-monsters.v1'
export function valid(s:Save):boolean{
 const n=(x:number,limit=1e8)=>Number.isSafeInteger(x)&&x>=0&&x<=limit
 const subset=<T,>(list:T[],pool:readonly T[])=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(item=>pool.includes(item))
 return s?.version===3&&validAnnexWildCaptures(s.annexWildCaptures)&&validRegionalAnnex(s)&&validSideEventRecords(s.sideEventRecords)&&validFieldCaptures(s.fieldCaptures)&&validForestArea(s)&&validRidgeNotes(s)&&validVolcanoArea(s)&&validCraterNotes(s)&&n(s.x,14)&&n(s.y,9)&&[s.net,s.coins,s.potions,s.study].every(x=>n(x))&&s.net>=1&&s.net<=3&&
 Array.isArray(s.roster)&&s.roster.every(p=>p&&ids.includes(p.id)&&
 (p.favorite===undefined||p.favorite===true)&&
 (p.nickname===undefined||typeof p.nickname==="string"&&p.nickname.length>0&&normalizeNickname(p.nickname)===p.nickname)&&
 n(p.xp)&&n(p.bond)&&(p.battleWins===undefined||n(p.battleWins))&&n(p.nature,2)&&n(p.pick,Math.min(4,moves(p).length-1))&&(p.slots===undefined||validSlots(p,s.study,p.slots)))&&
 Array.isArray(s.squad)&&s.squad.length>0&&s.squad.length<=6&&new Set(s.squad).size===s.squad.length&&s.squad.every(i=>n(i,s.roster.length-1))&&
 subset(s.seen,ids)&&subset(s.caught,s.seen)&&s.roster.every(p=>s.caught.includes(p.id))&&
 subset(s.wins,['member','captain','rival','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain'])&&typeof s.herbs==='boolean'&&
 subset(s.observed,wildlife)&&subset(s.alert,wildlife)&&[...s.observed,...s.alert].every(id=>s.seen.includes(id))&&
 typeof s.dew==='boolean'&&(!s.dew||surveyComplete(s))&&
 typeof s.gates==='boolean'&&(!s.gates||waterOpen(s)&&waterNotes(s))&&
 (!s.wins.includes('waterMember')||s.gates)&&(!s.wins.includes('waterCaptain')||s.wins.includes('waterMember'))&&
 (s.cave===undefined||s.cave===true&&mineOpen(s)&&mineNotes(s))&&
 (!s.wins.includes('mineMember')||!!s.cave)&&(!s.wins.includes('mineCaptain')||s.wins.includes('mineMember'))&&
 (s.circuit===undefined||s.circuit===true&&cityOpen(s)&&cityNotes(s))&&
 (!s.wins.includes('cityMember')||!!s.circuit)&&(!s.wins.includes('cityCaptain')||s.wins.includes('cityMember'))&&
 (s.thermal===undefined||s.thermal===true&&volcanoOpen(s)&&volcanoNotes(s))&&
 (!s.wins.includes('volcanoMember')||!!s.thermal)&&(!s.wins.includes('volcanoCaptain')||s.wins.includes('volcanoMember'))&&
 (s.ice===undefined||s.ice===true&&snowOpen(s)&&snowNotes(s))&&
 (!s.wins.includes('snowMember')||!!s.ice)&&(!s.wins.includes('snowCaptain')||s.wins.includes('snowMember'))&&
 (s.runes===undefined||s.runes===true&&starsOpen(s)&&starsNotes(s))&&
 (!s.wins.includes('starsMember')||!!s.runes)&&(!s.wins.includes('starsCaptain')||s.wins.includes('starsMember'))&&
 (s.relic===undefined||s.relic===true&&dragonOpen(s)&&dragonNotes(s))&&
 (!s.wins.includes('dragonMember')||!!s.relic)&&(!s.wins.includes('dragonCaptain')||s.wins.includes('dragonMember'))&&
 validGlideStudy(s)&&validSkyTrace(s)&&validBatStudy(s)&&validCones(s)&&validSnowLoad(s)&&validSensors(s)&&validReports(s)&&validSilkTrail(s)&&validRiver(s)&&validDiel(s)&&validEcho(s)&&validClassroom(s)&&validCellar(s)&&validYard(s)&&validLab(s)&&validMachine(s)&&validRivals(s)&&validGrove(s)&&validSanctuary(s)&&validShore(s)&&validTower(s)&&
 (s.cup===undefined||n(s.cup,8)&&(s.cup===0||eligible(s)))&&
 (s.region==='school'||s.region==='forest'&&forestOpen(s)||s.region==='water'&&waterOpen(s)||s.region==='mine'&&mineOpen(s)||s.region==='city'&&cityOpen(s)||s.region==='volcano'&&volcanoOpen(s)||s.region==='snow'&&snowOpen(s)||s.region==='stars'&&starsOpen(s)||s.region==='dragon'&&dragonOpen(s))
}
const validForestArea=(s:Save)=>s.forestArea===undefined||s.forestArea==='ridge'&&s.region==='forest'&&ridgeWalkable(s)
const validRidgeNotes=(s:Save)=>s.ridgeNotes===undefined||Array.isArray(s.ridgeNotes)&&s.ridgeNotes.length<=ridgeObservations.length&&
 new Set(s.ridgeNotes).size===s.ridgeNotes.length&&s.ridgeNotes.every(id=>ridgeObservations.some(note=>note.id===id))&&Array.isArray(s.wins)&&forestOpen(s)
const isCraterObservation=(id:unknown):id is CraterObservationId=>craterObservations.some(note=>note.id===id)
const validVolcanoArea=(s:Save)=>s.volcanoArea===undefined||s.volcanoArea==='crater'&&s.region==='volcano'&&craterWalkable(s)
const validCraterNotes=(s:Save)=>s.craterNotes===undefined||Array.isArray(s.craterNotes)&&s.craterNotes.length<=craterObservations.length&&
 new Set(s.craterNotes).size===s.craterNotes.length&&s.craterNotes.every(isCraterObservation)&&Array.isArray(s.wins)&&volcanoOpen(s)
// Retain the original storage slot for launcher deletion. Never rewrite on read.
export function migrate(input:unknown):Save{
 if(!input||typeof input!=='object'||!('version' in input))throw new Error('Invalid journal')
 if(input.version===1){
  const legacy=input as Omit<Save,'version'|'gates'|'region'|'caught'|'observed'|'alert'|'dew'>&{version:1}
  if(!Array.isArray(legacy.roster)||!Array.isArray(legacy.seen))throw new Error('Invalid team')
  // V1 had neither trades nor releases. A current evolved form proves prior
  // ownership of the base form. A rival sighting never proves ownership.
  const caught=Array.from(new Set(legacy.roster.flatMap(p=>[...ids.filter(i=>nextForm(i)===p.id),p.id])))
  const converted:Save={...legacy,version:3,gates:false,region:'school',caught,seen:Array.from(new Set([...legacy.seen,...caught])),observed:[],alert:[],dew:false}
  if(valid(converted))return converted
 }else if(input.version===2){
  const legacy=input as Omit<Save,'version'|'gates'>&{version:2}
  const converted:Save={...legacy,version:3,gates:false}
  if(valid(converted)&&(legacy.region==='school'||legacy.region==='forest'))return converted
 }else if(input.version===3){
  const {silkTrail,redPen,senses,snowLoad,fieldCaptures,forestArea,ridgeNotes,volcanoArea,craterNotes,...base}=input as Save
  // Legacy records still refer to the original forest. Damaged coordinates
  // belonging to the optional annex can instead return to its base trail.
  const forestTerrain=forestArea==='ridge'&&validForestArea({...base,forestArea})?{...base,forestArea}:
   forestArea!==undefined&&base.region==='forest'?{...base,x:2,y:5}:base
  const terrain=volcanoArea==='crater'&&validVolcanoArea({...forestTerrain,volcanoArea})?{...forestTerrain,volcanoArea}:
   volcanoArea!==undefined&&base.region==='volcano'?{...forestTerrain,...craterLinks[0].mainArrival}:forestTerrain
  if(valid(terrain)){
   const journal=ridgeNotes!==undefined&&validRidgeNotes({...terrain,ridgeNotes})?{...terrain,ridgeNotes}:terrain
   const notes=Array.isArray(craterNotes)&&volcanoOpen(journal)?[...new Set(craterNotes.filter(isCraterObservation))]:[]
   const craterJournal=notes.length?{...journal,craterNotes:notes}:journal
   const ecology=fieldCaptures!==undefined&&validFieldCaptures(fieldCaptures)?{...craterJournal,fieldCaptures}:craterJournal
   const clean=senses!==undefined&&validSensors({...ecology,senses})?{...ecology,senses}:ecology
   const rest=snowLoad!==undefined&&validSnowLoad({...clean,snowLoad})?{...clean,snowLoad}:clean
   return restoreReports(silkTrail===undefined?rest:restoreTrail(rest,silkTrail),redPen)
  }
 }
 throw new Error('Invalid journal')
}
export function read(): Save|null{
 const raw=localStorage.getItem(storageKey)
 if(!raw)return null
 return migrate(JSON.parse(raw))
}
export function write(s:Save){
 if(!valid(s))throw new Error('記録の形式が違います')
 localStorage.setItem(storageKey,JSON.stringify(s))
}
export function record(s:Save,id:Id){
 if(!s.seen.includes(id))s.seen.push(id)
}
function own(s:Save,id:Id){
 record(s,id);if(!s.caught.includes(id))s.caught.push(id)
}
export function observe(s:Save,id:Wild,gentle:boolean){
 record(s,id)
 if(!gentle){
  if(!s.alert.includes(id))s.alert.push(id)
  return
 }
 s.alert=s.alert.filter(k=>k!==id)
 if(!s.observed.includes(id))s.observed.push(id)
}
export const surveyComplete=(s:Save)=>s.observed.includes('silk')&&s.observed.includes('leaf')
export function reportDew(s:Save,answer:string){
 if(s.dew||!surveyComplete(s)||s.region!=='school'||Math.hypot(s.x-2,s.y-2)>1.5||answer!=='dew')return false
 s.dew=true;s.coins+=25
 return true
}
export const forestOpen=(s:Save)=>s.dew&&s.wins.includes('captain')
export const waterOpen=(s:Save)=>forestOpen(s)&&s.observed.includes('glint')&&s.observed.includes('spore')
export const waterNotes=(s:Save)=>s.observed.includes('ripple')&&s.observed.includes('reed')
export const gatePoint=[7,5] as const
export type Flow='fast'|'slow'
export function routeWater(s:Save,left:Flow,right:Flow){
 if(s.region!=='water'||!waterOpen(s)||s.gates||!waterNotes(s)||Math.hypot(s.x-gatePoint[0],s.y-gatePoint[1])>1.5)return false
 if(left!=='slow'||right!=='fast')return false
 s.gates=true
 return true
}
// A side trip at the existing gate, not an extra wild mark. The paired note
// must not count towards the six original field observations for rival plans.
export const riverPair=['caddis','rootlet'] as const
export type RiverId=typeof riverPair[number]
export const riverBase=(id:Id):id is RiverId=>id==='caddis'||id==='rootlet'
export const riverForm=(id:Id)=>riverBase(id)||id==='weaver'||id==='reedveil'
export const atRiver=(s:Save)=>s.region==='water'&&s.gates&&waterOpen(s)&&waterNotes(s)&&Math.hypot(s.x-gatePoint[0],s.y-gatePoint[1])<=1.5
function validRiver(s:Save){
 if(s.riverTrials!==undefined&&(!Number.isInteger(s.riverTrials)||s.riverTrials<1||s.riverTrials>7||
    !s.gates||!riverPair.every(id=>s.seen.includes(id))))return false
 if(s.river!==undefined&&((s.river!==1&&s.river!==2)||!riverPair.every(id=>s.seen.includes(id))))return false
 if(!s.gates&&s.seen.some(riverForm))return false
 return riverPair.every(id=>{
  const evolved=nextForm(id)
  return !evolved||!s.seen.includes(evolved)||s.caught.includes(id)&&s.caught.includes(evolved)
 })
}
export function visitRiver(s:Save){
 if(!atRiver(s))return false
 for(const id of riverPair)record(s,id)
 return true
}
export function noteRiver(s:Save,choice:'roots'|'nest'){
 if(!atRiver(s)||!riverPair.every(id=>s.seen.includes(id)))return false
 if(choice==='roots'&&s.river===undefined)s.river=1
 else if(choice==='nest'&&s.river===1)s.river=2
 else return false
 return true
}
export const mineOpen=(s:Save)=>s.wins.includes('waterCaptain')
export const mineNotes=(s:Save)=>s.observed.includes('geode')&&s.observed.includes('mole')
export const cavePoint=[7,4] as const
// Optional after the stone puzzle. The sighting is the entire receipt.
export const batForm=(id:Id)=>id==='earbat'||id==='sonarwing'
export const atBatDesk=(s:Save)=>s.region==='mine'&&!!s.cave&&mineOpen(s)&&mineNotes(s)&&
 Math.hypot(s.x-cavePoint[0],s.y-cavePoint[1])<=1.5
function validBatStudy(s:Save){
 if(!s.cave&&s.seen.some(batForm))return false
 return !s.seen.includes('sonarwing')||s.caught.includes('earbat')&&s.caught.includes('sonarwing')
}
export function noteBat(s:Save,probes:readonly number[],nearest:number,distance:number){
 if(!atBatDesk(s)||s.seen.includes('earbat')||!batSolution(probes,nearest,distance))return false
 record(s,'earbat')
 return true
}
export const caveLayout=['###E###','##a.b##','##O#..#','#..O..#','#P....#','#######'] as const
export const caveTiles=caveLayout.join('')
export type Step='L'|'R'|'U'|'D'
const offset:Record<Step,number>={L:-1,R:1,U:-7,D:7}
export const caveGoal=caveTiles.indexOf('E')
export const pits=[caveTiles.indexOf('a'),caveTiles.indexOf('b')]
export const freshCave=()=>({player:caveTiles.indexOf('P'),rocks:[caveTiles.indexOf('O'),caveTiles.lastIndexOf('O')]})
export type Cave=ReturnType<typeof freshCave>
export const filled=(board:Cave)=>board.rocks.filter(i=>pits.includes(i)).length
// Walls surround the playable interior. A stone seated in a pit becomes floor.
export function caveStep(board:Cave,step:Step):Cave{
 if(board.player===caveGoal||!Object.hasOwn(offset,step))return board
 const d=offset[step],to=board.player+d
 if(!caveTiles[to]||caveTiles[to]==='#'||to===caveGoal&&filled(board)<2)return board
 const stone=board.rocks.indexOf(to)
 if(pits.includes(to))return stone<0?board:{...board,player:to}
 if(stone<0)return {...board,player:to}
 const next=to+d
 if(!caveTiles[next]||caveTiles[next]==='#'||next===caveGoal||board.rocks.includes(next))return board
 return {player:to,rocks:board.rocks.map((r,i)=>i===stone?next:r)}
}
export function crossCave(s:Save,steps:Step[]){
 if(s.region!=='mine'||!mineOpen(s)||s.cave||!mineNotes(s)||Math.hypot(s.x-cavePoint[0],s.y-cavePoint[1])>1.5)return false
 if(!Array.isArray(steps)||!steps.length||steps.length>512)return false
 let board=freshCave()
 for(const step of steps){
  const next=caveStep(board,step)
  if(next===board)return false
  board=next
 }
 if(board.player!==caveGoal||filled(board)!==2)return false
 s.cave=true;return true
}
export const cityOpen=(s:Save)=>s.wins.includes('mineCaptain')
export const cityNotes=(s:Save)=>s.observed.includes('spark')&&s.observed.includes('coil')
export const circuitPoint=[7,5] as const
// The same two inputs drive the field display, the reaction cards and their forecasts.
// A vibration mark is an input to this card, never a guard grant or a lasting status.
export const sensorPair=['twinfin','pendhorn'] as const
export type SensorId=typeof sensorPair[number]
export const sensorBase=(id:Id):id is SensorId=>id==='twinfin'||id==='pendhorn'
export const sensorForm=(id:Id)=>sensorBase(id)||id==='layerbee'||id==='tiltguard'
export const sensorIndex=(light:boolean,vibration:boolean)=>Number(light)+2*Number(vibration)
export const reacts=(rule:'both'|'one',index:number)=>rule==='both'?index===3:index===1||index===2
export const atSensors=(s:Save)=>s.region==='city'&&!!s.circuit&&cityOpen(s)&&cityNotes(s)&&Math.hypot(s.x-circuitPoint[0],s.y-circuitPoint[1])<=1.5
export const sensorKnown=(s:Save)=>sensorPair.every(id=>s.seen.includes(id))
function validSensors(s:Save){
 if(s.senses!==undefined&&(!Number.isInteger(s.senses)||s.senses<1||s.senses>15||!sensorKnown(s)))return false
 if(!s.circuit&&s.seen.some(sensorForm))return false
 return sensorPair.every(id=>{
  const evolved=nextForm(id)
  return !evolved||!s.seen.includes(evolved)||s.caught.includes(id)&&s.caught.includes(evolved)
 })
}
export function visitSensors(s:Save){
 if(!atSensors(s))return false
 for(const id of sensorPair)record(s,id)
 return true
}
export function noteSensors(s:Save,index:number){
 if(!atSensors(s)||!sensorKnown(s)||!Number.isInteger(index)||index<0||index>3)return false
 const before=s.senses??0
 if(before&(1<<index))return false
 s.senses=before|(1<<index)
 return true
}
// N,E,S,W ports = 1,2,4,8. Tiles 4 (battery) and 7 (lamp) cannot rotate.
const wires=[3,6,12,10,3,12,3,10,9]
export const freshCircuit=()=>wires.map(()=>0)
export const terminal=(i:number)=>i===4||i===7
export function rotateWire(turns:number[],i:number){
 if(!Number.isInteger(i)||i<0||i>8||terminal(i))return turns
 return turns.map((v,j)=>j===i?(v+1)%4:v)
}
export function traceCircuit(turns:number[]){
 const ports=wires.map((mask,i)=>{
  const n=terminal(i)?0:turns[i]
  return ((mask<<n)|(mask>>(4-n)))&15
 })
 const path=[4]
 let at=4,dir=1
 while(true){
  const next=at+(dir===1?-3:dir===4?3:dir===2?1:-1)
  const inverse=dir===1?4:dir===4?1:dir===2?8:2
  if(next<0||next>8||(dir===2&&at%3===2)||(dir===8&&at%3===0)||!(ports[next]&inverse))break
  if(next===4)return {ports,path,status:path.includes(7)?'lit':'short'} as const
  if(path.includes(next))break
  path.push(next);at=next;dir=ports[next]^inverse
 }
 return {ports,path,status:'open'} as const
}
export function connectCircuit(s:Save,turns:number[]){
 if(s.region!=='city'||!cityOpen(s)||s.circuit||!cityNotes(s)||Math.hypot(s.x-circuitPoint[0],s.y-circuitPoint[1])>1.5)return false
 if(!Array.isArray(turns)||turns.length!==9||!Array.from(turns).every((v,i)=>Number.isInteger(v)&&v>=0&&v<=3&&(!terminal(i)||v===0)))return false
 if(traceCircuit(turns).status!=='lit')return false
 s.circuit=true;return true
}
export const volcanoOpen=(s:Save)=>s.wins.includes('cityCaptain')
export const volcanoNotes=(s:Save)=>s.observed.includes('spring')&&s.observed.includes('cinder')
export const thermalPoint=[7,6] as const
// No new wild mark or save field. A completed observation earns the first
// sighting; revisits cannot farm research points or skip the encounter.
export const coneForm=(id:Id)=>id==='conelet'||id==='skycone'
export const atConeDesk=(s:Save)=>s.region==='volcano'&&!!s.thermal&&volcanoOpen(s)&&volcanoNotes(s)&&
 Math.hypot(s.x-thermalPoint[0],s.y-thermalPoint[1])<=1.5
function validCones(s:Save){
 if(!s.thermal&&s.seen.some(coneForm))return false
 return !s.seen.includes('skycone')||s.caught.includes('conelet')&&s.caught.includes('skycone')
}
export function noteCone(s:Save,samples:readonly string[],weather:string){
 if(!atConeDesk(s)||s.seen.includes('conelet')||weather!=='dry'||samples.length!==2||
    !samples.includes('dry')||!samples.includes('wet'))return false
 record(s,'conelet')
 return true
}
// The box uses an imaginary seven-step dial, not a real temperature scale.
export const terrain={
 camp:['拠点','Camp',0,50,87],
 shade:['木かげ','Shade',-2,16,72],
 pond:['湯けむり池','Pool',0,16,25],
 spring:['温泉','Spring',2,50,12],
 rim:['火口台','Crater',1,84,25],
 sun:['日なた','Sun',1,84,72],
 wind:['風の谷','Wind',-3,50,47]
} as const
export type Trail=keyof typeof terrain
export const paths:Record<Trail,Trail[]>={
 camp:['shade','sun'],shade:['camp','pond'],pond:['shade','spring','wind'],
 spring:['pond','rim'],rim:['spring','wind','sun'],sun:['rim','camp'],wind:['pond','rim']
}
export const newHike=()=>({at:'camp' as Trail,dial:4,cool:false,hot:false,rescued:false})
export type Hike=ReturnType<typeof newHike>
export const sampled=(h:Hike)=>h.at==='camp'&&h.hot&&h.cool
export function hike(h:Hike,where:Trail):Hike{
 if(sampled(h)||!paths[h.at].includes(where))return h
 const dial=h.dial+terrain[where][2]
 if(dial<1||dial>7)return {...newHike(),rescued:true}
 return {at:where,dial,cool:h.cool||where==='pond'&&(dial===2||dial===3),hot:h.hot||where==='rim'&&(dial===5||dial===6),rescued:false}
}
export function finishHike(s:Save,route:Trail[]){
 if(s.region!=='volcano'||s.thermal||!volcanoOpen(s)||!volcanoNotes(s)||Math.hypot(s.x-thermalPoint[0],s.y-thermalPoint[1])>1.5)return false
 if(!Array.isArray(route)||route.length>128)return false
 let state=newHike()
 for(const where of route){
  const next=hike(state,where)
  if(next===state||next.rescued)return false
  state=next
 }
 if(!sampled(state))return false
 s.thermal=true;return true
}
export const snowOpen=(s:Save)=>s.wins.includes('volcanoCaptain')
// Journal evidence unlocks a field ability. No party or deck slot is required.
export const snowNotes=(s:Save)=>s.observed.includes('fluff')&&s.observed.includes('floe')
export const icePoint=[7,3] as const
// An optional model at the cleared cave, not a new wild mark or an ice puzzle step.
// The first three measurements are local to a visit. Only milestones go on disk.
export const haulerForm=(id:Id)=>id==='sledbug'||id==='fanfoot'
export const atSnowDesk=(s:Save)=>s.region==='snow'&&!!s.ice&&snowOpen(s)&&snowNotes(s)&&Math.hypot(s.x-icePoint[0],s.y-icePoint[1])<=1.5
function validSnowLoad(s:Save){
 if(s.snowLoad!==undefined&&((s.snowLoad!==1&&s.snowLoad!==2)||!s.seen.includes('sledbug')))return false
 if(!s.ice&&s.seen.some(haulerForm))return false
 return !s.seen.includes('fanfoot')||s.caught.includes('sledbug')&&s.caught.includes('fanfoot')
}
export function visitSnowDesk(s:Save){
 if(!atSnowDesk(s))return false
 record(s,'sledbug')
 return true
}
export const snowPads=[2,3,6] as const
export const snowLoads=[[8,2],[8,4],[3,3]] as const
export function averageLoad(weight:number,pads:number){
 // No custom fractions or unsupported footprints in this six-station model.
 const sample=snowPads.some(k=>k===pads)&&weight===6||snowLoads.some(([w,p])=>w===weight&&p===pads)
 if(!sample)return
 return {weight,pads,per:weight/pads,pose:pads===2?0:pads===3?1:pads===6?2:3}
}
export function comparePads(s:Save,measured:readonly number[]){
 if(!atSnowDesk(s)||!s.seen.includes('sledbug')||s.snowLoad!==undefined||
    !Array.isArray(measured)||measured.length!==3||!snowPads.every(k=>measured.includes(k)))return false
 s.snowLoad=1
 return true
}
export function matchLoad(s:Save,weight:number,pads:number){
 if(!atSnowDesk(s)||!s.seen.includes('sledbug')||s.snowLoad!==1||weight===6)return false
 const sample=averageLoad(weight,pads)
 if(!sample||sample.per!==averageLoad(6,3)!.per)return false
 s.snowLoad=2
 return true
}
export const iceRows=['#..~*.G','...~.*#','...~*.*','*..~...','**.~...','S*#~#*.']
export const iceCells=iceRows.join('')
export const bridgeCell=24
export const iceGoal=iceCells.indexOf('G')
export const newSlide=()=>({at:iceCells.indexOf('S'),frozen:false})
export type Slide=ReturnType<typeof newSlide>
const deltas={U:-7,R:1,D:7,L:-1}
export type Glide=keyof typeof deltas|'F'
export function slide(h:Slide,action:Glide):Slide{
 if(h.at===iceGoal)return h
 if(action==='F')return h.at===bridgeCell-1&&!h.frozen?{at:h.at,frozen:true}:h
 if(typeof action!=='string'||!Object.hasOwn(deltas,action))return h
 let at=h.at
 for(;;){
  const next=at+deltas[action],tile=iceCells[next]
  if(!tile||Math.abs(next%7-at%7)>1||tile==='#'||tile==='~'&&!(next===bridgeCell&&h.frozen))break
  at=next
  if(tile==='*'||tile==='S'||tile==='G')break
 }
 return h.at===at?h:{...h,at}
}
export function finishSlide(s:Save,route:Glide[]){
 if(s.region!=='snow'||s.ice||!snowOpen(s)||!snowNotes(s)||Math.hypot(s.x-icePoint[0],s.y-icePoint[1])>1.5)return false
 if(!Array.isArray(route)||route.length>128)return false
 let state=newSlide()
 for(const direction of route){
  const next=slide(state,direction)
  if(next===state)return false
  state=next
 }
 if(state.at!==iceGoal||!state.frozen)return false
 s.ice=true;return true
}
export const starsOpen=(s:Save)=>s.wins.includes('snowCaptain')
export const starsNotes=(s:Save)=>s.observed.includes('wisp')&&s.observed.includes('veil')
export const runePoint=[7,4] as const
export const skyTraceForm=(id:Id)=>id==='starroller'||id==='skybeetle'
export const atSkyTrace=(s:Save)=>s.region==='stars'&&s.runes===true&&starsOpen(s)&&starsNotes(s)&&
 Math.hypot(s.x-runePoint[0],s.y-runePoint[1])<=1.5
function validSkyTrace(s:Save){
 if(!s.runes&&s.seen.some(skyTraceForm))return false
 return !s.seen.includes('skybeetle')||s.caught.includes('starroller')&&s.caught.includes('skybeetle')
}
export function markSkyTrace(s:Save,samples:readonly ('band'|'masked')[],answer:'band'|'masked'){
 if(!atSkyTrace(s)||s.seen.includes('starroller')||answer!=='band'||!Array.isArray(samples)||
    samples.length!==2||!samples.includes('band')||!samples.includes('masked'))return false
 record(s,'starroller')
 return true
}
// Tablets, field observations and the traced constellation share one key.
// Positions count clockwise from the top, numbered 1–5 for direct keyboard input.
export const runeKey=[
 ['◇','ひし形','Diamond','星','Star','wisp'],
 ['○','丸','Circle','月','Moon','wisp'],
 ['▽','逆三角','Inverted triangle','水','Water','veil'],
 ['□','四角','Square','石','Stone','veil'],
 ['△','三角','Triangle','芽','Sprout','wisp'],
] as const
export const tablet=['◇','▽','△','○','□','◇']
const starPath=tablet.map(glyph=>1+runeKey.findIndex(entry=>entry[0]===glyph))
export function traceRune(path:number[],n:number){
 if(!Array.isArray(path)||path.length>=starPath.length||starPath[path.length]!==n)return path
 if(starPath.some((digit,i)=>i<path.length&&path[i]!==digit))return path
 return [...path,n]
}
export function finishRunes(s:Save,path:number[]){
 if(s.region!=='stars'||s.runes||!starsOpen(s)||!starsNotes(s)||Math.hypot(s.x-runePoint[0],s.y-runePoint[1])>1.5)return false
 if(!Array.isArray(path)||path.length!==starPath.length||!starPath.every((digit,i)=>path[i]===digit))return false
 s.runes=true;return true
}
export const certificates:readonly School[]=['captain','waterCaptain','mineCaptain','cityCaptain','volcanoCaptain','snowCaptain','starsCaptain','dragonCaptain']
// Derived instead of persisting another flag that could drift from the journal.
export const eligible=(s:Save)=>certificates.every(id=>s.wins.includes(id))
export const dragonOpen=(s:Save)=>s.wins.includes('starsCaptain')
export const dragonNotes=(s:Save)=>s.observed.includes('scale')&&s.observed.includes('fang')
export const relicPoint=[7,5] as const
export const glideStudyForm=(id:Id)=>id==='glidlet'||id==='skysail'
export const atGlideStudy=(s:Save)=>s.region==='dragon'&&s.relic===true&&dragonOpen(s)&&dragonNotes(s)&&
 Math.hypot(s.x-relicPoint[0],s.y-relicPoint[1])<=1.5
function validGlideStudy(s:Save){
 if(!s.relic&&s.seen.some(glideStudyForm))return false
 return !s.seen.includes('skysail')||s.caught.includes('glidlet')&&s.caught.includes('skysail')
}
export function markGlideStudy(s:Save,samples:readonly ('glide'|'land')[],answers:readonly ('grip'|'reach')[]){
 if(!atGlideStudy(s)||s.seen.includes('glidlet')||!Array.isArray(samples)||samples.length!==2||
    !samples.includes('glide')||!samples.includes('land')||!Array.isArray(answers)||answers.length!==2||
    answers[0]!=='grip'||answers[1]!=='reach')return false
 record(s,'glidlet')
 return true
}
export type RelicAction='turn'|'stone'|'freeze'|'star'
export const relicFlows=[['fast','dry','slow'],['slow','fast','dry'],['dry','slow','fast']] as const
export const newRelic=()=>({turn:0,stone:false,freeze:false,star:false})
export type RelicState=ReturnType<typeof newRelic>
export function restoreRelic(h:RelicState,action:RelicAction):RelicState{
 if(h.star)return h
 const [rock,ice,wheel]=relicFlows[h.turn]
 if(action==='turn')return {...newRelic(),turn:(h.turn+1)%3}
 if(action==='stone'&&rock==='dry'&&!h.stone)return {...h,stone:true}
 if(action==='freeze'&&ice==='slow'&&!h.freeze)return {...h,freeze:true}
 if(action==='star'&&wheel==='fast'&&h.stone&&h.freeze)return {...h,star:true}
 return h
}
export function finishRelic(s:Save,route:RelicAction[]){
 if(s.region!=='dragon'||s.relic||!dragonOpen(s)||!dragonNotes(s)||Math.hypot(s.x-relicPoint[0],s.y-relicPoint[1])>1.5)return false
 if(!s.gates||!s.cave||!s.ice||!s.runes||!Array.isArray(route)||route.length>128)return false
 let state=newRelic()
 for(const action of route){
  const next=restoreRelic(state,action)
  if(state===next)return false
  state=next
 }
 if(!state.star)return false
 s.relic=true;return true
}
export function canDuel(s:Save,school:School){
 switch(school){
  case 'dragonMember':return s.region==='dragon'&&!!s.relic
  case 'dragonCaptain':return s.region==='dragon'&&s.wins.includes('dragonMember')
  case 'starsMember':return s.region==='stars'&&!!s.runes
  case 'starsCaptain':return s.region==='stars'&&s.wins.includes('starsMember')
  case 'snowMember':return s.region==='snow'&&!!s.ice
  case 'snowCaptain':return s.region==='snow'&&s.wins.includes('snowMember')
  case 'volcanoMember':return s.region==='volcano'&&!!s.thermal
  case 'volcanoCaptain':return s.region==='volcano'&&s.wins.includes('volcanoMember')
  case 'cityMember':return s.region==='city'&&!!s.circuit
  case 'cityCaptain':return s.region==='city'&&s.wins.includes('cityMember')
  case 'mineMember':return s.region==='mine'&&!!s.cave
  case 'mineCaptain':return s.region==='mine'&&s.wins.includes('mineMember')
  case 'waterMember':return s.region==='water'&&s.gates
  case 'waterCaptain':return s.region==='water'&&s.wins.includes('waterMember')
  case 'member':return s.region==='school'&&s.seen.includes('silk')
  case 'captain':return s.region==='school'&&s.wins.includes('member')
  case 'rival':return s.region==='school'
 }
}
export function travel(s:Save,where:Region){
 if(s.region===where||where==='forest'&&!forestOpen(s))return
 if(where==='water'&&((s.region!=='forest'&&s.region!=='mine')||!waterOpen(s)))return
 if(where==='mine'&&((s.region!=='water'&&s.region!=='city')||!mineOpen(s)))return
 if(where==='city'&&((s.region!=='mine'&&s.region!=='volcano')||!cityOpen(s)))return
 if(where==='volcano'&&((s.region!=='city'&&s.region!=='snow')||!volcanoOpen(s)))return
 if(where==='snow'&&((s.region!=='volcano'&&s.region!=='stars')||!snowOpen(s)))return
 if(where==='stars'&&((s.region!=='snow'&&s.region!=='dragon')||!starsOpen(s)))return
 if(where==='dragon'&&(s.region!=='stars'||!dragonOpen(s)))return
 if(s.region==='dragon'&&where!=='stars')return
 if(s.region==='stars'&&where!=='snow'&&where!=='dragon')return
 if(s.region==='snow'&&where!=='volcano'&&where!=='stars')return
 if(s.region==='volcano'&&where!=='city'&&where!=='snow')return
 if(s.region==='city'&&where!=='mine'&&where!=='volcano')return
 if(s.region==='mine'&&where!=='water'&&where!=='city')return
 if(s.region==='water'&&where!=='forest'&&where!=='mine')return
 delete s.forestArea
 delete s.volcanoArea
 delete s.regionalAnnex
 s.region=where;s.x=where==='school'?4:2;s.y=5
}
function bonus(s:Save,id:Id){
 return (s.dew?10:0)+(s.observed.some(k=>k===id)?12:0)-(s.alert.some(k=>k===id)?24:0)
}
export function fieldRate(s:Save,id:Wild){
 if(id==='silk'&&!s.caught.includes(id)&&!s.alert.includes(id))return 100
 const base={silk:43,leaf:30,aqua:23,ember:20,glint:19,spore:16,ripple:18,reed:16,geode:15,mole:18,spark:17,coil:14,spring:14,cinder:13,fluff:14,floe:13,wisp:13,veil:12,scale:13,fang:12}
 return Math.max(5,Math.min(95,base[id]+s.net*10+Math.min(15,s.study)+bonus(s,id)))
}

// Time here is a move count, not a browser clock. Motion, forecasts and
// contact tests all use the same two coordinates (distance, elevation).
export const sweepSpots={silk:[5,5],glint:[5,3],ripple:[4,2]} as const
const sweeps={
 silk:[[0,1],[0,0],[0,0],[0,1]],
 glint:[[0,1],[1,2],[0,2],[0,1]],
 ripple:[[1,0],[0,1],[1,0],[0,0]],
} as const
export type NetId=keyof typeof sweeps
export const netTarget=(id:Id):id is NetId=>id==='silk'||id==='glint'||id==='ripple'
export type NetKind='basic'|'bug'|'water'
export function sweepFrame(id:NetId,steps:number,tick:number,aim:number){
 const [move,height]=sweeps[id][tick]
 const range=3-steps+move,reach=2
 return {range,height,aim,reach,matched:range===reach&&height===aim}
}
export function sweepRate(s:Save,id:NetId,kind:NetKind){
 if(!netTarget(id))return 0
 const preferred=id==='ripple'?'water':'bug'
 const base=fieldRate(s,id),insight=dielBoost(s)
 if(kind==='basic')return Math.min(100,base+8+insight)
 if(kind==='bug'?!(s.observed.includes('silk')||s.observed.includes('glint')):kind!=='water'||!s.observed.includes('ripple'))return 0
 return base===100?100:Math.max(5,Math.min(100,base+(kind===preferred?26:-8)+insight))
}
type SweepReceipt={id:NetId;steps:number;tick:number;aim:number;kind:NetKind;roll:number;stamp:string}
const sweepStamp=(s:Save,id:NetId)=>JSON.stringify([s.region,s.x,s.y,s.roster.length,s.squad.map(i=>[i,s.roster[i]]),s.net,s.study,s.dew,s.observed,s.alert,s.diel,s.fieldCaptures?.[id]])
function legalSwing(s:Save,q:SweepReceipt){
 const {id,steps,tick,aim,kind,roll}=q
 // The map and the aimed swing use the same live spawn, not the first sighting.
 return netTarget(id)&&s.seen.includes(id)&&fieldIsVisible(s,id,Date.now())&&
  [steps,tick,aim].every(n=>Number.isInteger(n)&&n>=0)&&steps<=2&&tick<=3&&aim<=2&&Number.isFinite(roll)&&roll>=0&&roll<1&&
  sweepRate(s,id,kind)>0&&sweepStamp(s,id)===q.stamp
}
function touches(s:Save,q:SweepReceipt){
 return sweepFrame(q.id,q.steps,q.tick,q.aim).matched&&q.roll<sweepRate(s,q.id,q.kind)/100
}
function validSwing(s:Save,b:Battle){
 const q=b.sweep
 return !!q&&b.id===q.id&&!b.school&&!b.demo&&!b.cup&&!b.lesson&&!b.rival&&!b.shore&&!b.tower&&!b.trial&&!b.cellar&&
   !b.active&&b.turn===1&&legalSwing(s,q)&&touches(s,q)
}
export function swingNet(s:Save,id:NetId,steps:number,tick:number,aim:number,kind:NetKind,roll=Math.random()):Battle|undefined{
 const q={id,steps,tick,aim,kind,roll,stamp:sweepStamp(s,id)}
 if(!legalSwing(s,q))return
 const b=encounter(s,id)
 b.sweep=q
 if(touches(s,q))b.outcome='caught'
 return b
}

export function learn(s:Save){
 s.study++;s.coins+=5
 s.roster[s.squad[0]].xp+=3
}
export function evolve(p:Friend,s:Save){
 const next=nextForm(p.id)
 if(next&&canEvolve(p)){p.id=next;own(s,next)}
}
// The paper desk alone keeps a serializable draw stream per side. Ordinary
// fights still take one ambient roll per swap, including on discard refills.
type DrawStream={seed?:number}
function shuffled<T>(items:T[],source?:DrawStream){
 const arr=items.slice()
 for(let i=arr.length-1;i>0;i--){
  const roll=source?.seed===undefined?Math.random():
   (source.seed=(Math.imul(1664525,source.seed)+1013904223)>>>0)/4294967296
  const j=Math.floor(roll*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]
 }
 return arr
}
type Side=DrawStream&{seeds:number;mana:number;awake:boolean;spent:boolean;summon:number;mirage:number;freeze:number;burn:number;charge:number;chain:number;counter:number;hp:number;max:number;guard:number;venom:number;weak:number;cards:Move[];pile:number[];discard:number[];hand:number[]}
function draw(side:Side,count:number){
 while(count-->0&&side.hand.length<8){
  if(!side.pile.length){side.pile=shuffled(side.discard,side);side.discard=[]}
  if(!side.pile.length)break
  side.hand.push(side.pile.pop()!)
 }
}
function side(p:Friend,hp:number,seed?:number):Side{
 const stream:DrawStream=seed===undefined?{}:{seed}
 const result={seeds:0,mana:0,awake:false,spent:false,summon:0,mirage:0,freeze:0,burn:0,charge:0,chain:0,counter:0,hp,max:hp,guard:0,venom:0,weak:0,cards:catalog(p),pile:shuffled(deck(p),stream),...stream,discard:[],hand:[]}
 draw(result,5);return result
}
type Deltas={cleanse?:number;cargo?:{packed:number;extra:number;bonus:number;remaining:number};signal?:{index:number;bonus:number;spent:number};guardSpent?:number;seed?:number;fruit?:number;awakened?:number;breath?:number;summon?:number;combo?:number;mirage?:number;dodged?:number;freeze?:number;frostCost?:number;frostLoss?:number;burn?:number;recoil?:number;chain?:number;charge?:number;discharge?:number;generated?:number;counter?:number;retaliation?:number;ratio:number;damage:number;heal:number;block:number;poison:number;weak:number;effective:boolean;damaging:boolean}
// Only the water captain's duel uses these notes. They live in memory,
// not the field save. Study may change XP, coins and insight during a turn;
// none of those is a safe receipt for a duel.
function waterLineup(s:Save){
 return s.squad.map(i=>i+':'+s.roster[i].id+':'+s.roster[i].bond).join('|')
}
export function encounter(s:Save,id:Id,school?:School){
 return deal(s,id,school)
}
export function paperEncounter(s:Save,seed:number){
 return deal(s,s.roster[s.squad[0]].id,undefined,seed)
}
function deal(s:Save,id:Id,school?:School,seed?:number){
 const paper=seed===undefined?undefined:s.roster[s.squad[0]]
 const challenger=paper??{...friend(id),xp:school==='dragonCaptain'?170:school==='dragonMember'?140:school==='starsCaptain'?140:school==='starsMember'?120:school==='snowCaptain'?120:school==='snowMember'?100:school==='volcanoCaptain'?100:school==='volcanoMember'?80:school==='cityCaptain'?80:school==='cityMember'?60:school==='mineCaptain'?60:school==='mineMember'?40:school==='waterCaptain'?40:school==='captain'||school==='waterMember'?20:school?10:0}
 const foesHP=school==='dragonCaptain'?111:school==='dragonMember'?84:school==='starsCaptain'?98:school==='starsMember'?75:school==='snowCaptain'?94:school==='snowMember'?73:school==='volcanoCaptain'?91:school==='volcanoMember'?66:school==='cityCaptain'?83:school==='cityMember'?62:school==='mineCaptain'?79:school==='mineMember'?56:school==='waterCaptain'?64:school==='waterMember'?48:school==='captain'?55:school?34:species[id][5]-6
 const foe=side(challenger,paper?life(paper):foesHP,seed===undefined?undefined:seed^0x9e3779b9)
 const mikagami=school==='waterCaptain'&&id==='chime'?
  {rematch:s.wins.includes('waterCaptain'),lineup:waterLineup(s),blocked:0,returned:0,restored:0,cleared:false}:undefined
 if(mikagami){
  // Same ten cards and stats. A rematch previews the exhausting bell first.
  // No free action: the whole opening is played from a regular draw pile.
  foe.hand=mikagami.rematch?[5,4,1,0,3]:[1,0,4,5,3]
  foe.pile=[0,1,0,0,2]
 }
 if(school==='mineCaptain'&&id==='basalt'){
  // A readable opening: two turns of armour, a counter, then release.
  // Use an actual ten-card opponent deck; subsequent turns shuffle normally.
  foe.hand=[1,2,4,3,0];foe.pile=[5,0,0,1,0]
 }
 if(school==='cityCaptain'&&id==='dynamo'){
  // Charge, create a spark, follow the spark with a charged relay.
  // Opponent card creation previews the next turn; never a hidden second action.
  foe.hand=[2,1,3,0,4];foe.pile=[5,0,0,1,0]
 }
 if(school==='volcanoCaptain'&&id==='caldera'){
  // Show heat, then leave a defensive window before the telegraphed eruption.
  foe.hand=[3,1,4,2,0];foe.pile=[5,0,0,1,0]
 }
 if(school==='snowCaptain'&&id==='berg'){
  // Frost, shield, push. The recovery window costs the captain a full action.
  foe.hand=[3,1,4,2,0];foe.pile=[5,0,0,1,0]
 }
 if(school==='starsCaptain'&&id==='eclipse'){
  // First a decoy, then call a spirit. The call moves Bewilder from
  // behind the second decoy into the next visible intent. Never a free hit.
  foe.hand=[1,2,1,3,4];foe.pile=[5,0,0,0,0]
 }
 if(school==='dragonCaptain'&&id==='wyrm'){
  // The two visible mana turns leave time to switch, defend or weaken.
  foe.hand=[2,3,1,4,0];foe.pile=[5,0,0,1,0]
 }
 return {id,school,mikagami,sweep:undefined as SweepReceipt|undefined,demo:!!paper,cellar:false,shore:undefined as undefined|{lead:number;branch:Id;round:number;played:boolean},tower:undefined as undefined|TowerBattle,trial:undefined as undefined|LightTrail,rival:undefined as undefined|{key:Rival;revision:number;phase:RivalPhase},lesson:undefined as undefined|{index:number;species:Id;played:boolean},cup:undefined as undefined|{round:number;leg:number},foe,generated:false,allies:s.squad.map(i=>side(s.roster[i],life(s.roster[i]),seed)),active:0,
 actualDeltas:undefined as Deltas|undefined,fieldMove:undefined as FieldMoveCue|undefined,cardName:'',cardEffect:'normal' as Effect,turn:1,energy:3,played:0,attacks:0,swapped:false,action:'idle' as 'idle'|'guard'|'attack'|'hit'|'swap',serial:0,
 log:school?'交流戦では捕獲できません。':'弱らせて捕獲網を使おう。',outcome:null as Outcome|null}
}
export type Battle=ReturnType<typeof encounter>
// Transient return value from an actually resolved card. Automatic switching
// may clear the HUD's battle presentation before the caller can play audio.
export type ResolvedBattleMove={serial:number;fieldMove:FieldMoveCue;cardName:string;actualDeltas:Deltas}
const frostFee=(m:Move,a:Side)=>m.type===CardType.ATTACK&&a.freeze?1:0
export const cost=(m:Move,b:Battle)=>getCardPlayCost(m,b.energy)+frostFee(m,ally(b))
export const ally=(b:Battle)=>b.allies[b.active]
export const intent=(b:Battle)=>b.foe.cards[b.foe.hand[0]]
function inaccessibleStudy(s:Save,id:Id){
 return glideStudyForm(id)&&(id!=='glidlet'||!atGlideStudy(s)||!s.seen.includes('glidlet'))||
  skyTraceForm(id)&&(id!=='starroller'||!atSkyTrace(s)||!s.seen.includes('starroller'))||
  batForm(id)&&(id!=='earbat'||!atBatDesk(s)||!s.seen.includes('earbat'))||
  coneForm(id)&&(id!=='conelet'||!atConeDesk(s)||!s.seen.includes('conelet'))||
  riverForm(id)&&(!riverBase(id)||!atRiver(s))||sensorForm(id)&&(!sensorBase(id)||!atSensors(s))||
  haulerForm(id)&&(id!=='sledbug'||!atSnowDesk(s))
}
export function captureRate(s:Save,b:Battle){
 if(isStarterEvolution(b.id)||inaccessibleStudy(s,b.id))return 0
 return b.sweep||b.demo||b.school||b.tower||b.cup||b.rival||b.lesson||b.cellar||b.id==='schoolwyrm'||yardMate(b.id)||labMate(b.id)||b.id==='gremlin'||b.shore||isCrab(b.id)||b.id==='oak'||isChalk(b.id)?0:Math.max(1,Math.min(100,Math.floor((isLegend(b.id)?12:22)+bonus(s,b.id)+80*(1-b.foe.hp/b.foe.max)+10*(s.net-1)+Math.min(12,s.study)+Math.min(8,b.foe.venom*2)+b.foe.weak*5)))
}
function switchTo(b:Battle,index:number){
 b.active=index;b.serial++;b.action='swap';b.cardName='';b.cardEffect='normal';b.actualDeltas=undefined
}
export function canSwap(b:Battle,index:number){
 return !b.outcome&&Number.isInteger(index)&&b.energy>=1&&!b.swapped&&index!==b.active&&b.allies[index]?.hp>0
}
// Low-level switch for simulations. Player input uses swapAndEndTurn.
export function swap(b:Battle,index:number){
 if(!canSwap(b,index))return false
 switchTo(b,index);b.swapped=true;b.energy--;b.log='仲間交代。手札はそれぞれの仲間に残ります。'
 return true
}
export function swapAndEndTurn(s:Save,b:Battle,index:number,onMove?:(move:ResolvedBattleMove)=>void){
 if(!swap(b,index))return false
 const move=endTurn(s,b)
 if(move)onMove?.(move)
 return true
}
const power:Record<string,string>={水:'炎',炎:'草',草:'水',虫:'草',光:'虫',菌:'水'}
export const elements=['炎','水','草','虫','光','菌','岩','雷','氷','魔'] as const
export type Element=typeof elements[number]
export function affinity(source:Element,target:Element){
 if(target==='魔'&&source==='光'||source==='魔'&&target==='岩')return 1.25
 if(source==='魔'&&target==='光'||source==='岩'&&target==='魔')return .8
 if(target==='氷'&&source==='炎'||source==='氷'&&target==='草')return 1.25
 if(source==='氷'&&target==='炎'||source==='草'&&target==='氷')return .8
 if(target==='雷'&&source==='岩'||source==='雷'&&target==='水')return 1.25
 if(target==='岩'&&source==='雷'||source==='水'&&target==='雷')return .8
 if(target==='岩'&&source==='水'||source==='岩'&&target==='炎')return 1.25
 if(target==='水'&&source==='岩'||source==='炎'&&target==='岩')return .8
 if(source==='光'&&target==='光')return 0
 if(power[source]===target)return 1.25
 if(power[target]===source)return .8
 return 1
}
export const neutral=(n:number)=>n===0||n===6
// Shared by UI and resolver: do not roll a draw, alter the deck or spend energy here.
function glideCue(s:Save,b:Battle):'attack'|'support'|null{
 const cue=enemyPreview(s,b)
 return cue.cancelled?null:cue.attack?'attack':'support'
}
function predict(b:Battle,s:Save,source:Side,target:Side,index:number){
 const n=source.hand[index],m=source.cards[n],player=source!==b.foe,p=partyFor(s,b,b.active)
 const type=species[p.id][1],other=species[b.id][1]
 const ratio=neutral(n)?1:player?affinity(m.element??type,other):affinity(m.element??other,type)
 const base=m.quake&&target.guard>=4?6:getCardDamage(m,{block:source.guard,cardsPlayedThisTurn:player?b.played:0,attacksPlayedThisTurn:player?b.attacks:0})
 const strength=player?Math.floor(level(p)/2)+Number(p.nature===0):b.tower?7:b.cup?5+Math.floor(b.cup.round/2):b.school?3:1
 // Read exactly the cue the player sees, even when guard absorbs the hit.
 // Enemy-side prediction never reads another cue, including mirror matches.
 const cue=player&&m.glide?glideCue(s,b):null
 const glidePower=cue==='support'&&m.glide!=='grip'?4:0
 const glideBlock=cue==='attack'&&m.glide!=='reach'?4:0
 const flash=m.flash&&target.weak>0?4:0
 const discharge=m.discharge?source.charge:0
 const indexBits=sensorIndex(source.charge>0,source.guard>0||!!m.pulse)
 const signal=m.sense?{index:indexBits,bonus:reacts(m.sense,indexBits)?4:0,spent:source.charge}:undefined
 const charge=Math.min(3,source.charge-discharge-(signal?.spent??0)+(m.charge||0))
 const chain=m.chain?Math.min(2,player?b.attacks:source.chain):0
 const generated=m.generate&&(!player||!b.generated)&&source.hand.length<=8?1:0
 const canAwaken=(player?p.id:b.id)==='wyrm'&&!source.spent
 const mana=canAwaken&&!m.breath?Math.min(2,source.mana+(m.mana||0)):0
 const awakened=canAwaken&&!source.awake&&mana===2?1:0
 const breath=m.breath?1:0
 const combo=base&&source.summon?5:0
 const summon=m.summon&&!source.summon?1:0
 const mirage=m.mirage&&!source.mirage?1:0
 const seed=Math.min(m.seed||0,3-source.seeds)
 const fruit=m.sprout||m.shelter||m.seedHeal||m.seedWeak?source.seeds:0
 const weak=(m.weak||0)+(m.seedWeak?fruit:0)
 // Armour converted to damage is no longer available against a counter.
 // Cargo uses only complete groups of three. Its power replaces the river
 // family's one-for-one guard bonus; it is not added on top of that bonus.
 const extra=m.packed===undefined?0:Math.min(2-m.packed,Math.floor(source.guard/3))
 const guardSpent=m.packed===undefined?Math.min(source.guard,m.spendGuard||0):extra*3
 const cargo=m.packed===undefined?undefined:{packed:m.packed,extra,bonus:4*(m.packed+extra),remaining:source.guard-guardSpent}
 const full=base?Math.ceil((base+(cargo?.bonus??guardSpent)+fruit*(m.sprout||0)+strength+combo+flash+glidePower+(signal?.bonus??0)+discharge*2+chain*2)*ratio*(source.weak ? .65 : 1)):0
 // Rivals act once per turn without energy. Frost on their next attack
 // takes up to three damage off before guard instead of skipping the whole turn.
 const frostCost=player?frostFee(m,source):0
 const frostLoss=!player&&frostFee(m,source)?Math.min(3,full):0
 const dodged=target.mirage?Math.min(6,full-frostLoss):0
 const raw=full-frostLoss-dodged
 const freeze=m.freeze&&!target.freeze?1:0
 const loss=Math.min(target.hp,Math.max(0,raw-target.guard))
 const counter=raw?Math.min(source.hp,Math.max(0,target.counter-(source.guard-guardSpent))):0
 const recoil=Math.min(m.recoil||0,Math.max(0,source.hp-counter-1))
 const burn=Math.min(m.burn||0,3-target.burn)
 const heal=counter===source.hp?0:Math.min(source.max-source.hp+counter+recoil,(m.absorb?target.venom:0)+(m.heal||0)+fruit*(m.seedHeal||0))
 const block=(m.block||0)+glideBlock+fruit*(m.shelter||0)+(player&&m.block&&p.nature===1?1:0)
 return {...(cargo&&{cargo}),...(signal&&{signal}),raw,loss,heal,block,seed,fruit,guardSpent,weak,mana,awakened,breath,summon,combo,mirage,dodged,freeze,frostCost,frostLoss,burn,recoil,charge,chain,discharge,generated,counter,ratio:base?ratio:1,attack:base>0}
}
export function enemyPreview(s:Save,b:Battle){
 // The foe takes status damage and loses guard before acting. Preview the
 // same pre-action state without mutating the board or rolling the draw pile.
 const foe={...b.foe}
 tick(foe,b.id)
 const forecast=predict({...b,foe},s,foe,ally(b),0)
 return {...forecast,cancelled:foe.hp===0,loss:foe.hp===0?0:forecast.loss}
}
export const preview=(s:Save,b:Battle,index:number)=>predict(b,s,ally(b),b.foe,index)
// Reorder a real card instead of duplicating it. If a player holds nothing
// offensive, retrieve one attack from the draw pile only. Never refill on a miss.
function inviteAttack(source:Side,player:boolean){
 const attack=(n:number)=>source.cards[n].type===CardType.ATTACK
 const i=source.hand.findIndex(attack)
 if(i>=0){source.hand.unshift(...source.hand.splice(i,1));return true}
 if(!player||source.hand.length>=8)return false
 const j=source.pile.findIndex(attack)
 if(j<0)return false
 source.hand.unshift(...source.pile.splice(j,1))
 return true
}
// Slot 5 is the evolved dragon's existing card. Move that single instance
// forward, even when it is in the discard pile. No permanent changes to
// catalog(), the player's deck, energy or the other members of the squad.
function readyBreath(source:Side){
 const stack=[source.hand,source.pile,source.discard].find(list=>list.includes(5))
 if(!stack)return
 stack.splice(stack.indexOf(5),1)
 source.cards[5]=move('古竜の究極ブレス',2,20,0,{breath:true,element:'炎',exhaust:true})
 source.hand.unshift(5)
}
function play(b:Battle,s:Save,source:Side,target:Side,index:number):ResolvedBattleMove{
 const m=source.cards[source.hand[index]],player=source!==b.foe
 const {cargo,signal,raw:damage,loss,heal,block,seed,fruit,guardSpent,weak,ratio,counter,charge,discharge,generated,chain,burn,recoil,freeze,frostCost,frostLoss,summon,combo,mirage,dodged,mana,awakened,breath}=predict(b,s,source,target,index)
 const strong=ratio>1
 const cleanse=m.cleanse?[source.freeze,source.venom,source.weak,source.burn].filter(n=>n>0).length:0
 source.seeds+=seed-fruit;source.guard-=guardSpent
 b.actualDeltas={...(cleanse&&{cleanse}),...(cargo&&{cargo}),...(signal&&{signal}),seed,fruit,guardSpent,awakened,breath,summon,combo,mirage,dodged,freeze,frostCost,frostLoss,burn,recoil,chain,charge,discharge,generated,counter:m.counter||0,retaliation:counter,ratio,damage:loss,heal,block,poison:m.poison||0,weak,effective:strong,damaging:damage>0}
 target.hp=Math.max(0,target.hp-Math.max(0,damage-target.guard));target.guard=Math.max(0,target.guard-damage)
 if(damage&&target.counter){
  const retaliation=target.counter
  if(player&&b.mikagami){
   b.mikagami.blocked+=Math.min(retaliation,source.guard)
   b.mikagami.returned+=counter
  }
  source.hp=Math.max(0,source.hp-Math.max(0,retaliation-source.guard))
  source.guard=Math.max(0,source.guard-retaliation);target.counter=0
 }
 if(m.type===CardType.ATTACK)source.freeze=0
 if(combo)source.summon=0
 if(dodged)target.mirage=0
 source.summon+=summon;source.mirage+=mirage
 target.freeze+=freeze
 target.burn+=burn;source.hp-=recoil
 target.venom+=m.poison||0;target.weak+=weak
 if(!player&&b.mikagami){
  b.mikagami.restored+=heal
  if(m.cleanse&&(source.freeze||source.venom||source.weak||source.burn))b.mikagami.cleared=true
 }
 if(m.cleanse){source.freeze=0;source.venom=0;source.weak=0;source.burn=0}
 if(m.counter)source.counter=m.counter
 source.hp+=heal;source.guard+=block
 const [played]=source.hand.splice(index,1)
 source.charge=charge
 if(!player)source.chain=damage?Math.min(2,source.chain+1):0
 if(generated){
  if(player){source.hand.push(particle);b.generated=true}
  else source.hand.unshift(particle)
 }
 if(!m.exhaust)source.discard.push(played)
 draw(source,m.draw||0)
 const invited=summon&&inviteAttack(source,player)
 source.mana=mana
 if(awakened){source.awake=true;readyBreath(source)}
 if(breath){source.mana=0;source.awake=false;source.spent=true;source.cards[5]=families.fang[5]}
 b.cardEffect=m.exhaust?'burst':m.absorb?'absorb':m.heal||m.cleanse?'heal':!damage?'guard':'normal'
 b.fieldMove={element:m.element,kind:b.cardEffect,side:player?'ally':'foe',damaging:damage>0}
 b.cardName=m.name;b.serial++;b.action=player?(damage?'attack':'guard'):'hit'
 b.log=(player?'':name(b.id)+'の')+m.name+(strong&&damage?'！ 相性抜群':'！')
 if(cargo)b.log+=' 積載'+(cargo.packed+cargo.extra)+'組・防御−'+guardSpent+'・威力＋'+cargo.bonus
 if(signal)b.log+=signal.bonus?' 反応＋4・消灯':' 反応なし・消灯'
 if(invited)b.log+=player?' 先頭に'+source.cards[source.hand[0]].name:' 次は'+source.cards[source.hand[0]].name
 if(dodged)b.log+=' 幻影−'+dodged
 if(awakened)b.log='共鳴覚醒！ 次は炎のブレス'
 if(breath)b.log='古竜の究極ブレス！ 覚醒終了'
 return {serial:b.serial,fieldMove:b.fieldMove,cardName:b.cardName,actualDeltas:b.actualDeltas}
}
function check(b:Battle){
 if((b.mikagami||b.cellar||b.shore||b.tower||b.cup||b.rival||b.trial||b.lesson)&&ally(b).hp===0){
  const next=b.allies.findIndex(u=>u.hp>0)
  if(next===-1){b.outcome='defeat';return}
  if(!b.foe.hp)switchTo(b,next)
 }
 if(!b.foe.hp)b.outcome='victory'
 else if(!ally(b).hp){
  const i=b.allies.findIndex(a=>a.hp>0)
  if(i<0)b.outcome='defeat'
  else {switchTo(b,i);b.log='交代してバトル続行！'}
 }
}
export function playCard(s:Save,b:Battle,index:number){
 const a=ally(b),m=a.cards[a.hand[index]]
 if(b.outcome||!m||cost(m,b)>b.energy)return
 if(b.shore?.round===1&&b.shore.lead===s.squad[b.active]&&(a.hand[index]===4||a.hand[index]===5))b.shore.played=true
 if(b.lesson&&b.lesson.index===s.squad[b.active])b.lesson.played=true
 b.energy-=cost(m,b);const resolved=play(b,s,a,b.foe,index)
 b.played++;if(m.type===CardType.ATTACK)b.attacks++
 check(b)
 return resolved
}
function tick(a:Side,id:Id){
 a.hp=Math.max(0,a.hp-a.venom-(a.burn>0?2:0));a.burn=Math.max(0,a.burn-1);a.venom=Math.max(0,a.venom-1);a.guard=id==='basalt'?Math.min(16,a.guard):0;a.counter=0
}
export function endTurn(s:Save,b:Battle){
 if(b.outcome)return
 const a=ally(b)
 // Frost cannot be banked by swapping. A fresh hit lasts only the next turn.
 for(const unit of b.allies)unit.freeze=0
 b.fieldMove=undefined
 tick(b.foe,b.id);check(b)
 if(b.outcome)return
 const resolved=play(b,s,b.foe,a,0)
 b.foe.freeze=0
 if(!b.actualDeltas?.generated&&b.foe.hand.length<5)draw(b.foe,1)
 b.foe.weak=Math.max(0,b.foe.weak-1)
 a.weak=Math.max(0,a.weak-1);tick(a,partyFor(s,b,b.active).id)
 // Particles also expire on an ally who swapped out during this turn.
 for(const unit of b.allies)unit.hand=unit.hand.filter(n=>n!==particle)
 b.generated=false
 const hold=a.awake&&a.hand.includes(5)
 a.discard.push(...a.hand.filter(n=>!hold||n!==5));a.hand=hold?[5]:[];draw(a,5-a.hand.length)
 b.turn++;b.played=0;b.attacks=0;b.energy=3;b.swapped=false
 check(b)
 if(!b.outcome&&b.tower?.floor===5)chooseTowerIntent(b,!!b.actualDeltas?.retaliation)
 return resolved
}
export function castNet(s:Save,b:Battle,roll=Math.random()){
 if(inaccessibleStudy(s,b.id))return
 if(b.outcome||b.sweep||b.demo||b.school||b.tower||b.cup||b.rival||b.lesson||b.cellar||b.id==='schoolwyrm'||yardMate(b.id)||labMate(b.id)||b.id==='gremlin'||b.shore||isCrab(b.id)||b.id==='oak'||isChalk(b.id)||b.energy<1)return
 b.energy--;b.serial++;b.actualDeltas=undefined;b.fieldMove=undefined;b.cardName='';b.cardEffect='normal'
 if(roll*100<captureRate(s,b))b.outcome='caught'
 else {b.log='網をすり抜けた！ もう少し弱らせよう。';b.action='idle'}
}
// The CPU shows exactly one upcoming action. Each competitor has a real
// ten-card opening deck. From turn eleven onward normal shuffling applies.
type CupLine={id:Id;hp:number;order:number[]}
const lineUp=(id:Id,hp:number,...order:number[]):CupLine=>({id,hp,order})
export const nationals:readonly (readonly CupLine[])[]=[
 [lineUp('wing',113,0,1,5,4,2,3,0,0,4,1)],
 [lineUp('miner',126,4,3,2,5,1,3,0,0,4,1)],
 [lineUp('lantern',132,0,3,2,5,1,4,3,0,4,1)],
 [lineUp('dynamo',167,4,3,2,5,0,1,3,0,4,1)],
 [lineUp('chime',157,1,5,4,3,2,0,4,1,3,0)],
 [lineUp('eclipse',184,2,3,1,4,5,2,0,3,0,1)],
 [lineUp('shell',197,3,2,4,5,1,2,4,3,0,0)],
 [lineUp('caldera',173,3,4,1,5,2,3,0,0,4,1),
  lineUp('berg',168,3,4,2,5,1,0,2,4,3,0),
  lineUp('wyrm',220,2,3,4,1,0,3,2,0,5,1)]
]
export const cupRound=(s:Save)=>s.cup??0
function opponent(s:Save,round:number,leg:number){
 const {id,hp,order}=nationals[round][leg]
 const b=encounter(s,id)
 b.cup={round,leg}
 b.foe.hp=b.foe.max=hp
 b.foe.hand=order.slice(0,5);b.foe.pile=order.slice(5).reverse()
 b.log=round===7?'王者戦 '+(leg+1)+'/3':'全国 · 第'+(round+1)+'試合'
 return b
}
export function startCup(s:Save){
 const round=cupRound(s)
 if(!eligible(s)||!nationals[round])return
 return opponent(s,round,0)
}
function currentMatch(s:Save,b:Battle){
 const c=b.cup
 return !!c&&c.round===cupRound(s)&&eligible(s)&&nationals[c.round]?.[c.leg]?.id===b.id
}
export const nextOpponent=(b:Battle)=>b.cup&&!b.foe.hp&&b.outcome==='victory'?nationals[b.cup.round]?.[b.cup.leg+1]?.id:undefined
export const restHp=(a:Side)=>a.hp>0?Math.min(a.max,a.hp+12):0
export function relay(s:Save,b:Battle,index:number){
 if(!b.cup||!currentMatch(s,b)||!nextOpponent(b)||!Number.isInteger(index)||!b.allies[index]?.hp||b.allies.length!==s.squad.length)return
 const next=opponent(s,b.cup.round,b.cup.leg+1)
 next.allies.forEach((a,i)=>{a.hp=restHp(b.allies[i])})
 next.active=index
 return next
}
export const isChalk=(id:Id)=>id==='chalk'||id==='golem'
export const chalkIndex=(s:Save)=>s.roster.findIndex(a=>isChalk(a.id))
function validClassroom(s:Save){
 const members=s.roster.filter(a=>isChalk(a.id))
 if(!s.classroom||s.classroom===1){
  return (s.classroom===undefined||s.classroom===1&&s.seen.includes('chalk'))&&!members.length&&!s.caught.some(isChalk)
 }
 if(![2,3,4].includes(s.classroom)||members.length!==1||!s.caught.includes('chalk'))return false
 const mature=members[0].id==='golem'
 return s.caught.includes('golem')===mature&&(s.classroom!==4||mature)
}
// Each row gives the chalk mark's distance from the mirror line on the left.
// A missing row or more than one candidate on a row isn't a reflection.
export const chalkMarks=[1,2,1] as const
export function traceChalk(s:Save,right:number[]){
 if(s.classroom!==undefined||!Array.isArray(right)||right.length!==chalkMarks.length||!chalkMarks.every((n,i)=>right[i]===n))return false
 record(s,'chalk');s.classroom=1;return true
}
export function netChalk(s:Save){
 if(s.classroom!==1||!s.seen.includes('chalk')||s.caught.some(isChalk)||chalkIndex(s)>=0)return false
 own(s,'chalk')
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend('chalk'));s.classroom=2
 return true
}
export function chalkLead(s:Save){
 const index=chalkIndex(s)
 if(index<0||!s.classroom||s.classroom<2||s.squad[0]===index)return false
 s.squad=[index,...s.squad.filter(i=>i!==index)].slice(0,6);return true
}
export function practice(s:Save){
 const index=chalkIndex(s)
 if(index<0||s.squad[0]!==index||!canPractice(s))return
 const species=s.roster[index].id,mature=species==='golem'
 const b=encounter(s,mature?'wing':'silk')
 b.foe.max=b.foe.hp=mature?60:28
 b.foe.hand=mature?[0,3,4,1,2]:[0,3,1,2,0]
 b.foe.pile=mature?[5,0,0,1,0]:[3,1,0]
 b.lesson={index,species,played:false}
 b.log='絵を守ろう！ '+name(species)+'の技を１枚使おう。'
 return b
}
export const canPractice=(s:Save)=>s.classroom===2||s.classroom===3&&s.caught.includes('golem')
// An exhibit, not a second campaign battle. Use a detached copy of the
// actual partner even when it is in reserve. Both demonstration cards
// resolve via the normal cost, guard, retaliation and exhaust rules.
export function chalkDemo(s:Save){
 const index=chalkIndex(s)
 if(index<0||s.roster[index].id!=='golem'||!validClassroom(s))return
 const local=structuredClone(s)
 local.squad=[index]
 const b=encounter(local,'wing')
 b.demo=true
 b.foe.hp=b.foe.max=60
 b.foe.hand=[3,0,1,2,4];b.foe.pile=[5,0,0,1,0]
 const a=ally(b)
 a.hand=[5,0]
 const rest=deck(local.roster[index])
 for(const n of a.hand){
  const pos=rest.indexOf(n)
  if(pos<0)return
  rest.splice(pos,1)
 }
 a.pile=rest
 return {local,b}
}
// A single local case. The same five windows are seen from opposite sides.
// Validate both answers independently, including sparse arrays, before saving.
export const cellarOpen=(s:Save)=>!!s.classroom&&s.classroom>=2&&s.caught.includes('chalk')
function validCellar(s:Save){
 const count=s.roster.filter(p=>p.id==='schoolwyrm').length
 const caught=s.caught.includes('schoolwyrm'),seen=s.seen.includes('schoolwyrm')
 if(s.cellar===undefined)return !seen&&!caught&&!count
 return cellarOpen(s)&&[1,2,3,4].includes(s.cellar)&&seen===(s.cellar>=2)&&caught===(s.cellar===4)&&count===Number(caught)
}
export const oldPhoto=[true,false,true,true,false] as const
export function lightSchool(s:Save,lamps:boolean[]){
 if(!cellarOpen(s)||!validCellar(s)||s.cellar!==undefined&&s.cellar!==1||!Array.isArray(lamps)||
   lamps.length!==5||!oldPhoto.every((on,i)=>on===lamps[s.cellar===1?4-i:i]))return false
 if(s.cellar===1){record(s,'schoolwyrm');s.cellar=2}else s.cellar=1
 return true
}
export function startCellar(s:Save){
 if(s.cellar!==2||!validCellar(s))return
 const b=encounter(s,'schoolwyrm')
 b.cellar=true;b.foe.max=b.foe.hp=74
 b.foe.hand=[2,5,0,1,3];b.foe.pile=[0,4,0,3,1]
 b.log='強振の予告が見えたら、防御を４以上ためよう！'
 return b
}
export function holdSchool(s:Save){
 if(s.cellar!==3||!validCellar(s))return false
 own(s,'schoolwyrm');s.cellar=4
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend('schoolwyrm'))
 return true
}
export function settle(s:Save,b:Battle){
 if(inaccessibleStudy(s,b.id)||isStarterEvolution(b.id)&&b.outcome==='caught')return
 if(b.sweep&&(!validSwing(s,b)||b.outcome!=='caught'))return
 if(b.demo)return
 if(b.tower){fileFloor(s,b);return}
 if(b.school==='waterCaptain'){
  // The existing +1 bond on each win invalidates its own receipt, including
  // cloned results. No extra save fields and no second certificate.
  const m=b.mikagami
  if(!m||b.id!=='chime'||!canDuel(s,b.school)||m.lineup!==waterLineup(s)||
     m.rematch!==s.wins.includes(b.school)||b.outcome!=='victory'||b.foe.hp!==0||
     !b.allies[b.active]?.hp||s.squad[b.active]===undefined)return
 }
 if(yardMate(b.id)||labMate(b.id)||b.id==='gremlin')return
 if(b.cellar||b.id==='schoolwyrm'){
  if(b.cellar&&b.id==='schoolwyrm'&&s.cellar===2&&validCellar(s)&&b.outcome==='victory'&&
     b.foe.hp===0&&b.allies[b.active]?.hp>0)s.cellar=3
  return
 }
 if(b.shore||isCrab(b.id)){fileShore(s,b);return}
 if(b.trial||b.id==='oak'){
  const g=s.incident
  if(g&&g.phase==='found'&&b.trial===g.trail&&b.id==='oak'&&b.outcome==='victory'&&
     b.foe.hp===0&&b.allies.some(a=>a.hp>0))g.phase='tamed'
  return
 }
 if(b.rival){fileDuel(s,b,false);return}
 if(b.lesson){
  const {index,species,played}=b.lesson
  const p=s.roster[index]
  if(!p||!isChalk(species)||p.id!==species||index!==s.squad[0]||!canPractice(s)||b.id!==(species==='chalk'?'silk':'wing'))return
  record(s,b.id)
  if(played&&b.outcome==='victory'&&!b.foe.hp&&b.allies.some(a=>a.hp>0)){
   if(species==='golem'){s.classroom=4;s.coins+=30}
   else {s.classroom=3;p.xp+=20;p.bond+=2}
  }
  return
 }
 if(isChalk(b.id))return

 if(b.cup){
  if(!currentMatch(s,b)||!b.outcome||b.outcome==='caught')return
  record(s,b.id)
  if(b.outcome==='victory'&&!b.foe.hp&&!nextOpponent(b)&&b.allies[b.active]?.hp>0){
   // Save only a complete match. Never persist a partial final or allow
   // a repeated result to grant a second reward.
   s.cup=b.cup.round+1;s.coins+=40
   const partner=s.roster[s.squad[b.active]]
   recordTrainingWin(partner);partner.xp+=15;partner.bond++
  }
  return
 }
 const lead=s.roster[s.squad[b.active]]
 record(s,b.id)
 if(b.outcome==='caught'){
  if(isLegend(b.id)&&s.caught.includes(b.id))return
  own(s,b.id);s.alert=s.alert.filter(id=>id!==b.id)
  if(s.squad.length<6)s.squad.push(s.roster.length)
  s.roster.push(friend(b.id))
 }
 if(b.outcome==='victory'||b.outcome==='caught'){
  if(b.outcome==='victory'&&!b.foe.hp&&b.allies[b.active]?.hp>0)recordTrainingWin(lead)
  s.coins+=b.school?30:10;lead.xp+=b.school?15:10;lead.bond++
  if(b.school&&!s.wins.includes(b.school))s.wins.push(b.school)
 }
}


// Research partners keep independent records. The earlier anonymous school
// sparring match ('rival' in wins) does not identify any of these people.
export const rivals=['mio','saku','ritsu'] as const
export type Rival=typeof rivals[number]
type RivalHistory={wins:number;losses:number;left:number;last:'new'|'won'|'lost'|'left';project?:true}
export const milestones={mio:[0,4],saku:[1,6],ritsu:[4,8]} as const
export const badgeCount=(s:Save)=>certificates.filter(k=>s.wins.includes(k)).length
export const rivalHistory=(s:Save,key:Rival):RivalHistory=>s.rivals?.[key]??{wins:0,losses:0,left:0,last:'new'}
function validRivals(s:Save){
 if(s.rivals===undefined)return true
 if(!s.rivals||typeof s.rivals!=='object'||Array.isArray(s.rivals))return false
 const count=badgeCount(s)
 return Object.entries(s.rivals).every(([key,h])=>{
  if(!rivals.includes(key as Rival)||!h||typeof h!=='object'||Array.isArray(h))return false
  const [open,again]=milestones[key as Rival]
  return [h.wins,h.losses,h.left].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8)&&
   count>=open&&(h.project===undefined||h.project===true&&count>=again&&h.wins>=1)&&
   (h.wins<2||h.project===true)&&(h.wins<3||s.cup===8)&&
   (h.last==='won'&&h.wins>0||h.last==='lost'&&h.losses>0||h.last==='left'&&h.left>0)
 })
}
export function rivalPhase(s:Save,key:Rival){
 const h=rivalHistory(s,key),count=badgeCount(s),[open,again]=milestones[key]
 return count<open?'locked':!h.wins?'first':count<again?'wait':!h.project?'project':h.wins===1?'second':s.cup===8?'post':'done'
}
type RivalPhase=ReturnType<typeof rivalPhase>
export function fileProject(s:Save,key:Rival,choices:number[]){
 if(!rivals.includes(key)||rivalPhase(s,key)!=='project'||!Array.isArray(choices))return false
 const answer=key==='mio'?(choices[0]===0?[0,2]:[2,0]):key==='saku'?[1,2,2,0]:[2,0]
 if(choices.length!==answer.length||!answer.every((v,i)=>choices[i]===v))return false
 rivalHistory(s,key).project=true
 return true
}
const starterIndex=(s:Save)=>legacyLine(s.roster[0].id)==='ember'?0:legacyLine(s.roster[0].id)==='leaf'?1:2
const revision=(h:RivalHistory)=>h.wins+h.losses+h.left
export function rivalPlan(s:Save,key:Rival){
 const h=rivalHistory(s,key),post=h.wins>1
 const seed=starterIndex(s),focus=key==='ritsu'?s.observed.includes('veil'):s.observed.length>=6
 // Every rival studies a different line. The childhood friend raises a
 // complementary starter; the other two recruit a second family in new areas.
 const primary:Id=key==='mio'?(['aqua','ember','leaf'] as const)[seed]:
  key==='saku'?(focus?'mole':'silk'):(focus?'veil':'wisp')
 const evolved=h.wins>0
 const reserve:Id=key==='mio'?'chime':key==='saku'?'basalt':'bloom'
 const id:Id=post&&h.wins%2===0?reserve:evolved?nextForm(primary)||primary:primary
 const hp=post?144:key==='mio'?evolved?76:26:key==='saku'?evolved?92:47:evolved?112:74
 const intro=key==='mio'?[0,1,3]:key==='saku'?[1,0,2]:[1,2,3]
 const order=[...intro,evolved?4:0,evolved?5:3,1,3,0,1,0]
 order[6]=focus?3:2
 order[7]=seed
 // A rematch after defeat starts with a recovery window. A prior win
 // showcases the new line's strongest move sooner, never a hidden action.
 if(h.last==='lost')order.splice(0,3,1,2,0)
 if(h.last==='won'&&evolved)order.splice(2,3,4,5,3)
 return {id,hp,order}
}
export function startRival(s:Save,key:Rival){
 if(!rivals.includes(key))return
 const phase=rivalPhase(s,key)
 if(phase!=='first'&&phase!=='second'&&phase!=='post')return
 const {id,hp,order}=rivalPlan(s,key),b=encounter(s,id)
 b.rival={key,phase,revision:revision(rivalHistory(s,key))}
 b.foe.hp=b.foe.max=hp
 b.foe.hand=order.slice(0,5);b.foe.pile=order.slice(5).reverse()
 b.log='共同研究 · まずは相手の予告を見よう！'
 return b
}
export function withdrawRival(s:Save,b:Battle){return fileDuel(s,b,true)}
function fileDuel(s:Save,b:Battle,withdraw:boolean){
 if(!b.rival)return false
 const {key,phase,revision:serial}=b.rival
 if(!rivals.includes(key)||phase!==rivalPhase(s,key)||rivalPlan(s,key).id!==b.id)return false
 const old=rivalHistory(s,key)
 if(revision(old)!==serial||b.school||b.cup||b.lesson)return false
 const living=b.allies.some(u=>u.hp>0)
 const won=b.outcome==='victory'&&!b.foe.hp&&living
 if(withdraw?!!b.outcome:!won&&(b.outcome!=='defeat'||living))return false
 const h={...old}
 if(withdraw){h.left++;h.last='left'}
 else if(won){
  const active=s.roster[s.squad[b.active]]
   if(active&&b.allies[b.active]?.hp>0)recordTrainingWin(active)
   if(h.wins<2){s.coins+=h.wins?30:15;active.bond++}
  h.wins++;h.last='won'
 }else{h.losses++;h.last='lost'}
 record(s,b.id)
 s.rivals={...s.rivals,[key]:h}
 return true
}


// A notebook investigation never awards unrelated observations, points,
// league wins or items. Survivors may follow either independent trail.
export type LightTrail='river'|'ridge'
type Incident={trail:LightTrail;phase:'traced'|'found'|'tamed'|'joined';misses:number}
function validGrove(s:Save){
 const g=s.incident,members=s.roster.filter(p=>p.id==='oak').length
 const seen=s.seen.includes('oak'),caught=s.caught.includes('oak')
 if(g===undefined)return !seen&&!caught&&!members
 return !!g&&(g.trail==='river'||g.trail==='ridge')&&
  ['traced','found','tamed','joined'].includes(g.phase)&&Number.isInteger(g.misses)&&
  g.misses>=0&&g.misses<=2&&
  (g.phase==='joined'||g.phase==='tamed'||g.misses===0)&&
  (g.phase!=='traced')===seen&&(g.phase==='joined')===caught&&members===Number(caught)
}
export function traceLight(s:Save,trail:LightTrail,choice:number){
 if(s.incident!==undefined||!(trail==='river'&&choice===2||trail==='ridge'&&choice===1))return false
 s.incident={trail,phase:'traced',misses:0};return true
}
const validLamps=(a:number[])=>Array.isArray(a)&&a.length===3&&[0,1,2].every(i=>[0,1,2].includes(a[i]))
export function shiftLamp(angles:number[],i:number){
 if(!validLamps(angles)||![0,1,2].includes(i))return false
 angles[i]=(angles[i]+1)%3
 if(i<2)angles[i+1]=(angles[i+1]+1)%3
 return true
}
export const trailMarks={river:[2,1,0],ridge:[1,0,2]} as const
export function openGrove(s:Save,angles:number[]){
 const g=s.incident
 if(!g||g.phase!=='traced'||!validLamps(angles)||!trailMarks[g.trail].every((n,i)=>n===angles[i]))return false
 record(s,'oak');g.phase='found';return true
}
export function startTrial(s:Save){
 if(s.incident?.phase!=='found')return
 const b=encounter(s,'oak')
 b.trial=s.incident.trail
 b.foe.hp=b.foe.max=70+badgeCount(s)*9
 b.foe.hand=b.trial==='river'?[1,0,3,2,4]:[0,2,4,1,3]
 b.foe.pile=[0,3,0,5,1]
 b.log='種が育つと樹冠の光が強くなる。防御の札を残そう！'
 return b
}
export function trust(s:Save){
 return s.incident?.phase==='tamed'?40+s.incident.misses*30:0
}
export function befriend(s:Save,roll=Math.random()){
 const g=s.incident
 if(!g||g.phase!=='tamed'||!Number.isFinite(roll)||roll<0||roll>=1||s.caught.includes('oak')||s.roster.some(p=>p.id==='oak'))return false
 if(roll*100>=trust(s)){g.misses++;return false}
 g.phase='joined';own(s,'oak')
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend('oak'))
 return true
}

// First Research Tower. Only the trip and the best floor survive a match.
// Real partners can keep exploring and changing decks while their copies climb.
type TowerRun={team:Friend[];hp:number[];floor:number;rested:boolean}
type Tower={best:number;revision:number;run?:TowerRun}
type TowerBattle={revision:number;floor:number;door:number;team:Friend[]}
export const partyFor=(s:Save,b:Battle,i:number)=>b.tower?b.tower.team[i]:s.roster[s.squad[i]]
export const towerOpen=(s:Save)=>s.cup===8&&eligible(s)
export const towerRevision=(s:Save)=>s.tower?.revision??0
export const towerFloors:readonly (readonly CupLine[])[]=[
 [lineUp('wing',142,4,2,1,3,5,0,0,1,4,3),lineUp('miner',142,1,3,2,3,5,4,1,0,0,3)],
 [lineUp('dynamo',142,2,3,4,5,1,2,0,0,3,1),lineUp('chime',142,1,3,5,0,4,2,3,1,0,4)],
 [lineUp('eclipse',142,1,2,3,4,5,2,1,0,0,3),lineUp('caldera',142,3,2,4,1,5,0,3,1,0,4)],
 [lineUp('basalt',142,1,4,2,3,5,1,2,3,0,0),lineUp('berg',142,3,1,4,5,2,0,3,4,1,0)],
 [lineUp('shell',142,1,2,3,4,0,5,1,4,2,3)]
]
function validTower(s:Save){
 const t=s.tower
 if(t===undefined)return true
 const nat=(v:number,max=1e8)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 if(!towerOpen(s)||!t||!nat(t.best,5)||!nat(t.revision,Number.MAX_SAFE_INTEGER)||!t.revision)return false
 const r=t.run
 if(r===undefined)return true
 if(!r||!nat(r.floor,5)||r.floor<1||r.floor>t.best+1||typeof r.rested!=='boolean'||(r.rested&&r.floor<3))return false
 if(!Array.isArray(r.team)||!r.team.length||r.team.length>3||!Array.isArray(r.hp)||r.team.length!==r.hp.length||!r.hp.some(x=>x>0))return false
 for(const k of ['forest','water'] as const){
  if(r.team.filter(p=>p?.variant&&speciesIn(k,p.id)).length>1)return false
 }
 return Array.from(r.team).every((p,i)=>p&&ids.includes(p.id)&&s.caught.includes(p.id)&&(p.variant===undefined||p.variant===true&&hasVariant(s,p.id))&&nat(p.xp)&&nat(p.bond)&&nat(p.nature,2)&&
  nat(p.pick,Math.min(4,moves(p).length-1))&&(p.slots===undefined||validSlots(p,s.study,p.slots))&&nat(r.hp[i],life(p)))
}
export function openTower(s:Save,indices:number[],revision:number){
 if(!towerOpen(s)||s.tower?.run||revision!==towerRevision(s)||!Array.isArray(indices)||!indices.length||indices.length>3||
    new Set(indices).size!==indices.length||!Array.from(indices).every(i=>s.squad.includes(i)))return false
 const team=indices.map(i=>structuredClone(s.roster[i]))
 s.tower={best:s.tower?.best??0,revision:revision+1,run:{team,hp:team.map(life),floor:1,rested:false}}
 return true
}
export function canRest(s:Save){
 const r=s.tower?.run
 return !!r&&!r.rested&&(r.floor===3||r.floor===5)&&r.team.some((p,i)=>r.hp[i]>0&&r.hp[i]<life(p))
}
export const recoverHp=(p:Friend,hp:number)=>hp?Math.min(life(p),hp+18):0
export function restTower(s:Save,revision:number){
 const t=s.tower,r=t?.run
 if(!t||!r||revision!==t.revision||!canRest(s))return false
 r.rested=true;r.hp=r.team.map((p,i)=>recoverHp(p,r.hp[i]));t.revision++
 return true
}
export function retireTower(s:Save,revision:number){
 const t=s.tower
 if(!t?.run||revision!==t.revision)return false
 delete t.run;t.revision++;return true
}
// The keeper only chooses between turns. Move one real card to the front
// of its hand, never replace the announced card on a switch/heal/block.
function chooseTowerIntent(b:Battle,tookCounter=false){
 const foe=b.foe,a=ally(b),target=species[b.tower!.team[b.active].id][1]
 const score=(n:number)=>{
  const m=foe.cards[n],ratio=neutral(n)?1:affinity(m.element??'岩',target)
  const forecast=m.damage?Math.ceil((m.damage+7)*ratio):0
  if(forecast>=a.hp&&a.counter===0)return 100+forecast
  if(tookCounter&&n===1)return 70
  if(n===3&&!a.weak&&foe.hp>foe.max/2)return 40
  return forecast+(m.block||0)*(foe.hp<=foe.max/2?1.5:.4)+(ratio>1?10:0)
 }
 const best=foe.hand.reduce((n,key)=>score(key)>score(n)?key:n)
 foe.hand.unshift(...foe.hand.splice(foe.hand.indexOf(best),1))
}
export function startFloor(s:Save,door:number,lead:number,revision:number){
 const t=s.tower,r=t?.run
 if(!t||!r||revision!==t.revision||!towerOpen(s)||!Number.isInteger(door)||!Number.isInteger(lead)||!r.hp[lead])return
 const rival=towerFloors[r.floor-1]?.[door]
 if(!rival)return
 const team=structuredClone(r.team)
 const b=encounter({...s,roster:team,squad:team.map((_,i)=>i)},rival.id)
 b.tower={revision:++t.revision,floor:r.floor,door,team}
 b.active=lead;b.allies.forEach((a,i)=>{a.hp=r.hp[i]})
 b.foe.hp=b.foe.max=rival.hp
 b.foe.hand=rival.order.slice(0,5);b.foe.pile=rival.order.slice(5).reverse()
 b.log='研究塔 '+r.floor+'F'
 if(r.floor===5)chooseTowerIntent(b)
 return b
}
function currentFloor(s:Save,b:Battle){
 const t=s.tower,r=t?.run,z=b.tower
 return !!t&&!!r&&!!z&&t.revision===z.revision&&r.floor===z.floor&&towerFloors[r.floor-1]?.[z.door]?.id===b.id&&
  r.team.length===z.team.length&&r.team.every((p,i)=>{
   const q=z.team[i]
   return q&&p.id===q.id&&p.variant===q.variant&&p.nature===q.nature&&p.bond===q.bond&&p.xp===q.xp&&p.pick===q.pick&&slots(p).every((n,k)=>n===slots(q)[k])
  })
}
export function pauseTower(s:Save,b:Battle){
 if(!currentFloor(s,b)||b.outcome)return false
 s.tower!.revision++;return true
}
function fileFloor(s:Save,b:Battle){
 if(!currentFloor(s,b))return
 const t=s.tower!,r=t.run!
 if(b.allies.length!==r.team.length||!r.team.every((p,i)=>Number.isInteger(b.allies[i]?.hp)&&b.allies[i].hp>=0&&b.allies[i].hp<=life(p)))return
 const remaining=b.allies.map(a=>a.hp)
 if(b.outcome==='defeat'&&!remaining.some(Boolean)){retireTower(s,t.revision);return}
 if(b.outcome!=='victory'||b.foe.hp!==0||!remaining.some(Boolean))return
 t.best=Math.max(t.best,r.floor);t.revision++
 if(r.floor===5)delete t.run
 else {r.hp=remaining;r.floor++}
}

// Rescued specimens have a unique appearance, not a different stat model.
// A roster index stays stable even as party order, nicknames or forms change.
export type Habitat='forest'|'water'
type Nest={step:1|2;index?:undefined}|{step:3;index:number}
export const wards={forest:'silk',water:'ripple'} as const
const habitat=(key:Habitat)=>key==='forest'||key==='water'
const speciesIn=(k:Habitat,id:Id)=>id===wards[k]||id===nextForm(wards[k])
export function hasVariant(s:Save,id:Id){
 const k=speciesIn('forest',id)?'forest':'water',n=s.nursery?.[k]
 return n?.step===3&&(id===wards[k]||id===s.roster[n.index]?.id)
}
function validSanctuary(s:Save){
 if(s.walk!==undefined&&(!Number.isInteger(s.walk)||s.walk<0||s.walk>=s.roster.length))return false
 if(s.nursery!==undefined&&(!s.nursery||typeof s.nursery!=='object'||Array.isArray(s.nursery)||
  Object.keys(s.nursery).some(k=>k!=='forest'&&k!=='water')))return false
 const issued=new Set<number>()
 for(const k of ['forest','water'] as const){
  const n=s.nursery?.[k]
  if(n===undefined)continue
  if(!n||![1,2,3].includes(n.step))return false
  if(n.step!==3){if(n.index!==undefined)return false;continue}
  const p=s.roster[n.index]
  if(!Number.isInteger(n.index)||!p?.variant||!speciesIn(k,p.id)||!s.caught.includes(wards[k]))return false
  issued.add(n.index)
 }
 return s.roster.every((p,i)=>issued.has(i)?p.variant===true:p.variant===undefined)
}
export function inspectNest(s:Save,k:Habitat){
 if(!habitat(k)||s.nursery?.[k])return false
 ;(s.nursery??={})[k]={step:1}
 return true
}
export function prepareNest(s:Save,k:Habitat,choice:'shade'|'sun'|'still'|'rush'){
 if(!habitat(k)||s.nursery?.[k]?.step!==1||choice!==(k==='forest'?'shade':'still'))return false
 s.nursery[k]={step:2}
 return true
}
export function raiseNest(s:Save,k:Habitat,path:number[]){
 if(!habitat(k)||s.nursery?.[k]?.step!==2||!Array.isArray(path))return false
 const answer=k==='forest'?[2]:[0,1,1,0]
 if(answer.length!==path.length||!answer.every((v,i)=>path[i]===v))return false
 const id=wards[k],index=s.roster.length
 s.nursery[k]={step:3,index}
 own(s,id)
 if(s.squad.length<6)s.squad.push(index)
 s.roster.push({...friend(id),variant:true})
 return true
}
export function chooseWalker(s:Save,index:number|undefined){
 if(index===undefined){delete s.walk;return true}
 if(!Number.isInteger(index)||index<0||index>=s.roster.length)return false
 s.walk=index
 return true
}

// Tide-clock flats. Each move advances one simulated phase, never real time.
// Any launch point can be reset for free, preserving evidence and specimens.
export type Shore={pos:number;phase:number;notes:number}
export type ShoreAction='U'|'D'|'L'|'R'|'W'
export const shoreOrigin:Readonly<Shore>={pos:22,phase:0,notes:0}
export const coastMap=['L.r.H','#r#.#','..A..','.#s#.','.rBr.'].join('')
export const waterHeight=[0,1,2,1] as const
export const coastOpen=(i:number,phase:number)=>{
 const cell=coastMap[i]
 return !!cell&&cell!=='#'&&waterHeight[phase]<=(cell==='s'?0:cell==='r'?1:2)
}
export function shoreStep(q:Shore,a:ShoreAction):Shore{
 const step={L:-1,R:1,U:-5,D:5,W:0}[a]
 if(!Number.isInteger(step)||a==='L'&&q.pos%5===0||a==='R'&&q.pos%5===4)return q
 const pos=q.pos+step,phase=(q.phase+1)%4
 return coastOpen(pos,phase)?{...q,pos,phase}:q
}
export function stepCoast(s:Save,a:ShoreAction){
 if(!towerOpen(s))return false
 const q=s.shore??shoreOrigin,next=shoreStep(q,a)
 if(q===next)return false
 s.shore=next;return true
}
export function returnCoast(s:Save){
 if(!towerOpen(s))return false
 s.shore={...shoreOrigin,notes:s.shore?.notes??0};return true
}
export function studyCoast(s:Save){
 const q=s.shore
 if(!q||!towerOpen(s))return false
 const bit=q.pos===0&&q.phase===0?1:q.pos===4&&q.phase===2?2:0
 if(!bit||(q.notes&bit))return false
 q.notes|=bit
 record(s,'crab');return true
}
export const isBranch=(id:Id):id is 'pincer'|'bulwark'=>id==='pincer'||id==='bulwark'
export const isCrab=(id:Id)=>id==='crab'||isBranch(id)
export const specimens=(s:Save)=>s.roster.map((p,i)=>isCrab(p.id)?i:-1).filter(i=>i>=0)
export const shoreComplete=(s:Save)=>towerOpen(s)&&s.shore?.notes===3&&s.caught.includes('pincer')&&s.caught.includes('bulwark')
function validShore(s:Save){
 const q=s.shore,found=specimens(s),ids=found.map(i=>s.roster[i].id)
 if(!q)return q===undefined&&!ids.length&&!s.seen.some(isCrab)
 if(!towerOpen(s)||!Number.isInteger(q.phase)||!Number.isInteger(q.pos)||!Number.isInteger(q.notes)||q.notes<0||q.notes>3||!coastOpen(q.pos,q.phase))return false
 return (!ids.length||q.notes===3)&&ids.length<=2&&new Set(ids).size===ids.length&&
  (ids.length<2||ids[0]!=='crab')&&s.seen.includes('crab')===!!q.notes&&s.caught.includes('crab')===!!ids.length&&
  (['pincer','bulwark'] as const).every(id=>s.seen.includes(id)===ids.includes(id)&&s.caught.includes(id)===ids.includes(id))
}
export function recommendedBranch(p:Friend){
 const cards=catalog(p)
 return slots(p).filter(n=>cards[n].damage).length>=2?'pincer':'bulwark'
}
export function molt(s:Save,index:number,branch:'pincer'|'bulwark'){
 const p=s.roster[index]
 if(!towerOpen(s)||s.shore?.notes!==3||!Number.isInteger(index)||p?.id!=='crab'||!isBranch(branch)||s.caught.includes(branch))return false
 p.id=branch;own(s,branch);return true
}
export function startCoast(s:Save){
 const q=s.shore,team=specimens(s),lead=s.squad[0],branch=s.roster[lead].id
 if(!towerOpen(s)||q?.pos!==12||q.notes!==3||team.length>=2||
   team.length===1&&(!isBranch(branch)||team[0]!==lead))return
 const b=encounter(s,'crab')
 b.shore={lead,branch,round:team.length,played:false}
 // The wild crab demonstrates both tools before players commit to one.
 b.foe.max=b.foe.hp=team.length?122:109
 b.foe.hand=team.length?[4,3,5,0,1]:[5,0,4,3,1]
 b.foe.pile=[0,3,5,0,4]
 if(team.length){
  const a=ally(b)
  if(!a.hand.includes(4)){
   const i=a.pile.indexOf(4)
   if(i>=0)[a.hand[0],a.pile[i]]=[4,a.hand[0]]
  }
 }
 b.log=team.length?'進化した仲間の専用技を使ってから勝とう！':'反撃の予告に注意。勝利で１匹保護！'
 return b
}
function fileShore(s:Save,b:Battle){
 const f=b.shore,q=s.shore,team=specimens(s)
 if(!towerOpen(s)||q?.pos!==12||q.notes!==3||b.id!=='crab'||!f||f.round!==team.length||f.round>=2||
    f.lead!==s.squad[0]||s.roster[f.lead].id!==f.branch||b.outcome!=='victory'||b.foe.hp!==0||!b.allies.some(a=>a.hp>0))return
 if(team.length&&(!isBranch(f.branch)||team[0]!==f.lead||!f.played))return
 own(s,'crab')
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push({...friend('crab'),xp:20,bond:2})
}

// Both tracks are recorded from one fixed observation point. Coordinates
// refer to the diagram; no time-of-day or clock value is stored in the save.
export const yardIds=['stray','crow'] as const
export type YardId=typeof yardIds[number]
export const yardMate=(id:Id):id is YardId=>id==='stray'||id==='crow'
export const tracks={
 stray:[[9,65],[24,65],[32,80],[50,84],[68,80],[76,65],[91,65]],
 crow:[[9,39],[24,35],[34,22],[50,14],[66,22],[76,35],[91,39]]
} as const
export function atFence(frame:number){return Number.isInteger(frame)&&frame>=2&&frame<=4}
function validYard(s:Save){
 if(s.yard!==undefined&&(!s.yard||typeof s.yard!=='object'||Array.isArray(s.yard)||
    !Object.keys(s.yard).every(k=>yardMate(k as Id)&&(s.yard![k as YardId]===1||s.yard![k as YardId]===2))))return false
 return yardIds.every(id=>{
  const state=s.yard?.[id]
  return !!state===s.seen.includes(id)&&(state===2)===s.caught.includes(id)&&s.roster.filter(p=>p.id===id).length===Number(state===2)
 })
}
export function markTrack(s:Save,id:YardId,frame:number,route:'gate'|'above'){
 if(!yardMate(id)||!validYard(s)||s.yard?.[id]||!atFence(frame))return false
 const [,height]=tracks[id][frame]
 if(route!==(height>65?'gate':'above'))return false
 record(s,id);s.yard={...s.yard,[id]:1};return true
}
export function helpYard(s:Save,id:YardId,option:'shade'|'tag'|'chase'|'lure'){
 if(!yardMate(id)||!validYard(s)||s.yard?.[id]!==1||option!==(id==='stray'?'shade':'tag'))return false
 own(s,id);s.yard={...s.yard,[id]:2}
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend(id));return true
}

// Four equally spaced samples in a game simulation, not measurements of live animals.
export const labIds=['hornet','goldfish'] as const
export type LabId=typeof labIds[number]
export const labMate=(id:Id):id is LabId=>id==='hornet'||id==='goldfish'
export const frames={hornet:[1,1,2,4],goldfish:[0,2,5,6]} as const
export const labBackground=(id:Id)=>id==='hornet'?'glass':id==='goldfish'?'tank':undefined
export function longest(id:LabId){
 const samples=frames[id]
 const steps=samples.slice(1).map((x,i)=>x-samples[i])
 return steps.indexOf(Math.max(...steps))
}
function validLab(s:Save){
 if(s.lab!==undefined&&(!s.lab||typeof s.lab!=='object'||Array.isArray(s.lab)||
    !Object.keys(s.lab).every(k=>labMate(k as Id)&&(s.lab![k as LabId]===1||s.lab![k as LabId]===2))))return false
 return labIds.every(id=>{
  const state=s.lab?.[id]
  return !!state===s.seen.includes(id)&&(state===2)===s.caught.includes(id)&&s.roster.filter(p=>p.id===id).length===Number(state===2)
 })
}
export function logMotion(s:Save,id:LabId,index:number){
 if(!labMate(id)||!validLab(s)||s.lab?.[id]||index!==longest(id))return false
 record(s,id);s.lab={...s.lab,[id]:1};return true
}
export function fileMotion(s:Save,id:LabId,answer:'stay'|'glide'|'wrong'){
 if(!labMate(id)||!validLab(s)||s.lab?.[id]!==1||answer!==(id==='hornet'?'stay':'glide'))return false
 own(s,id);s.lab={...s.lab,[id]:2}
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend(id));return true
}

// The fictional memory machine handles three pictures, not hardware.
// Read each recorded transition locally: a wrong step changes the input to
// later steps, but does not turn those later, faithful steps into faults.
export const machineIndex=(s:Save)=>starterIndex(s)
type PictureRow=readonly [number,number,number]
const transformRow=([a,b,c]:PictureRow,op:number):PictureRow=>op===0?[c,a,b]:op===1?[c,b,a]:[b,a,c]
export function machineLog(caseNo:number){
 if(!Number.isInteger(caseNo)||caseNo<0||caseNo>2)return []
 let after:PictureRow=[0,1,2]
 return [0,1,2].map(rule=>{
  const before=after
  after=transformRow(before,rule===caseNo?(rule+1)%3:rule)
  return {before,after,rule}
 })
}
export function repairRow(caseNo:number,index:number){
 const step=machineLog(caseNo)[index]
 if(!Number.isInteger(index)||!step)return
 const expected=transformRow(step.before,step.rule)
 if(expected.some((n,i)=>step.after[i]!==n)) return expected
}
export function restored(caseNo:number,order:readonly number[]){
 const row=repairRow(caseNo,caseNo)
 return !!row&&Array.isArray(order)&&order.length===row.length&&row.every((n,i)=>order[i]===n)
}
function validMachine(s:Save){
 return (s.machine===undefined||s.machine===1||s.machine===2)&&
  !!s.machine===s.seen.includes('gremlin')&&(s.machine===2)===s.caught.includes('gremlin')&&
  s.roster.filter(p=>p.id==='gremlin').length===Number(s.machine===2)
}
export function locateFault(s:Save,index:number){
 if(s.machine||!validMachine(s)||!repairRow(machineIndex(s),index))return false
 record(s,'gremlin');s.machine=1;return true
}
export function restoreMachine(s:Save,order:readonly number[]){
 if(s.machine!==1||!validMachine(s)||!restored(machineIndex(s),order))return false
 own(s,'gremlin');s.machine=2
 if(s.squad.length<6)s.squad.push(s.roster.length)
 s.roster.push(friend('gremlin'));return true
}


// A small in-game weather clock. Its values are chosen, not fetched or
// measured; all routes, wild populations and normal rewards stay available.
export const dielTimes=['dawn','day','dusk','night'] as const
export const dielSkies=['clear','rain','fog'] as const
export const dielSpecies=['wing','lantern','chime'] as const
export type DielId=typeof dielSpecies[number]
export type DielTime=typeof dielTimes[number]
export type DielSky=typeof dielSkies[number]
type Diel={time:DielTime;sky:DielSky;logs:DielId[]}
export const dielOrders={
 wing:{region:'school',time:'dawn',sky:'clear',spot:[10,1],approach:0,evidence:1},
 lantern:{region:'forest',time:'night',sky:'fog',spot:[8,4],approach:1,evidence:0},
 chime:{region:'water',time:'dusk',sky:'rain',spot:[6,3],approach:0,evidence:1},
} as const
export const dielTarget=(id:string):id is DielId=>dielSpecies.some(v=>v===id)
function allowedHere(s:Save,id:DielId){
 return id==='wing'||(id==='lantern'?forestOpen(s):waterOpen(s))
}
function validDiel(s:Save){
 const d=s.diel
 return d===undefined||!!d&&dielTimes.includes(d.time)&&dielSkies.includes(d.sky)&&
  Array.isArray(d.logs)&&d.logs.length<=3&&new Set(d.logs).size===d.logs.length&&
  Array.from(d.logs).every(id=>dielTarget(id)&&s.seen.includes(id)&&allowedHere(s,id))
}
export function rest(s:Save,time:DielTime,sky:DielSky){
 if(!dielTimes.includes(time)||!dielSkies.includes(sky)||!validDiel(s))return false
 s.diel={time,sky,logs:s.diel?.logs.slice()??[]}
 return true
}
export function dielVisitor(s:Save){
 if(s.forestArea||s.volcanoArea||s.regionalAnnex!==undefined)return undefined
 return dielSpecies.find(id=>{
  const rule=dielOrders[id]
  return s.region===rule.region&&s.diel?.time===rule.time&&s.diel.sky===rule.sky&&allowedHere(s,id)
 })
}
export function nearVisitor(s:Save,id:DielId){
 if(!dielTarget(id)||dielVisitor(s)!==id)return false
 const [x,y]=dielOrders[id].spot
 return Math.hypot(s.x-x,s.y-y)<=1.5
}
export function noteDiel(s:Save,id:DielId,approach:number,evidence:number){
 if(!nearVisitor(s,id)||!validDiel(s)||!s.diel||s.diel.logs.includes(id))return false
 const rule=dielOrders[id]
 if(approach!==rule.approach||evidence!==rule.evidence)return false
 record(s,id)
 s.diel.logs.push(id)
 return true
}
// Only the optional aimed net benefits, and each roll receives the bonus once.
export const dielBoost=(s:Save)=>s.diel?.logs.length===dielSpecies.length&&validDiel(s)?5:0

// A field-note inset, not an extra walkable cell or a replacement encounter.
// Each successful step is a checkpoint. No clock, party or award is involved.
export type EchoStep=1|2|3|4|5|6
export const echoCall=['big','small','big'] as const
export const echoForks=[['small','big'],['small','big'],['big','small']] as const
function validEcho(s:Save){
 return s.echo===undefined||Number.isInteger(s.echo)&&s.echo>=1&&s.echo<=6&&
  !!s.diel?.logs.includes('lantern')&&(s.echo!==6||s.seen.includes('glint'))
}
export function echoOpen(s:Save){
 return !!s.diel?.logs.includes('lantern')&&validDiel(s)&&validEcho(s)&&dielVisitor(s)==='lantern'
}
export function echoAccepts(step:number,choice:string){
 if(step===0)return choice===echoCall.join('-')
 if(step===1)return choice==='off'
 if(step===2)return choice==='wait'
 const fork=step-3
 return Number.isInteger(step)&&fork>=0&&fork<echoForks.length&&
  (choice==='left'||choice==='right')&&echoForks[fork][choice==='left'?0:1]===echoCall[fork]
}
export function noteEcho(s:Save,step:number,choice:string){
 if((s.echo??0)!==step||!echoOpen(s)||!echoAccepts(step,choice))return false
 s.echo=(step+1) as EchoStep
 if(s.echo===6)record(s,'glint')
 return true
}
