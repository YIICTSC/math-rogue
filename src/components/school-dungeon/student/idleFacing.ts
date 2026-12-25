// Logical order S N E W SE SW NE NW. Lyria, Noctia and Orion have
// two left-leaning poses in the lower row. Mirror the stronger one for SE.
export function mirrorIdle(id:string,facing:number){
 return facing===4 && ['dungeons2-lyria','dungeons2-noctia','dungeons2-orion'].includes(id);
}
export function idleSourceFacing(id:string,facing:number){
 return mirrorIdle(id,facing)?5:facing;
}
