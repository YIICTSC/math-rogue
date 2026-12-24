import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
export type CrownCore={crown_begin:(mode:number,seed:number)=>void;crown_end:()=>void;crown_step:(edge:number)=>number;crown_get:(field:number)=>number};
export type CrownPalette='original'|'pocket';
export type CrownScene='title'|'mode'|'field';
export const cf={phase:0,mode:1,turn:2,selected:3,cursor:4,chain:5,mustJump:6,turns:7,blackCaptures:8,whiteCaptures:9,black:10,white:11,blackKings:12,whiteKings:13,reason:14,from:15,to:16,age:17,aiWait:18,cue:19,hops:20,score:21,quiet:22,seed:23,crown:24,capture:25,crownsBlack:26,crownsWhite:27,board:32,legal:96,count:160} as const;
const extra:Readonly<Record<string,readonly string[]>>={
 'マ':['1111110','0000010','0000100','0001000','0101000','0010000','0001000'],
 'ロ':['1111110','1000010','1000010','1000010','1000010','1000010','1111110'],
 'チ':['0001100','0110000','0001000','1111110','0001000','0010000','0100000'],
 'ェ':['0000000','0000000','0000000','0111100','0001000','0001000','0111100'],
 'ッ':['0000000','0000000','0101010','0101010','0000010','0000100','0011000'],
 'カ':['0010000','1111110','0010010','0010010','0100010','0100010','1000100'],
 'ろ':['0111100','0001000','0010000','0111100','1000010','0000010','0011100'],
 'と':['0100000','0100000','0010100','0011000','0100000','1000000','0111110'],
 'か':['0010000','1111010','0011010','0101001','0101000','1001000','0010000'],
 'け':['0100100','0100100','1011111','1000100','1000100','1000100','0001000'],
 'ひ':['1100010','0100010','0100101','1000101','1000100','0100100','0011000'],
 'き':['0010000','1111110','0001000','1111110','0000100','0100000','0011100'],
 'ふ':['0011000','0001000','0001000','0100100','1001010','0001001','0011000'],
 'え':['0011000','0000000','0111100','0001000','0011000','0101010','1000110'],
 'ら':['0011000','0001000','0100000','0101100','0110010','0000010','0011100'],
 'ぶ':['0010101','0001000','0001000','0100100','1001010','0001001','0011000'],
 'わ':['0010000','0011100','0110010','1010010','0010010','0010010','0010100'],
 'ば':['0100101','0100000','1011110','1000100','1000100','1001001','0001100'],
 'は':['0100100','0100100','1011110','1000100','1000100','1001001','0001100'],
 'び':['1100101','0100000','0100100','1000101','1000100','0100100','0011000'],
 'ぺ':['0000101','0000101','0100000','1010000','0001000','0000100','0000010'],
 'ぼ':['0100101','0100000','1011110','1000100','1011110','1000101','0001100'],
 'が':['0010101','1111000','0011000','0101010','0101010','1001000','0010000'],
 'む':['0010000','1111100','0010010','0110001','1010000','0101001','0011110'],
 'な':['0010010','1110001','0010000','0101110','0100100','0010100','0011000'],
 'ね':['0010000','0011100','0110010','1010010','0010110','0011010','0010010'],
 'へ':['0000000','0000000','0100000','1010000','0001000','0000100','0000010'],
 'し':['0100000','0100000','0100000','0100000','0100001','0100010','0011100'],
 'づ':['0000101','0111000','1000100','0000100','0000100','0001000','0110000'],
 'パ':['0000101','0000101','0010100','0010100','0100010','0100010','1000001'],
 'ズ':['1110010','0010101','0010000','0100000','0110000','1001000','0000100'],
 'メ':['0000100','0100100','0010100','0011000','0010100','0100010','1000000'],
 'ニ':['0000000','0111110','0000000','0000000','0000000','1111111','0000000'],
 'ュ':['0000000','0000000','0000000','0111100','0000100','0000100','1111110'],
};
export const crownLcdWords=['マイクロ','チェッカー','おうかん','スタート','えらぶ','たいせん','ふたり','くろ','しろ','こま','とる','つづく','かち','まけ','ひきわけ','てばん','おわり','メニュー','はじめる','せんたく','きろく','つぎ','まつ','もどる'] as const;
export function hasCrownKana(s:string){return [...s].every(ch=>hasLcdKana(ch)||Object.hasOwn(extra,ch));}
function kana(ctx:CanvasRenderingContext2D,label:string,x:number,y:number,color:string){
 ctx.fillStyle=color;[...label].forEach((c,i)=>{
  if(hasLcdKana(c)){drawLcdKana(ctx,c,x+i*8,y,color);return;}
  extra[c]?.forEach((line,yy)=>{[...line].forEach((p,xx)=>{if(p==='1')ctx.fillRect(x+i*8+xx,y+yy,1,1);});});
 });
}
const letters:Record<string,string>={
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',
 'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'101111111111101','O':'111101101101111','P':'111101111100100','Q':'111101101011001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
 '-':'000000111000000','+':'000010111010000',':':'000010000010000','/':'001001010100100','>':'100010001010100','.':'000000000000010','!':'010010010000010',
};
function ascii(ctx:CanvasRenderingContext2D,word:string,x:number,y:number,color:string,scale=1){
 ctx.fillStyle=color;[...word.toUpperCase()].forEach((c,i)=>{const g=letters[c];if(g)for(let n=0;n<15;n++)if(g[n]==='1')ctx.fillRect(x+(i*4+n%3)*scale,y+Math.floor(n/3)*scale,scale,scale);});
}
const aw=(s:string,scale=1)=>Math.max(0,s.length*4-1)*scale;
export type CrownRecords={wins:number[];losses:number[];draws:number[];best:number[];local:number};
const palettes={
 original:{base:'#141819',edge:'#e1e5de',panel:'#303839',light:'#bfc7c0',dark:'#606967',outline:'#121719',black:'#f2f4ec',blackInk:'#151b1d',white:'#111718',whiteInk:'#eef1e9',active:'#fffdf1',mark:'#fffdf1',minor:'#c3c9c5'},
 pocket:{base:'#18263b',edge:'#d6ebec',panel:'#273c53',light:'#bdd7ce',dark:'#4d7480',outline:'#13283d',black:'#ffc95d',blackInk:'#704115',white:'#b1edff',whiteInk:'#234f77',active:'#fff1a8',mark:'#93f1cd',minor:'#9cc8d0'},
};
function fill(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function outline(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){fill(ctx,c,x,y,w,1);fill(ctx,c,x,y+h-1,w,1);fill(ctx,c,x,y,1,h);fill(ctx,c,x+w-1,y,1,h);}
function crownIcon(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,s=1){
 const glyph=['100010001','110111011','111111111','011111110','001111100','001111100','011111110'];
 ctx.fillStyle=c;glyph.forEach((line,yy)=>[...line].forEach((p,xx)=>{if(p==='1')ctx.fillRect(x+xx*s,y+yy*s,s,s);}));
}
function piece(ctx:CanvasRenderingContext2D,p:number,x:number,y:number,c:typeof palettes.original){
 const owner=(p>>1)&1,royal=(p&4)!==0,body=owner?c.black:c.white,ink=owner?c.blackInk:c.whiteInk;
 // Solid disk vs ring: hue is never required to distinguish teams.
 fill(ctx,c.outline,x+1,y,3,5);fill(ctx,c.outline,x,y+1,5,3);
 fill(ctx,body,x+1,y+1,3,3);fill(ctx,body,x+2,y,1,5);fill(ctx,body,x,y+2,5,1);
 if(owner)fill(ctx,ink,x+2,y+2,1,1);
 else{fill(ctx,ink,x+1,y+1,3,3);fill(ctx,body,x+2,y+2,1,1);}
 if(royal){fill(ctx,ink,x+1,y+1,1,1);fill(ctx,ink,x+3,y+1,1,1);fill(ctx,ink,x+1,y+3,3,1);fill(ctx,ink,x+2,y+2,1,1);}
}
function centered(ctx:CanvasRenderingContext2D,en:boolean,jp:string,latin:string,y:number,color:string,scale=1){
 if(en)ascii(ctx,latin,Math.floor((128-aw(latin,scale))/2),y,color,scale);
 else kana(ctx,jp,Math.floor((128-lcdKanaWidth(jp))/2),y,color);
}
export function paintCrown(ctx:CanvasRenderingContext2D,scene:CrownScene,v:number[],pick:number,records:CrownRecords,lang:string,palette:CrownPalette,localPause=false){
 const en=lang==='ENGLISH',c=palettes[palette]??palettes.original;
 ctx.imageSmoothingEnabled=false;fill(ctx,c.base,0,0,128,64);
 if(scene==='title'){
  fill(ctx,c.panel,3,3,122,58);outline(ctx,c.edge,3,3,122,58);
  crownIcon(ctx,c.active,55,10,2);
  if(en){centered(ctx,true,'','MICRO',28,c.edge,2);centered(ctx,true,'','CHECKERS',42,c.edge,1);}
  else{centered(ctx,false,'マイクロ','',28,c.edge);centered(ctx,false,'チェッカー','',38,c.edge);}
  if(en)ascii(ctx,'A START',50,54,c.active);else{ascii(ctx,'A',44,55,c.active);kana(ctx,'スタート',52,53,c.active);}
  return;
 }
 if(scene==='mode'){
  if(en)ascii(ctx,'CROWN PATH',43,4,c.edge);else kana(ctx,'せんたく',48,2,c.edge);
  for(let i=1;i<=3;i++){
   const yy=15+(i-1)*14;fill(ctx,i===pick?c.dark:c.panel,7,yy,114,12);if(i===pick)outline(ctx,c.active,7,yy,114,12);
   if(i===3){if(en)ascii(ctx,'2 PLAYERS',17,yy+4,c.edge);else kana(ctx,'ふたり',17,yy+3,c.edge);ascii(ctx,String(records.local),95,yy+4,c.active);}
   else{ascii(ctx,'CPU '+i,18,yy+4,c.edge);ascii(ctx,'W:'+records.wins[i-1],80,yy+4,c.active);}
  }
  return;
 }
 const ox=36,oy=4,s=7;
 fill(ctx,c.panel,0,0,33,64);fill(ctx,c.panel,95,0,33,64);
 outline(ctx,c.edge,ox-1,oy-1,58,58);
 for(let i=0;i<64;i++){
  const xx=ox+(i%8)*s,yy=oy+Math.floor(i/8)*s,p=v[cf.board+i]||0,legal=v[cf.legal+i]||0;
  fill(ctx,(i%8+Math.floor(i/8))%2?c.dark:c.light,xx,yy,s,s);
  if(p)piece(ctx,p,xx+1,yy+1,c);
  else if(v[cf.selected]>=0&&(legal&2))fill(ctx,c.mark,xx+2,yy+2,3,3);
  if(i===v[cf.selected])outline(ctx,c.active,xx,yy,7,7);
  if(i===v[cf.cursor]){
   const col=c.active;fill(ctx,col,xx,yy,2,1);fill(ctx,col,xx,yy,1,2);fill(ctx,col,xx+5,yy,2,1);fill(ctx,col,xx+6,yy,1,2);
   fill(ctx,col,xx,yy+6,2,1);fill(ctx,col,xx,yy+5,1,2);fill(ctx,col,xx+5,yy+6,2,1);fill(ctx,col,xx+6,yy+5,1,2);
  }
  if(i===v[cf.from]&&v[cf.hops]>0)fill(ctx,c.outline,xx+3,yy+3,1,1);
 }
 piece(ctx,3,3,4,c);piece(ctx,1,98,4,c);
 if(en){ascii(ctx,'BLACK',10,4,c.edge);ascii(ctx,'WHITE',105,4,c.edge);}
 else{kana(ctx,'くろ',11,3,c.edge);kana(ctx,'しろ',106,3,c.edge);}
 ascii(ctx,String(v[cf.black]).padStart(2,'0'),10,14,c.black,2);
 ascii(ctx,String(v[cf.white]).padStart(2,'0'),104,14,c.edge,2);
 crownIcon(ctx,c.minor,3,30);ascii(ctx,String(v[cf.blackKings]),16,31,c.edge);
 crownIcon(ctx,c.minor,98,30);ascii(ctx,String(v[cf.whiteKings]),111,31,c.edge);
 if(v[cf.turn]===1)outline(ctx,c.active,1,1,31,25);else outline(ctx,c.active,96,1,31,25);
 if(en){ascii(ctx,'TURN',4,40,c.minor);ascii(ctx,String(v[cf.turns]+1),4,49,c.edge,1);}
 else{kana(ctx,'てばん',4,38,c.minor);ascii(ctx,String(v[cf.turns]+1),5,49,c.edge,1);}
 const status=v[cf.chain]?'つづく':v[cf.mustJump]?'とる':v[cf.selected]>=0?'つぎ':'こま';
 const latin=v[cf.chain]?'CHAIN':v[cf.mustJump]?'JUMP':v[cf.selected]>=0?'MOVE':'PICK';
 if(v[cf.turn]===0&&v[cf.mode]!==3){ascii(ctx,'CPU',102,40,c.active);if(!en)kana(ctx,'まつ',102,49,c.minor);}
 else if(en)ascii(ctx,latin,99,42,c.active);
 else kana(ctx,status,99,40,c.active);
 if(localPause||v[cf.phase]){
  fill(ctx,c.base,20,18,88,28);outline(ctx,c.active,20,18,88,28);
  if(localPause){centered(ctx,en,'メニュー','PAUSE',25,c.edge);}
  else if(v[cf.phase]===1||v[cf.phase]===2){
   const won=v[cf.phase]===1;
   if(v[cf.mode]===3){centered(ctx,en,won?'くろ':'しろ',won?'BLACK':'WHITE',23,c.active);centered(ctx,en,'かち','WIN',34,c.edge);}
   else centered(ctx,en,won?'かち':'まけ',won?'CLEAR':'LOSE',28,c.active,en?2:1);
  }else centered(ctx,en,v[cf.phase]===3?'ひきわけ':'おわり',v[cf.phase]===3?'DRAW':'END',28,c.edge);
 }
}
