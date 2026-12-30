import {audioService} from '../../../services/audioService';
import {ResidentChibiSpeaker,residentChibiSupported,residentChibiReading,unlockResidentChibi} from '../../../rpg/residentChibi';
import {playConversationSamples} from '../../../rpg/conversationSpeech';
import {BATTLE_VOICE_CONTEXT,trimFrontierBattleVoice} from './battleHeroVoicePcm';
import {validFrontierHeroVoice,type FrontierHeroVoice} from './heroVoiceSettings';
export {defaultFrontierHeroVoice,heroVoiceFor,validFrontierHeroVoice,sameFrontierHeroVoice,HERO_VOICE_RANGES,type FrontierHeroVoice} from './heroVoiceSettings';
export const unlockFrontierHeroVoice=unlockResidentChibi;
export const frontierHeroVoiceSupported=residentChibiSupported;
export type FrontierVoiceResult='completed'|'cancelled'|'unavailable';
type Clip={audio:Float32Array;sampleRate:number;rate:number};
let activeFrontierPlayback:AbortController|undefined;
const cacheKey=(p:FrontierHeroVoice,text:string,context?:string)=>JSON.stringify([p.voice,p.pitch,p.tempo,p.tone,p.volume,text,context??'']);
/** A mild, deterministic shelf tone and relative volume. No pitch contours,
 * phonemes, or Japanese word accents are rewritten. */
export function colorFrontierVoice(audio:Float32Array,sampleRate:number,tone:number,volume:number){
  if(tone===0&&volume===1)return audio;
  const out=new Float32Array(audio.length),k=1-Math.exp(-2*Math.PI*1200/sampleRate);let low=0;
  for(let i=0;i<audio.length;i++){
    const x=audio[i];low+=k*(x-low);
    const y=tone<0?x+(low-x)*(-tone)*.35:x+(x-low)*tone*.24;
    out[i]=Math.max(-1,Math.min(1,y*volume));
  }
  return out;
}
const canSpeak=()=>typeof document!=='undefined'&&!document.hidden&&audioService.canPlayConversationVoice();
const reading=(text:string)=>residentChibiReading({text,speech:text,hiragana:text});
/** One Frontier speaker owns a single worker; cache only small authored lines.
 * prepare() never plays audio. No fallback changes the selected Chibi signature. */
export class FrontierHeroVoiceSpeaker {
  private engine=new ResidentChibiSpeaker();
  private pending?:AbortController;
  private cache=new Map<string,Clip>();
  private disposed=false;
  dispose(){this.disposed=true;this.pending?.abort();this.pending=undefined;this.engine.dispose();this.cache.clear();}
  private remember(key:string,clip:Clip){
    if(clip.audio.length>clip.sampleRate*8)return;
    this.cache.delete(key);this.cache.set(key,clip);
    while(this.cache.size>6)this.cache.delete(this.cache.keys().next().value!);
  }
  private async render(config:FrontierHeroVoice,text:string,signal:AbortSignal,context?:string){
    const key=cacheKey(config,text,context),cached=this.cache.get(key);
    if(cached)return cached;
    const clip=await this.engine.render({voice:config.voice,tempo:config.tempo,rate:config.pitch},text,signal,context??text);
    if(!clip||signal.aborted||this.disposed)return null;
    const source=context===BATTLE_VOICE_CONTEXT?trimFrontierBattleVoice(clip.audio,clip.sampleRate):clip.audio;
    const colored={...clip,audio:colorFrontierVoice(source,clip.sampleRate,config.tone,config.volume)};
    this.remember(key,colored);return colored;
  }
  private async managed<T>(signal:AbortSignal,work:(inner:AbortSignal)=>Promise<T>,cancelled:T){
    if(this.disposed||signal.aborted||!canSpeak())return cancelled;
    this.pending?.abort();const local=new AbortController();this.pending=local;
    const cancel=()=>local.abort();
    const watch=()=>{if(!canSpeak())cancel();};
    signal.addEventListener('abort',cancel,{once:true});
    document.addEventListener('visibilitychange',watch);
    window.addEventListener('learning-rogue:sports-voice-muted',watch);
    const timer=setInterval(watch,60);
    try{watch();return await work(local.signal);}
    catch{return cancelled;}
    finally{clearInterval(timer);signal.removeEventListener('abort',cancel);document.removeEventListener('visibilitychange',watch);window.removeEventListener('learning-rogue:sports-voice-muted',watch);if(this.pending===local)this.pending=undefined;}
  }
  async prepare(config:FrontierHeroVoice,japaneseText:string,signal:AbortSignal,context?:string):Promise<boolean>{
    const text=reading(japaneseText);if(!text||!validFrontierHeroVoice(config)||!config.enabled||!frontierHeroVoiceSupported())return false;
    return this.managed(signal,async inside=>Boolean(await this.render(config,text,inside,context))&&!inside.aborted,false);
  }
  async speak(config:FrontierHeroVoice,japaneseText:string,signal:AbortSignal,context?:string):Promise<FrontierVoiceResult>{
    if(signal.aborted||!canSpeak()||!config.enabled)return 'cancelled';
    const text=reading(japaneseText);
    if(!validFrontierHeroVoice(config)||!text||!frontierHeroVoiceSupported())return 'unavailable';
    return this.managed<FrontierVoiceResult>(signal,async inside=>{
      const clip=await this.render(config,text,inside,context);
      if(inside.aborted||signal.aborted||!canSpeak())return 'cancelled';
      if(!clip)return 'unavailable';
      // Frontier-owned voices are mutually exclusive, without globally stopping
      // unrelated games or synthesizer previews on an idle unload.
      activeFrontierPlayback?.abort();
      const playback=new AbortController();activeFrontierPlayback=playback;
      const cancel=()=>playback.abort();inside.addEventListener('abort',cancel,{once:true});
      if(inside.aborted)cancel();
      try{return await playConversationSamples(()=>clip,playback.signal)?'completed':'cancelled';}
      finally{inside.removeEventListener('abort',cancel);if(activeFrontierPlayback===playback)activeFrontierPlayback=undefined;}
    },'cancelled');
  }
}
