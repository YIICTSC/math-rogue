import {CardType, type Card} from '../../types'
import {getCardDamage, getCardPlayCost} from '../../utils/cardDamage'

export const species = {
  ember: ['ヒバナリ','炎','岩の上で足踏み。尾の火花で仲間を呼ぶ。','火傷を重ねて速攻','blaze',29],
  leaf: ['コノハネ','草','朝露を角に集め、乾いた芽へ水を運ぶ。','回復と連続攻撃','grove',35],
  aqua: ['アワヒレ','水','流れの速い川で、泡を鎧にして眠る。','守りを攻撃に変える','tide',33],
  silk: ['イトマユ','虫','葉の裏で糸を張る。夜露が集まると虹色に光る。','毒と弱体の糸','wing',26],
  blaze: ['ホムラドリ','炎','熱い上昇気流に翼をのせ、遠くの山へ渡る。','炎上と大技','',43],
  grove: ['モリツノ','草','巨木のような角に、小さな鳥たちが巣をつくる。','森を育む長期戦','',50],
  tide: ['シオナギ','水','満潮に歌う。大きな波さえ鎮める低い声。','潮をためて反撃','',47],
  wing: ['アヤバネ','虫','翅の鮮やかな眼状紋で天敵を驚かす。','毒と一撃離脱','',39],
} as const
export type Id=keyof typeof species
export const ids=Object.keys(species) as Id[]
export const starters:Id[]=['ember','leaf','aqua']
export const name=(id:Id)=>species[id][0]
export const nextForm=(id:Id)=>species[id][4]
export type Friend={id:Id; xp:number; bond:number; pick:number; nature:number}
export const friend=(id:Id):Friend=>({id,xp:0,bond:0,pick:0,nature:Math.floor(Math.random()*3)})
export const level=(p:Friend)=>Math.min(20,1+Math.floor(p.xp/10))
export const life=(p:Friend)=>species[p.id][5]+2*(level(p)-1)+(p.nature===2?3:0)
export const nature=['勇敢','慎重','元気']
export const canEvolve=(p:Friend)=>!!nextForm(p.id)&&level(p)>=3&&p.bond>=2

type Move=Pick<Card,'name'|'cost'|'damage'|'block'|'draw'|'poison'|'weak'|'heal'|'damageBasedOnBlock'|'damagePerCardPlayed'|'damagePerAttackPlayed'|'exhaust'|'description'|'type'>
function move(name:string,cost:number,damage:number,block=0,extra:Partial<Move>={},description=''):Move{
 return {name,cost,damage,block,type:damage?CardType.ATTACK:CardType.SKILL,...extra,description}
}
const families={
 ember:[move('火の粉',1,5,0,{poison:2}),move('炭の盾',1,1,6),move('火走り',0,3,0,{draw:1}),move('追い火',1,5,0,{damagePerAttackPlayed:3},'攻撃ごと+3'),move('爆ぜる火種',2,12,0,{poison:3}),move('炎の翼',2,17,5,{exhaust:true})],
 leaf:[move('若葉斬り',1,6),move('葉の傘',1,0,7,{heal:2}),move('新芽',0,1,2,{draw:1}),move('つる伸ばし',1,4,0,{damagePerCardPlayed:3},'使用ごと+3'),move('光合成',2,9,4,{heal:6}),move('樹冠の角',2,15,6,{heal:4,exhaust:true})],
 aqua:[move('水流',1,6,2),move('泡の鎧',1,0,8),move('潜水',0,0,3,{draw:1}),move('波返し',1,3,0,{damageBasedOnBlock:true},'守りを加算'),move('湧き水',2,7,6,{heal:6}),move('大潮',2,12,5,{damageBasedOnBlock:true,exhaust:true},'守りを加算')],
 silk:[move('毒針',1,3,0,{poison:4}),move('糸の壁',1,0,6,{weak:1}),move('しびれ糸',0,1,0,{weak:1,draw:1}),move('森の奇襲',1,7),move('まゆの罠',2,6,3,{poison:6}),move('虹色の風',2,11,6,{poison:5,exhaust:true})],
}
const line={ember:'ember',blaze:'ember',leaf:'leaf',grove:'leaf',aqua:'aqua',tide:'aqua',silk:'silk',wing:'silk'} as const
export const moves=(p:Friend)=>families[line[p.id]].slice(0,!nextForm(p.id)?6:level(p)>=2?5:4)
export const deck=(p:Friend)=>[0,1,0,2,3,0,1,p.pick,...(level(p)>=2?[4]:[]),...(!nextForm(p.id)?[5]:[])]
export type School='rival'|'member'|'captain'
export type Outcome='victory'|'caught'|'defeat'|'escape'
export type Save={
 version:1; x:number; y:number; roster:Friend[]; squad:number[]; seen:Id[];
 coins:number; potions:number; net:number; study:number; wins:School[]; herbs:boolean
}
export function start(id:Id):Save{
 return {version:1,x:4,y:5,roster:[friend(id)],squad:[0],seen:[id],coins:30,potions:3,net:1,study:0,wins:[],herbs:false}
}
export const storageKey='learning_rogue.gakuro-monsters.v1'
export function valid(s:Save):boolean{
 const n=(x:number,limit=1e8)=>Number.isSafeInteger(x)&&x>=0&&x<=limit
 return s?.version===1&&n(s.x,14)&&n(s.y,9)&&[s.net,s.coins,s.potions,s.study].every(x=>n(x))&&s.net>=1&&s.net<=3&&
 Array.isArray(s.roster)&&s.roster.every(p=>p&&ids.includes(p.id)&&n(p.xp)&&n(p.bond)&&n(p.nature,2)&&n(p.pick,Math.min(4,moves(p).length-1)))&&
 Array.isArray(s.squad)&&s.squad.length>0&&s.squad.length<=6&&new Set(s.squad).size===s.squad.length&&s.squad.every(i=>n(i,s.roster.length-1))&&
 Array.isArray(s.seen)&&s.seen.every(id=>ids.includes(id))&&Array.isArray(s.wins)&&s.wins.every(w=>['member','captain','rival'].includes(w))&&typeof s.herbs==='boolean'
}
export function read(): Save|null{
 const raw=localStorage.getItem(storageKey)
 if(!raw)return null
 const save=JSON.parse(raw)
 if(!valid(save))throw new Error('この記録の形式は読み込めません')
 return save
}
export function write(s:Save){
 if(!valid(s))throw new Error('記録の形式が違います')
 localStorage.setItem(storageKey,JSON.stringify(s))
}
export function record(s:Save,id:Id){
 if(!s.seen.includes(id))s.seen.push(id)
}
export function learn(s:Save){
 s.study++;s.coins+=5
 s.roster[s.squad[0]].xp+=3
}
export function evolve(p:Friend,s:Save){
 const next=nextForm(p.id)
 if(next&&canEvolve(p)){p.id=next;record(s,next)}
}
function shuffled<T>(items:T[]){
 const arr=items.slice()
 for(let i=arr.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]
 }
 return arr
}
type Side={hp:number;max:number;guard:number;venom:number;weak:number;cards:Move[];pile:number[];discard:number[];hand:number[]}
function draw(side:Side,count:number){
 while(count-->0&&side.hand.length<8){
  if(!side.pile.length){side.pile=shuffled(side.discard);side.discard=[]}
  if(!side.pile.length)break
  side.hand.push(side.pile.pop()!)
 }
}
function side(p:Friend,hp:number):Side{
 const result={hp,max:hp,guard:0,venom:0,weak:0,cards:moves(p),pile:shuffled(deck(p)),discard:[],hand:[]}
 draw(result,5);return result
}
export function encounter(s:Save,id:Id,school?:School){
 const challenger={...friend(id),xp:school==='captain'?20:school?10:0}
 const foesHP=school==='captain'?55:school?34:species[id][5]-6
 return {id,school,foe:side(challenger,foesHP),allies:s.squad.map(i=>side(s.roster[i],life(s.roster[i]))),active:0,
 turn:1,energy:3,played:0,attacks:0,swapped:false,action:'idle' as 'idle'|'guard'|'attack'|'hit',serial:0,
 log:school?'交流戦では捕獲できません。':'弱らせて捕獲網を使おう。',outcome:null as Outcome|null}
}
export type Battle=ReturnType<typeof encounter>
export const cost=(m:Move,b:Battle)=>getCardPlayCost(m,b.energy)
export const ally=(b:Battle)=>b.allies[b.active]
export const intent=(b:Battle)=>b.foe.cards[b.foe.hand[0]]
export function captureRate(s:Save,b:Battle){
 return b.school?0:Math.min(100,Math.floor(22+80*(1-b.foe.hp/b.foe.max)+10*(s.net-1)+Math.min(12,s.study)+Math.min(8,b.foe.venom*2)+b.foe.weak*5))
}
export function swap(b:Battle,index:number){
 if(!b.outcome&&b.energy>=1&&!b.swapped&&index!==b.active&&b.allies[index]?.hp>0){
  b.active=index;b.swapped=true;b.energy--;b.log='仲間交代。手札はそれぞれの仲間に残ります。'
 }
}
const power:Record<string,string>={水:'炎',炎:'草',草:'水',虫:'草'}
function play(b:Battle,s:Save,source:Side,target:Side,index:number){
 const m=source.cards[source.hand[index]],player=source!==b.foe,p=s.roster[s.squad[b.active]]
 const type=species[p.id][1],other=species[b.id][1]
 const strong=player?power[type]===other:power[other]===type
 const base=getCardDamage(m,{block:source.guard,cardsPlayedThisTurn:player?b.played:0,attacksPlayedThisTurn:player?b.attacks:0})
 const strength=player?Math.floor(level(p)/2)+Number(p.nature===0):b.school?3:1
 const damage=base?Math.ceil((base+strength)*(strong?1.25:1)*(source.weak ? .65 : 1)):0
 target.hp=Math.max(0,target.hp-Math.max(0,damage-target.guard));target.guard=Math.max(0,target.guard-damage)
 target.venom+=m.poison||0;target.weak+=m.weak||0
 source.hp=Math.min(source.max,source.hp+(m.heal||0));source.guard+=(m.block||0)+(player&&m.block&&p.nature===1?1:0)
 const [played]=source.hand.splice(index,1)
 if(!m.exhaust)source.discard.push(played)
 draw(source,m.draw||0)
 b.serial++;b.action=player?(damage?'attack':'guard'):'hit'
 b.log=(player?'':name(b.id)+'の')+m.name+(strong&&damage?'！ 相性抜群':'！')
}
function check(b:Battle){
 if(!b.foe.hp)b.outcome='victory'
 else if(!ally(b).hp){
  const i=b.allies.findIndex(a=>a.hp>0)
  if(i<0)b.outcome='defeat'
  else {b.active=i;b.log='交代してバトル続行！'}
 }
}
export function playCard(s:Save,b:Battle,index:number){
 const a=ally(b),m=a.cards[a.hand[index]]
 if(b.outcome||!m||cost(m,b)>b.energy)return
 b.energy-=cost(m,b);play(b,s,a,b.foe,index)
 b.played++;if(m.type===CardType.ATTACK)b.attacks++
 check(b)
}
function tick(a:Side){
 a.hp=Math.max(0,a.hp-a.venom);a.venom=Math.max(0,a.venom-1);a.guard=0
}
export function endTurn(s:Save,b:Battle){
 if(b.outcome)return
 const a=ally(b)
 tick(b.foe);check(b)
 if(b.outcome)return
 play(b,s,b.foe,a,0);draw(b.foe,1)
 b.foe.weak=Math.max(0,b.foe.weak-1)
 a.weak=Math.max(0,a.weak-1);tick(a)
 a.discard.push(...a.hand);a.hand=[];draw(a,5)
 b.turn++;b.played=0;b.attacks=0;b.energy=3;b.swapped=false
 check(b)
}
export function castNet(s:Save,b:Battle,roll=Math.random()){
 if(b.outcome||b.school||b.energy<1)return
 b.energy--;b.serial++
 if(roll*100<captureRate(s,b))b.outcome='caught'
 else {b.log='網をすり抜けた！ もう少し弱らせよう。';b.action='idle'}
}
export function settle(s:Save,b:Battle){
 const lead=s.roster[s.squad[b.active]]
 record(s,b.id)
 if(b.outcome==='caught'){
  if(s.squad.length<6)s.squad.push(s.roster.length)
  s.roster.push(friend(b.id))
 }
 if(b.outcome==='victory'||b.outcome==='caught'){
  s.coins+=b.school?30:10;lead.xp+=b.school?15:10;lead.bond++
  if(b.school&&!s.wins.includes(b.school))s.wins.push(b.school)
 }
}
