import {useCallback,useLayoutEffect,useRef} from 'react'
import {audioService} from '../../services/audioService'
import * as bio from './biology'
import {isStarterEvolution} from './starterEvolutions'
import {isLegend} from './legendaryResearch'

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
 const hit=useRef<{cue:string}|null>(null),voice=useRef<bio.Id|null>(null)
 const stop=useCallback(()=>{
  if(hit.current)audioService.stopGakuroMonstersOneShot('hit',hit.current.cue)
  if(voice.current)audioService.stopGakuroMonstersOneShot('cry',voice.current)
  hit.current=null;voice.current=null
 },[])
 useLayoutEffect(()=>{if(inactive)stop()},[inactive,stop])
 useLayoutEffect(()=>stop,[stop])
 const cry=useCallback((id:bio.Id)=>{
  if(voice.current)audioService.stopGakuroMonstersOneShot('cry',voice.current)
  voice.current=id
  audioService.playGakuroMonstersCry(id,isStarterEvolution(id)||isLegend(id)?'wav':'mp3')
 },[])
 const strike=useCallback((action:MonsterStrike|undefined)=>{
  if(!action)return
  if(hit.current)audioService.stopGakuroMonstersOneShot('hit',hit.current.cue)
  const own={cue:action.cue};hit.current=own
  audioService.playGakuroMonstersHit(action.cue,()=>hit.current===own)
  if(action.special)cry(action.id)
 },[cry])
 return {cry,strike,stop}
}
