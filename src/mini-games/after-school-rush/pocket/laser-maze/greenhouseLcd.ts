import {hasLcdKana,lcdKanaPath,lcdKanaWidth} from '../lcdKana';
export const greenhouseWords={
 ready:['スタート','START'],pause:['ていし','PAUSE'],load:['よみこみ','LOADING'],error:['もういちど','RETRY'],
 title:['ひかり','LIGHT'],rays:['あかり','RAY'],wrong:['まだ','MISS'],solved:['クリア','CLEAR'],
 finish:['おしまい','DONE'],next:['つぎ','NEXT'],
} as const;
const more:Record<string,readonly string[]>={
 'ひ':['0000000','1110010','0010010','0100011','1000010','1000100','0111000'],
 'か':['0010000','0010001','1111001','0010100','0100100','0100100','1001000'],
 'だ':['0010101','1110000','0010110','0100000','0100100','0101001','1000110'],
};
export const greenhouseKanaWidth=lcdKanaWidth;
export function greenhouseKanaPath(label:string,x:number,y:number){
 let d='';
 [...label].forEach((letter,i)=>{
  if(hasLcdKana(letter))d+=lcdKanaPath(letter,x+i*8,y);
  else more[letter]?.forEach((row,dy)=>[...row].forEach((px,dx)=>{if(px==='1')d+=`M${x+i*8+dx} ${y+dy}h1v1h-1z`;}));
 });
 return d;
}
export const hasGreenhouseKana=(label:string)=>[...label].every(c=>hasLcdKana(c)||Object.hasOwn(more,c));
