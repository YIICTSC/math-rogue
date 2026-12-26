import type { CustomHero } from './customHero';
import { defaultHeroVoice, DEFAULT_CONVERSATION_VOICE, type ConversationVoice } from './conversationVoice';
import type { SocialLine } from './social';
import type { CreatedResident } from './town/residents';
import { audioService } from '../services/audioService';
import { playConversationSamples, unlockConversationSpeech } from './conversationSpeech';

export type ResidentAccentScope = 'rpg-resident';
export type ChibiProfile = Readonly<{ voice: 'mio' | 'yamato'; tempo: number; rate: number }>;
type ChibiClip = { audio: Float32Array; sampleRate: number; rate: number };
const profile = (voice: ChibiProfile['voice'], tempo: number, rate: number): ChibiProfile => ({voice,tempo,rate});

/** Canon residents: these are fictional cast designs, selected from their original
 * portraits, established character profiles and occupations. Only two base voices
 * ship in ChibiTTS. Pace and register are independent and deliberately modest. */
export const RESIDENT_CHIBI_PROFILES: Readonly<Record<string,ChibiProfile>> = {
  'resident-mina': profile('mio', .94, .93),       // warm traveling cook
  'resident-ao': profile('yamato', 1.18, 1.21),    // young curious parcel explorer
  'resident-ren': profile('yamato', .90, .89),     // steady, careful woodworker
  'resident-sui': profile('mio', 1.04, 1.03),      // bright but graceful water seer
  'resident-saha': profile('yamato', 1.01, 1.05),  // precise, youthful artisan
  'resident-yuki': profile('mio', .88, 1.10),      // dreamy lantern traveler
  'resident-phil': profile('yamato', 1.13, 1.12),  // energetic woodland challenger
  'resident-towa': profile('yamato', .84, .97),    // quiet purple-haired artist
  'resident-nono': profile('mio', 1.02, 1.17),     // cheerful young winter caretaker
  'resident-kino': profile('yamato', 1.06, 1.00),  // friendly curious gatherer
  'resident-nemu': profile('mio', .83, .87),       // thoughtful ruin researcher
  'resident-mio': profile('yamato', .98, .82),     // deeper, composed staff traveler
};
/** New dictionary rows are limited to the twelve fictional authored residents. */
export function residentAccentScope(id:string,custom?:CreatedResident,family=false):ResidentAccentScope|undefined {
  return !custom&&!family&&Object.hasOwn(RESIDENT_CHIBI_PROFILES,id)?'rpg-resident':undefined;
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const round=(n:number)=>Math.round(n*1000)/1000;
const styleTempo:Record<ConversationVoice['style'],number>={robot:.94,smooth:1,bouncy:1.06,warm:.97,calm:.93,playful:1.04};
const timbreRate=[1,1.07,1.02,.92];
const personalityTempo=[.98,1.05,.96,1.06,1,.94,1.07,.92];

/** A created resident can use an official portrait or a user's own photo.
 * Only explicit selections are used: never analyze the uploaded image, name,
 * or other personal information. Preserve their saved enabled/engine choices. */
export function createdResidentChibiProfile(portrait:string, hero:CustomHero|undefined, personality:number, config:ConversationVoice=DEFAULT_CONVERSATION_VOICE):ChibiProfile {
  const id=typeof portrait==='string'?portrait.match(/^sprites\/rpg\/npcs\/([a-z]+)\.webp$/)?.[1]:undefined;
  const selected=hero?.voice ? defaultHeroVoice(hero.voice.theme,hero.voice.heroId) : undefined;
  const base=id && Object.hasOwn(RESIDENT_CHIBI_PROFILES,'resident-'+id)
    ? RESIDENT_CHIBI_PROFILES['resident-'+id]
    : profile(selected && selected.pitch>=1.4 ? 'mio' : 'yamato',1,1);
  const expression=(config.intonation??DEFAULT_CONVERSATION_VOICE.intonation!)-.65;
  return profile(base.voice,
    round(clamp(base.tempo*config.rate*styleTempo[config.style]*(personalityTempo[personality]??1),.72,1.30)),
    round(clamp(base.rate*(1+(config.pitch-DEFAULT_CONVERSATION_VOICE.pitch)*.28)*(timbreRate[config.timbre]??1)*(1+expression*.06),.76,1.27)));
}
export function residentChibiProfile(id:string,personality:number,custom?:CreatedResident,family=false):ChibiProfile {
  if(custom)return createdResidentChibiProfile(custom.portrait,custom.hero,personality,custom.voice);
  if(Object.hasOwn(RESIDENT_CHIBI_PROFILES,id))return RESIDENT_CHIBI_PROFILES[id];
  // Family NPCs have explicitly fictional, young character roles and no
  // authored gender. Select a stable, light neutral register, not a real child.
  if(family)return profile('mio',round(.92+(personality%4)*.035),1.17);
  // Existing saved NPC entries without an official portrait remain readable.
  return profile('yamato',personalityTempo[personality]??1,1);
}

/** Authored kana or explicitly taught reading always wins. Japanese UI, easy
 * Japanese and English UI share the Japanese cast; language labels are untouched.
 * Unknown English-only lines stay text instead of inventing a pronunciation. */
export function residentChibiReading(line:Pick<SocialLine,'text'|'speech'|'hiragana'>):string | undefined {
  for(const value of [line.speech,line.hiragana,line.text]){
    if(typeof value!=='string')continue;
    const text=value.normalize('NFKC').trim();
    if(text.length && text.length<=240 && /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(text)
       && /^[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\d\sー々〆ヶ・、。！？!?.,「」『』（）()…〜~\-—―]+$/u.test(text)) return text;
  }
  return undefined;
}

export function residentChibiSupported(){return typeof Worker!=='undefined' && typeof window!=='undefined' && !!(window.AudioContext || (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext);}
export class ResidentChibiSpeaker {
  private worker?: Worker;
  private serial=0;
  private cancel?:()=>void;
  private terminate(){ this.worker?.terminate(); this.worker=undefined; }
  dispose(){this.cancel?.(); this.terminate();}
  render(p:ChibiProfile,text:string,signal:AbortSignal,context?:string,accentScope?:ResidentAccentScope):Promise<ChibiClip|null>{
    // A cancelled synchronous WASM invocation must not queue another stale clip.
    // Keep a warmed worker only after a completed render.
    this.cancel?.();
    if(signal.aborted || typeof Worker==='undefined') return Promise.resolve(null);
    return new Promise(resolve=>{
      const id=++this.serial;
      let done=false;
      let timer:ReturnType<typeof setTimeout>;
      const finish=(clip:ChibiClip|null)=>{
        if(done)return;
        done=true; clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        if(this.cancel===cancel)this.cancel=undefined;
        if(!clip)this.terminate();
        resolve(clip);
      };
      const cancel=()=>finish(null);
      this.cancel=cancel;
      signal.addEventListener('abort',cancel,{once:true});
      // Initial load reads the existing local 10 MB model. On slow handsets it
      // may take longer than a warmed request, but never plays after cancellation.
      timer=setTimeout(cancel,12000);
      try{
        const worker=this.worker??=new Worker(import.meta.env.BASE_URL+'kotoba-chibi/worker.js',{type:'module'});
        worker.onerror=worker.onmessageerror=cancel;
        worker.onmessage=({data})=>{
          if(data.id!==id || done || signal.aborted)return;
          const audio=data.audio, sampleRate=data.sampleRate;
          if(!(audio instanceof Float32Array) || !audio.length || audio.length>sampleRate*180
             || !Number.isFinite(sampleRate) || sampleRate<8000 || sampleRate>96000 || !audio.every(Number.isFinite))return cancel();
          finish({audio,sampleRate,rate:p.rate});
        };
        worker.postMessage({id,text,voice:p.voice,speed:p.tempo/p.rate,context,accentScope});
      }catch{cancel();}
    });
  }
}

/** This renderer owns just the resident clip. All sound passes through the
 * original RPG conversation mixer; music and sound effects are unchanged. */
export async function speakResidentChibi(engine:ResidentChibiSpeaker,p:ChibiProfile,line:Pick<SocialLine,'text'|'speech'|'hiragana'>,signal:AbortSignal,accentScope?:ResidentAccentScope):Promise<'completed'|'cancelled'|'unavailable'>{
  const text=residentChibiReading(line);
  if(signal.aborted || document.hidden || !audioService.canPlayConversationVoice())return 'cancelled';
  if(!text || !residentChibiSupported())return 'unavailable';
  // Abort during model load too; playConversationSamples watches the mixer
  // while playing. No device/procedural fallback for a Chibi resident.
  const pending=new AbortController(),cancel=()=>pending.abort();
  signal.addEventListener('abort',cancel,{once:true});
  const watch=()=>{if(document.hidden || !audioService.canPlayConversationVoice())cancel();};
  const interval=setInterval(watch,60);
  document.addEventListener('visibilitychange',watch);
  window.addEventListener('learning-rogue:sports-voice-muted',watch);
  try{
    watch();
    const clip=await engine.render(p,text,pending.signal,line.text,accentScope);
    if(signal.aborted || pending.signal.aborted || document.hidden || !audioService.canPlayConversationVoice())return 'cancelled';
    if(!clip)return 'unavailable';
    return await playConversationSamples(()=>clip,pending.signal) ? 'completed' : 'cancelled';
  }finally{
    clearInterval(interval);signal.removeEventListener('abort',cancel);
    document.removeEventListener('visibilitychange',watch);
    window.removeEventListener('learning-rogue:sports-voice-muted',watch);
  }
}
export function unlockResidentChibi(){return unlockConversationSpeech('original');}
