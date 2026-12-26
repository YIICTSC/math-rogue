import {drawLcdKana,hasLcdKana} from '../lcdKana';
export type BitPalette='original'|'pocket';
export type BitScene='title'|'select'|'field';
export type BitCore={bit_begin(mode:number,stage:number,seed:number):void;bit_step(key:number):number;bit_end():void;bit_restore(...v:number[]):number;bit_get(n:number):number;};
export const bf={mode:0,stage:1,seed:2,phase:3,reason:4,age:5,round:6,op:7,lhs:8,rhs:9,target:10,pos:11,answer:12,lane:13,energy:14,score:15,reads:16,misses:17,cycle:18,x:19,top:20,bottom:21,ready:22,used:23,cue:24,hint:25,total:26,wrong:27,period:28,window:29,count:30} as const;
export type BitActive={stage:number;round:number;pos:number;answer:number;lane:number;energy:number;age:number;used:number;hint:number};
export type BitRecords={cleared:boolean[];best:number[];wins:number[];losses:number[];active:BitActive|null};
export const opNames=['AND','OR','XOR','<<','>>'];
export const stageOps=['AND','OR','XOR','<<','>>','MIX','SHIFT','MIX'];
export const binary=(n:number)=>n.toString(2).padStart(5,'0').slice(-5);
const glyph:Record<string,string>={
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111',
 A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',J:'001001001101111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'111101101101111',P:'110101110100100',Q:'111101101111001',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
 '-':'000000111000000','_':'000000000000111','=':'000111000111000','/':'001001010100100','<':'001010100010001','>':'100010001010100','?':'111001011000010','!':'010010010000010',':':'000010000010000',' ':'000000000000000'
};
function pix(c:CanvasRenderingContext2D,s:string,x:number,y:number,col:string,scale=1){c.fillStyle=col;for(const ch of s.toUpperCase()){
 const a=glyph[ch]??glyph['?'];for(let i=0;i<15;i++)if(a[i]==='1')c.fillRect(x+(i%3)*scale,y+Math.floor(i/3)*scale,scale,scale);x+=scale*4;
}}
const extra:Record<string,string[]>={
 'か':['0010000','1111010','0011010','0101001','0101000','1001000','0010000'],
 'が':['0010101','1111000','0011010','0101001','0101000','1001000','0010000'],
 'ひ':['1100010','0100010','0100101','1000101','1000100','0100100','0011000'],
 'け':['0100100','0100100','1011111','1000100','1000100','1000100','0001000'],
 'だ':['0010101','1111100','0010110','0100000','0100100','1000100','1000011'],
 'へ':['0000000','0000000','0100000','1010000','0001000','0000100','0000010'],
 'え':['0011000','0000000','0111100','0001000','0011000','0101010','1000110'],
 'ば':['0100101','0100000','1011110','1000100','1001001','0001100','0000000'],
 'わ':['0010000','0011100','0110010','1010010','0010010','0010010','0010100'],
 'き':['0010000','1111110','0001000','1111110','0000100','0100000','0011100'],
 'ら':['0011000','0001000','0100000','0101100','0110010','0000010','0011100'],
 'は':['0100100','0100100','1011110','1000100','1001001','0001100','0000000'],
 'む':['0010000','1111100','0010010','0110001','1010000','0101001','0011110'],
 'や':['0010010','0010010','1111110','0100001','0100110','0010000','0010000'],
 'ろ':['0111100','0001000','0010000','0111100','1000010','0000010','0011100'],
 'と':['0100000','0100010','0010100','0011000','0100000','1000000','0111110'],
 'ビ':['0100101','0100000','0101000','0110000','0100000','0100000','0011111'],
 'ッ':['0000000','0000000','0100101','0010101','0000010','0000100','0011000'],
 'ロ':['1111110','1000010','1000010','1000010','1000010','1000010','1111110'],
 'シ':['1000100','0100001','0000010','1100010','0000100','0001000','1110000'],
 'ン':['1000000','0100001','0000010','0000100','0001000','0010000','1100000'],
 'そ':['0011100','0001000','0010000','1111110','0010000','0100000','0011100'],
 'れ':['0010000','1111100','0010010','0110100','1010100','0010101','0010010'],
 'っ':['0000000','0000000','0111000','1000100','0000100','0001000','0110000'],
 'ぶ':['0010101','0001000','0001000','0100100','1001010','0001001','0011000'],
 'で':['1111101','0001000','0010101','0010000','0010000','0010000','0001100'],
 'を':['0010000','1111110','0100000','0110101','0011110','0101010','0011110'],
 '！':['0001000','0001000','0001000','0001000','0001000','0000000','0001000']
};
export const bitLcdWords=['がくロ りかしつ','ビット かんそくしつ','A はじめる','かんそくしつ えらぶ','A けってい B もどる','ビット','かんそく','りょうほう1','どちらか1','ひとつだけ1','ひだりへ 0','みぎへ 0','A よむ','からぶり','まつ','わくまで まつ','いちじていし','せいこう！','かんそく せいこう！','じかんぎれ','よみちがい','かいすうぎれ','A もういちど'] as const;
export const hasBitKana=(s:string)=>[...s].every(ch=>hasLcdKana(ch)||Object.hasOwn(extra,ch)||Object.hasOwn(glyph,ch));
function words(c:CanvasRenderingContext2D,s:string,x:number,y:number,col:string,lang:number){
 if(lang===1){pix(c,s,x,y,col);return;}
 for(const ch of s){
  if(hasLcdKana(ch)&&ch!==' '){drawLcdKana(c,ch,x,y,col);x+=8;continue;}
  if(Object.hasOwn(extra,ch)){c.fillStyle=col;extra[ch].forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')c.fillRect(x+k,y+j,1,1);}));x+=8;continue;}
  if(ch===' '){x+=3;continue;}pix(c,ch,x,y+1,col);x+=4;
 }
}
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){c.fillStyle=col;c.fillRect(x,y,w,h);}
function outline(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){rect(c,col,x,y,w,1);rect(c,col,x,y+h-1,w,1);rect(c,col,x,y,1,h);rect(c,col,x+w-1,y,1,h);}
function token(c:CanvasRenderingContext2D,x:number,y:number,bit:number,p:{ink:string;zero:string;one:string;bg:string}){
 const ink=bit?p.one:p.zero;
 if(bit){rect(c,ink,x-2,y-4,5,9);rect(c,ink,x-4,y-2,9,5);}else{rect(c,ink,x-4,y-3,9,7);rect(c,ink,x-3,y-4,7,9);}
 pix(c,String(bit),x-1,y-2,p.bg);
}
const l=(a:readonly[string,string,string],lang:number)=>a[lang];
export function paintBit(c:CanvasRenderingContext2D,scene:BitScene,v:number[],choice:number,save:BitRecords,language:string,palette:BitPalette,paused:boolean){
 const lang=language==='ENGLISH'?1:language==='HIRAGANA'?2:0;
 const p=palette==='original'?{bg:'#14201b',panel:'#26372d',rail:'#657969',ink:'#e2f3ce',muted:'#a0ad8b',zero:'#a1b88e',one:'#e7f4c4',ok:'#e1e4ad',warn:'#ccd3b2',accent:'#f7ffdb'}:
 {bg:'#101e2d',panel:'#1c3a4c',rail:'#34566e',ink:'#f2f5da',muted:'#8dafbd',zero:'#7cd5df',one:'#f6be64',ok:'#9ae6bd',warn:'#ee857d',accent:'#c6fae1'};
 c.imageSmoothingEnabled=false;rect(c,p.bg,0,0,128,64);
 rect(c,p.panel,0,0,128,9);rect(c,p.rail,0,9,128,1);
 if(scene==='title'){
  words(c,l(['がくロ りかしつ','GAKURO LAB','がくロ りかしつ'],lang),3,1,p.ink,lang);
  pix(c,'BIT SIGNAL',24,15,p.one,2);pix(c,'SURVEY',40,28,p.zero,2);
  if(lang!==1)words(c,l(['ビット かんそくしつ','BIT SIGNAL SURVEY','ビット かんそくしつ'],lang),8,39,p.ink,lang);
  rect(c,p.rail,5,49,118,1);token(c,31,49,0,p);token(c,96,49,1,p);
  words(c,l(['A はじめる','A START','A はじめる'],lang),42,56,p.accent,lang);return;
 }
 if(scene==='select'){
  words(c,l(['かんそくしつ えらぶ','SELECT LAB','かんそくしつ えらぶ'],lang),3,1,p.ink,lang);
  let open=1;while(open<8&&save.cleared[open-1])open++;
  for(let i=0;i<8;i++){
   const x=3+(i%4)*31,y=13+Math.floor(i/4)*21;
   rect(c,p.panel,x,y,29,18);outline(c,i===choice?p.one:p.rail,x,y,29,18);
   pix(c,String(i+1),x+3,y+3,i<open?p.ink:p.muted);
   pix(c,i<open?stageOps[i]:'LOCK',x+3,y+10,i<open?p.zero:p.muted);
   if(save.cleared[i])pix(c,'V',x+22,y+2,p.ok);
  }
  words(c,l(['A けってい B もどる','A CHOOSE  B BACK','A けってい B もどる'],lang),4,57,p.ink,lang);return;
 }
 const phase=v[bf.phase],n=v[bf.pos],x=v[bf.x],lane=v[bf.lane],ready=!!v[bf.ready];
 words(c,l(['ビット','TASK','かんそく'],lang),3,1,p.ink,lang);
 pix(c,`${v[bf.round]+1}/${v[bf.total]}`,lang===1?24:37,2,p.zero);
 pix(c,`LAB ${v[bf.stage]+1}`,52,2,p.muted);
 for(let i=0;i<3;i++){outline(c,p.rail,108+i*6,2,5,5);if(i<v[bf.energy])rect(c,p.ok,109+i*6,3,3,3);}
 // Formula and answer are position-based, and the current blank is underlined.
 pix(c,`${binary(v[bf.lhs])} ${opNames[v[bf.op]]} ${binary(v[bf.rhs])}`,4,13,p.ink);
 pix(c,'=',61,13,p.muted);
 for(let i=0;i<5;i++){
  const b=4-i,xx=76+i*8,done=b<n||(phase===2&&v[bf.reason]===1&&b===n);
  rect(c,p.panel,xx-1,11,6,10);
  pix(c,done?String((v[bf.answer]>>b)&1):'_',xx,13,done?(phase===2&&b===n?p.warn:p.zero):p.muted);
  if(n<5&&b===n)rect(c,p.one,xx-1,20,6,1);
 }
 rect(c,p.rail,0,22,128,1);
 for(let row=0;row<2;row++){
  const y=32+row*14;
  rect(c,p.panel,2,y-6,124,12);
  for(let q=5;q<123;q+=6)rect(c,p.rail,q,y,3,1);
  outline(c,ready&&lane===row?p.ok:p.rail,75,y-6,21,12);
  if(lane===row){rect(c,p.one,2,y-5,2,11);rect(c,p.one,5,y-2,3,5);rect(c,p.one,8,y-1,1,3);}
  token(c,x,y,row?v[bf.bottom]:v[bf.top],p);
  if(ready&&lane===row){rect(c,p.ok,97,y-1,3,3);rect(c,p.ok,101,y-1,2,3);}
 }
 rect(c,p.rail,0,53,128,1);
 const roman=v[bf.hint]?['BOTH 1','EITHER 1','ONLY ONE 1','LEFT FILL 0','RIGHT FILL 0'][v[bf.op]]:ready?'A READ BIT':v[bf.cue]===2?'EMPTY READ':'WAIT FOR WINDOW';
 const jp=v[bf.hint]?['りょうほう1','どちらか1','ひとつだけ1','ひだりへ 0','みぎへ 0'][v[bf.op]]:ready?'A よむ':v[bf.cue]===2?'からぶり':'わくまで まつ';
 const kana=v[bf.hint]?['りょうほう1','どちらか1','ひとつだけ1','ひだりへ 0','みぎへ 0'][v[bf.op]]:ready?'A よむ':v[bf.cue]===2?'からぶり':'わくまで まつ';
 words(c,l([jp,roman,kana],lang),4,56,ready?p.ok:p.ink,lang);
 if(phase||paused){
  rect(c,p.bg,14,25,100,27);outline(c,phase===1?p.ok:phase===2?p.warn:p.one,14,25,100,27);
  const label=paused?(['いちじていし','PAUSED','いちじていし'] as const):phase===1?(['せいこう！','SUCCESS!','せいこう！'] as const):phase===3?(['じかんぎれ','TIME OVER','じかんぎれ'] as const):v[bf.reason]===1?(['よみちがい','WRONG BIT','よみちがい'] as const):(['かいすうぎれ','NO READS','かいすうぎれ'] as const);
  words(c,l(label,lang),phase===1?32:25,29,phase===1?p.ok:p.ink,lang);
  if(phase===2&&v[bf.reason]===1){pix(c,'=',30,41,p.muted);pix(c,binary(v[bf.target]),36,41,p.zero);}
  else if(phase===1)pix(c,`SCORE ${v[bf.score]}`,28,41,p.zero);
  else words(c,l(['A もういちど','A RETRY','A もういちど'],lang),25,41,p.ink,lang);
 }
}
