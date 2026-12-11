import {buildMeterTimeline, STEPS_PER_QUARTER} from './meter';
import {isDrumInstrument} from './instrumentVoices';
import {drumPitchCount} from './recordedDrums';
import {PITCHES, stepSeconds, type Clip, type MusicProject, type Note, type Track} from './project';

export type RegionTarget = {trackId:string;bar:number;clipId?:string};
export type RegionClipboard =
  | {kind:'notes';drum:boolean;notes:Note[]}
  | {kind:'audio';clip:Clip};
export type TrimRange={from:number;to:number};
export type RegionPlan={status:'ready';next:Track;replaced:number}
  | {status:'incompatible'|'too-long'|'invalid'|'no-change'|'clip-limit'};
const EPSILON=1e-8;
const MAX_CLIPS=8;
const noteLength=(n:Note)=>n.length??1;
const noteOrder=(a:Note,b:Note)=>a.step-b.step||a.pitch-b.pitch||(a.octave??0)-(b.octave??0);
const onsets=(notes:Note[],start:number,end:number)=>notes.filter(n=>n.step>=start&&n.step<end);
export function getRegion(project:MusicProject,target:RegionTarget){
  const track=project.tracks.find(t=>t.id===target.trackId), timing=buildMeterTimeline(project), bar=timing.bars[target.bar];
  if(!track||!bar)return null;
  const clip=target.clipId?track.clips.find(c=>c.id===target.clipId):undefined;
  if(target.clipId&&!clip)return null;
  const notes=onsets(track.notes,bar.startStep,bar.endStep);
  return {track,timing,bar,clip,notes};
}
export function copyRegion(project:MusicProject,target:RegionTarget):RegionClipboard|null{
  const region=getRegion(project,target);
  if(!region)return null;
  const {track,clip,notes,bar}=region;
  if(clip)return {kind:'audio',clip:{...clip}};
  return track.instrument!=='recording'&&notes.length?
    {kind:'notes',drum:isDrumInstrument(track.instrument),notes:notes.map(n=>({...n,step:n.step-bar.startStep}))}:null;
}
export function planRegionTrim(project:MusicProject,target:RegionTarget,range:TrimRange):RegionPlan{
  const region=getRegion(project,target),{from,to}=range;
  if(!region||!Number.isFinite(from)||!Number.isFinite(to)||to<=from)return {status:'invalid'};
  const {track,clip,bar,notes}=region;
  if(clip){
    if(from<clip.trimStart-EPSILON||to>clip.trimEnd+EPSILON||to-from<0.09-EPSILON)return {status:'invalid'};
    if(Math.abs(from-clip.trimStart)<EPSILON&&Math.abs(to-clip.trimEnd)<EPSILON)return {status:'no-change'};
    const replacement={...clip,trimStart:from,trimEnd:to};
    return {status:'ready',replaced:0,next:{...track,clips:track.clips.map(c=>c.id===clip.id?replacement:c)}};
  }
  const barLength=bar.endStep-bar.startStep;
  if(!notes.length||from<0||to>barLength||!Number.isInteger(from)||!Number.isInteger(to*4))return {status:'invalid'};
  if(from===0&&to===barLength)return {status:'no-change'};
  const start=bar.startStep+from,end=bar.startStep+to;
  // Only this block's onsets are editable. Ties entering this block from a previous bar are untouched.
  const inside=notes.flatMap(n=>{
    const left=Math.max(start,n.step), right=Math.min(end,n.step+noteLength(n));
    return right-left>=0.25?[{...n,step:left,length:right-left}]:[];
  });
  if(!inside.length)return {status:'invalid'};
  const unique=new Map<string,Note>();
  for(const n of inside){
    const key=n.step+':'+n.pitch+':'+(n.octave??0);
    const prev=unique.get(key);
    if(!prev||noteLength(prev)<noteLength(n))unique.set(key,n);
  }
  return {status:'ready',replaced:0,next:{...track,notes:[
    ...track.notes.filter(n=>n.step<bar.startStep||n.step>=bar.endStep),...unique.values(),
  ].sort(noteOrder)}};
}
export function planRegionPaste(project:MusicProject,target:RegionTarget,copy:RegionClipboard,id?:string):RegionPlan{
  const region=getRegion(project,target);
  if(!region)return {status:'invalid'};
  const {track,clip,timing,bar,notes}=region;
  if(copy.kind==='audio'){
    if(track.instrument!=='recording')return {status:'incompatible'};
    const start=clip?.start??bar.startStep/STEPS_PER_QUARTER;
    const toEnd=(c:Clip)=>(c.trimEnd-c.trimStart)/stepSeconds(project.bpm)/STEPS_PER_QUARTER;
    const end=start+toEnd(copy.clip);
    if(end>timing.totalSteps/STEPS_PER_QUARTER+EPSILON)return {status:'too-long'};
    const overlap=(c:Clip)=>c.id===clip?.id||(c.start<end-EPSILON&&c.start+toEnd(c)>start+EPSILON);
    const remaining=track.clips.filter(c=>!overlap(c));
    if(remaining.length>=MAX_CLIPS)return {status:'clip-limit'};
    return {status:'ready',replaced:track.clips.length-remaining.length,next:{...track,clips:[
      ...remaining,{...copy.clip,id:id??copy.clip.id,start},
    ].sort((a,b)=>a.start-b.start)}};
  }
  if(track.instrument==='recording'||copy.drum!==isDrumInstrument(track.instrument))return {status:'incompatible'};
  const pitchLimit=copy.drum?drumPitchCount(track.instrument):PITCHES.length;
  if(copy.notes.some(n=>n.pitch>=pitchLimit))return {status:'incompatible'};
  const length=bar.endStep-bar.startStep;
  if(!copy.notes.length||copy.notes.some(n=>n.step>=length || n.step+noteLength(n)>timing.totalSteps-bar.startStep+EPSILON))return {status:'too-long'};
  // Preserve ties that were originally longer than a bar; only reject when a duration would exceed the song.
  const pasted=copy.notes.map(n=>({...n,step:n.step+bar.startStep}));
  return {status:'ready',replaced:notes.length,next:{...track,notes:[
    ...track.notes.filter(n=>n.step<bar.startStep||n.step>=bar.endStep),...pasted,
  ].sort(noteOrder)}};
}
