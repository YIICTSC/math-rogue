import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {OctetPhase as P,type OctetPalette,type OctetScreen} from './octetCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const extra:Readonly<Record<string,readonly string[]>>={
 オ:['0001000','1111111','0001000','0011000','0101000','1001000','0011000'],
 テ:['0111110','0000000','1111111','0001000','0001000','0010000','0100000'],
 ッ:['0000000','0000000','0101001','0101001','0000010','0000100','0011000'],
 ナ:['0001000','0001000','1111111','0001000','0001000','0010000','0100000'],
 か:['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 ぜ:['0000101','0100100','1111111','0100100','0101100','0100000','0011110'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ね:['0100000','1110000','0101100','0110010','1100010','0101010','0101101'],
 に:['0100000','0101110','0100000','0100000','0100000','1001000','0000110'],
 わ:['0100000','1110000','0101100','0110010','1100010','0100010','0101100'],
 ひ:['0110001','0010010','0100010','0100010','1000010','1000010','0111100'],
 と:['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 け:['1000100','1000100','1011111','1000100','1000100','1000100','0001000'],
 ぶ:['0010101','0000000','0011000','0000100','0101010','1001001','0010000'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 を:['0010000','1111100','0100000','0111010','1001100','0010100','0001110'],
 そ:['0111100','0001000','0010000','0111111','0010000','0100000','0011100'],
 だ:['0010101','1111000','0010010','0100100','0100000','1010001','1001110'],
 づ:['0000101','0111000','1000100','0000010','0000010','0000100','0011000'],
 や:['0100100','0100010','1111110','0100010','0010100','0010000','0001000'],
 れ:['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 ら:['0011100','0000010','0100000','0111100','0010010','0000010','0011100'],
 き:['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 ち:['0010000','1111110','0100000','0111100','0000010','0000010','0111100'],
 め:['0100100','0100100','0011100','0110110','1010101','1010000','0101010'],
 ぐ:['0000101','0001000','0010000','0100000','0010000','0001000','0000100'],
};
const words={
 name:['オクテットナイト','OCTET NIGHT'],garden:['よいかぜ さいえん','EVENING WIND GARDENS'],start:['はじめる','START'],
 choose:['にわを えらぶ','SELECT GARDEN'],there:['にわ','GARDEN'],day:['ひる','DAY'],night:['よる','NIGHT'],
 seed:['たね','SEED'],ship:['とどける','SHIP'],wait:['そだつ','GROW'],plant:['うえる','PLANT'],
 harvest:['しゅうかく','HARVEST'],pause:['おやすみ','PAUSED'],resume:['つづける','RESUME'],clear:['クリア','CLEAR'],
 next:['つぎ','NEXT'],back:['もどる','BACK'],end:['おしまい','ALL GARDENS CLEAR'],times:['じかんぎれ','TIME UP'],
 try:['おためし','TRIAL'],yield:['とどいた','DELIVERED'],open:['みち','PATH'],
} as const;
export const octetKanaComplete=()=>Object.values(words).every(([s])=>[...s].every(ch=>hasLcdKana(ch)||ch in extra));
const paletteSet={
 original:[['#212823','#586358','#9baa84','#eef1cc'],['#141c1f','#38434b','#849592','#f0efcf']],
 pocket:[['#172b2e','#556844','#afd07e','#ffe8a7'],['#20233b','#4a4871','#9baac9','#fff1c9']],
};
type C=CanvasRenderingContext2D;
export function renderOctet(c:C,s:OctetScreen,p:OctetPalette,kana:boolean){
 const night=s.segment>=4;const [dark,soil,leaf,ink]=paletteSet[p][night?1:0];
 const f=(x:number,y:number,w:number,h:number,color=ink)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const rect=(x:number,y:number,w:number,h:number,color=leaf)=>{
  f(x,y,w,1,color);f(x,y+h-1,w,1,color);f(x,y,1,h,color);f(x+w-1,y,1,h,color);
 };
 const ascii=(t:string,x:number,y:number,color=ink)=>{
  [...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,color);}));
 };
 const text=(pair:readonly[string,string],x:number,y:number,col=ink)=>{
  if(!kana){ascii(pair[1],x,y+1,col);return;}
  [...pair[0]].forEach((ch,i)=>{const ex=extra[ch],xx=x+i*8;if(!ex){drawLcdKana(c,ch,xx,y,col);return;}
   ex.forEach((line,j)=>[...line].forEach((v,k)=>{if(v==='1')f(xx+k,y+j,1,1,col);}));});
 };
 const mid=(pair:readonly [string,string],y:number,col=ink)=>text(pair,(128-(kana?pair[0].length*8:pair[1].length*4))>>1,y,col);
 const beam=(x:number,y:number,col=ink)=>{f(x+3,y,1,7,col);f(x,y+3,7,1,col);f(x+2,y+2,3,3,col);};
 const moon=(x:number,y:number,col=ink)=>{f(x+1,y,5,1,col);f(x,y+1,3,4,col);f(x+1,y+4,5,1,col);f(x+5,y+3,1,1,col);};
 const blossom=(x:number,y:number,moonCrop:boolean,col=ink)=>{if(moonCrop)moon(x,y,col);else beam(x,y,col);};
 f(0,0,128,64,dark);rect(0,0,128,64,soil);
 if(s.phase===P.Title||s.phase===P.Shelf){
  rect(3,3,122,58,leaf);rect(6,6,116,52,soil);
  for(const [x,y] of [[10,32],[19,37],[34,31],[43,46],[54,36],[73,32],[92,45],[105,35],[115,43]])f(x,y,1,1,leaf);
  blossom(19,34,false);blossom(101,32,true);
  if(s.phase===P.Title){
   mid(words.name,7);mid(words.garden,18,leaf);ascii('A',32,47);text(words.start,39,46);
  }else{
   mid(words.choose,9);ascii(String(s.selected+1)+'/'+s.open,58,31);
   ascii('A',36,47);text(words.start,43,46);
   f(45,32,5,1);f(46,31,3,3);f(79,32,5,1);f(80,31,3,3);
  }
  return;
 }
 const ox=4,oy=14,k=9;
 text(s.trial?words.try:words.there,4,4);
 if(!s.trial)ascii(String(s.stage+1)+'/8',49,5,leaf);
 if(night)moon(86,4);else beam(86,4);
 text(night?words.night:words.day,96,4);
 for(let i=0;i<40;i++){
  const x=ox+(i%8)*k,y=oy+(i/8|0)*k,t=s.tiles[i],plant=s.beds[i];
  f(x,y,k-1,k-1,t==='#'?soil:dark);
  if(t==='#'){
   f(x+1,y+1,6,1,leaf);f(x+2,y+5,5,1,leaf);continue;
  }
  if(t==='s'||t==='m'){
   rect(x,y,8,8,soil);
   if(plant===0){f(x+3,y+3,2,2,leaf);if(t==='m')f(x+5,y+2,1,1,leaf);}
   else if(plant<5){f(x+3,y+5-plant,2,plant+2,leaf);f(x+1,y+6,6,1,leaf);}
   else blossom(x+1,y+1,t==='m',ink);
  }else if(t==='D'){
   rect(x,y,8,8,leaf);f(x+2,y+2,4,4,soil);f(x+2,y+4,4,1,ink);
  }else if(t==='='||t===':'){
   const shut=t==='='?night:!night;
   f(x+1,y+1,6,6,shut?soil:leaf);
   if(shut){f(x+1,y+1,6,1);f(x+1,y+3,6,1);f(x+1,y+5,6,1);}
   else{f(x+2,y+2,4,1,dark);f(x+2,y+5,4,1,dark);}
  }else if(i%2===0)f(x+2,y+2,1,1,soil);
 }
 const px=ox+s.x*k,py=oy+s.y*k;
 f(px+2,py+1,4,1);f(px+1,py+2,6,1);f(px+2,py+3,4,3);f(px+2,py+6,1,1);f(px+5,py+6,1,1);
 f(px+(s.face===1?2:5),py+4,1,1,dark);
 if(s.half){f(px,py,3,1,ink);f(px,py,1,3,ink);}
 text(words.seed,80,16);ascii(String(s.seeds),116,17);
 beam(81,28);ascii(String(s.sun),90,29);moon(102,29);ascii(String(s.moon),112,29);
 text(words.yield,80,41,leaf);ascii(String(s.delivered)+'/'+s.goal,110,50);
 for(let i=0;i<8;i++)f(81+i*5,58,3,2,i===s.segment?ink:i<4?leaf:soil);
 if(s.phase===P.Pause||s.phase===P.Clear||s.phase===P.End||s.phase===P.Time){
  f(22,18,84,32,dark);rect(22,18,84,32,ink);
  const over=s.phase===P.Pause?words.pause:s.phase===P.Clear?words.clear:s.phase===P.End?words.end:words.times;
  mid(over,25);
  if(s.phase===P.Pause){ascii('A',34,37);text(words.resume,41,36,leaf);}
  if(s.phase===P.Clear&&!s.trial){ascii('A',28,37);text(words.next,35,36,leaf);ascii('B',63,37);text(words.back,70,36,leaf);}
 }
}
