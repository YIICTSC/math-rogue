import {PITCH_SEMITONES,quantizeNoteLength} from './noteGrid';
import {recordedInstrumentProgram} from './recordedInstrumentSettings';
import {drumMidiNote} from './recordedDrums';
import {isDrumInstrument,instrumentFamily,instrumentRootMidi} from './instrumentVoices';
import {audibleTracks, stepSeconds, MAX_BARS, type MusicProject, type Track} from './project';
import {buildMeterTimeline} from './meter';

const PPQ=480, TICKS_PER_STEP=PPQ/4;
const safe=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const word=(v:number)=>[(v>>>8)&255,v&255];
const uint=(v:number)=>[(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255];
function vlq(value:number):number[] {
  const bytes=[value&127];
  while((value>>>=7)>0)bytes.unshift((value&127)|128);
  return bytes;
}
const str=(s:string)=>Array.from(new TextEncoder().encode(s));
const chunk=(id:string,bytes:number[])=>[...str(id),...uint(bytes.length),...bytes];

const programs={keys:0,mallets:11,strings:25,bass:33,winds:73,synth:81,drums:0,recording:0} as const;
export function hasMidiMaterial(project:MusicProject){
  const {totalSteps}=buildMeterTimeline(project);
  return audibleTracks(project.tracks).some(t=>t.instrument!=='recording'&&t.notes.some(n=>Number.isInteger(n.step)&&n.step>=0&&n.step<totalSteps));
}
function noteNumber(track:Track,pitch:number,octave:number){
  if(isDrumInstrument(track.instrument))return drumMidiNote(track.instrument,pitch);
  const base=instrumentRootMidi(track.instrument);
  return PITCH_SEMITONES[pitch]===undefined ? undefined : safe(base+PITCH_SEMITONES[pitch]+12*octave,0,127);
}
export function exportMidiData(project:MusicProject) {
  const timeline=buildMeterTimeline(project);
  const {totalSteps}=timeline;
  const valid=audibleTracks(project.tracks).filter(t=>t.instrument!=='recording'&&t.notes.some(n=>Number.isInteger(n.step)&&n.step>=0&&n.step<totalSteps));
  const tempo=Math.round(60_000_000/safe(project.bpm,60,180));
  const songName=str(project.name.slice(0,80));
  const conductor=[0,255,3,...vlq(songName.length),...songName,
    0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255];
  let lastMeterTick=0,previousNumerator=0,previousDenominator=0;
  for(const {meter,startStep} of timeline.bars){
    if(meter.numerator===previousNumerator&&meter.denominator===previousDenominator)continue;
    const tick=startStep*TICKS_PER_STEP;
    // SMF: nn, log2(dd), 24 clocks/quarter scaled to one denominator beat,
    // and 8 notated 32nds in a MIDI quarter. Absolute note ticks stay fixed.
    conductor.push(...vlq(tick-lastMeterTick),255,88,4,meter.numerator,Math.log2(meter.denominator),96/meter.denominator,8);
    lastMeterTick=tick;previousNumerator=meter.numerator;previousDenominator=meter.denominator;
  }
  conductor.push(0,255,47,0);
  const parts=[chunk('MTrk',conductor)];
  let next=0;
  for(const t of valid){
    const isDrums=isDrumInstrument(t.instrument);
    const channel=isDrums?9:(next<9?next:next+1);
    if(!isDrums)next++;
    const name=str(t.name.slice(0,48));
    const events:{tick:number;order:number;message:number[]}[]=[];
    const periods=new Map<number,{start:number;end:number;velocity:number}[]>();
    for(const note of t.notes){
      if(!Number.isInteger(note.step)||note.step<0||note.step>=totalSteps)continue;
      const pitch=noteNumber(t,note.pitch,note.octave??0);
      if(pitch===undefined)continue;
      const velocity=safe(Math.round((note.velocity??1)*100),1,127);
      const end=Math.min(totalSteps,note.step+(isDrums?1:quantizeNoteLength(note.length??1)));
      const spans=periods.get(pitch)??[];
      spans.push({start:note.step,end,velocity});periods.set(pitch,spans);
    }
    for(const [pitch,rows] of periods) {
      rows.sort((a,b)=>a.start-b.start);
      for(let i=0;i<rows.length;i++){
        const row=rows[i], stop=Math.min(row.end,rows[i+1]?.start??row.end);
        if (stop<=row.start)continue;
        events.push({tick:row.start*TICKS_PER_STEP,order:1,message:[0x90|channel,pitch,row.velocity]});
        events.push({tick:stop*TICKS_PER_STEP,order:0,message:[0x80|channel,pitch,0]});
      }
    }
    events.sort((a,b)=>a.tick-b.tick || a.order-b.order);
    const bytes=[0,255,3,...vlq(name.length),...name];
    if(!isDrums)bytes.push(0,0xc0|channel,recordedInstrumentProgram(t.instrument)??programs[instrumentFamily(t.instrument)]);
    if(!isDrums) {
      bytes.push(0,0xb0|channel,7,Math.round(safe(t.gain,0,1)*127));
      bytes.push(0,0xb0|channel,10,Math.round((safe(t.pan,-1,1)+1)*63.5));
    } // GM percussion shares channel 10; per-kit CC would affect other drum tracks.
    let tick=0;
    for(const event of events){bytes.push(...vlq(event.tick-tick),...event.message);tick=event.tick;}
    bytes.push(0,255,47,0);
    parts.push(chunk('MTrk',bytes));
  }
  return Uint8Array.from([...chunk('MThd',[...word(1),...word(parts.length),...word(PPQ)]),...parts.flat()]);
}

export const AUDIO_IMPORT_MAX_SECONDS=60;
const AUDIO_IMPORT_MAX_BYTES=15*1024*1024; // local untrusted input, keep memory bounded
export type AudioImportError='size'|'duration'|'invalid';
export async function inspectAudioFile(file:File,context:BaseAudioContext):Promise<{duration:number}|{error:AudioImportError}>{
  if(file.size>AUDIO_IMPORT_MAX_BYTES)return {error:'size'};
  if(file.size===0)return {error:'invalid'};
  try {
    const buffer=await context.decodeAudioData(await file.arrayBuffer());
    const duration=Math.floor(buffer.duration*100)/100;
    if(duration<.1)return {error:'invalid'};
    return buffer.duration>AUDIO_IMPORT_MAX_SECONDS+.01?{error:'duration'}:{duration};
  } catch { return {error:'invalid'}; }
}
export function barsForImportedAudio(projectOrBpm:MusicProject|number,startBar:number,duration:number) {
  if(!Number.isInteger(startBar)||startBar<0||startBar>=MAX_BARS||!Number.isFinite(duration)||duration<=0)return null;
  const bpm=typeof projectOrBpm==='number'?projectOrBpm:projectOrBpm.bpm;
  if(!Number.isFinite(bpm)||bpm<=0)return null;
  const step=stepSeconds(bpm);
  // Numeric callers retain the old 4/4 path; UI callers pass the project so
  // the fit uses its selected meter and any existing per-bar changes.
  if(typeof projectOrBpm==='number'){
    const bars=startBar+Math.ceil(duration/(16*step));
    return bars<=MAX_BARS?bars:null;
  }
  const timeline=buildMeterTimeline({...projectOrBpm,bars:MAX_BARS});
  const start=timeline.bars[startBar].startStep, end=start+duration/step;
  const fitting=timeline.bars.find(bar=>bar.index>=startBar&&bar.endStep>=end-1e-9);
  return fitting?fitting.index+1:null;
}
