import type {FrostFrame,FrostPalette} from './frostCore';
export type FrostScene='title'|'select'|'board'|'complete';
const stages=['しろい ひろば','ゆきの せきしつ','つららの へや','こおりの とびら','ひょうがの ひろば','ゆきげしき','かがみの つうろ','ほっきょくの としょ'];
const en=['Snow Square','Stone Room','Icicle Hall','Ice Gate','Glacier Yard','Snowfall','Mirror Gallery','Polar Archive'];
const ice=['#c6f7e8','#cbd8ff','#d6f5fb','#e2d5ff','#9cf2ff','#e8f5df','#b1e1fc','#f2dfcb'];
export function drawFrost(ctx:CanvasRenderingContext2D,scene:FrostScene,m:FrostFrame|undefined,cells:number[],stage:number,unlocked:number,best:number,paused:boolean,hostCut:boolean,palette:FrostPalette,ja:boolean,short:boolean,untimed=false){
 const bg=palette==='original'?'#172123':'#182538',shade=palette==='original'?'#3e5d57':'#294e65',
  bright=palette==='original'?'#e7f7cf':ice[stage],floor=palette==='original'?'#8fa295':'#9bbdd0',
  highlight=palette==='original'?'#f7ffe6':'#f6cf8b';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(s:string,x:number,y:number,n:number,c:string)=>{
  ctx.font='bold '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);
 };
 const crate=(t:number,x:number,y:number,color:string)=>{
  if(t===0){box(x-2,y-2,5,5,color);box(x-3,y-1,7,3,color);box(x-1,y,3,1,bg);box(x,y-1,1,3,bg);}
  else{box(x-3,y-2,7,5,color);box(x-2,y-1,5,3,bg);box(x-1,y,3,1,color);}
 };
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='board'||!m){
  box(84,5,39,45,shade);for(let n=0;n<15;n++)box(87+(n*13)%32,7+(n*11)%38,1,1,floor);
  box(92,25,24,15,bg);box(95,40,18,3,floor);crate(0,99,30,bright);crate(1,110,33,highlight);
  label(scene==='title'?(ja?'こおりの':'Frostglass'):scene==='complete'?(ja?'ぜんぶ おさめた！':'All stored!'):(ja?stages[stage]:en[stage]),5,7,8,bright);
  label(scene==='title'?(ja?'ひょうほん ドック':'Twin Dock'):scene==='complete'?String(best):(stage+1)+' / '+unlocked,5,21,8,floor);
  label(scene==='select'?(ja?'A で はじめる':'A: start'):(ja?'A で つぎへ':'A: continue'),5,54,8,bright);
  return;
 }
 const cx=(i:number)=>12+i%8*13,cy=(i:number)=>11+Math.floor(i/8)*7;
 for(let i=0;i<48;i++){
  const x=cx(i),y=cy(i),tile=cells[i];
  box(x,y,12,6,shade);
  if(tile===35){box(x,y,12,6,bg);box(x+1,y+1,10,4,floor);box(x+2,y+2,8,2,shade);}
  else if(tile===43){for(let j=1;j<12;j+=3)box(x+j,y+j%4,2,1,bright);box(x+1,y+5,10,1,bg);}
  else if(tile===65){box(x+4,y,5,1,bright);box(x+2,y+1,1,4,bright);box(x+9,y+1,1,4,bright);box(x+4,y+5,5,1,bright);}
  else if(tile===66){box(x+2,y,9,1,bright);box(x+2,y+5,9,1,bright);box(x+2,y,1,6,bright);box(x+10,y,1,6,bright);}
  else {box(x+(i*7)%9+1,y+(i*3)%4+1,1,1,floor);}
 }
 const at=[m.a,m.b];
 for(let t=0;t<2;t++){
  const i=at[t],on=m.focus===t,u=on?m.substep/4:0;
  const x=cx(i)+6+Math.round((m.moving===1?-13:m.moving===2?13:0)*u);
  const y=cy(i)+3+Math.round((m.moving===3?-7:m.moving===4?7:0)*u);
  if(on){box(x-5,y-3,3,1,highlight);box(x+3,y+3,3,1,highlight);}
  crate(t,x,y,m.docked&(t?2:1)?bright:on?highlight:floor);
 }
 const filled=Number(!!(m.docked&1))+Number(!!(m.docked&2));
 label((ja?'のこり ':'LEFT ')+(m.budget-m.used)+'   '+filled+'/2'+(m.trial&&!untimed?'   '+Math.ceil(m.ticks/30)+'s':''),4,1,8,bright);
 const cap=hostCut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===2?(ja?'てかず なし':'No moves left'):
  m.phase===1?(short?(ja?'2つ そろった！':'Both docked!'):(ja?'A で つぎへ':'Docked! A: next')):
  paused?(ja?'いちじ ていし':'Paused'):
  m.why===3?(ja?'ひょうほんが とまった':'Specimen docked'):
  m.moving?(ja?'すべって いる':'Sliding'):
  (ja?'B で きりかえ A でもどす':'B: switch   A: undo');
 label(cap,4,55,7,bright);
}
