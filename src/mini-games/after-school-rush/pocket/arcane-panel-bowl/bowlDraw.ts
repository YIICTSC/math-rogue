import type {BowlFrame,Palette,Scene} from './bowlCore';
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const row=(i:number)=>17+12*i;
function expectedY(x:number,l:number,b:number){const k=clamp(x-48,0,28);return row(l)+Math.trunc((clamp(l+b,0,3)-l)*12*k*k*(84-2*k)/21952);}
export function drawBowl(c:CanvasRenderingContext2D,scene:Scene,m:BowlFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const [bg,fg,dim,soft,amber,mint]=palette==='pocket'?['#23213f','#fbf5e6','#3e3a63','#8783a4','#ffcb7f','#88dec9']:['#17191b','#f9f7ed','#383944','#999ba5','#efece1','#bfc5bd'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,127-x);};
 function gem(x:number,y:number,type:number,k=fg){
  if(type===0){rect(x-2,y-3,5,1,k);rect(x-2,y+3,5,1,k);rect(x-3,y-2,1,5,k);rect(x+3,y-2,1,5,k);return;}
  rect(x,y-3,1,7,k);rect(x-1,y-2,3,5,k);rect(x-2,y-1,5,3,k);rect(x-3,y,7,1,k);
 }
 function slab(x:number,y:number,type:number,flat:boolean){
  if(type===2){for(let r=-3;r<=3;r+=2)rect(x-2,y+r,5,1,soft);return;}
  const k=type===0?mint:amber;
  if(flat){rect(x-3,y+3,7,1,soft);rect(x,y+2,1,1,dim);return;}
  rect(x-5,y-4,11,9,bg);rect(x-5,y-4,1,9,soft);rect(x+5,y-4,1,9,soft);
  gem(x,y,type,k);
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'ぜんぶ クリア！':'ALL COURTS CLEAR!'):(ja?'まほうか パネル ボウル':'ARCANE PANEL BOWL'),7,11);
  rect(12,22,104,25,dim);
  for(let x=17;x<90;x+=7)rect(x,36-Math.round(Math.max(0,x-43)/8),3,1,soft);
  gem(35,36,0,mint);slab(96,29,1,false);slab(99,38,0,false);slab(69,27,1,true);
  txt(ja?'A で はじめる':'PRESS A',40,58,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'コートを えらぶ':'CHOOSE A COURT',8,12);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,stage===i?mint:dim);txt(i<open?String(i+1):'·',x+3,32,stage===i?bg:fg);}
  txt((ja?'きろく ':'BEST ')+best,9,52);txt('A ▶',103,52,amber);return;
 }
 if(!m)return;
 for(let j=0;j<7;j++)rect(4+j*4,5,3,3,j<m.shots?mint:dim);
 txt(m.cleared+'/'+m.goal,38,9);
 txt(ja?'かたち':'SHAPE',63,9,soft);gem(91,6,m.disc,m.disc?amber:mint);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',108,9,fg);
 for(let i=0;i<4;i++){
  const y=row(i);rect(5,y-5,118,11,dim);rect(5,y+5,118,1,soft);
  if(i===m.lane){rect(3,y-2,2,5,fg);}
  for(let x=16;x<123;x+=17)rect(x,y,2,1,soft);
 }
 if(!m.travel&&m.phase===1){
  for(let x=17;x<124;x+=5)rect(x,expectedY(x,m.lane,m.bend),2,1,fg);
 }
 for(const [i,t] of m.tiles.entries())slab(t.x,row(t.lane),t.type,(m.flat&(1<<i))!==0);
 if(m.travel){rect(m.px-10,m.py,7,1,soft);gem(m.px,m.py,m.disc,m.disc?amber:mint);}
 else gem(10,row(m.lane),m.disc,m.disc?amber:mint);
 if(cut||pause||m.phase>1){
  rect(12,23,104,20,bg);rect(12,23,104,1,amber);rect(12,42,104,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'パネルを たおした！':'ALL PANELS DOWN!'):(ja?'ボールぎれ':'OUT OF SHOTS'),20,36);
 }
}
