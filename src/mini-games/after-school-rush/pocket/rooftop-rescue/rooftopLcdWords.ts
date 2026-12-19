import {hasLcdKana,lcdKanaPath,lcdKanaWidth} from '../lcdKana';
const extra:Readonly<Record<string,readonly string[]>>={
 'は':['1000100','1011110','1000100','1000100','1011100','1010110','1001100'],
 'と':['0100000','0100000','0010010','0001100','0010000','0100000','0011110'],
 'わ':['0100000','0111100','1100010','0100010','0100010','0100100','0101000'],
 'き':['0010000','0111110','0001000','1111111','0000100','0010000','0001110'],
 'ろ':['0111110','0000100','0001000','0010000','0111100','0000010','0011100'],
 'く':['0000100','0001000','0010000','0100000','0010000','0001000','0000100'],
 'ひ':['0000000','0100010','0100001','1000001','1000010','1000010','0111100'],
 'っ':['0000000','0000000','0111100','1000010','0000010','0000100','0011000'],
 'け':['1000100','1000100','1011110','1000100','1000100','0001000','0010000'],
};
const lookup=(c:string)=>Object.hasOwn(extra,c)?extra[c]:undefined;
export const hasRooftopKana=(s:string)=>[...s].every(c=>!!lookup(c)||hasLcdKana(c));
export const rooftopKanaWidth=(s:string)=>lcdKanaWidth(s);
export const rooftopKanaPath=(label:string,x:number,y:number)=>[...label].map((c,i)=>{
 const glyph=lookup(c), base=x+i*8;
 if(!glyph)return lcdKanaPath(c,base,y);
 return glyph.map((row,j)=>[...row].map((bit,k)=>bit==='1'?`M${base+k} ${y+j}h1v1h-1z`:'').join('')).join('');
}).join('');
export const rooftopWords={
 ready:['はじめる','Start game'],
 intro:['よーい','Ready'],
 paused:['いちじていし','Paused'],
 won:['クリア','Rescue complete!'],
 over:['おしまい','Game over'],
 error:['よみこめない','Could not load the game'],
 loading:['よみこみ','Loading…'],
 soundOn:['おとあり','Sound: on'],
 soundOff:['おとなし','Sound: off'],
 end:['おわる','End game'],
 reset:['きろくけす','Reset record'],
 credits:['つくったひと','Credits'],
} as const;
