import {audioService} from '../../services/audioService'
import {MONSTER_AUDIO_RATE,monsterMoveRecipe,renderMonsterMove,type MonsterMoveCue} from './monsterMoveRecipe'

type Receipt={scope:string;revision:number}
const lastRevisionByScope=new Map<string,number>()
// Already-recorded fallback files (no new samples) for browsers where the
// existing technique PCM cannot reach output.
const elements:Record<string,string>={炎:'flame',水:'tide',草:'leaf',虫:'wing',光:'light',菌:'spore',岩:'stone',雷:'spark',氷:'frost',魔:'arcane',plain:'plain'}
export function monsterMoveBackup(cue:MonsterMoveCue,critical:boolean){
 if(critical)return 'attack-effects/critical'
 if(cue.kind==='absorb')return 'attack-effects/drain'
 if(cue.kind==='heal')return 'status-effects/heal'
 if(cue.kind==='guard'&&cue.outcome?.block)return 'status-effects/block'
 if(cue.outcome?.poison)return 'attack-effects/poison'
 const el=elements[cue.element??'']??'plain'
 return 'gakuro-monsters/hit/'+el+(cue.kind==='burst'?'-burst':'-normal')
}
// Match the established SFX playback level. This is gain only on the
// existing move recording/waveform, not a change to its timbre, timing or
// weakness recipe. Preserve dynamics and leave headroom for the BGM mix.
export function levelMonsterMove(samples:Float32Array<ArrayBuffer>){
 let peak=0
 for(const value of samples)peak=Math.max(peak,Math.abs(value))
 if(!peak||!Number.isFinite(peak))return samples
 const gain=Math.min(4,.85/peak)
 const output=new Float32Array(samples.length)
 for(let i=0;i<samples.length;i++)output[i]=samples[i]*gain
 return output
}
export function unlockMonsterMoveAudio(){
 // Initiated only by game inputs. We share the platform's background-recovery rules.
 void audioService.unlockAudio().catch(()=>{})
 audioService.preloadGakuroMonstersMoveSounds()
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
  return levelMonsterMove(renderMonsterMove(recipe))
 },MONSTER_AUDIO_RATE,stillActive,monsterMoveBackup(cue,recipe.critical))
}
export function stopMonsterMoveAudio(){
 audioService.stopGakuroMonstersSynth()
}
