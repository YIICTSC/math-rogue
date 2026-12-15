import type {Move} from './biology'

export const batSpecies={
 earbat:['イシミミ','光','洞窟の暗がりで鳴き、戻る音を結晶の耳で聞く。近い岩から先に音が返る。','弱体と連撃を重ねて追う','sonarwing',34],
 sonarwing:['ヒビキコウ','光','三日月の振動板で響きを集め、虹色の翼で群れに岩壁の位置を知らせる。','連撃と弱体で反響の大技を強化','',52]
} as const

type MakeMove=(name:string,cost:number,damage:number,block?:number,extra?:Partial<Move>,description?:string)=>Move
export function batFamily(move:MakeMove){
 return [
  move('ひと鳴き',1,4,0,{weak:1},'弱体１'),
  move('折りたたみ翼',1,0,7,{draw:1}),
  move('小さなはばたき',0,2,0,{draw:1}),
  move('折り返す光',1,3,0,{flash:true,damagePerAttackPlayed:2},'弱体中の相手に＋４、このターンの先行攻撃１回につき＋２'),
  move('双耳のこだま',1,5,3,{weak:1},'弱体１'),
  move('虹翼の大反響',2,10,0,{flash:true,damagePerAttackPlayed:4,exhaust:true},'弱体中の相手に＋４、このターンの先行攻撃１回につき＋４')
 ]
}

// A model in ticks and squares. One tick covers one square in either
// direction, not a claim about seconds, real call frequencies or air speed.
export const batEchoTicks=[8,4,6] as const
export function batSolution(probes:readonly number[],nearest:number,distance:number){
 return probes.length===batEchoTicks.length&&batEchoTicks.every((_,i)=>probes.includes(i))&&
  batEchoTicks[nearest]===Math.min(...batEchoTicks)&&distance*2===batEchoTicks[nearest]
}
