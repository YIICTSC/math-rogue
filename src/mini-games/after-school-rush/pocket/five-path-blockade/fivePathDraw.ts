import {drawLcdKana,hasLcdKana} from '../lcdKana';
export type FivePalette='original'|'pocket';
export type FiveScene='title'|'select'|'field';
export type FiveCore={five_begin:(mode:number,stage:number,seed:number)=>void;five_step:(edge:number)=>void;five_restore:(from:number)=>number;five_end:()=>void;five_get:(field:number)=>number};
export type FiveRecords={cleared:boolean[];best:number[];wins:number[];losses:number[];draws:number[];classic:number[];active:{stage:number;seed:number;moves:number[]}|null};
export const ff={phase:0,mode:1,stage:2,turn:3,moves:4,score:5,cursor:6,selected:7,hole:8,legal:9,graph:10,from:11,to:12,reason:13,cue:14,age:15,wait:16,visit:17,seed:18,board:20,history:25,count:89} as const;
export const points=[[15,15],[57,15],[36,33],[15,51],[57,51]] as const;
export const pairs=[[0,1],[0,3],[1,4],[3,4],[0,2],[1,2],[2,3],[2,4]] as const;
const extra:Record<string,readonly string[]>={
 'ふ':['0011000','0001000','0001000','0100100','1001010','0001001','0011000'],
 'か':['0010000','1111010','0011010','0101001','0101000','1001000','0010000'],
 'け':['0100100','0100100','1011111','1000100','1000100','1000100','0001000'],
 'ひ':['1100010','0100010','0100101','1000101','1000100','0100100','0011000'],
 'き':['0010000','1111110','0001000','1111110','0000100','0100000','0011100'],
 'え':['0011000','0000000','0111100','0001000','0011000','0101010','1000110'],
 'ら':['0011000','0001000','0100000','0101100','0110010','0000010','0011100'],
 'ぶ':['0010101','0001000','0001000','0100100','1001010','0001001','0011000'],
 'わ':['0010000','0011100','0110010','1010010','0010010','0010010','0010100'],
 'ば':['0100101','0100000','1011110','1000100','1000100','1001001','0001100'],
 'ご':['0010101','1111000','0000100','0001000','0100000','1000000','0111110'],
 'は':['0100100','0100100','1011110','1000100','1000100','1001001','0001100'],
 'へ':['0000000','0000000','0100000','1010000','0001000','0000100','0000010'],
 'む':['0010000','1111100','0010010','0110001','1010000','0101001','0011110'],
 'や':['0010010','0010010','1111110','0100001','0100110','0010000','0010000'],
 'ろ':['0111100','0001000','0010000','0111100','1000010','0000010','0011100'],
 'と':['0100000','0100000','0010100','0011000','0100000','1000000','0111110'],
 'ぼ':['0100101','0100000','1011110','1000100','1011110','1000101','0001100'],
 'ゆ':['0100100','0100100','0111110','1100101','1000101','0001001','0011100'],
 'だ':['0010101','1111100','0010110','0100000','0100100','1000100','1000011'],
 'ぐ':['0000101','0001000','0010000','0100000','0010000','0001000','0000100'],
 'づ':['0000101','0111000','1000100','0000100','0000100','0001000','0110000'],
 'ず':['0001101','1111110','0001000','0011100','0101100','0010100','0001000'],
 'ポ':['0000101','0000101','0010000','1111100','0010000','1010100','0010000'],
 'ン':['1000000','0100001','0000010','0000100','0001000','0010000','1100000'],
 'ハ':['0000000','0010100','0010100','0100010','0100010','1000001','1000001'],
 'ウ':['0010000','1111110','1000010','0000010','0000100','0001000','0110000'],
 'キ':['0010000','0111110','0001000','1111111','0000100','0000100','0000010'],
};
const letters:Record<string,string>={
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',
 'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'101111111111101','O':'111101101101111','P':'111101111100100','Q':'111101101011001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
 '-':'000000111000000','/':'001001010100100',':':'000010000010000','+':'000010111010000','!':'010010010000010','>':'100010001010100','<':'001010100010001',
};
export const fiveLcdWords=['ポンハウキ','いつつみち','ふさぎあい','えらぶ','つづき','じゆう','ふたり','かち','まけ','ひきわけ','おわり','まつ','うごかす','こま','あいて','きみ','てばん','やすみ','じかん','もどる','きろく','つぎ','まだ','あき','くうせき','ふさぐ','もういちど','せんたく','はじめる'] as const;
export function hasFiveKana(s:string){return [...s].every(ch=>hasLcdKana(ch)||Object.hasOwn(extra,ch));}
const palettes={
 original:{base:'#161b1a',panel:'#29312d',edge:'#87958b',line:'#a0afa6',light:'#f0f5ed',dark:'#0c110e',solid:'#e0e9e1',ring:'#e4eee2',ink:'#19231d',focus:'#fffdf1',active:'#f3f5e4',minor:'#a8b8ad'},
 pocket:{base:'#122a3a',panel:'#25465b',edge:'#456b79',line:'#6f98aa',light:'#d7ece7',dark:'#0b2330',solid:'#ffcf75',ring:'#8fe9e5',ink:'#573d25',focus:'#fff3b6',active:'#b6f1a3',minor:'#9fccc8'},
};
type P=typeof palettes.original;
const fill=(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function frame(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number){fill(c,color,x,y,w,1);fill(c,color,x,y+h-1,w,1);fill(c,color,x,y,1,h);fill(c,color,x+w-1,y,1,h);}
function ascii(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,scale=1){c.fillStyle=color;[...s.toUpperCase()].forEach((ch,i)=>{const g=letters[ch];if(g)for(let j=0;j<15;j++)if(g[j]==='1')c.fillRect(x+(i*4+j%3)*scale,y+Math.floor(j/3)*scale,scale,scale);});}
function kana(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string){[...s].forEach((ch,i)=>{if(hasLcdKana(ch)){drawLcdKana(c,ch,x+i*8,y,color);return;}c.fillStyle=color;extra[ch]?.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')c.fillRect(x+i*8+k,y+j,1,1);}));});}
function words(c:CanvasRenderingContext2D,lang:string,en:string,ja:string,x:number,y:number,color:string){if(lang==='ENGLISH')ascii(c,en,x,y+1,color);else kana(c,ja,x,y,color);}
function line(c:CanvasRenderingContext2D,color:string,x1:number,y1:number,x2:number,y2:number){let x=x1,y=y1,dx=Math.abs(x2-x1),sx=x<x2?1:-1,dy=-Math.abs(y2-y1),sy=y<y2?1:-1,e=dx+dy;c.fillStyle=color;while(true){c.fillRect(x,y,1,1);if(x===x2&&y===y2)return;const p=2*e;if(p>=dy){e+=dy;x+=sx;}if(p<=dx){e+=dx;y+=sy;}}}
function diamond(c:CanvasRenderingContext2D,color:string,x:number,y:number,r:number,solid:boolean){for(let j=-r;j<=r;j++){const w=r-Math.abs(j);if(solid)fill(c,color,x-w,y+j,w*2+1,1);else{fill(c,color,x-w,y+j,1,1);fill(c,color,x+w,y+j,1,1);}}}
function stone(c:CanvasRenderingContext2D,p:P,who:number,x:number,y:number,r=4){if(who===1){diamond(c,p.dark,x,y,r+1,true);diamond(c,p.solid,x,y,r,true);fill(c,p.ink,x,y-1,1,3);}
 else if(who===2){fill(c,p.dark,x-r-1,y-r-1,r*2+3,r*2+3);frame(c,p.ring,x-r,y-r,r*2+1,r*2+1);frame(c,p.ring,x-r+1,y-r+1,r*2-1,r*2-1);fill(c,p.ring,x,y,1,1);}
 else{fill(c,p.dark,x-4,y-4,9,9);frame(c,p.line,x-4,y-4,9,9);fill(c,p.active,x-1,y-1,3,3);}}
function bracket(c:CanvasRenderingContext2D,color:string,x:number,y:number){
 for(const ox of [-7,7])for(const oy of [-7,7]){fill(c,color,x+ox+(ox<0?0:-2),y+oy,3,1);fill(c,color,x+ox,y+oy+(oy<0?0:-2),1,3);}
}
function board(c:CanvasRenderingContext2D,p:P,g:number,b:number[],cursor=-1,selected=-1,legal=0){
 for(let i=0;i<8;i++)if(g&(1<<i)){const [a,z]=pairs[i],u=points[a],v=points[z];line(c,p.line,u[0],u[1],v[0],v[1]);}
 for(let i=0;i<5;i++){const [x,y]=points[i];stone(c,p,b[i]??0,x,y);
  if(legal&(1<<i)){fill(c,p.active,x-1,y+7,3,1);}
  if(i===selected){frame(c,p.active,x-7,y-7,15,15);}
  if(i===cursor)bracket(c,p.focus,x,y);
 }
}
export function paintFive(ctx:CanvasRenderingContext2D,scene:FiveScene,v:number[],choice:number,r:FiveRecords,lang:string,palette:FivePalette,paused:boolean){
 const p=palettes[palette]??palettes.original;ctx.imageSmoothingEnabled=false;
 fill(ctx,p.base,0,0,128,64);frame(ctx,p.edge,0,0,128,64);
 if(scene==='title'){
  if(lang==='ENGLISH'){ascii(ctx,'FIVE-PATH',48,6,p.light,1);ascii(ctx,'BLOCKADE',48,15,p.solid,1);}
  else{kana(ctx,'ポンハウキ',49,5,p.light);kana(ctx,'いつつみち',49,15,p.solid);}
  // Draw the same owned graph using an original miniature geometric mark.
  ctx.save();ctx.translate(-1,4);ctx.scale(.58,.67);board(ctx,p,254,[1,2,0,1,2]);ctx.restore();
  words(ctx,lang,'BLOCK','ふさぎあい',50,29,p.light);ascii(ctx,'A START',50,43,p.active);
  ascii(ctx,String(r.cleared.filter(Boolean).length)+'/8',50,53,p.minor);return;
 }
 if(scene==='select'){
  words(ctx,lang,'SELECT','えらぶ',5,4,p.light);ascii(ctx,'A / B',100,5,p.minor);
  for(let i=0;i<8;i++){
   const x=5+(i%4)*30,y=15+Math.floor(i/4)*18,open=i===0||r.cleared[i-1];
   fill(ctx,choice===i?p.edge:p.panel,x,y,28,16);frame(ctx,choice===i?p.focus:p.edge,x,y,28,16);
   ascii(ctx,String(i+1),x+4,y+5,open?p.light:p.minor);
   if(r.cleared[i])ascii(ctx,'OK',x+14,y+5,p.active);else if(!open)ascii(ctx,'-',x+18,y+5,p.minor);
  }
  words(ctx,lang,'CPU','じゆう',6,53,choice===8?p.active:p.minor);
  words(ctx,lang,'2P','ふたり',68,53,choice===9?p.active:p.minor);
  if(choice>=8)frame(ctx,p.focus,choice===8?3:65,50,58,12);
  return;
 }
 fill(ctx,p.panel,73,2,53,60);fill(ctx,p.edge,72,1,1,62);
 const mode=v[ff.mode],stage=v[ff.stage],phase=v[ff.phase],turn=v[ff.turn],reason=v[ff.reason];
 board(ctx,p,v[ff.graph],v.slice(ff.board,ff.board+5),v[ff.cursor],v[ff.selected],phase||turn===2&&mode!==3?0:v[ff.legal]);
 ascii(ctx,mode<=1?'STG '+String(stage+1)+'/8':'FREE',77,5,p.light);
 stone(ctx,p,turn,81,18,3);
 words(ctx,lang,turn===1?'P1':mode===3?'P2':'CPU',turn===1?'きみ':mode===3?'あいて':'あいて',89,15,p.light);
 ascii(ctx,'TURN '+String(v[ff.moves]),77,28,p.minor);
 if(phase){
  words(ctx,lang,phase===1?'P1 WIN':phase===2?'P2 WIN':phase===3?'DRAW':'TIME',phase===1?'かち':phase===2?'まけ':phase===3?'ひきわけ':'じかん',77,39,p.active);
  ascii(ctx,phase===1?String(v[ff.score]):reason===2?'3 REPEAT':reason===3?'64 TURNS':'END',77,52,p.light);
 }else if(paused){words(ctx,lang,'PAUSE','やすみ',77,39,p.active);ascii(ctx,'MENU',77,52,p.light);}
 else if(turn===2&&mode!==3){words(ctx,lang,'WAIT','まつ',77,39,p.minor);}
 else{words(ctx,lang,v[ff.selected]>=0?'MOVE':'PICK',v[ff.selected]>=0?'うごかす':'こま',77,38,p.active);ascii(ctx,v[ff.selected]>=0?'A / B':'A SELECT',77,52,p.light);}
}
