import {instrumentFamily,instrumentRootMidi,isInstrument,type Instrument} from './instrumentVoices';
import {PITCH_SEMITONES,quantizeNoteLength} from './noteGrid';
import {MAX_BARS,makeTrack,newId,type Note,type MusicProject} from './project';
import {buildMeterTimeline,DEFAULT_METER,type BarMeters,type Meter,type MeterBar} from './meter';

export type ArrangementScale={tonic:number;mode:'major'|'minor'};
export type ArrangementRole='harmony'|'bass'|'rhythm'|'counter';
export type ArrangementInstruments=Partial<Record<ArrangementRole,Instrument>>;
export type ArrangementSection='intro'|'theme'|'development'|'ending';
export const ARRANGEMENT_ROLES:readonly ArrangementRole[]=['harmony','bass','rhythm','counter'];
export const MAX_SOURCE_BARS=(MAX_BARS-4)/2;
export const DEMO_SOURCE='arranger-demo';
export interface ArrangementSettings {
 melodyTrackId:string;startBar:number;sourceBars:number;instruments:ArrangementInstruments;scale?:ArrangementScale|null;
}
export interface ArrangementPlan {
 project:MusicProject;
 scale:ArrangementScale;
 form:ReadonlyArray<{section:ArrangementSection;startBar:number;bars:number}>;
 chords:ReadonlyArray<readonly number[]>;
}
const MAJOR=[0,2,4,5,7,9,11], MINOR=[0,2,3,5,7,8,10];
const pc=(n:number)=>(n%12+12)%12;
const degrees=(scale:ArrangementScale)=>(scale.mode==='minor'?MINOR:MAJOR).map(n=>scale.tonic+n);
const identity=(note:Note)=>PITCH_SEMITONES[note.pitch]+(note.octave??0)*12;
const weight=(note:Note,origin=0,beat=4)=>Math.sqrt(note.length??1)*(note.velocity??.85)*((note.step-origin)%beat===0?1.25:1);
const punch=(step:number,pitch:number,length:number,velocity:number,octave=0):Note=>({step,pitch,length,velocity,octave});
const byTime=(a:Note,b:Note)=>a.step-b.step||a.pitch-b.pitch||((a.octave??0)-(b.octave??0));

export function canArrangeInstrument(role:ArrangementRole,value:unknown):value is Instrument {
 if(!isInstrument(value))return false;
 const family=instrumentFamily(value);
 return role==='rhythm'?family==='drums':family!=='drums'&&family!=='recording';
}
export function melodyTracks(project:MusicProject) {
 const {totalSteps}=buildMeterTimeline(project);
 return project.tracks.filter(t=>canArrangeInstrument('harmony',t.instrument)&&t.notes.some(n=>Number.isInteger(n.step)&&n.step>=0&&n.step<totalSteps&&Number.isInteger(n.pitch)&&PITCH_SEMITONES[n.pitch]!==undefined));
}
function demoNotes():Note[] {
 // Original four-bar motif, authored for the feature. Stable pitch IDs, not MIDI values.
 return [[0,0,4],[4,2,3],[8,4,4],[12,2,3],[16,1,4],[20,3,4],[24,5,4],[28,4,3],
  [32,2,4],[36,4,4],[40,7,5],[46,6,2],[48,4,5],[54,1,2],[56,0,8]].map(([step,pitch,length])=>punch(step,pitch,length,.86));
}
export function arrangementSourceBars(project:MusicProject,trackId:string,startBar:number,sourceBars:number):readonly MeterBar[] {
 if(trackId===DEMO_SOURCE)return buildMeterTimeline({bars:4}).bars;
 const {bars}=buildMeterTimeline(project);
 if(!Number.isInteger(startBar)||startBar<0||!Number.isInteger(sourceBars)||sourceBars<1||sourceBars>MAX_SOURCE_BARS||startBar+sourceBars>bars.length)return [];
 return bars.slice(startBar,startBar+sourceBars);
}
export function melodyForArrangement(project:MusicProject,trackId:string,startBar:number,sourceBars:number){
 if(trackId===DEMO_SOURCE)return demoNotes();
 const track=melodyTracks(project).find(t=>t.id===trackId);
 const selected=arrangementSourceBars(project,trackId,startBar,sourceBars);
 if(!track||!selected.length)return [];
 const from=selected[0].startStep,to=selected[selected.length-1].endStep;
 return track.notes.filter(n=>Number.isInteger(n.step)&&n.step>=from&&n.step<to&&Number.isInteger(n.pitch)&&PITCH_SEMITONES[n.pitch]!==undefined).map(n=>{
  const length=Math.min(quantizeNoteLength(n.length??1),to-n.step);
  return {...n,step:n.step-from,length};
 }).sort(byTime);
}
export function inferArrangementScale(notes:readonly Note[]):ArrangementScale {
 const endings=[...notes].sort(byTime),last=endings.at(-1),first=endings[0];
 let pick:ArrangementScale={tonic:0,mode:'major'},best=-Infinity;
 for(const mode of ['major','minor'] as const)for(let tonic=0;tonic<12;tonic++){
  const scale={tonic,mode},tones=degrees(scale).map(pc),triad=[tones[0],tones[2],tones[4]];
  let score=(first&&pc(identity(first))===tonic?.8:0)+(last&&pc(identity(last))===tonic?1.7:0);
  for(const note of notes){const cls=pc(identity(note));score+=weight(note)*(tones.includes(cls)?1.7:-2.6);if(triad.includes(cls))score+=.25*weight(note);}
  if(score>best){best=score;pick=scale;}
 }
 return pick;
}
function scaleUp(notes:readonly Note[],scale:ArrangementScale):Note[]{
 const tones=degrees(scale).map(pc);
 const mapped=notes.map(note=>{
  const offset=identity(note),cls=pc(offset),degree=tones.indexOf(cls);
  if(degree<0)return {...note}; // keep any intentional out-of-scale notes from the original phrase
  const delta=pc(tones[(degree+2)%7]-cls);
  const semitone=offset+delta, sem=pc(semitone), octave=Math.floor(semitone/12);
  if(octave>1)return {...note};
  return {...note,pitch:PITCH_SEMITONES.findIndex(v=>v===sem),octave,velocity:Math.min(1,(note.velocity??.85)*1.05)};
 });
 // Keep the source independent. An octave collision in the development becomes a single clean note.
 const used=new Set<string>();
 return mapped.sort(byTime).filter(n=>{const k=n.step+':'+n.pitch+':'+(n.octave??0);if(used.has(k))return false;used.add(k);return true;});
}
const triad=(scale:ArrangementScale,degree:number)=>[0,2,4].map(offset=>pc(degrees(scale)[(degree+offset)%7]));
const bySection=(form:ArrangementPlan['form'],index:number)=>form.find(p=>index>=p.startBar&&index<p.startBar+p.bars)!;
function chordFor(notes:readonly Note[],scale:ArrangementScale,bar:MeterBar,preferred:number,previous?:number):number {
 const active=notes.filter(n=>n.step<bar.endStep&&n.step+(n.length??1)>bar.startStep);
 const chroma=active.map(n=>({value:pc(identity(n)),weight:weight(n,bar.startStep,bar.beatSteps)}));
 let best=-Infinity,choice=preferred;
 for(let degree=0;degree<7;degree++){
  const notes=triad(scale,degree);
  let score=(degree===preferred?1.5:0)-(previous===degree?.7:0)-(degree===6?.65:0);
  for(const n of chroma)score+=n.weight*(notes.includes(n.value)?1.8:notes.some(v=>pc(v-n.value)===1||pc(n.value-v)===1)?-1.2:-.25);
  if(score>best){best=score;choice=degree;}
 }
 return choice;
}
const sameMeter=(a:Meter,b:Meter)=>a.numerator===b.numerator&&a.denominator===b.denominator;
function materializeMeters(source:readonly MeterBar[]):{meter?:Meter;barMeters?:BarMeters} {
 const first=source[0].meter,last=source[source.length-1].meter,phrase=source.map(bar=>bar.meter);
 const sequence=[first,first,...phrase,...phrase,last,last];
 if(sequence.every(m=>sameMeter(m,DEFAULT_METER)))return {};
 const overrides=Object.fromEntries(sequence.flatMap((m,i)=>sameMeter(first,m)?[]:[[i,{...m}]]));
 return {meter:{...first},...(Object.keys(overrides).length?{barMeters:overrides}:{})};
}
const spanOf=(bar:MeterBar)=>bar.endStep-bar.startStep;
const scaledOffset=(step:number,bar:MeterBar)=>Math.max(0,Math.min(spanOf(bar)-1,Math.round(step*spanOf(bar)/16)));
const scaledLength=(length:number,start:number,bar:MeterBar)=>Math.min(quantizeNoteLength(length*spanOf(bar)/16),bar.endStep-start);
function fitPattern(bar:MeterBar,offset:number,length:number,pitch:number,velocity:number,octave=0){
 const start=bar.startStep+scaledOffset(offset,bar);
 return punch(start,pitch,scaledLength(length,start,bar),velocity,octave);
}
function coalesceRepeats(notes:readonly Note[]) {
 const unique=new Map<string,Note>();
 for(const note of notes){
  const key=note.step+':'+note.pitch+':'+(note.octave??0),prior=unique.get(key);
  if(!prior)unique.set(key,note);
  else unique.set(key,{...prior,length:Math.max(prior.length??1,note.length??1),velocity:Math.max(prior.velocity??1,note.velocity??1)});
 }
 return [...unique.values()].sort(byTime);
}
export function arrangeSong(source:MusicProject,options:ArrangementSettings,labels:{song:string;melody:string;roles:Record<ArrangementRole,string>}):ArrangementPlan|null {
 const sourceBars=arrangementSourceBars(source,options.melodyTrackId,options.startBar,options.sourceBars);
 const original=melodyTracks(source).find(t=>t.id===options.melodyTrackId);
 const melody=melodyForArrangement(source,options.melodyTrackId,options.startBar,options.sourceBars);
 const layers=ARRANGEMENT_ROLES.flatMap(role=>{const value=options.instruments[role];return canArrangeInstrument(role,value)?[{role,instrument:value}]:[]});
 if(!melody.length||!layers.length||!sourceBars.length)return null;
 const span=sourceBars.length, bars=span*2+4, forced=options.scale;
 const meterOptions=materializeMeters(sourceBars), timeline=buildMeterTimeline({bars,...meterOptions});
 const scale=forced&&Number.isInteger(forced.tonic)&&forced.tonic>=0&&forced.tonic<12&&(forced.mode==='major'||forced.mode==='minor')
  ?{...forced}:inferArrangementScale(melody);
 const form=[{section:'intro',startBar:0,bars:2},{section:'theme',startBar:2,bars:span},
  {section:'development',startBar:2+span,bars:span},{section:'ending',startBar:bars-2,bars:2}] as const;
 const shifted=(notes:readonly Note[],steps:number)=>notes.map(n=>({...n,step:n.step+steps}));

 const onset=melody[0].step,intro=timeline.bars[1],lastBar=timeline.bars[bars-1],penultimate=timeline.bars[bars-2];
 const pickup=melody.filter(n=>n.step<onset+Math.max(1,Math.ceil(spanOf(intro)/2))).map(n=>{
  const step=intro.startStep+n.step-onset;
  return {...n,step,length:Math.min(n.length??1,quantizeNoteLength(4*spanOf(intro)/16),intro.endStep-step),velocity:(n.velocity??.85)*.65};
 });
 const finalNote=fitPattern(lastBar,0,8,PITCH_SEMITONES.findIndex(s=>s===scale.tonic),.71);
 const closingPickup=fitPattern(penultimate,8,5,PITCH_SEMITONES.findIndex(s=>s===triad(scale,4)[0]),.64);
 const melodyTrack={...makeTrack(original?.instrument??'keys',original?.name||labels.melody),gain:Math.max(.55,original?.gain??.75),pan:original?.pan??0,
  notes:[...pickup,...shifted(melody,timeline.bars[2].startStep),...shifted(scaleUp(melody,scale),timeline.bars[2+span].startStep),closingPickup,finalNote].sort(byTime)};
 const degreePath:number[]=[];
 const theme=[0,3,5,4],dev=[5,3,1,4];
 for(let i=0;i<bars;i++){
  const part=bySection(form,i),j=i-part.startBar;
  const degree=part.section==='intro'?(j===0?0:4):part.section==='ending'?(j===0?4:0)
   :chordFor(melodyTrack.notes,scale,timeline.bars[i],(part.section==='theme'?theme:dev)[j%4],degreePath.at(-1));
  degreePath.push(degree);
 }
 const chords=degreePath.map(d=>triad(scale,d));
 const tracks=layers.map(({role,instrument})=>{
  const track=makeTrack(instrument,labels.roles[role]);
  const octaveNear=(midi:number)=>Math.max(-2,Math.min(2,Math.round((midi-instrumentRootMidi(instrument))/12)));
  const octave=octaveNear(role==='bass'?41:role==='counter'?66:55);
  track.gain=role==='harmony'?.37:role==='bass'?.57:role==='rhythm'?.43:.29;
  track.pan=role==='harmony'?-.18:role==='counter'?.26:0;
  for(let i=0;i<bars;i++){
   const [root,third,fifth]=chords[i],bar=timeline.bars[i],part=bySection(form,i).section,last=i===bars-1,active=part==='theme'||part==='development';
   const add=(tone:number,at:number,length:number,vel:number)=>track.notes.push(fitPattern(bar,at,length,PITCH_SEMITONES.findIndex(v=>v===pc(tone)),vel,octave));
   const drum=(at:number,pitch:number,velocity:number)=>fitPattern(bar,at,1,pitch,velocity);
   if(role==='harmony'){
    if(last){[root,third,fifth].forEach(t=>add(t,0,15,.65));}
    else if(part==='development'){[root,third,fifth,third].forEach((t,n)=>add(t,n*4,3,.63));}
    else for(const t of [root,third,fifth]){add(t,0,active?7:13,.53);if(active)add(t,8,6,.47);}
   }else if(role==='bass'){
    add(root,0,last?15:6,.81);
    if(!last&&active){add(fifth,8,3,.61);add(root,12,3,.7);}
   }else if(role==='rhythm'){
    if(last)track.notes.push(drum(0,0,.6));
    else if(active){
     track.notes.push(drum(0,0,.83),drum(4,1,.66),drum(8,0,.66),drum(12,1,.71));
     for(let s=2;s<16;s+=4)track.notes.push(drum(s,2,part==='development'?.57:.43));
     if(part==='development')track.notes.push(drum(10,0,.63));
    }else if(i===1||part==='ending')track.notes.push(drum(0,0,.48),drum(8,2,.41));
   }else{
    if(part==='theme'&&i%2===0)add(fifth,12,3,.49);
    else if(part==='development'){add(third,4,3,.56);add(fifth,12,3,.53);}
    else if(i===1)add(third,8,4,.48);
    else if(last)add(root,0,9,.47);
   }
  }
  track.notes=coalesceRepeats(track.notes);
  return track;
 });
 const project={id:newId(),name:labels.song,bars,bpm:source.bpm,...meterOptions,tracks:[melodyTrack,...tracks],updatedAt:Date.now()};
 return {project,scale,form,chords};
}
