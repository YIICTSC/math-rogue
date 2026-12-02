import {drumPitchCount} from './recordedDrums';
import {isDrumInstrument} from './instrumentVoices';
import {PITCHES, type Note, type Track} from './project';

const STEPS=16;
type Kind='melody'|'drums';
const kind=(track:Track):Kind=>isDrumInstrument(track.instrument)?'drums':'melody';
const inBar=(note:Note,bar:number)=>note.step>=bar*STEPS&&note.step<(bar+1)*STEPS;
const same=(a:Note,b:Note)=>a.step===b.step&&a.pitch===b.pitch&&a.length===b.length&&a.velocity===b.velocity&&a.octave===b.octave;
const noteKey=(n:Note)=>n.step+':'+n.pitch;

export interface BarBlock {
  trackName:string;
  sourceBar:number;
  kind:Kind;
  /** Offsets from the start of its original measure. */
  notes:readonly Note[];
}
export function copyBarBlock(track:Track,bar:number):BarBlock|null {
  if(track.instrument==='recording'||!Number.isInteger(bar)||bar<0)return null;
  const notes=track.notes.filter(note=>inBar(note,bar)).map(note=>({...note,step:note.step-bar*STEPS}));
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
type Plan=Replacement|{status:'out-of-range';incompatible:true}|{status:'unavailable';incompatible:true};
export function planBarPaste(track:Track,bar:number,block:BarBlock):Plan {
  if(track.instrument==='recording'||!Number.isInteger(bar)||bar<0||!block.notes.length)return {status:'unavailable',incompatible:true};
  const targetKind=kind(track), pitchLimit=targetKind==='drums'?drumPitchCount(track.instrument):PITCHES.length;
  if(block.notes.some(n=>n.pitch<0||n.pitch>=pitchLimit||!Number.isInteger(n.pitch)))return {status:'out-of-range',incompatible:true};
  const before=track.notes.filter(note=>inBar(note,bar));
  const moved=block.notes.map(note=>({...note,step:bar*STEPS+note.step}));
  const oldByKey=new Map(before.map(note=>[noteKey(note),note] as const));
  const nextByKey=new Map(moved.map(note=>[noteKey(note),note] as const));
  return {
    status:'ready',incompatible:false,crossing:block.kind!==targetKind,replaceCount:before.length,
    notes:[...track.notes.filter(note=>!inBar(note,bar)),...moved],
    removed:before.filter(note=>{const n=nextByKey.get(noteKey(note));return !n||!same(note,n);}),
    added:moved.filter(note=>{const n=oldByKey.get(noteKey(note));return !n||!same(note,n);}),
  };
}
