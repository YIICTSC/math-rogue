import type {AcornFrame,AcornPalette} from './acornCore';
export type AcornScene='title'|'select'|'field'|'complete';
const names=['かえでの にわ','どんぐり こみち','すすきの はら','ふゆの えだ','あさひの はたけ','うみべの もり','つきみの もり','こがねの にわ'];
const namesEn=['Maple Yard','Oak Lane','Reed Field','Winter Bough','Sunrise Orchard','Coastal Grove','Moon Grove','Gold Garden'];
const hues=['#f4cb75','#f6be91','#e7d78d','#aee6ee','#bce397','#aedfe0','#c6bdf3','#f4df7c'];
export function drawAcorn(ctx:CanvasRenderingContext2D,scene:AcornScene,m:AcornFrame|undefined,stage:number,unlocked:number,best:number,paused:boolean,hostCut:boolean,palette:AcornPalette,ja:boolean,short:boolean){
 const bg=palette==='original'?'#1b2419':'#182c28',soft=palette==='original'?'#59765e':'#465d4d',
  bright=palette==='original'?'#ebf3ba':hues[stage],dim=palette==='original'?'#9cb28a':'#9ac991',
  mark=palette==='original'?'#f6ffcf':'#ffa78c';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(s:string,x:number,y:number,n:number,c:string)=>{
   ctx.font='bold '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);
 };
 const seed=(x:number,y:number,kind:number,c:string)=>{
  if(kind){box(x,y-3,1,7,c);box(x-1,y-2,3,5,c);box(x-2,y-1,5,3,c);box(x-3,y,7,1,c);box(x,y,1,1,bg);}
  else {box(x-2,y-3,5,7,c);box(x-3,y-2,7,5,c);box(x-2,y-2,5,1,bg);box(x,y+1,2,1,bg);}
 };
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(84,6,39,43,soft);seed(97,21,0,bright);seed(110,31,1,mark);
  box(87,42,27,4,bg);box(89,45,23,1,dim);box(95,46,3,2,bright);box(106,46,3,2,bright);
  label(scene==='title'?(ja?'くるり きのみ':'Acorn Loop'):scene==='complete'?(ja?'ぜんぶ できた！':'All orchards done!'):(ja?names[stage]:namesEn[stage]),5,9,8,bright);
  label(scene==='title'?(ja?'キャッチ':'Catcher'):scene==='complete'?String(best):(stage+1)+' / '+unlocked,5,23,8,dim);
  label(scene==='select'?(ja?'A で はじめる':'A: begin'):(ja?'A で つぎへ':'A: continue'),5,54,8,bright);
  return;
 }
 const lx=(lane:number)=>8+lane*16;
 box(0,10,128,39,soft);
 for(let i=0;i<8;i++){
   const x=lx(i);
   box(x-7,10,1,39,bg);box(x,13,1,2,dim);box(x+3,21,1,1,bg);box(x-3,28+i%3,1,1,dim);
   box(x-3,46,7,2,bg);
 }
 const target=lx(m['drop-lane']);
 for(let i=13;i<43;i+=4)box(target,i,1,1,bg);
 const y=12+Math.floor(31*Math.max(0,1-m.left/Math.max(1,m.period)));
 seed(target,y,m['drop-kind'],bright);
 const x=lx(m.lane);
 if(m.open){box(x-6,44,1,7,bright);box(x+6,44,1,7,bright);box(x-5,50,11,2,bright);}
 else{box(x-6,47,13,4,bg);box(x-5,48,11,2,dim);}
 seed(x,49,m.kind,m.open?bright:mark);
 box(0,44,3,1,bright);box(1,43,1,3,bright);box(125,44,3,1,bright);box(126,43,1,3,bright);
 box(0,52,128,12,bg);
 const cap=hostCut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===2?(ja?'キャッチ できず':'Not enough catches'):
  m.phase===1?(short?(ja?'きのみ ゲット！':'Seeds caught!'):(ja?'A で つぎの にわ':'A: next garden')):
  paused?(ja?'いちじていし':'Paused'):m.open?(ja?'かご オープン':'Basket open'):
  m.why===2?(ja?'かたちが ちがう':'Wrong shape'):(ja?'Aで うける Bで かえる':'A: open   B: swap');
 label(cap,4,55,7,bright);
 label(m.caught+'/'+m.goal+'   '+(ja?'げんき ':'POWER ')+m.power+'    '+(m.kind?(ja?'とがり':'POINT'):(ja?'まる':'ROUND')),3,1,8,bright);
}
