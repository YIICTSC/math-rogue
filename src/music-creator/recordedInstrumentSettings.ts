/** Playback uses a playable C row; sample rootMidi names the recorded pitch, not the keyboard layout. */
const tuned={
 acousticPiano:[60,0],acousticOrgan:[60,19],acousticHarp:[60,46],
 acousticViolin:[60,40],acousticPizzicato:[60,45],acousticViola:[60,41],acousticCello:[48,42],acousticContrabass:[36,43],
 acousticFlute:[72,73],acousticPiccolo:[72,72],acousticClarinet:[72,71],acousticOboe:[72,68],acousticBassoon:[48,70],
 acousticTrumpet:[72,56],acousticHorn:[48,60],acousticTrombone:[48,57],acousticTuba:[48,58],
 acousticMarimba:[60,12],acousticXylophone:[72,13],acousticGlockenspiel:[72,9],
} as const satisfies Record<string,readonly [number,number]>;
function settings(instrument:string){
 return Object.hasOwn(tuned,instrument)?tuned[instrument as keyof typeof tuned]:undefined;
}
export const recordedInstrumentBase=(instrument:string)=>settings(instrument)?.[0];
export const recordedInstrumentProgram=(instrument:string)=>settings(instrument)?.[1];
