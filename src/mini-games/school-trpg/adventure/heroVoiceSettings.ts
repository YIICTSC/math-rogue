/** User-selected fictional protagonist voice. Optional on pre-W94 saves. */
export type FrontierHeroVoice = {
  version: 1;
  enabled: boolean;
  voice: 'mio' | 'yamato';
  /** Independent playback pitch and compensated synthesis tempo. */
  pitch: number;
  tempo: number;
  /** Audio color: -1 deep/mellow, 0 neutral, +1 bright. */
  tone: number;
  /** Relative voice amplitude; never overrides the global voice mixer. */
  volume: number;
};
type VoiceCharacter={portrait:string;voice?:unknown};
export const HERO_VOICE_RANGES={pitch:[.8,1.25],tempo:[.8,1.25],tone:[-1,1],volume:[.35,1]} as const;
const inRange=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
export const defaultFrontierHeroVoice=(portrait='f1'):FrontierHeroVoice=>({
  version:1,enabled:true,voice:portrait.startsWith('m')?'yamato':'mio',pitch:1,tempo:1,tone:0,volume:1,
});
export function validFrontierHeroVoice(input:unknown):input is FrontierHeroVoice{
  if(!input||typeof input!=='object'||Array.isArray(input))return false;
  const p=input as Partial<FrontierHeroVoice>;
  return p.version===1&&typeof p.enabled==='boolean'&&(p.voice==='mio'||p.voice==='yamato')
    &&inRange(p.pitch,...HERO_VOICE_RANGES.pitch)&&inRange(p.tempo,...HERO_VOICE_RANGES.tempo)
    &&inRange(p.tone,...HERO_VOICE_RANGES.tone)&&inRange(p.volume,...HERO_VOICE_RANGES.volume);
}
export function heroVoiceFor(character:VoiceCharacter):FrontierHeroVoice{
  const input=character.voice;
  if(!validFrontierHeroVoice(input))return defaultFrontierHeroVoice(character.portrait);
  // Do not persist unrecognized fields from a malformed or future payload.
  const {version,enabled,voice,pitch,tempo,tone,volume}=input;
  return {version,enabled,voice,pitch,tempo,tone,volume};
}
export function sameFrontierHeroVoice(a:FrontierHeroVoice,b:FrontierHeroVoice){
  return a.enabled===b.enabled&&a.voice===b.voice&&a.pitch===b.pitch&&a.tempo===b.tempo&&a.tone===b.tone&&a.volume===b.volume;
}
