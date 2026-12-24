import type {CyberView} from './cyberCore';
export type CyberScene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
type Draw={scene:CyberScene;stage:number;open:number;best:number;view?:CyberView;en:boolean;palette:Palette;pause:boolean};
const marks=[
 ['01110','10001','10001','10001','01110'], // circle
 ['00100','01110','11111','01110','00100'], // diamond
 ['00100','01110','01010','10001','11111'], // triangle
 ['10001','01010','00100','01010','10001'], // crossed sticks
 ['11111','10000','11110','10000','11111'], // comb
 ['10101','11111','00100','00100','01110'], // little leaf
];
export function drawCyber(ctx:CanvasRenderingContext2D,d:Draw){
 const {scene,stage,open,best,view,en,palette,pause}=d,col=palette==='pocket';
 const bg=col?'#132936':'#142821',panel=col?'#244453':'#243f32',ink=col?'#f9edb6':'#d9edb7',dim=col?'#73a4ad':'#78a28a',hot=col?'#f5bd50':'#f1ffca',ok=col?'#83dfa7':'#b8ffc8',bad=col?'#f1888a':'#f6d4a2';
 const sw=col?['#e9c46a','#72e1d1','#f18f8f','#a8b9f1','#d1ef88','#f3b2e7']:[ink,ink,ink,ink,ink,ink];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const box=(x:number,y:number,w:number,h:number,c:string)=>{rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
 const label=(s:string,x:number,y:number,c=ink,px=7)=>{ctx.fillStyle=c;ctx.font=(en?'bold ':'')+px+'px '+(en?'monospace':'sans-serif');ctx.textBaseline='top';ctx.fillText(s,x,y);};
 const center=(s:string,y:number,c=ink,p=8)=>{ctx.fillStyle=c;ctx.font=(en?'bold ':'')+p+'px '+(en?'monospace':'sans-serif');ctx.textBaseline='top';ctx.fillText(s,Math.max(2,(128-ctx.measureText(s).width)/2),y);};
 const mark=(v:number,x:number,y:number,scale=1,c?:string)=>{
  if(v<1||v>6)return;const t=marks[v-1];for(let a=0;a<5;a++)for(let z=0;z<5;z++)if(t[a][z]==='1')rect(x+z*scale,y+a*scale,scale,scale,c??sw[v-1]);
 };
 ctx.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 if(scene!=='field'||!view){
  if(scene==='title'){
   center(en?'SYMBOL GRID':'ふごうばん',4,hot,10);center(en?'WORKSHOP':'ほうかごの こうぼう',16,ink,8);
   for(let i=1;i<=6;i++){const x=12+(i-1)*18;box(x-2,29,13,13,dim);mark(i,x,31,2);}
   center(en?'A / START':'A  はじめる',48,ok,9);center((en?'BEST ':'きろく ')+best,58,dim,6);
  }else if(scene==='levels'){
   center(en?'SELECT BOARD':'ばんを えらぶ',4,hot,8);
   for(let j=0;j<10;j++){const x=7+(j%5)*23,y=17+Math.floor(j/5)*15;box(x,y,21,13,j===stage?hot:dim);label(String(j+1),x+6,y+3,j<open?ink:dim,8);if(j>=open){rect(x+2,y+8,17,1,dim);}}
   center(en?'A START / B BACK':'A はじめる / B もどる',50,ok,7);
  }else{center(en?'ALL BOARDS CLEAR!':'ぜんぶ できた！',20,hot,9);center((en?'BEST ':'きろく ')+best,34,ink,8);center(en?'A / BOARD LIST':'A  ばん いちらん',50,ok,7);}
  return;
 }
 const s=view.state,cell=s.size===6?7:9,gx=3,gy=13,span=s.size*cell;
 label(en?(s.axis?'COL':'ROW'):(s.axis?'たて':'よこ'),gx,2,hot,8);
 label(en?'GRID':'ばん',gx+25,2,dim,7);
 for(let i=0;i<view.grid.length;i++){
  const x=gx+i%s.size*cell,y=gy+Math.floor(i/s.size)*cell;
  const eligible=s.axis?i%s.size===s.cursor%s.size:Math.floor(i/s.size)===Math.floor(s.cursor/s.size);
  rect(x,y,cell-1,cell-1,eligible?panel:bg);box(x,y,cell-1,cell-1,eligible?dim:panel);
  mark(view.grid[i],x+Math.floor((cell-5)/2),y+Math.floor((cell-5)/2),1,view.used[i]?dim:undefined);
  if(view.used[i]){rect(x+1,y+cell-3,cell-3,1,bad);rect(x+1,y+1,1,cell-2,bad);}
  if(s.cursor===i&&!s.review)box(x,y,cell-1,cell-1,hot);
 }
 if(s.left>=0)label((en?'TIME ':'のこり ')+Math.ceil(s.left/30),gx,57,dim,6);else label(en?'NO CLOCK':'じかんなし',gx,57,dim,6);
 rect(50,0,1,64,dim);
 label((en?'PTS ':'てん ')+s.score+'/'+s.target,53,1,s.score>=s.target?ok:ink,8);
 label(en?'QUEUE':'ならび',53,11,dim,7);
 for(let i=0;i<s.capacity;i++){const x=53+i*9;box(x,20,8,9,i===s.count?hot:dim);mark(view.buffer[i],x+1,22);}
 label(s.review?(en?'GOALS / B':'もくひょう B'):(en?'GOALS':'もくひょう'),53,31,s.review?hot:dim,7);
 view.goals.forEach((g,i)=>{
  const y=39+i*8;if(s.review&&i===s.focus)rect(52,y-1,74,8,panel);
  for(let k=0;k<g.symbols.length;k++)mark(g.symbols[k],54+k*8,y,1,g.done?ok:undefined);
  label('+'+g.weight,89,y-1,g.done?ok:ink,6);
  if(g.done){rect(118,y+2,2,2,ok);rect(120,y+3,2,2,ok);rect(122,y,2,4,ok);}
  else box(119,y,5,5,dim);
 });
 if(s.phase||pause){
  const messages=pause?[en?'PAUSE':'いちじていし']:s.phase===1?[en?'CLEAR!':'できた！']:s.phase===2?[en?'TRY AGAIN':'ざんねん！']:[en?'TIME UP':'じかんぎれ'];
  rect(4,32,45,13,bg);box(4,32,45,13,pause?dim:s.phase===1?ok:bad);
  label(messages[0],6,34,pause?ink:s.phase===1?ok:bad,7);
 }
}
