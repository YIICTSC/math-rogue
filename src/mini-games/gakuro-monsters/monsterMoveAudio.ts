import {audioService} from '../../services/audioService'
import {MONSTER_AUDIO_RATE,monsterMoveRecipe,renderMonsterMove,type MonsterMoveCue} from './monsterMoveRecipe'

type Receipt={scope:string;revision:number}
const lastRevisionByScope=new Map<string,number>()
export function unlockMonsterMoveAudio(){
 // Initiated only by game inputs. We share the platform's background-recovery rules.
 void audioService.unlockAudio().catch(()=>{})
}
export function playMonsterMove(cue:MonsterMoveCue,receipt?:Receipt,stillActive:()=>boolean=()=>true){
 if(receipt){
  if(!Number.isSafeInteger(receipt.revision)||receipt.revision<0||!receipt.scope||receipt.scope.length>160)return
  const previous=lastRevisionByScope.get(receipt.scope)
  if(previous!==undefined&&receipt.revision<=previous)return
  lastRevisionByScope.delete(receipt.scope)
  lastRevisionByScope.set(receipt.scope,receipt.revision)
  if(lastRevisionByScope.size>32)lastRevisionByScope.delete(lastRevisionByScope.keys().next().value!)
 }
 if(!stillActive())return
 const recipe=monsterMoveRecipe(cue)
 if(!recipe)return
 audioService.playGakuroMonstersSynth(()=>{
  if(receipt&&lastRevisionByScope.get(receipt.scope)!==receipt.revision)return
  return renderMonsterMove(recipe)
 },MONSTER_AUDIO_RATE,stillActive)
}
export function stopMonsterMoveAudio(){
 audioService.stopGakuroMonstersSynth()
}
