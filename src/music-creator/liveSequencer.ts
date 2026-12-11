import {noteOctaveValue} from './noteGrid';
import {isDrumInstrument} from './instrumentVoices';
import {scheduleSequenceNote} from './audio';
import {scheduleMetronome} from './studioTempo';
import {buildMeterTimeline,locateMeterStep} from './meter';
import {audibleTracks, stepSeconds, type MusicProject, type Note, type Track} from './project';

export type RecordingStem={trackId:string;buffer:AudioBuffer};
interface Options {
  ctx:AudioContext;
  readProject:()=>MusicProject;
  fromBar:number;
  toBar:number;
  loop:boolean;
  recordingStems?:RecordingStem[];
  metronome?:()=>boolean;
  onStep:(step:number)=>void;
  onEnd:()=>void;
}
export interface LiveSequence {
  stop:()=>void;
  updateMix:()=>void;
  currentStep:()=>number;
  updateNote:(track:Track,step:number,pitch:number,note?:Note,octave?:number)=>void;
}
const LOOKAHEAD=.065;
const INTERVAL_MS=18;
const key=(track:Track,step:number,pitch:number,octave?:number)=>
  JSON.stringify([track.id,step,pitch,isDrumInstrument(track.instrument)?0:noteOctaveValue(octave)]);

/**
 * The playhead, recording mix and generated notes share the AudioContext clock.
 * Read current note rows before scheduling each slot; only hold one short
 * lookahead so edits stay interactive and offline WAV rendering stays independent.
 */
export function startLiveSequence({ctx,readProject,fromBar,toBar,loop,recordingStems=[],metronome,onStep,onEnd}:Options):LiveSequence {
  // The transport freezes the meter/range for this run, like the BPM.
  // Tracks are still sampled live so edits can change pending notes.
  const project=readProject(),timeline=buildMeterTimeline(project);
  const rangeStart=timeline.bars[fromBar]?.startStep??timeline.totalSteps;
  const rangeEnd=timeline.bars[toBar]?.startStep??timeline.totalSteps;
  const span=rangeEnd-rangeStart;
  if(span<=0){
    queueMicrotask(onEnd);
    return { stop:()=>{},updateMix:()=>{},currentStep:()=>rangeStart,updateNote:()=>{} };
  }
  const stepDuration=stepSeconds(project.bpm), sequenceDuration=span*stepDuration;
  const start=ctx.currentTime+.035;
  const compressor=ctx.createDynamicsCompressor();
  compressor.threshold.value=-8; compressor.ratio.value=7; compressor.connect(ctx.destination);
  let next=0, lastStep=-1, stopped=false, interval=0, frame=0;
  const outputs=new Map<string,{gain:GainNode;pan?:StereoPannerNode}>();
  const pending=new Map<string,Map<number,{at:number;gate:GainNode}>>();
  const getOutput=(track:Track)=>{
    const existing=outputs.get(track.id);
    if(existing) return existing;
    const gain=ctx.createGain();
    gain.gain.value=track.gain;
    const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():undefined;
    if(pan){pan.pan.value=track.pan;gain.connect(pan).connect(compressor);}else gain.connect(compressor);
    const output={gain,pan};outputs.set(track.id,output);
    return output;
  };
  const updateMix=()=>{
    if(stopped)return;
    const {tracks}=readProject();
    const audible=new Set(audibleTracks(tracks).map(track=>track.id));
    const now=ctx.currentTime;
    for(const track of tracks){
      const output=outputs.get(track.id);
      if(!output)continue;
      output.gain.gain.setTargetAtTime(audible.has(track.id)?track.gain:0,now,.012);
      output.pan?.pan.setTargetAtTime(track.pan,now,.012);
    }
  };
  const recordings=recordingStems.flatMap(({trackId,buffer})=>{
    const track=readProject().tracks.find(t=>t.id===trackId);
    if(!track) return [];
    const node=ctx.createBufferSource();
    node.buffer=buffer;node.loop=loop;
    node.loopEnd=Math.min(sequenceDuration,buffer.duration);
    node.connect(getOutput(track).gain);
    node.start(start);
    return [node];
  });
  updateMix();
  const slotStep=(ordinal:number)=>rangeStart+ordinal%span;
  const currentStep=()=>{
    const ordinal=Math.max(0,Math.floor((ctx.currentTime-start)/stepDuration));
    return slotStep(loop?ordinal:Math.min(span-1,ordinal));
  };
  const stop=()=>{
    if(stopped) return;
    stopped=true;
    window.clearInterval(interval); cancelAnimationFrame(frame);
    for(const recording of recordings) {try{recording.stop();}catch{} recording.disconnect();}
    for(const gates of pending.values())for(const {gate} of gates.values())gate.disconnect();
    pending.clear();
    for(const {gain,pan} of outputs.values()){gain.disconnect();pan?.disconnect();}
    outputs.clear(); compressor.disconnect();
  };
  const schedule=(track:Track,note:Note,ordinal:number)=>{
    const id=key(track,note.step,note.pitch,note.octave), at=start+ordinal*stepDuration;
    if(stopped||pending.get(id)?.has(ordinal)) return;
    const output=getOutput(track);
    const gate=ctx.createGain();
    gate.connect(output.gain);
    const entries=pending.get(id)??new Map<number,{at:number;gate:GainNode}>();
    entries.set(ordinal,{at,gate});pending.set(id,entries);
    const playbackEnd=start+(Math.floor(ordinal/span)+1)*sequenceDuration;
    scheduleSequenceNote(ctx,track,gate,note,at,stepDuration,playbackEnd);
  };
  const fill=()=>{
    if(stopped) return;
    const now=ctx.currentTime;
    for(const [id,gates] of pending) {
      // Sixteen steps at 60 BPM plus an instrument release.
      for(const [ordinal,{at,gate}] of gates) if(at+4.8<now){gate.disconnect();gates.delete(ordinal);}
      if(!gates.size) pending.delete(id);
    }
    next=Math.max(next,Math.ceil((now-start-.018)/stepDuration));
    while((loop||next<span)&&start+next*stepDuration<=now+LOOKAHEAD) {
      const step=slotStep(next);
      if(metronome?.()){
        const location=locateMeterStep(timeline,step);
        if(location?.stepInBeat===0)scheduleMetronome(ctx,compressor,Math.max(now,start+next*stepDuration),location.stepInBar===0);
      }
      for(const track of audibleTracks(readProject().tracks)) if(track.instrument!=='recording') {
        for(const note of track.notes) if(note.step===step) schedule(track,note,next);
      }
      next++;
    }
  };
  const tick=()=>{
    if(stopped)return;
    const elapsed=Math.max(0,ctx.currentTime-start);
    if(!loop&&elapsed>=sequenceDuration){stop();onEnd();return;}
    const step=slotStep(Math.floor(elapsed/stepDuration));
    if(step!==lastStep){lastStep=step;onStep(step);}
    frame=requestAnimationFrame(tick);
  };
  interval=window.setInterval(fill,INTERVAL_MS);
  fill(); tick();
  return {stop,updateMix,currentStep,updateNote:(track,step,pitch,note,octave=note?.octave)=>{
    if(stopped||step<rangeStart||step>=rangeStart+span) return;
    const now=ctx.currentTime;
    if(!note) {
      const id=key(track,step,pitch,octave);
      const gates=pending.get(id);
      if(gates){
        for(const {at,gate} of gates.values()) {
          if(at>=now)gate.disconnect();
          else {
            gate.gain.setTargetAtTime(0,now,.008);
            window.setTimeout(()=>gate.disconnect(),45);
          }
        }
        pending.delete(id);
      }
      return;
    }
    // Replace future attacks only; an already-triggered tail is not restarted.
    const gates=pending.get(key(track,step,pitch,octave));
    if(gates)for(const [ordinal,{at,gate}] of gates)if(at>=now+.003){
      gate.disconnect();gates.delete(ordinal);
    }
    if(!audibleTracks(readProject().tracks).some(t=>t.id===track.id))return;
    // A user can place a note after its slot entered the lookahead, but before
    // the clock reaches it; schedule it immediately instead of missing a cycle.
    const cycle=Math.max(0,Math.floor((now-start)/sequenceDuration));
    for(let i=cycle;i<=(loop?cycle+1:0);i++) {
      const ordinal=i*span+step-rangeStart;
      if(ordinal<next&&start+ordinal*stepDuration>=now+.003) schedule(track,note,ordinal);
    }
  }};
}
