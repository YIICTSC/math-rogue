import type {Move} from './biology'

// The two forms share slot indices. Keep their insertion order at the end of
// species so old field-guide numbers, decks and saves keep their meaning.
export const coneSpecies={
 conelet:['ハネボックリ','草','火山灰の林にすむ。乾いた日にかさを開き、若葉の翼で舞い上がる。','種を飛ばして攻撃と弱体を同時に','skycone',37],
 skycone:['ソラカサマツ','草','松の枝を大きな傘のように広げ、翼のある種を谷の向こうへ送る。','風にのせた種で弱体と大技を重ねる','',55]
} as const

type MakeMove=(name:string,cost:number,damage:number,block?:number,extra?:Partial<Move>,description?:string)=>Move

export function coneFamily(move:MakeMove){
 return [
  move('松葉のひと突き',1,5,0,{seed:1},'種＋１'),
  move('雨つぶの戸じまり',1,0,6,{seed:1},'種＋１'),
  move('枝ゆすり',0,0,0,{seed:1,draw:1},'種＋１'),
  move('晴れ間の羽種',1,4,0,{sprout:2,seedWeak:true},'種を全て使う。１個ごとに威力＋２、弱体＋１'),
  move('二重のかさ',2,6,6,{seed:2},'種＋２'),
  move('谷渡りの大旋風',2,11,0,{sprout:4,seedWeak:true,exhaust:true},'種を全て使う。１個ごとに威力＋４、弱体＋１')
 ]
}
