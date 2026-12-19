export type PocketPalette='original'|'pocket';
export const POCKET_PALETTE_SAVE='learning-rogue:pocket-palette:v1';
export function readPocketPalette():PocketPalette{
 try{return localStorage.getItem(POCKET_PALETTE_SAVE)==='pocket'?'pocket':'original';}
 catch{return 'original';}
}
export function savePocketPalette(value:PocketPalette){
 try{localStorage.setItem(POCKET_PALETTE_SAVE,value);}catch{/* Visual choice is session-local if storage is blocked. */}
}
