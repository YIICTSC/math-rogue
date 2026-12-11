import {CHROMATIC_PITCH_ORDER,PITCH_SEMITONES} from './noteGrid';

export const EDITOR_TONICS=[0,1,2,3,4,5,6,7,8,9,10,11] as const;
export type EditorTonic=(typeof EDITOR_TONICS)[number];
export type EditorScaleMode='major'|'minor';
export type EditorScale='all'|`${EditorTonic}-${EditorScaleMode}`;
export const EDITOR_SCALE_MODES=['major','minor'] as const;
export const editorScaleId=(tonic:EditorTonic,mode:EditorScaleMode):EditorScale=>`${tonic}-${mode}`;
const intervals={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10]} as const;

export function parseEditorScale(scale:string):{tonic:EditorTonic;mode:EditorScaleMode}|null{
 const match=/^(0|[1-9]|10|11)-(major|minor)$/.exec(scale);
 if(!match)return null;
 const tonic=EDITOR_TONICS[Number(match[1])];
 return {tonic,mode:match[2]==='major'?'major':'minor'};
}

// Storage IDs are not MIDI pitches. The existing C and upper C have the
// same pitch class but keep their distinct editor rows and saved IDs.
export function editorScalePitches(scale:EditorScale):readonly (typeof CHROMATIC_PITCH_ORDER)[number][]{
 const key=parseEditorScale(scale);
 if(!key)return CHROMATIC_PITCH_ORDER;
 const classes=new Set<number>(intervals[key.mode].map(interval=>(interval+key.tonic)%12));
 return CHROMATIC_PITCH_ORDER.filter(pitch=>classes.has(PITCH_SEMITONES[pitch]%12));
}
