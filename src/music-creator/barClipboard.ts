import {noteOctaveValue,noteSlotKey} from './noteGrid';
import {drumPitchCount} from './recordedDrums';
import {editorNoteMidi,isDrumInstrument} from './instrumentVoices';
import {PITCHES, type Note, type Track} from './project';
import type {MeterTimeline} from './meter';

const STEPS=16;
type Kind='melody'|'drums';
const kind=(track:Track):Kind=>isDrumInstrument(track.instrument)?'drums':'melody';
const barBounds=(bar:number,timing?:MeterTimeline)=>timing?timing.bars[bar]:{startStep:bar*STEPS,endStep:(bar+1)*STEPS};
const same=(a:Note,b:Note)=>a.step===b.step&&a.pitch===b.pitch&&a.length===b.length&&a.velocity===b.velocity&&noteOctaveValue(a.octave)===noteOctaveValue(b.octave);

export interface BarBlock {
  trackName:string;
  sourceBar:number;
  kind:Kind;
  /** Offsets from the start of its original measure. */
  notes:readonly Note[];
}
export function copyBarBlock(track:Track,bar:number,timing?:MeterTimeline):BarBlock|null {
  if(track.instrument==='recording'||!Number.isInteger(bar)||bar<0)return null;
  const bounds=barBounds(bar,timing);if(!bounds)return null;
  const notes=track.notes.filter(note=>note.step>=bounds.startStep&&note.step<bounds.endStep).map(note=>({...note,step:note.step-bounds.startStep}));
  return notes.length ? {trackName:track.name,sourceBar:bar,kind:kind(track),notes} : null;
}

interface Replacement {
  status:'ready';
  incompatible:false;
  crossing:boolean;
  replaceCount:number;
  notes:Note[];
  removed:Note[];
  added:Note[];
}
type Plan=Replacement|{status:'out-of-range'|'too-long';incompatible:true}|{status:'unavailable';incompatible:true};
export function planBarPaste(track:Track,bar:number,block:BarBlock,timing?:MeterTimeline):Plan {
  if(track.instrument==='recording'||!Number.isInteger(bar)||bar<0||!block.notes.length)return {status:'unavailable',incompatible:true};
  const targetKind=kind(track), pitchLimit=targetKind==='drums'?drumPitchCount(track.instrument):PITCHES.length;
  if(block.notes.some(n=>n.pitch<0||n.pitch>=pitchLimit||!Number.isInteger(n.pitch)))return {status:'out-of-range',incompatible:true};
  const bounds=barBounds(bar,timing);if(!bounds)return {status:'unavailable',incompatible:true};
  if(block.notes.some(note=>note.step<0||note.step>=bounds.endStep-bounds.startStep))return {status:'too-long',incompatible:true};
  const inTarget=(note:Note)=>note.step>=bounds.startStep&&note.step<bounds.endStep;
  const before=track.notes.filter(inTarget);
  const moved=block.notes.map(note=>({...note,step:bounds.startStep+note.step,...(targetKind==='drums'?{octave:0}:{})}));
  const noteKey=(n:Note)=>noteSlotKey(targetKind==='drums'?{...n,octave:0}:n);
  if(new Set(moved.map(noteKey)).size!==moved.length||
    targetKind==='melody'&&moved.some(n=>editorNoteMidi(track.instrument,n.pitch,n.octave)===undefined))return {status:'out-of-range',incompatible:true};
  const oldByKey=new Map(before.map(note=>[noteKey(note),note] as const));
  const nextByKey=new Map(moved.map(note=>[noteKey(note),note] as const));
  return {
    status:'ready',incompatible:false,crossing:block.kind!==targetKind,replaceCount:before.length,
    notes:[...track.notes.filter(note=>!inTarget(note)),...moved],
    removed:before.filter(note=>{const n=nextByKey.get(noteKey(note));return !n||!same(note,n);}),
    added:moved.filter(note=>{const n=oldByKey.get(noteKey(note));return !n||!same(note,n);}),
  };
}
