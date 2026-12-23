import {drawLcdKana,hasLcdKana} from '../lcdKana';

export const fields={phase:0,stage:1,row:2,opt:3,tokens:4,parcels:5,limit:6,mistakes:7,ticks:8,age:9,paused:10,cue:11,score:12,units:13,goal:16,count:19} as const;
export type LotCore={lot_begin(stage:number,deadline:number):void;lot_tick(mask:number):number;lot_timeout():number;lot_get(field:number):number};
export type LotPalette='original'|'pocket'|'mono';
export type LotScreen='title'|'route'|'board';
const own:Record<string,readonly string[]>={
 'ず':['0001010','1111101','0001000','0011000','0101000','0010000','0100000'],
 'と':['0100000','0100000','0101100','0110000','1000000','1000000','0111110'],
 'わ':['0100000','0101100','1100010','0110001','1100001','0100010','0101100'],
 'む':['0100000','1111110','0100000','1111001','1011000','0111001','0011110'],
 'や':['0100100','0101000','1111110','1001001','0010001','0010000','0001000'],
 'ら':['0111000','0000000','0100000','0111100','0000010','0000010','0111100'],
 'か':['0100000','0100100','1110010','0101001','1001001','1010000','0100000'],
 'け':['1000100','1000100','1011111','1000100','1000100','1000100','0001000'],
 'っ':['0000000','0000000','0000000','0011100','0100010','0000010','0001100'],
 'ば':['1001010','1011101','1001000','1001010','1011101','1011010','0011000'],
 'は':['1001000','1001000','1011110','1001000','1011100','1011010','0011000'],
 'え':['0010000','0001000','1111100','0001000','0010000','0111000','1000111'],
 'ぶ':['0010101','0001000','0010000','0001000','1000010','1001001','0011000'],
 'き':['0010000','1111110','0010000','0111111','0001000','0100000','0011100'],
 'ろ':['0111100','0001000','0010000','0100000','1111100','0000010','0011100'],
 'が':['0100110','0100000','1110010','0101001','1001001','1010000','0100000'],
 'ぱ':['1001010','1011101','1001010','1001000','1011101','1011010','0011000'],
};
// Owned 3×5 LCD atlas. No system font is used in a gameplay image.
const digits:Readonly<Record<string,number>>={
 '0':0b111101101101111,'1':0b010110010010111,'2':0b111001111100111,'3':0b111001111001111,'4':0b101101111001001,
 '5':0b111100111001111,'6':0b111100111101111,'7':0b111001001001001,'8':0b111101111101111,'9':0b111101111001111,
 A:0b010101111101101,B:0b110101110101110,C:0b111100100100111,D:0b110101101101110,E:0b111100110100111,
 F:0b111100110100100,G:0b111100101101111,H:0b101101111101101,I:0b111010010010111,J:0b001001001101111,
 K:0b101101110101101,L:0b100100100100111,M:0b101111111101101,N:0b101111111111101,O:0b111101101101111,
 P:0b110101110100100,Q:0b111101101111001,R:0b110101110101101,S:0b111100111001111,T:0b111010010010010,
 U:0b101101101101111,V:0b101101101101010,W:0b101101111111101,X:0b101101010101101,Y:0b101101010010010,Z:0b111001010100111,
 '/':0b001001010100100,'-':0b000000111000000,'<':0b001010100010001,'>':0b100010001010100,'!':0b010010010000010,
};
export const artSupplyLotMissingKana=[...'ずこうはこすすむえらぶきろくのこりかみいとこものけっていちがうせいこうおわりやりなおしていし'].filter(ch=>!own[ch]&&!hasLcdKana(ch));
const pack=[[1,3],[2,4],[1,3]], fee=[[2,4],[2,3],[1,3]];
export function paintArtSupplyLot(g:CanvasRenderingContext2D,opt:{screen:LotScreen;stage:number;best:number;en:boolean;palette:LotPalette;core:LotCore;cueAt:number;cue:number}){
 const {screen,stage,best,en,palette,core,cueAt}=opt, n=core.lot_get;
 const p=palette==='pocket'
  ?{base:'#15292d',board:'#29454a',ink:'#fff1c2',cool:'#b2ddd3',pop:'#f7ba72',alert:'#ffadba',muted:'#658e8b',shadow:'#0b2026'}
  :{base:'#1b271f',board:'#324336',ink:'#eef1bf',cool:'#c6d6ae',pop:'#e4ebc2',alert:'#f8f9db',muted:'#9cac91',shadow:'#131d17'};
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,c=p.ink)=>{
  g.fillStyle=c;
  [...s].forEach((ch,i)=>{const code=digits[ch]??0;for(let d=0;d<15;d++)if((code>>(14-d))&1)g.fillRect(x+i*4+d%3,y+1+Math.floor(d/3),1,1);});
 };
 const label=(jp:string,eng:string,x:number,y:number,c=p.ink)=>{
  if(en){text(eng,x,y,c);return;}
  [...jp].forEach((ch,i)=>{
   const px=x+i*8;
   if(own[ch]) own[ch].forEach((r,dy)=>[...r].forEach((dot,dx)=>{if(dot==='1')rect(px+dx,y+dy,1,1,c);}));
   else drawLcdKana(g,ch,px,y,c);
  });
 };
 const line=(x:number,y:number,w:number)=>rect(x,y,w,1,p.muted);
 const icon=(kind:number,x:number,y:number,c:string)=>{
  if(kind===0){rect(x+2,y,7,9,c);rect(x,y+2,7,9,p.shadow);rect(x+1,y+3,5,7,c);rect(x+2,y+5,3,1,p.shadow);rect(x+2,y+7,3,1,p.shadow);}
  if(kind===1){rect(x+1,y+2,8,6,c);rect(x+3,y,4,10,c);rect(x+3,y+3,4,4,p.shadow);rect(x+7,y+8,4,1,c);}
  if(kind===2){rect(x+1,y+1,8,9,c);rect(x+3,y+3,4,5,p.shadow);rect(x+5,y,1,8,p.shadow);rect(x+8,y+9,3,1,c);}
 };
 const packet=(x:number,y:number,w:number,h:number,c:string)=>{rect(x,y,w,h,c);rect(x+1,y+1,w-2,h-2,p.board);rect(x+2,y+2,w-4,1,c);rect(x+(w>>1),y+3,1,h-4,c);};
 g.imageSmoothingEnabled=false;
 rect(0,0,128,64,p.base);
 if(screen!=='board'){
  for(let x=0;x<128;x+=4){rect(x,1,2,1,p.muted);rect(x,62,2,1,p.muted);}
  if(screen==='title'){
   label('ずこう','ART SUPPLY',28,7);
   label('はこ','DELIVERY',53,17,p.pop);
   line(12,28,104);
   for(let j=0;j<3;j++){
    packet(30+j*24,34,20,14,p.cool);icon(j,35+j*24,36,p.ink);
   }
   label('すすむ','A CONTINUE',53,53,p.cool);text('A',44,53,p.ink);
  }else{
   label('えらぶ','CHOOSE ORDER',16,6);
   text('<   '+String(stage).padStart(2,'0')+'   >',42,25,p.pop);
   label('きろく','BEST',9,40,p.cool);
   text(String(best),73,40,p.ink);label('すすむ','A START',49,53);
  }
  return;
 }
 rect(1,1,126,10,p.board);
 label('のこり','LEFT',3,2,p.cool);text(String(n(fields.tokens)),28,2);
 label('はこ','BOX',42,2,p.cool);text(n(fields.parcels)+'/'+n(fields.limit),60,2);
 for(let j=0;j<3;++j)rect(91+4*j,3,3,4,j<n(fields.mistakes)?p.alert:p.muted);
 if(n(fields.ticks)>=0)text(String(Math.ceil(n(fields.ticks)/30)),109,2,p.pop);
 else text('---',108,2,p.muted);
 const captions=[['かみ','PAPER'],['いと','TWINE'],['こもの','CLIPS']];
 for(let j=0;j<3;j++){
  const y=13+j*11,active=n(fields.row)===j,exact=n(fields.units+j)===n(fields.goal+j);
  rect(1,y,126,10,active?p.board:p.base);
  if(active)rect(2,y+2,2,6,p.ink);
  icon(j,6,y,exact?p.pop:p.cool);
  label(captions[j][0],captions[j][1],19,y+1);
  text(n(fields.units+j)+'/'+n(fields.goal+j),47,y+1,exact?p.pop:p.ink);
  if(exact){rect(64,y+5,2,1,p.ink);rect(66,y+3,1,2,p.ink);}
  for(let k=0;k<2;k++){
   const x=70+k*29,s=active&&n(fields.opt)===k;
   if(s){rect(x,y,27,10,p.pop);rect(x+1,y+1,25,8,p.shadow);}
   text(pack[j][k]+'/'+fee[j][k],x+2,y+1,s?p.ink:p.cool);
   if(n(fields.count+j*2+k)>0)rect(x+22,y+3,3,2,p.ink);
  }
 }
 line(2,47,124);
 if(n(fields.row)===3)rect(1,49,126,14,p.board);
 packet(7,50,12,10,n(fields.row)===3?p.pop:p.cool);
 label('けってい','A TO SEAL',23,52,n(fields.row)===3?p.pop:p.cool);
 for(let i=0;i<n(fields.parcels);i++)rect(69+i*6,53,4,5,p.cool);
 if(cueAt>n(fields.age)){
  const cue=opt.cue;
  if(cue===3||cue===5){rect(66,49,61,14,p.shadow);label('ちがう','CHECK!',71,52,p.alert);}
 }
 if(n(fields.phase)||n(fields.paused)){
  rect(19,21,90,27,p.pop);rect(20,22,88,25,p.shadow);
  const phase=n(fields.phase);
  const lines=phase===1?['せいこう','ORDER DONE']:phase===2?['おわり','TIME OVER']:phase===3?['やりなおし','TRY AGAIN']:['ていし','PAUSED'];
  label(lines[0],lines[1],35,28,p.ink);
  if(phase===1)text('SCORE '+n(fields.score),45,39,p.pop);
  else if(phase===3)text('X X X',52,39,p.alert);
 }
}
