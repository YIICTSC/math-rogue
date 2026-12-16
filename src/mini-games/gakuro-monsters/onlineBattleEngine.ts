import {affinity, catalog, deck, life, neutral, species, type Friend, type Id, type Move} from './biology'
import {CardType} from '../../types'
import type {MoveKind,Outcome} from './battleMarkData'
import {getCardDamage, getCardPlayCost} from '../../utils/cardDamage'

export type Seat=0|1
export type TeamMember={id:Id;level:number}
export type BattleMove={kind:'card';index:number}|{kind:'switch';index:number}|{kind:'replace';index:number}|{kind:'pass'}|{kind:'forfeit'}
export type OnlineCardDescription={ja:string;en:string}
export type OnlineCard={name:string;cost:number;damage:number;block:number;heal:number;description?:OnlineCardDescription;kind:'attack'|'support'}
type PublicMonster=TeamMember&{hp:number;maxHp:number;guard:number;poison:number;burn:number;weak:number}
type PublicPlayer={active:number;team:PublicMonster[];energy:number;handCount:number}
type CardVisual={revision:number;kind:MoveKind;name:string;element?:string;outcome:Outcome}
type BattleLog={seat:Seat;kind:'card'|'switch'|'pass'|'forfeit'|'ko'|'status'|'draw';text:string;visual?:CardVisual}
export type BattleView={version:1;phase:'playing'|'finished';turn:Seat;pendingReplacement:Seat|null;revision:number;seat:Seat;players:[PublicPlayer,PublicPlayer];hand:OnlineCard[];log:BattleLog[];winner:Seat|null}
type Monster=PublicMonster&{cards:Move[];pile:number[];discard:number[];hand:number[];exhausted:number[]}
type Player={active:number;team:Monster[];energy:number;played:number;attacks:number}
export type OnlineBattle={phase:BattleView['phase'];turn:Seat;pendingReplacement:Seat|null;revision:number;turnCount:number;players:[Player,Player];log:BattleLog[];winner:Seat|null;rng:number}

const validObject=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)
const validSpecies=(value:unknown):value is Id=>typeof value==='string'&&Object.hasOwn(species,value)
const foeOf=(seat:Seat):Seat=>seat===0?1:0
const maxTurns=100
const handSize=5
const maxHand=10

/** Accept only the public roster projection. Offline saves are not proof of provenance. */
export function normalizeTeam(raw:unknown):TeamMember[]|null{
 if(!Array.isArray(raw)||raw.length<1||raw.length>3)return null
 const team:TeamMember[]=[]
 for(const entry of raw){
  if(!validObject(entry)||Object.keys(entry).length!==2||!Object.hasOwn(entry,'id')||!Object.hasOwn(entry,'level'))return null
  const {id,level}=entry
  if(!validSpecies(id)||typeof level!=='number'||!Number.isInteger(level)||level<1||level>20)return null
  team.push({id,level})
 }
 return team
}
function onlineFriend({id,level}:TeamMember):Friend {
 // Power is derived from the agreed species / level, not the device's stats or slots.
 return {id,xp:(level-1)*10,bond:0,pick:2,nature:1}
}
function unit(entry:TeamMember):Monster {
 const friend=onlineFriend(entry),maxHp=life(friend)
 return {...entry,hp:maxHp,maxHp,guard:0,poison:0,burn:0,weak:0,cards:catalog(friend),pile:deck(friend),discard:[],hand:[],exhausted:[]}
}
function shuffle(pile:number[],match:OnlineBattle){
 for(let i=pile.length-1;i>0;i--){
  let n=match.rng|0;n^=n<<13;n^=n>>>17;n^=n<<5;match.rng=n>>>0
  const j=match.rng%(i+1)
  ;[pile[i],pile[j]]=[pile[j],pile[i]]
 }
}
function draw(unit:Monster,n:number,match:OnlineBattle){
 while(n-->0&&unit.hand.length<maxHand){
  if(!unit.pile.length){if(!unit.discard.length)return;unit.pile=unit.discard.splice(0);shuffle(unit.pile,match)}
  unit.hand.push(unit.pile.pop()!)
 }
}
const unitFor=(match:OnlineBattle,seat:Seat)=>match.players[seat].team[match.players[seat].active]
function note(match:OnlineBattle,seat:Seat,kind:BattleLog['kind'],text:string,visual?:CardVisual){
 match.log.push({seat,kind,text,...(visual?{visual}:{})});if(match.log.length>16)match.log.shift()
}
function requestReplacement(match:OnlineBattle,seat:Seat){
 const p=match.players[seat],u=unitFor(match,seat)
 if(u.hp>0)return false
 note(match,seat,'ko',species[u.id][0]+'は たおれた！')
 if(!p.team.some(x=>x.hp>0)){match.phase='finished';match.winner=foeOf(seat);return true}
 match.pendingReplacement=seat
 match.turn=seat
 p.energy=0
 return true
}
function openTurn(match:OnlineBattle,seat:Seat){
 const p=match.players[seat],active=unitFor(match,seat)
 active.guard=active.id==='basalt'?Math.min(16,active.guard):0
 p.energy=3;p.played=0;p.attacks=0
 active.discard.push(...active.hand.splice(0))
 draw(active,handSize,match)
}
function beginTurn(match:OnlineBattle,seat:Seat){
 match.turn=seat
 const u=unitFor(match,seat)
 const conditionDamage=u.poison+(u.burn>0?2:0)
 if(conditionDamage){
  u.hp=Math.max(0,u.hp-conditionDamage)
  note(match,seat,'status',species[u.id][0]+'に 状態異常のダメージ '+conditionDamage)
 }
 u.poison=Math.max(0,u.poison-1);u.burn=Math.max(0,u.burn-1)
 if(!requestReplacement(match,seat))openTurn(match,seat)
}
function endTurn(match:OnlineBattle,seat:Seat){
 const p=match.players[seat],u=unitFor(match,seat)
 u.discard.push(...u.hand.splice(0));u.weak=Math.max(0,u.weak-1);p.energy=0
 match.turnCount++
 // The fainted player's next turn is reserved for their bench choice.
 if(match.pendingReplacement!==null)return
 if(match.turnCount>=maxTurns){match.phase='finished';match.winner=null;note(match,seat,'draw','ターン上限で引き分け');return}
 beginTurn(match,foeOf(seat))
}
export function createMatch(teams:readonly [readonly TeamMember[],readonly TeamMember[]],seed=1):OnlineBattle{
 const [a,b]=teams.map(normalizeTeam)
 if(!a||!b)throw new TypeError('Invalid online battle team')
 const player=(team:TeamMember[]):Player=>({active:0,team:team.map(unit),energy:0,played:0,attacks:0})
 const match:OnlineBattle={phase:'playing',turn:0,pendingReplacement:null,revision:0,turnCount:0,players:[player(a),player(b)],log:[],winner:null,rng:(seed>>>0)||1}
 for(const p of match.players)for(const m of p.team)shuffle(m.pile,match)
 beginTurn(match,0);return match
}
// Explain only effects the authoritative online resolver actually applies.
function onlineCardDescription(m:Move):OnlineCardDescription|undefined{
 const ja:string[]=[],en:string[]=[]
 const add=(a:string,b:string)=>{ja.push(a);en.push(b)}
 if(m.damageBasedOnBlock)add('現在のガードを威力に加算','Add current guard to power')
 if(m.damagePerCardPlayed)add('このターンの先行カード1枚につき威力＋'+m.damagePerCardPlayed,'+'+m.damagePerCardPlayed+' power per earlier card this turn')
 if(m.damagePerAttackPlayed)add('このターンの先行攻撃1回につき威力＋'+m.damagePerAttackPlayed,'+'+m.damagePerAttackPlayed+' power per earlier attack this turn')
 if(m.poison)add('毒 '+m.poison,'Poison '+m.poison)
 if(m.burn)add('火傷 '+m.burn,'Burn '+m.burn)
 if(m.weak)add('弱体 '+m.weak,'Weaken '+m.weak)
 if(m.cleanse)add('毒・火傷・弱体を解除','Clear poison, burn and weakness')
 if(m.draw)add(m.draw+'枚引く','Draw '+m.draw)
 if(m.exhaust)add('使うとこの対戦中は山札に戻らない','Does not return to the deck this battle')
 return ja.length?{ja:ja.join(' · '),en:en.join(' · ')}:undefined
}
function cardView(unit:Monster,opponent:Monster,p:Player,index:number):OnlineCard{
 const slot=unit.hand[index],m=unit.cards[slot],isAttack=m.type===CardType.ATTACK
 const power=getCardDamage(m,{block:unit.guard,cardsPlayedThisTurn:p.played,attacksPlayedThisTurn:p.attacks})
 const ratio=neutral(slot)?1:affinity(m.element??species[unit.id][1],species[opponent.id][1])
 const damage=power>0?Math.floor((power+Math.floor(unit.level/2))*ratio*(unit.weak>0?.75:1)):0
 const description=onlineCardDescription(m)
 return {name:m.name,cost:getCardPlayCost(m,p.energy),damage,block:m.block??0,heal:m.heal??0,...(description&&{description}),kind:isAttack?'attack':'support'}
}
function validMove(move:unknown):move is BattleMove{
 if(!validObject(move))return false
 if(move.kind==='pass'||move.kind==='forfeit')return Object.keys(move).length===1
 return (move.kind==='card'||move.kind==='switch'||move.kind==='replace')&&Object.keys(move).length===2&&typeof move.index==='number'&&Number.isInteger(move.index)&&move.index>=0
}

export function forfeit(match:OnlineBattle,seat:Seat):boolean{
 if(match.phase!=='playing'||(seat!==0&&seat!==1))return false
 match.phase='finished';match.winner=foeOf(seat);match.pendingReplacement=null;match.revision++
 note(match,seat,'forfeit','対戦を降参しました')
 return true
}
export function applyMove(match:OnlineBattle,seat:Seat,move:unknown,revision:number):boolean{
 if(match.phase!=='playing'||revision!==match.revision||(seat!==0&&seat!==1)||!validMove(move))return false
 if(move.kind==='forfeit')return forfeit(match,seat)
 if(match.turn!==seat)return false
 const p=match.players[seat]
 if(match.pendingReplacement!==null){
  if(match.pendingReplacement!==seat||move.kind!=='replace'||move.index===p.active||!p.team[move.index]?.hp)return false
  p.active=move.index
  match.pendingReplacement=null
  note(match,seat,'switch',species[unitFor(match,seat).id][0]+'が 出てきた！')
  // A forced entry is part of this turn, not an action or another status tick.
  openTurn(match,seat)
  match.revision++;return true
 }
 if(move.kind==='replace')return false
 const u=unitFor(match,seat),opponentSeat=foeOf(seat),v=unitFor(match,opponentSeat)
 if(move.kind==='switch'){
  if(move.index===p.active||!p.team[move.index]?.hp)return false
  u.discard.push(...u.hand.splice(0));u.guard=0;p.active=move.index
  note(match,seat,'switch',species[unitFor(match,seat).id][0]+'に 交代')
  endTurn(match,seat)
 }else if(move.kind==='pass'){
  note(match,seat,'pass','ターン終了');endTurn(match,seat)
 }else{
  const slot=u.hand[move.index],m=u.cards[slot]
  if(!m)return false
  const card=cardView(u,v,p,move.index)
  if(card.cost>p.energy)return false
  p.energy-=card.cost;p.played++;if(card.kind==='attack')p.attacks++
  u.hand.splice(move.index,1);(m.exhaust?u.exhausted:u.discard).push(slot)
  const cleanse=m.cleanse?[u.poison,u.burn,u.weak].filter(n=>n>0).length:0
  const beforeHp=v.hp,beforeGuard=u.guard,beforePoison=v.poison,beforeBurn=v.burn,beforeWeak=v.weak
  if(m.cleanse){u.poison=0;u.burn=0;u.weak=0}
  const dealt=Math.max(0,card.damage-v.guard)
  v.hp=Math.max(0,v.hp-dealt);v.guard=Math.max(0,v.guard-card.damage)
  const restored=Math.min(u.maxHp-u.hp,card.heal);u.hp+=restored
  u.guard=Math.min(80,u.guard+card.block)
  v.poison=Math.min(15,v.poison+(m.poison??0));v.burn=Math.min(9,v.burn+(m.burn??0));v.weak=Math.min(6,v.weak+(m.weak??0))
  if(m.draw)draw(u,m.draw,match)
  const outcome:Outcome={damaging:card.damage>0,damage:beforeHp-v.hp,heal:restored,block:u.guard-beforeGuard,cleanse,
   poison:v.poison-beforePoison,burn:v.burn-beforeBurn,weak:v.weak-beforeWeak,
   ratio:card.kind==='attack'?(neutral(slot)?1:affinity(m.element??species[u.id][1],species[v.id][1])):undefined}
  const kind:MoveKind=m.exhaust?'burst':m.absorb?'absorb':m.heal||m.cleanse?'heal':card.kind==='support'?'guard':'normal'
  note(match,seat,'card',card.name+(dealt?' · ダメージ '+dealt:'')+(restored?' · 回復 '+restored:'')+(card.block?' · ガード '+card.block:''),{revision:match.revision+1,kind,name:card.name,element:neutral(slot)?undefined:m.element??species[u.id][1],outcome})
  const defeated=requestReplacement(match,opponentSeat)
  if(defeated&&match.phase==='playing')endTurn(match,seat)
 }
 match.revision++;return true
}
export function viewMatch(match:OnlineBattle,seat:Seat):BattleView{
 const own=unitFor(match,seat),opponent=unitFor(match,foeOf(seat))
 const pub=(p:Player):PublicPlayer=>({
  active:p.active,energy:p.energy,handCount:p.team[p.active].hand.length,
  team:p.team.map(({id,level,hp,maxHp,guard,poison,burn,weak})=>({id,level,hp,maxHp,guard,poison,burn,weak}))
 })
 return {version:1,phase:match.phase,turn:match.turn,pendingReplacement:match.pendingReplacement,revision:match.revision,seat,players:[pub(match.players[0]),pub(match.players[1])],
  hand:match.phase==='playing'&&match.pendingReplacement===null?own.hand.map((_,i)=>cardView(own,opponent,match.players[seat],i)):[],
  log:match.log.map(e=>({...e,...(e.visual?{visual:{...e.visual,outcome:{...e.visual.outcome}}}:{})})),winner:match.winner}
}
