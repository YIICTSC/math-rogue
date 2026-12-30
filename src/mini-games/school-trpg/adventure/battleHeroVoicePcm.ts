/** Only the six authored battle cries use this PCM treatment. The regular
 * preview, narration, and residents keep the original model output intact. */
export const BATTLE_VOICE_CONTEXT='戦闘中の短い掛け声。';
export function trimFrontierBattleVoice(audio:Float32Array,sampleRate:number):Float32Array {
 if(!Number.isFinite(sampleRate)||sampleRate<=0||!audio.length)return audio;
 let peak=0;
 for(const sample of audio)peak=Math.max(peak,Math.abs(sample));
 if(peak<.006)return audio;
 const threshold=Math.max(.006,peak*.015),block=Math.max(1,Math.round(sampleRate*.005));
 let first=-1,last=-1;
 for(let i=0;i<audio.length;i+=block){
  const end=Math.min(audio.length,i+block);let max=0,energy=0;
  for(let j=i;j<end;j++){const v=audio[j];max=Math.max(max,Math.abs(v));energy+=v*v;}
  if(max>=threshold&&Math.sqrt(energy/(end-i))>=threshold*.28){if(first<0)first=i;last=end;}
 }
 if(first<0)return audio;
 const margin=Math.round(sampleRate*.04),start=Math.max(0,first-margin),end=Math.min(audio.length,last+margin);
 if(start===0&&end===audio.length)return audio;
 const result=audio.slice(start,end),fade=Math.min(Math.round(sampleRate*.004),Math.floor(result.length/2));
 for(let i=0;i<fade;i++){
  if(start>0)result[i]*=i/fade;
  if(end<audio.length)result[result.length-1-i]*=i/fade;
 }
 return result;
}
