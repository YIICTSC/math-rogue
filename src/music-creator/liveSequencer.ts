import {scheduleSequenceNote} from './audio';
import {audibleTracks, stepSeconds, type MusicProject, type Note, type Track} from './project';

interface Options {
  ctx:AudioContext;
  readProject:()=>MusicProject;
  fromBar:number;
  toBar:number;
  loop:boolean;
  recordingMix?:AudioBuffer;
  onStep:(step:number)=>void;
  onEnd:()=>void;
}
export interface LiveSequence {
  stop:()=>void;
  updateNote:(track:Track,step:number,pitch:number,note?:Note)=>void;
}
const LOOKAHEAD=.065;
const INTERVAL_MS=18;
const key=(id:string,step:number,pitch:number)=>JSON.stringify([id,step,pitch]);

/**
 * The playhead, recording mix and generated notes share the AudioContext clock.
 * Read current note rows before scheduling each slot; only hold one short
 * lookahead so edits stay interactive and offline WAV rendering stays independent.
 */
export function startLiveSequence({ctx,readProject,fromBar,toBar,loop,recordingMix,onStep,onEnd}:Options):LiveSequence {
  const rangeStart=fromBar*16, span=(toBar-fromBar)*16;
  const stepDuration=stepSeconds(readProject().bpm), sequenceDuration=span*stepDuration;
  const start=ctx.currentTime+.035;
  const compressor=ctx.createDynamicsCompressor();
  compressor.threshold.value=-8; compressor.ratio.value=7; compressor.connect(ctx.destination);
  const recording=recordingMix?ctx.createBufferSource():undefined;
  if(recording&&recordingMix) {
    recording.buffer=recordingMix; recording.loop=loop;
    recording.loopEnd=Math.min(sequenceDuration, recordingMix.duration);
    recording.connect(compressor); recording.start(start);
  }
  let next=0, lastStep=-1, stopped=false, interval=0, frame=0;
  const outputs=new Map<string,{gain:GainNode;pan?:StereoPannerNode}>();
  const pending=new Map<string,Map<number,{at:number;gate:GainNode}>>();
  const slotStep=(ordinal:number)=>rangeStart+ordinal%span;
  const stop=()=>{
    if(stopped) return;
    stopped=true;
    window.clearInterval(interval); cancelAnimationFrame(frame);
    if(recording) {try{recording.stop();}catch{} recording.disconnect();}
    for(const gates of pending.values())for(const {gate} of gates.values())gate.disconnect();
    pending.clear();
    for(const {gain,pan} of outputs.values()){gain.disconnect();pan?.disconnect();}
    outputs.clear(); compressor.disconnect();
  };
  const schedule=(track:Track,note:Note,ordinal:number)=>{
    const id=key(track.id,note.step,note.pitch), at=start+ordinal*stepDuration;
    if(stopped||pending.get(id)?.has(ordinal)) return;
    let output=outputs.get(track.id);
    if(!output) {
      const gain=ctx.createGain();
      gain.gain.value=track.gain;
      const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():undefined;
      if(pan){pan.pan.value=track.pan;gain.connect(pan).connect(compressor);}else gain.connect(compressor);
      output={gain,pan};outputs.set(track.id,output);
    }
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
      // Four sixteenth steps plus the longest preset tail fit within 1.5s.
      for(const [ordinal,{at,gate}] of gates) if(at+1.5<now){gate.disconnect();gates.delete(ordinal);}
      if(!gates.size) pending.delete(id);
    }
    next=Math.max(next,Math.ceil((now-start-.018)/stepDuration));
    while((loop||next<span)&&start+next*stepDuration<=now+LOOKAHEAD) {
      const step=slotStep(next);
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
  return {stop,updateNote:(track,step,pitch,note)=>{
    if(stopped||step<rangeStart||step>=rangeStart+span) return;
    const now=ctx.currentTime;
    if(!note) {
      const id=key(track.id,step,pitch);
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
