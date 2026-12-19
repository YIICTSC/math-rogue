import {hasLcdKana,lcdKanaPath,lcdKanaWidth} from '../lcdKana';

// Only Pawn Path's additional letters. The standard pocket LCD alphabet is
// provided by its shared authored 7×7 glyphs, not an external font or ROM.
const pawnGlyphs:Readonly<Record<string,readonly string[]>>={
 'エ':['1111111','0001000','0001000','0001000','0001000','0001000','1111111'],
 'ン':['1000000','0100001','0000001','0000010','0000100','0001000','1110000'],
 'ド':['0100101','0100010','0100000','0110000','0101000','0100100','0100000'],
 'ラ':['0111110','0000000','1111110','0000010','0000100','0001000','0110000'],
 'シ':['1000000','0100001','1000001','0100010','0000100','0011000','1100000'],
 'ッ':['0000000','0000000','0101001','0101001','0000010','0000100','0011000'],
 'バ':['0000101','0000010','0010100','0010100','0100010','0100010','1000001'],
 'は':['1000100','1011110','1000100','1000100','1011100','1010110','1001100'],
 'を':['0010000','1111110','0010000','0101101','0011100','0100100','0011110'],
 'け':['1000100','1000100','1011110','1000100','1000100','0001000','0010000'],
 'え':['0011000','0000000','0111110','0000100','0001000','0011100','0110111'],
 'ら':['0001100','1000000','1000000','1011100','1100010','0000010','0011100'],
 'ぶ':['0010101','0001010','0010000','0001000','1011101','0101010','0001100'],
 'づ':['0000101','0000010','1111100','0000010','0000010','0000100','0111000'],
 'と':['0100000','0100000','0010010','0001100','0010000','0100000','0011110'],
 'だ':['0010101','1110010','0101100','0100000','0100000','1010000','1001110'],
 'へ':['0000000','0000000','0010000','0101000','1000100','0000010','0000001'],
};
const glyph=(c:string)=>Object.hasOwn(pawnGlyphs,c)?pawnGlyphs[c]:undefined;
export const hasPawnLcdKana=(label:string)=>[...label].every(c=>!!glyph(c)||hasLcdKana(c));

export const pawnLcdWidth=(label:string)=>lcdKanaWidth(label);

export function pawnLcdPath(label:string,x:number,y:number){
 return [...label].map((c,i)=>{
  const tile=glyph(c),start=x+i*8;
  if(!tile)return lcdKanaPath(c,start,y);
  return tile.map((row,dy)=>[...row].map((p,dx)=>p==='1'?`M${start+dx} ${y+dy}h1v1h-1z`:'').join('')).join('');
 }).join('');
}

export const pawnLcdWords={
 endless:['エンドレス','ENDLESS'],
 classic:['クラシック','CLASSIC'],
 advance:['アドバンス','ADVANCE'],
 task:['はたをつけよう','Light all flags'],
 select:['えらぶ','Left/right: mode'],
 start:['はじめる','A to start'],
 advanceHint:['はじめる','Left/right: mode · A: start'],
 continue:['つづける','Continue'],
 mute:['おとをけす','Mute'],
 unmute:['おとをだす','Unmute'],
 menu:['タイトルへ','Main menu'],
 won:['クリア','Path complete!'],
 lost:['おしまい','Game over'],
 paused:['いちじていし','Paused'],
 error:['よみこめない','Could not load the game'],
 loading:['よみこみ','Loading…'],
} as const;
