/** Roster UI assets and cross-device edge normalization. No campaign state belongs here. */
export const REN_STORY_ART = `${import.meta.env.BASE_URL}sprites/lantern-war/dialogue-normalized/magic-ren.webp`;

export type ChronicleDirection = 'up'|'down'|'left'|'right';
export type ChronicleCombatEdge = ChronicleDirection|'technique';
type DirectionInput = 'left'|'right'|'jump'|'dive'|string;
export function moveEdge(command: DirectionInput): ChronicleDirection|null {
  return command==='left'||command==='right'?command:command==='jump'?'up':command==='dive'?'down':null;
}
export function padDirection(x:number,y:number,previous:ChronicleDirection|null):ChronicleDirection|null {
  const peak=Math.max(Math.abs(x),Math.abs(y));
  if(peak<.32)return null;
  if(peak<.48)return previous;
  // Stay on the current axis near diagonals instead of generating extra taps.
  const horizontal=Math.abs(x)-Math.abs(y);
  if(Math.abs(horizontal)<.18&&previous){
    if(previous==='left'&&x<-.32||previous==='right'&&x>.32||previous==='up'&&y<-.32||previous==='down'&&y>.32)return previous;
  }
  return horizontal>0?(x<0?'left':'right'):(y<0?'up':'down');
}
export function combatCommandKeys(command:readonly ('up'|'down'|'away'|'toward')[],face:number) {
  return command.map(step=>step==='up'?'↑':step==='down'?'↓':(step==='toward')===(face>=0)?'→':'←');
}
