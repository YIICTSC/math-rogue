import type {PressFrame,PressPalette} from './pressCore';
export type PressScene='title'|'select'|'field'|'complete';
const artNames=[["はね","Wing"],["めぶき","Sprout"],["ほし","Star"],["かさ","Umbrella"],["かざぐるま","Pinwheel"],["ともしび","Lantern"],["こみち","Garden Path"],["もみじ","Maple"],["こもれび","Canopy"]];
const hues=['#f2c787','#b5d884','#d8c5f0','#aadecf','#ffb6ab','#eed589','#b6deed','#ffb182','#efe7a0'];
export function drawPress(ctx:CanvasRenderingContext2D,scene:PressScene,m:PressFrame|undefined,stage:number,unlocked:number,best:number,paused:boolean,hostCut:boolean,palette:PressPalette,ja:boolean,short:boolean,untimed=false){
 const board=palette==='original'?'#263328':'#362e45',behind=palette==='original'?'#19241b':'#1c1d32',
  paper=palette==='original'?'#b4c7a1':hues[short?8:stage],ink=palette==='original'?'#ebf3c8':'#fff1d6',
  dark=palette==='original'?'#536a54':'#6c586f',hot=palette==='original'?'#e7f9be':'#f6a585';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(s:string,x:number,y:number,n:number,c:string)=>{
   ctx.font='bold '+n+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
   ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);
 };
 const target=(mask:number,x0:number,y0:number,mini=false)=>{
  const pitch=mini?5:8,filled=pitch-1;
  for(let j=0;j<20;j++){
   const x=x0+(j%5)*pitch,y=y0+Math.floor(j/5)*pitch;
   box(x,y,filled,filled,(mask&(1<<j))?ink:behind);
   if(mask&(1<<j)){box(x+1,y+1,filled-2,1,paper);box(x+1,y+3,1,1,dark);}
   else if(!mini)box(x+3,y+3,1,1,dark);
  }
 };
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,behind);
 if(scene!=='field'||!m){
  box(78,5,45,43,board);box(85,11,31,25,dark);
  target(147136,89,14,true);box(84,38,32,3,ink);
  label(scene==='title'?(ja?'こもれび':'Komorebi'):scene==='complete'?(ja?'ぜんぶ のこせた！':'All prints made!'):artNames[stage][ja?0:1],5,10,8,ink);
  label(scene==='title'?(ja?'かげえこうぼう':'Shadow Press'):scene==='complete'?(ja?'ベスト ':'BEST ')+best:(stage+1)+' / '+unlocked,5,24,8,paper);
  label(scene==='select'?(ja?'A で すりはじめ':'A: start'):(ja?'A で えらぶ':'A: choose'),5,54,8,ink);return;
 }
 box(3,16,49,36,board);box(75,16,49,36,board);
 label(ja?'いま':'YOUR PRINT',5,8,7,paper);label(ja?'おてほん':'TARGET',78,8,7,paper);
 label((short&&!untimed?String(Math.ceil(m.left/30))+'s  ':'')+m.matched+'/20',95,1,6,ink);
 target(m.ink,8,18);target(m.goal,80,18);
 if(!m.phase&&!paused&&!hostCut)for(let i=0;i<20;i++){
  if(!(m.preview&(1<<i)))continue;
  const anchor=i===m.x+5*m.y,x=8+(i%5)*8,y=18+Math.floor(i/5)*8;
  box(x,y,anchor?7:3,1,hot);box(x,y,1,anchor?7:3,hot);
  if(anchor){box(x+6,y,1,7,hot);box(x,y+6,7,1,hot);}
 }
 label(m.brush?'×':'+',59,25,14,hot);label(String(m.cap-m.moves),62,42,8,ink);
 const title=hostCut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===2?(ja?'かずが たりない':'No prints left'):
  m.phase===1?(ja?'おてほんと おなじ！':'A perfect print!'):paused?(ja?'いちじていし':'Paused'):
  (ja?'Aで する  Bで かた':'A: stamp    B: stencil');
 label(title,4,54,8,ink);
}
