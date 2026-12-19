import {hasLcdKana,lcdKanaPath,lcdKanaWidth} from '../lcdKana';
const extra:Readonly<Record<string,readonly string[]>>={
 'は':['1000100','1011110','1000100','1000100','1011100','1010110','1001100'],
 'を':['0010000','1111110','0010000','0101101','0011100','0100100','0011110'],
 'え':['0011000','0000000','0111110','0000100','0001000','0011100','0110111'],
 'ら':['0001100','1000000','1000000','1011100','1100010','0000010','0011100'],
 'ぶ':['0010101','0001010','0010000','0001000','1011101','0101010','0001100'],
 'へ':['0000000','0000000','0010000','0101000','1000100','0000010','0000001'],
 'だ':['0010101','1110010','0101100','0100000','0100000','1010000','1001110'],
};
const extraGlyph=(c:string)=>Object.hasOwn(extra,c)?extra[c]:undefined;
export const mazeLcdWords={
 title:['はじめる','Press A'],
 select:['めんをえらぶ','Select maze'],
 locked:['まだ','Locked'],
 pause:['いちじていし','Paused'],
 next:['クリア','Maze clear'],
 continue:['つぎへ','Next maze'],
 finish:['クリア','All mazes clear'],
 load:['よみこみ','Loading…'],
 error:['よみこめない','Could not load the game'],
} as const;
export const mazeLcdWidth=lcdKanaWidth;
export const mazeHasKana=(label:string)=>[...label].every(c=>!!extraGlyph(c)||hasLcdKana(c));
export function mazeLcdPath(label:string,x:number,y:number){
 return [...label].map((c,i)=>{
  const g=extraGlyph(c), left=x+8*i;
  return g?g.map((row,r)=>[...row].map((dot,n)=>dot==='1'?`M${left+n} ${y+r}h1v1h-1z`:'').join('')).join(''):lcdKanaPath(c,left,y);
 }).join('');
}
