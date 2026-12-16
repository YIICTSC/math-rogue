import {PITCH_SEMITONES} from './noteGrid';
import {drumPitchCount,midiDrumPitch} from './recordedDrums';
import {type Instrument,isDrumInstrument} from './instrumentVoices';

export const KEY_CODES=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK'] as const;
export const MELODIC_KEY_CODES=[...KEY_CODES,'KeyW','KeyE','KeyT','KeyY','KeyU'] as const;
export interface PerformanceNote { pitch:number;velocity:number;octave:number; }

export function keyPitch(code:string,instrument:Instrument) {
  const drums=isDrumInstrument(instrument);
  const index=(drums?KEY_CODES:MELODIC_KEY_CODES).findIndex(key=>key===code);
  return index>=0&&(!drums||index<drumPitchCount(instrument))?index:null;
}

export function pressureVelocity(base:number,pressure:number,pointerType:string) {
  // Mouse and many touch screens report 0.5 regardless of how hard the key was pressed.
  const expressive=(pointerType==='pen'||pointerType==='touch'&&pressure!==.5)&&pressure>0&&pressure<=1;
  const value=expressive?base*(.5+.8*pressure):base;
  return Math.max(.08,Math.min(1,value));
}

export function midiNote(note:number,velocity:number,instrument:Instrument):PerformanceNote|null {
  if(note<0||note>127||velocity<=0||velocity>127||instrument==='recording')return null;
  const strength=Math.max(.08,velocity/127);
  if(isDrumInstrument(instrument)){
    const pitch=midiDrumPitch(instrument,note);
    return pitch===null?null:{pitch,velocity:strength,octave:0};
  }
  const pitch=PITCH_SEMITONES.findIndex(semitone=>semitone===note%12);
  const octave=Math.floor((note-60)/12);
  if(pitch<0||octave<-1||octave>2||octave===2&&pitch!==0)return null;
  return octave===2?{pitch:7,velocity:strength,octave:1}:{pitch,velocity:strength,octave};
}
