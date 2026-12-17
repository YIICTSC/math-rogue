import {useCallback,useLayoutEffect,useRef} from 'react'
import {audioService} from '../../services/audioService'
import * as bio from './biology'
import {isStarterEvolution} from './starterEvolutions'
import {isLegend} from './legendaryResearch'
import {playMonsterMove,stopMonsterMoveAudio,unlockMonsterMoveAudio} from './monsterMoveAudio'

const elements:Record<bio.Element,string>={炎:'flame',水:'tide',草:'leaf',虫:'wing',光:'light',菌:'spore',岩:'stone',雷:'spark',氷:'frost',魔:'arcane'}
export type MonsterStrike = { id:bio.Id; cue:string; special:boolean }

// Pure preview: neither audio nor the caller can turn an unaffordable attack,
// a support card, or an enemy lost to status damage into an audible strike.
export function monsterStrike(s:bio.Save,b:bio.Battle,side:'ally'|'enemy',index=0):MonsterStrike|undefined{
 if(b.outcome)return
 const ally=side==='ally',actor=ally?bio.ally(b):b.foe
 const slot=actor.hand[index],move=actor.cards[slot]
 if(!move||ally&&bio.cost(move,b)>b.energy)return
 const target=ally?bio.preview(s,b,index):bio.enemyPreview(s,b)
 if(!target.attack||'cancelled' in target&&target.cancelled)return
 const id=ally?bio.partyFor(s,b,b.active).id:b.id
 const el=bio.neutral(slot)?'plain':elements[move.element??bio.species[id][1]]
 const special=!!move.exhaust
 return {id,cue:el+(special?'-burst':'-normal'),special}
}

export function useMonstersCreatureAudio(inactive:boolean){
 const voice=useRef<bio.Id|null>(null),legacyHit=useRef<{cue:string}|null>(null),enabled=useRef(!inactive)
 enabled.current=!inactive
 const stop=useCallback(()=>{
  stopMonsterMoveAudio()
  if(legacyHit.current)audioService.stopGakuroMonstersOneShot('hit',legacyHit.current.cue)
  legacyHit.current=null
  if(voice.current)audioService.stopGakuroMonstersOneShot('cry',voice.current)
  voice.current=null
 },[])
 useLayoutEffect(()=>{if(inactive)stop()},[inactive,stop])
 useLayoutEffect(()=>stop,[stop])
 const cry=useCallback((id:bio.Id)=>{
  if(voice.current)audioService.stopGakuroMonstersOneShot('cry',voice.current)
  voice.current=id
  audioService.playGakuroMonstersCry(id,isStarterEvolution(id)||isLegend(id)?'wav':'mp3')
 },[])
 const battleAction=useCallback((action:'heal'|'net'|'swap')=>{
  unlockMonsterMoveAudio()
  if(action==='heal')playMonsterMove({name:'回復薬',kind:'heal',element:'草',outcome:{heal:1}},undefined,()=>enabled.current)
  else playMonsterMove({name:action==='net'?'捕獲網':'仲間交代',kind:'normal',element:'plain'},undefined,()=>enabled.current)
 },[])
 const resolvedMove=useCallback((battle:bio.Battle,oldSerial:number,id:bio.Id,neutral=false)=>{
  // Only the synchronous resolver may issue a sound. Selecting/re-rendering/reloading never calls this.
  const move=battle.fieldMove
  if(battle.serial===oldSerial||!move||!battle.cardName||!battle.actualDeltas)return
  unlockMonsterMoveAudio()
  playMonsterMove({name:battle.cardName,kind:move.kind,outcome:battle.actualDeltas,element:neutral?'plain':move.element??bio.species[id][1]},undefined,()=>enabled.current)
  if(move.kind==='burst'&&move.damaging)cry(id)
 },[cry])
 // Legacy relay callers that have no result receipt retain their old one-shot audio.
 const strike=useCallback((action:MonsterStrike|undefined)=>{
  if(!action)return
  if(legacyHit.current)audioService.stopGakuroMonstersOneShot('hit',legacyHit.current.cue)
  const own={cue:action.cue};legacyHit.current=own
  audioService.playGakuroMonstersHit(action.cue,()=>legacyHit.current===own)
  if(action.special)cry(action.id)
 },[cry])
 return {cry,strike,resolvedMove,battleAction,prepareBattle:unlockMonsterMoveAudio,stop}
}
