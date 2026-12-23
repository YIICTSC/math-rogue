import {drawLcdKana,hasLcdKana} from '../lcdKana';

export type HeightCore={height_begin(stage:number,ticks:number):void;height_step(held:number,edge:number):number;height_end():number;height_get(field:number):number};
export type HeightPalette='original'|'pocket'|'mono';
export type HeightScene='title'|'route'|'field';
export const hf={phase:0,stage:1,passed:2,needed:3,miss:4,x:5,y:6,gate:7,cloud:8,pass:9,left:10,age:11,pause:12,cue:13,score:14,inside:15,rest:16} as const;

const glyphs:Readonly<Record<string,readonly string[]>>={
 'れ':['0100000','0100010','1110100','0111100','1101010','0101001','0100010'],
 'か':['0100000','0100100','1110010','0101001','1001001','1010000','0100000'],
 'は':['1001000','1001000','1011110','1001000','1011100','1011010','0011000'],
 'と':['0100000','0100000','0101100','0110000','1000000','1000000','0111110'],
 'わ':['0100000','0101100','1100010','0110001','1100001','0100010','0101100'],
 'え':['0010000','0001000','1111100','0001000','0010000','0111000','1000111'],
 'ら':['0111000','0000000','0100000','0111100','0000010','0000010','0111100'],
 'ぶ':['0010101','0001000','0010000','0001000','1000010','1001001','0011000'],
 'む':['0100000','1111110','0100000','1111001','1011000','0111001','0011110'],
};
const latin:Readonly<Record<string,number>>={
 '0':0b111101101101111,'1':0b010110010010111,'2':0b111001111100111,'3':0b111001111001111,'4':0b101101111001001,
 '5':0b111100111001111,'6':0b111100111101111,'7':0b111001001001001,'8':0b111101111101111,'9':0b111101111001111,
 A:0b010101111101101,B:0b110101110101110,C:0b111100100100111,D:0b110101101101110,E:0b111100110100111,
 F:0b111100110100100,G:0b111100101101111,H:0b101101111101101,I:0b111010010010111,J:0b001001001101111,
 K:0b101101110101101,L:0b100100100100111,M:0b101111111101101,N:0b101111111111101,O:0b111101101101111,
 P:0b110101110100100,Q:0b111101101111001,R:0b110101110101101,S:0b111100111001111,T:0b111010010010010,
 U:0b101101101101111,V:0b101101101101010,W:0b101101111111101,X:0b101101010101101,Y:0b101101010010010,Z:0b111001010100111,
 '/':0b001001010100100,'-':0b000000111000000,'<':0b001010100010001,'>':0b100010001010100,'=':0b000111000111000,
};
const words={
 cloud:['くも','CLOUD'],gate:['ゲート','GATE'],title:['くものたかさ','CLOUD HEIGHT'],flight:['かんり','CONTROL'],
 choose:['えらぶ','CHOOSE ROUTE'],go:['すすむ','CONTINUE'],clear:['とおれた','CLEAR'],time:['おわり','TIME OVER'],
 crash:['もどる','LANDED'],wait:['まつ','PAUSED'],ready:['はじめ','START'],
} as const;
export const heightMissingKana=Object.values(words).flatMap(([j])=>[...j].filter(ch=>!glyphs[ch]&&!hasLcdKana(ch)));
export function paintHeight(g:CanvasRenderingContext2D,scene:HeightScene,c:HeightCore,course:number,best:number,english:boolean,palette:HeightPalette,blink:number){
 const n=c.height_get;
 const p=palette==='pocket'
  ?{sky:'#172d4d',low:'#214e62',dark:'#15263b',fog:'#457c8b',cloud:'#99dbd4',ink:'#fff1c2',paper:'#fbbe62',gate:'#70d1db',warn:'#ff93a5'}
  :{sky:'#1d2c24',low:'#293e30',dark:'#132019',fog:'#516b53',cloud:'#a4b795',ink:'#eff2c9',paper:'#dbe6aa',gate:'#a8ba95',warn:'#f2ead3'};
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 const ascii=(s:string,x:number,y:number,col=p.ink)=>{for(const [i,ch] of [...s].entries()){const mask=latin[ch]??0;for(let k=0;k<15;++k)if((mask>>(14-k))&1)rect(x+i*4+k%3,y+Math.floor(k/3),1,1,col);}};
 const label=(id:keyof typeof words,x:number,y:number,col=p.ink)=>{
  const [jp,en]=words[id];if(english){ascii(en,x,y+1,col);return;}
  for(const [i,ch] of [...jp].entries()){const a=glyphs[ch];if(a)for(const [dy,row] of a.entries())for(let dx=0;dx<7;++dx){if(row[dx]==='1')rect(x+i*8+dx,y+dy,1,1,col);}
   else drawLcdKana(g,ch,x+i*8,y,col);}
 };
 const cloud=(x:number,y:number,col:string)=>{rect(x+4,y-3,7,3,col);rect(x+12,y-2,4,2,col);rect(x,y,19,4,col);rect(x+3,y+4,14,1,col);};
 const plane=(x:number,y:number,col:string)=>{rect(x-7,y-4,6,2,col);rect(x-3,y-2,7,2,col);rect(x-7,y,14,1,col);rect(x-4,y+1,8,1,col);rect(x-2,y+2,4,2,col);rect(x-1,y+4,2,1,col);rect(x-4,y-1,3,1,p.dark);};
 g.imageSmoothingEnabled=false;rect(0,0,128,64,p.sky);rect(0,50,128,14,p.low);
 const scroll=scene==='field'?n(hf.x)+19*n(hf.passed):0;
 for(let i=0;i<9;++i){const x=(24*i+152-(scroll>>1))%128,y=11+(i*17)%42;rect(x,y,4+i%5,1,p.fog);}
 if(scene!=='field'){
  cloud(6,39,p.cloud);cloud(97,43,p.fog);plane(67,42,p.paper);
  if(scene==='title'){label('title',38,8);label('flight',49,19,p.cloud);label('go',62,54,p.gate);ascii('A',54,55);}
  else {label('choose',17,10);ascii('< '+String(course).padStart(2,'0')+' >',49,27,p.paper);ascii('BEST '+best,10,54,p.cloud);label('ready',83,54);}
  return;
 }
 const y=n(hf.y),x=n(hf.x),a=n(hf.gate),cloudY=n(hf.cloud),tag=n(hf.pass),passed=n(hf.passed);
 rect(0,0,128,10,p.dark);rect(0,10,128,1,p.fog);
 label('cloud',3,2,p.cloud);label('gate',63,2,p.gate);ascii(String(passed)+'/'+n(hf.needed),106,3,p.ink);
 if(n(hf.left)>=0)ascii(String(Math.ceil(n(hf.left)/30)),87,3,p.ink);
 for(let j=0;j<3;++j){const yy=18+j*16;
  rect(2,yy,3,1,p.cloud);for(let bx=7;bx<70;bx+=7)rect(bx,yy,3,1,p.fog);
  rect(110,yy,4,1,p.fog);
 }
 for(let bx=58;bx<75;bx+=4)rect(bx,cloudY,2,1,p.ink);
 cloud(39,cloudY-4,p.cloud);rect(44,cloudY+1,8,1,p.dark);rect(52,cloudY,5,1,p.ink);
 const above=Math.max(11,a-8),below=Math.min(57,a+8);
 rect(74,11,25,above-11,p.dark);rect(74,below,25,57-below,p.dark);
 rect(75,11,22,Math.max(0,above-12),p.fog);rect(75,below,22,Math.max(0,56-below),p.fog);
 for(let yy=12;yy<57;++yy)if(yy<a-7||yy>a+7)for(let xx=76;xx<98;xx+=4)if((yy+xx)%7===0)rect(xx,yy,2,1,p.low);
 rect(74,a-8,25,1,p.gate);rect(74,a+7,25,1,p.gate);
 for(let j=0;j<4;++j){rect(78+j*5,a-6,2,2,p.gate);rect(78+j*5,a+4,2,2,p.gate);}
 rect(100,a-3,5,2,p.paper);rect(104,a-4,3,5,p.paper);
 if(n(hf.inside))rect(97,a-6,2,12,p.ink);
 if(n(hf.rest)>0)cloud(x-10,y-3,p.fog);
 else {plane(x,y,p.paper);if(x>18)rect(x-14,y,5,1,p.gate);}
 rect(0,57,128,7,p.dark);
 for(let j=0;j<3;++j){const xx=3+j*5;rect(xx,59,3,3,j<n(hf.miss)?p.warn:p.fog);}
 if(tag) {ascii(tag===1?'A':'B',52,58,p.paper);ascii(tag===1?'>=':'<',58,58,p.paper);}
 if(blink===5)rect(30,60,10,1,p.warn);
 for(let j=0;j<n(hf.needed);++j){rect(99+j*6,59,4,3,j<passed?p.paper:p.fog);}
 const phase=n(hf.phase);
 if(phase||n(hf.pause)){rect(19,17,90,28,p.gate);rect(20,18,88,26,p.dark);
  label(phase===1?'clear':phase===2?'time':phase===3?'crash':'wait',38,23);
  if(phase===1)ascii('SCORE '+n(hf.score),41,35,p.paper);
  if(phase===3)ascii('X X X',51,35,p.warn);
 }
}
