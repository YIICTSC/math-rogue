import type {expansionMoveNames} from './expansionMoveNames'

/** The effects supported and resolved by both the adventure and online engines. */
export type ExpansionMoveEffect={
 cost:number
 damage:number
 block:number
 draw?:number
 heal?:number
 poison?:number
 burn?:number
 weak?:number
 cleanse?:true
 damageBasedOnBlock?:true
 damagePerCardPlayed?:number
 damagePerAttackPlayed?:number
 exhaust?:true
 description?:string
}

function technique(effect:ExpansionMoveEffect):ExpansionMoveEffect{
 const terms:string[]=[]
 if(effect.damageBasedOnBlock)terms.push('現在の防御を威力に加算')
 if(effect.damagePerCardPlayed)terms.push('先に使ったカード１枚につき威力＋'+effect.damagePerCardPlayed)
 if(effect.damagePerAttackPlayed)terms.push('先に使った攻撃１枚につき威力＋'+effect.damagePerAttackPlayed)
 if(effect.draw)terms.push(effect.draw+'枚引く')
 if(effect.heal)terms.push('回復'+effect.heal)
 if(effect.poison)terms.push('毒'+effect.poison)
 if(effect.burn)terms.push('やけど'+effect.burn)
 if(effect.weak)terms.push('弱体'+effect.weak)
 if(effect.cleanse)terms.push('毒・やけど・弱体を浄化')
 if(effect.exhaust)terms.push('一戦に１回')
 return terms.length?{...effect,description:terms.join('。')}:effect
}

type SlotEffects=readonly [ExpansionMoveEffect,ExpansionMoveEffect,ExpansionMoveEffect,ExpansionMoveEffect,ExpansionMoveEffect,ExpansionMoveEffect]
/** Each row is authored for its family; slot indices must not be reordered. */
export const expansionMoveEffects={
 chalkfin: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:9}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:4,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:9,block:3,damagePerCardPlayed:2}),
  technique({cost:2,damage:13,block:4,damageBasedOnBlock:true,exhaust:true}),
 ],
 bellbeak: [
  technique({cost:1,damage:5,block:0,weak:1}),
  technique({cost:1,damage:0,block:6,heal:3}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,weak:2}),
  technique({cost:2,damage:8,block:2,damagePerCardPlayed:3}),
  technique({cost:2,damage:13,block:3,weak:2,exhaust:true}),
 ],
 paperhide: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:6,heal:2}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:3,block:2,heal:3}),
  technique({cost:2,damage:0,block:6,heal:8}),
  technique({cost:2,damage:10,block:5,heal:5,exhaust:true}),
 ],
 lintloom: [
  technique({cost:1,damage:4,block:0,poison:2}),
  technique({cost:1,damage:0,block:7,weak:1}),
  technique({cost:0,damage:1,block:0,draw:1}),
  technique({cost:1,damage:3,block:2,poison:3}),
  technique({cost:2,damage:7,block:0,poison:5}),
  technique({cost:2,damage:9,block:0,poison:6,weak:1,exhaust:true}),
 ],
 brickjaw: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:10}),
  technique({cost:0,damage:0,block:3}),
  technique({cost:1,damage:3,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:0,block:13,heal:2}),
  technique({cost:2,damage:8,block:5,damageBasedOnBlock:true,exhaust:true}),
 ],
 canopyfox: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:6,draw:1}),
  technique({cost:0,damage:0,block:0,draw:1,heal:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:2}),
  technique({cost:2,damage:8,block:0,damagePerCardPlayed:3}),
  technique({cost:2,damage:12,block:0,damagePerAttackPlayed:4,exhaust:true}),
 ],
 mossbell: [
  technique({cost:1,damage:4,block:1,poison:1}),
  technique({cost:1,damage:0,block:6,heal:3}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:2,block:0,poison:4}),
  technique({cost:2,damage:5,block:2,poison:4,heal:3}),
  technique({cost:2,damage:7,block:4,poison:6,exhaust:true}),
 ],
 duskhopper: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:9,block:0,draw:1,damagePerCardPlayed:2}),
  technique({cost:2,damage:11,block:2,damagePerCardPlayed:3,draw:1,exhaust:true}),
 ],
 lichenlamp: [
  technique({cost:1,damage:4,block:0,burn:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:3,block:2,weak:1}),
  technique({cost:2,damage:4,block:4,cleanse:true,heal:4}),
  technique({cost:2,damage:10,block:5,burn:3,cleanse:true,exhaust:true}),
 ],
 resinsnail: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:9}),
  technique({cost:0,damage:0,block:0,cleanse:true}),
  technique({cost:1,damage:2,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:2,block:11}),
  technique({cost:2,damage:9,block:4,damageBasedOnBlock:true,heal:2,exhaust:true}),
 ],
 floodreed: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:1,damagePerAttackPlayed:2}),
  technique({cost:2,damage:6,block:5,weak:1}),
  technique({cost:2,damage:11,block:4,damagePerAttackPlayed:3,exhaust:true}),
 ],
 silttoad: [
  technique({cost:1,damage:4,block:1,poison:1}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:1,block:0,draw:1}),
  technique({cost:1,damage:3,block:0,poison:3}),
  technique({cost:2,damage:6,block:2,poison:4,weak:1}),
  technique({cost:2,damage:8,block:3,poison:6,exhaust:true}),
 ],
 tidelily: [
  technique({cost:1,damage:4,block:2}),
  technique({cost:1,damage:0,block:7,heal:1}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:0,block:3,heal:5}),
  technique({cost:2,damage:0,block:7,cleanse:true,heal:6}),
  technique({cost:2,damage:9,block:6,heal:6,exhaust:true}),
 ],
 currentail: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:5,block:0,burn:1}),
  technique({cost:2,damage:8,block:1,damagePerAttackPlayed:2}),
  technique({cost:2,damage:12,block:2,damagePerCardPlayed:3,exhaust:true}),
 ],
 rippleshell: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:10}),
  technique({cost:0,damage:0,block:2,heal:2}),
  technique({cost:1,damage:2,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:0,block:10,heal:4}),
  technique({cost:2,damage:9,block:4,damageBasedOnBlock:true,exhaust:true}),
 ],
 micaeater: [
  technique({cost:1,damage:6,block:1}),
  technique({cost:1,damage:0,block:9}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:0,block:13}),
  technique({cost:2,damage:10,block:2,damageBasedOnBlock:true,exhaust:true}),
 ],
 echomidge: [
  technique({cost:1,damage:5,block:0,weak:1}),
  technique({cost:1,damage:0,block:6}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:2}),
  technique({cost:2,damage:4,block:5,weak:2,draw:1}),
  technique({cost:2,damage:9,block:2,damagePerCardPlayed:3,weak:2,exhaust:true}),
 ],
 strataroot: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:0,block:4,heal:3}),
  technique({cost:2,damage:0,block:6,heal:7,cleanse:true}),
  technique({cost:2,damage:8,block:8,heal:6,exhaust:true}),
 ],
 carbontorch: [
  technique({cost:1,damage:4,block:0,burn:2}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,burn:3}),
  technique({cost:2,damage:4,block:5,cleanse:true,burn:2}),
  technique({cost:2,damage:9,block:3,burn:5,exhaust:true}),
 ],
 copperclaw: [
  technique({cost:1,damage:7,block:0}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:5,block:0,damagePerAttackPlayed:2}),
  technique({cost:2,damage:8,block:2,damagePerCardPlayed:2}),
  technique({cost:2,damage:14,block:1,damagePerAttackPlayed:3,exhaust:true}),
 ],
 wirejay: [
  technique({cost:1,damage:5,block:0,burn:1}),
  technique({cost:1,damage:0,block:6,draw:1}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:7,block:1,damagePerCardPlayed:3}),
  technique({cost:2,damage:12,block:1,damagePerAttackPlayed:3,burn:2,exhaust:true}),
 ],
 cogslug: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:9}),
  technique({cost:0,damage:0,block:1,cleanse:true}),
  technique({cost:1,damage:3,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:0,block:12,heal:2}),
  technique({cost:2,damage:9,block:4,damageBasedOnBlock:true,exhaust:true}),
 ],
 stormkite: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:6,block:3,damagePerCardPlayed:3}),
  technique({cost:2,damage:12,block:2,weak:2,damagePerCardPlayed:2,exhaust:true}),
 ],
 glassback: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:3,block:2,cleanse:true}),
  technique({cost:2,damage:6,block:4,damageBasedOnBlock:true}),
  technique({cost:2,damage:10,block:4,weak:2,cleanse:true,exhaust:true}),
 ],
 roofivy: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:7,heal:1}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:3,block:2,heal:3}),
  technique({cost:2,damage:3,block:6,heal:5}),
  technique({cost:2,damage:11,block:4,heal:4,cleanse:true,exhaust:true}),
 ],
 ashskink: [
  technique({cost:1,damage:5,block:0,burn:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:3,block:0,burn:3}),
  technique({cost:2,damage:7,block:0,burn:4}),
  technique({cost:2,damage:11,block:0,burn:5,exhaust:true}),
 ],
 lavaprawn: [
  technique({cost:1,damage:5,block:1,burn:1}),
  technique({cost:1,damage:0,block:9}),
  technique({cost:0,damage:0,block:2,weak:1}),
  technique({cost:1,damage:2,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:3,block:9,burn:2}),
  technique({cost:2,damage:8,block:5,damageBasedOnBlock:true,burn:2,exhaust:true}),
 ],
 steamorchid: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:6,heal:2}),
  technique({cost:0,damage:0,block:2,heal:1}),
  technique({cost:1,damage:0,block:1,heal:5,cleanse:true}),
  technique({cost:2,damage:0,block:7,heal:7}),
  technique({cost:2,damage:9,block:6,heal:6,exhaust:true}),
 ],
 cindergoat: [
  technique({cost:1,damage:6,block:0,burn:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:8,block:1,burn:3}),
  technique({cost:2,damage:13,block:0,damagePerAttackPlayed:2,burn:3,exhaust:true}),
 ],
 sulfurspore: [
  technique({cost:1,damage:4,block:0,poison:2}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:3,block:0,poison:4}),
  technique({cost:2,damage:6,block:1,poison:4,weak:2}),
  technique({cost:2,damage:8,block:2,poison:6,exhaust:true}),
 ],
 snowgrouse: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:7,heal:1}),
  technique({cost:0,damage:0,block:3}),
  technique({cost:1,damage:4,block:2,cleanse:true}),
  technique({cost:2,damage:0,block:7,heal:6,cleanse:true}),
  technique({cost:2,damage:12,block:3,heal:3,weak:1,exhaust:true}),
 ],
 iceringseal: [
  technique({cost:1,damage:5,block:2}),
  technique({cost:1,damage:0,block:10}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:3,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:2,block:11}),
  technique({cost:2,damage:10,block:5,damageBasedOnBlock:true,exhaust:true}),
 ],
 frostmoth: [
  technique({cost:1,damage:4,block:0,weak:1}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:5,block:0,damagePerAttackPlayed:2}),
  technique({cost:2,damage:8,block:0,damagePerCardPlayed:3,weak:1}),
  technique({cost:2,damage:10,block:3,damagePerCardPlayed:3,weak:2,exhaust:true}),
 ],
 pinecrystal: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:2,heal:2}),
  technique({cost:1,damage:0,block:4,heal:3,cleanse:true}),
  technique({cost:2,damage:8,block:4,weak:1}),
  technique({cost:2,damage:8,block:7,heal:5,cleanse:true,exhaust:true}),
 ],
 aurorapike: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:5,block:0,damagePerAttackPlayed:2}),
  technique({cost:2,damage:7,block:1,damagePerCardPlayed:3,draw:1}),
  technique({cost:2,damage:13,block:2,damagePerAttackPlayed:3,exhaust:true}),
 ],
 starcradle: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:7,heal:2}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:3,block:2,cleanse:true}),
  technique({cost:2,damage:4,block:5,heal:5}),
  technique({cost:2,damage:10,block:4,heal:5,cleanse:true,exhaust:true}),
 ],
 prismhart: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,weak:2}),
  technique({cost:2,damage:8,block:1,damagePerCardPlayed:3}),
  technique({cost:2,damage:12,block:1,damagePerCardPlayed:3,weak:1,exhaust:true}),
 ],
 meteorbeetle: [
  technique({cost:1,damage:7,block:0}),
  technique({cost:1,damage:0,block:10}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:3,block:0,damageBasedOnBlock:true}),
  technique({cost:2,damage:1,block:13}),
  technique({cost:2,damage:10,block:5,damageBasedOnBlock:true,exhaust:true}),
 ],
 lunarspore: [
  technique({cost:1,damage:4,block:0,poison:2}),
  technique({cost:1,damage:0,block:7,heal:1}),
  technique({cost:0,damage:0,block:1,heal:2}),
  technique({cost:1,damage:3,block:0,poison:4}),
  technique({cost:2,damage:5,block:1,poison:5,weak:1}),
  technique({cost:2,damage:7,block:3,poison:6,heal:2,exhaust:true}),
 ],
 orbitwing: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:6,draw:1}),
  technique({cost:0,damage:0,block:0,draw:2}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:8,block:0,damagePerCardPlayed:3}),
  technique({cost:2,damage:12,block:1,damagePerAttackPlayed:3,burn:2,exhaust:true}),
 ],
 ruinwyrm: [
  technique({cost:1,damage:6,block:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:2,draw:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:2,weak:1}),
  technique({cost:2,damage:4,block:7,cleanse:true}),
  technique({cost:2,damage:12,block:3,weak:2,exhaust:true}),
 ],
 terracarapace: [
  technique({cost:1,damage:4,block:3}),
  technique({cost:1,damage:0,block:10}),
  technique({cost:0,damage:0,block:3,heal:1}),
  technique({cost:1,damage:3,block:1,damageBasedOnBlock:true}),
  technique({cost:2,damage:0,block:12,heal:3}),
  technique({cost:2,damage:8,block:6,damageBasedOnBlock:true,exhaust:true}),
 ],
 windnek: [
  technique({cost:1,damage:6,block:0}),
  technique({cost:1,damage:0,block:7}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,damagePerAttackPlayed:3}),
  technique({cost:2,damage:6,block:4,damageBasedOnBlock:true}),
  technique({cost:2,damage:12,block:2,damagePerCardPlayed:3,weak:1,exhaust:true}),
 ],
 ancestralnewt: [
  technique({cost:1,damage:5,block:1}),
  technique({cost:1,damage:0,block:7,heal:1}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:0,block:3,heal:5}),
  technique({cost:2,damage:3,block:5,heal:4,cleanse:true}),
  technique({cost:2,damage:9,block:6,heal:7,cleanse:true,exhaust:true}),
 ],
 thunderspine: [
  technique({cost:1,damage:5,block:0,burn:1}),
  technique({cost:1,damage:0,block:8}),
  technique({cost:0,damage:0,block:1,draw:1}),
  technique({cost:1,damage:4,block:0,burn:3}),
  technique({cost:2,damage:4,block:6,burn:3}),
  technique({cost:2,damage:12,block:0,burn:5,exhaust:true}),
 ],
} satisfies Record<keyof typeof expansionMoveNames,SlotEffects>
