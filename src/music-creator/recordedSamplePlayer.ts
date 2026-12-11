import {noteOctaveValue,PITCH_SEMITONES} from './noteGrid';
import {ACOUSTIC_INSTRUMENT_SAMPLES,type AcousticInstrumentId} from './acousticInstrumentSamples';
import {recordedInstrumentBase} from './recordedInstrumentSettings';
import {drumSamplePath} from './recordedDrums';

export interface SampleVoice{path:string;rootMidi?:number;baseMidi?:number;level?:number}
const downloads=new Map<string,Promise<ArrayBuffer>>();
const banks=new WeakMap<BaseAudioContext,Map<string,AudioBuffer>>();
const pending=new WeakMap<BaseAudioContext,Map<string,Promise<AudioBuffer>>>();

export function loadRecordedSample(ctx:BaseAudioContext,path:string):Promise<AudioBuffer>{
 let decoded=banks.get(ctx);
 if(!decoded){decoded=new Map();banks.set(ctx,decoded);}
 const present=decoded.get(path);if(present)return Promise.resolve(present);
 let inflight=pending.get(ctx);
 if(!inflight){inflight=new Map();pending.set(ctx,inflight);}
 const started=inflight.get(path);if(started)return started;
 let bytes=downloads.get(path);
 if(!bytes){
   bytes=import('../utils/assetPaths').then(({assetUrl})=>fetch(assetUrl(path),{signal:AbortSignal.timeout?.(12000)})).then(res=>{if(!res.ok)throw Error('Sample could not load: '+path);return res.arrayBuffer();});
   downloads.set(path,bytes);bytes.catch(()=>downloads.delete(path));
 }
 const promise=bytes.then(data=>ctx.decodeAudioData(data.slice(0))).then(buffer=>{decoded.set(path,buffer);return buffer;});
 inflight.set(path,promise);
 void promise.then(()=>inflight.delete(path),()=>{inflight.delete(path);downloads.delete(path);});
 return promise;
}

const sampleRateFor=(base:number,root:number,pitch:number,octave?:number)=>
  2**((base+(PITCH_SEMITONES[pitch]??0)+noteOctaveValue(octave)*12-root)/12);
export function recordedVoice(instrument:string,pitch:number,octave?:number):SampleVoice|undefined {
 const path=drumSamplePath(instrument,pitch);
 if(path)return {path};
 if(Object.hasOwn(ACOUSTIC_INSTRUMENT_SAMPLES,instrument)){
  const sample=ACOUSTIC_INSTRUMENT_SAMPLES[instrument as AcousticInstrumentId];
  const baseMidi=recordedInstrumentBase(instrument),rate=sampleRateFor(baseMidi??60,sample.rootMidi,pitch,octave);
  // One natural recording is not a full keyboard bank. Very fast/slow
  // extrapolation turns the recording into clicks or huge release tails.
  if(rate<.125||rate>8)return undefined;
  return {path:sample.path,rootMidi:sample.rootMidi,baseMidi,level:.49};
 }
 return undefined;
}

export function playRecordedSample(ctx:BaseAudioContext,out:AudioNode,voice:SampleVoice,note:{pitch:number;length?:number;velocity?:number;octave?:number},at:number,step:number,end:number){
 const data=banks.get(ctx)?.get(voice.path);if(!data)return false;
 const {rootMidi,baseMidi,level}=voice;
 const rate=rootMidi===undefined?1:sampleRateFor(baseMidi??60,rootMidi,note.pitch,note.octave);
 const length=Math.min(end-at,data.duration/rate,rootMidi===undefined?Infinity:Math.max(.07,(note.length??1)*step+.10));
 if(length<.004)return true;
 const gain=ctx.createGain(),src=ctx.createBufferSource();
 const strength=(level??.66)*Math.max(.02,Math.min(1,note.velocity??1));
 src.buffer=data;src.playbackRate.value=rate;
 gain.gain.setValueAtTime(strength,at);
 gain.gain.setValueAtTime(strength,at+length-Math.min(.045,length/3));
 gain.gain.linearRampToValueAtTime(0,at+length);
 src.connect(gain).connect(out);src.start(at);src.stop(at+length);
 src.onended=()=>{src.disconnect();gain.disconnect();};
 return true;
}
