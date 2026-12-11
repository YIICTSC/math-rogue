import {instrumentFamily,instrumentRootMidi,isInstrument,type Instrument} from './instrumentVoices';
import {PITCH_SEMITONES,MAX_NOTE_LENGTH,MIN_NOTE_LENGTH,quantizeNoteLength} from './noteGrid';
import {MAX_BARS,makeTrack,newId,type Note,type Track,type MusicProject} from './project';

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
const weight=(note:Note)=>Math.sqrt(note.length??1)*(note.velocity??.85)*(note.step%4===0?1.25:1);
const punch=(step:number,pitch:number,length:number,velocity:number,octave=0):Note=>({step,pitch,length,velocity,octave});
const pitched=(pcValue:number,step:number,length:number,velocity:number,octave:number)=>punch(step,PITCH_SEMITONES.findIndex(v=>v===pc(pcValue)),length,velocity,octave);
const byTime=(a:Note,b:Note)=>a.step-b.step||a.pitch-b.pitch||((a.octave??0)-(b.octave??0));

export function canArrangeInstrument(role:ArrangementRole,value:unknown):value is Instrument {
 if(!isInstrument(value))return false;
 const family=instrumentFamily(value);
 return role==='rhythm'?family==='drums':family!=='drums'&&family!=='recording';
}
export function melodyTracks(project:MusicProject) {
 return project.tracks.filter(t=>canArrangeInstrument('harmony',t.instrument)&&t.notes.some(n=>Number.isInteger(n.step)&&n.step>=0&&n.step<project.bars*16&&Number.isInteger(n.pitch)&&PITCH_SEMITONES[n.pitch]!==undefined));
}
function demoNotes():Note[] {
 // Original four-bar motif, authored for the feature. Stable pitch IDs, not MIDI values.
 return [[0,0,4],[4,2,3],[8,4,4],[12,2,3],[16,1,4],[20,3,4],[24,5,4],[28,4,3],
  [32,2,4],[36,4,4],[40,7,5],[46,6,2],[48,4,5],[54,1,2],[56,0,8]].map(([step,pitch,length])=>punch(step,pitch,length,.86));
}
export function melodyForArrangement(project:MusicProject,trackId:string,startBar:number,sourceBars:number){
 if(trackId===DEMO_SOURCE)return demoNotes();
 const track=melodyTracks(project).find(t=>t.id===trackId);
 if(!track||!Number.isInteger(startBar)||startBar<0||!Number.isInteger(sourceBars)||sourceBars<1||sourceBars>MAX_SOURCE_BARS||startBar+sourceBars>project.bars)return [];
 const from=startBar*16,to=from+sourceBars*16;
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
function chordFor(notes:readonly Note[],scale:ArrangementScale,bar:number,preferred:number,previous?:number):number {
 const start=bar*16;
 const active=notes.filter(n=>n.step<start+16&&n.step+(n.length??1)>start);
 const chroma=active.map(n=>({value:pc(identity(n)),weight:weight(n)}));
 let best=-Infinity,choice=preferred;
 for(let degree=0;degree<7;degree++){
  const notes=triad(scale,degree);
  let score=(degree===preferred?1.5:0)-(previous===degree?.7:0)-(degree===6?.65:0);
  for(const n of chroma)score+=n.weight*(notes.includes(n.value)?1.8:notes.some(v=>pc(v-n.value)===1||pc(n.value-v)===1)?-1.2:-.25);
  if(score>best){best=score;choice=degree;}
 }
 return choice;
}
export function arrangeSong(source:MusicProject,options:ArrangementSettings,labels:{song:string;melody:string;roles:Record<ArrangementRole,string>}):ArrangementPlan|null {
 const demo=options.melodyTrackId===DEMO_SOURCE;
 const original=melodyTracks(source).find(t=>t.id===options.melodyTrackId);
 const melody=melodyForArrangement(source,options.melodyTrackId,options.startBar,options.sourceBars);
 const layers=ARRANGEMENT_ROLES.flatMap(role=>{const value=options.instruments[role];return canArrangeInstrument(role,value)?[{role,instrument:value}]:[]});
 if(!melody.length||!layers.length)return null;
 const span=demo?4:options.sourceBars, bars=span*2+4, forced=options.scale;
 const scale=forced&&Number.isInteger(forced.tonic)&&forced.tonic>=0&&forced.tonic<12&&(forced.mode==='major'||forced.mode==='minor')
  ?{...forced}:inferArrangementScale(melody);
 const form=[{section:'intro',startBar:0,bars:2},{section:'theme',startBar:2,bars:span},
  {section:'development',startBar:2+span,bars:span},{section:'ending',startBar:bars-2,bars:2}] as const;
 const shifted=(notes:readonly Note[],steps:number)=>notes.map(n=>({...n,step:n.step+steps}));
 const onset=melody[0].step;
 const pickup=melody.filter(n=>n.step<onset+8).map(n=>({...n,step:n.step-onset+16,length:Math.min(n.length??1,4),velocity:(n.velocity??.85)*.65}));
 const finalNote=pitched(scale.tonic,(bars-1)*16,8,.71,0);
 const closingPickup=pitched(triad(scale,4)[0],(bars-2)*16+8,5,.64,0);
 const melodyTrack={...makeTrack(original?.instrument??'keys',original?.name||labels.melody),gain:Math.max(.55,original?.gain??.75),pan:original?.pan??0,
  notes:[...pickup,...shifted(melody,32),...shifted(scaleUp(melody,scale),(2+span)*16),closingPickup,finalNote].sort(byTime)};
 const degreePath:number[]=[];
 const theme=[0,3,5,4],dev=[5,3,1,4];
 for(let i=0;i<bars;i++){
  const part=bySection(form,i),j=i-part.startBar;
  const degree=part.section==='intro'?(j===0?0:4):part.section==='ending'?(j===0?4:0)
   :chordFor(melodyTrack.notes,scale,i,(part.section==='theme'?theme:dev)[j%4],degreePath.at(-1));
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
   const [root,third,fifth]=chords[i],step=i*16,part=bySection(form,i).section,last=i===bars-1,active=part==='theme'||part==='development';
   const add=(tone:number,at:number,length:number,vel:number)=>track.notes.push(pitched(tone,step+at,Math.max(MIN_NOTE_LENGTH,Math.min(MAX_NOTE_LENGTH,length)),vel,octave));
   if(role==='harmony'){
    if(last){[root,third,fifth].forEach(t=>add(t,0,15,.65));}
    else if(part==='development'){[root,third,fifth,third].forEach((t,n)=>add(t,n*4,3,.63));}
    else for(const t of [root,third,fifth]){add(t,0,active?7:13,.53);if(active)add(t,8,6,.47);}
   }else if(role==='bass'){
    add(root,0,last?15:6,.81);
    if(!last&&active){add(fifth,8,3,.61);add(root,12,3,.7);}
   }else if(role==='rhythm'){
    if(last)track.notes.push(punch(step,0,1,.6));
    else if(active){
     track.notes.push(punch(step,0,1,.83),punch(step+4,1,1,.66),punch(step+8,0,1,.66),punch(step+12,1,1,.71));
     for(let s=2;s<16;s+=4)track.notes.push(punch(step+s,2,1,part==='development'?.57:.43));
     if(part==='development')track.notes.push(punch(step+10,0,1,.63));
    }else if(i===1||part==='ending')track.notes.push(punch(step,0,1,.48),punch(step+8,2,1,.41));
   }else{
    if(part==='theme'&&i%2===0)add(fifth,12,3,.49);
    else if(part==='development'){add(third,4,3,.56);add(fifth,12,3,.53);}
    else if(i===1)add(third,8,4,.48);
    else if(last)add(root,0,9,.47);
   }
  }
  track.notes.sort(byTime);
  return track;
 });
 const project={id:newId(),name:labels.song,bars,bpm:source.bpm,tracks:[melodyTrack,...tracks],updatedAt:Date.now()};
 return {project,scale,form,chords};
}
