// White-key IDs 0–7 remain stable in existing projects.
export const PITCHES=['C','D','E','F','G','A','B',"C'",'C♯','D♯','F♯','G♯','A♯'] as const;
export const PITCH_SOLFEGE=['ド','レ','ミ','ファ','ソ','ラ','シ','ド↑','ド♯','レ♯','ファ♯','ソ♯','ラ♯'] as const;
export const PITCH_SEMITONES=[0,2,4,5,7,9,11,12,1,3,6,8,10] as const;
export const CHROMATIC_PITCH_ORDER=[0,8,1,9,2,3,10,4,11,5,12,6,7] as const;
export const MIN_NOTE_LENGTH=.25;
export const MAX_NOTE_LENGTH=16;
export const quantizeNoteLength=(n:number)=>Number.isFinite(n)
  ? Math.max(MIN_NOTE_LENGTH,Math.min(MAX_NOTE_LENGTH,Math.round(n*4)/4)) : 1;

export const MIN_EDITOR_OCTAVE=-5, MAX_EDITOR_OCTAVE=5;
export const EDITOR_OCTAVES=Object.freeze(Array.from({length:MAX_EDITOR_OCTAVE-MIN_EDITOR_OCTAVE+1},(_,i)=>i+MIN_EDITOR_OCTAVE));
export const noteOctaveValue=(value?:number)=>value!==undefined&&Number.isFinite(value)
  ? Math.max(MIN_EDITOR_OCTAVE,Math.min(MAX_EDITOR_OCTAVE,Math.trunc(value))) : 0;
export const noteMatches=(note:{step:number;pitch:number;octave?:number},step:number,pitch:number,octave=0)=>
  note.step===step&&note.pitch===pitch&&noteOctaveValue(note.octave)===noteOctaveValue(octave);
export const noteSlotKey=(note:{step:number;pitch:number;octave?:number})=>{
  const octave=noteOctaveValue(note.octave);
  return note.step+':'+note.pitch+(octave?':'+octave:'');
};
