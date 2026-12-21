import type {SunFrame,SunPalette} from './sunCore';
export type SunScene='title'|'library'|'room'|'finished';
const off=['たしざん','ひきざん','かけざん','わりざん','ミックス','２けた','かけ・わり','まとめ'];
const english=['Add','Subtract','Multiply','Divide','Mix','Two-digit','Multiply/divide','Challenge'];
const paletteColor={original:['#171b19','#b9c9ae','#84967c','#f0ecd7'],pocket:['#1a252e','#f0dfa3','#8dcab2','#fff5d5']} as const;
export function drawSun(ctx:CanvasRenderingContext2D,phase:SunScene,frame:SunFrame|undefined,stage:number,unlocked:number,best:number,
 paused:boolean,palette:SunPalette,kana:boolean,untimed=false){
 const [dark,base,accent,light]=paletteColor[palette];
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
 const label=(value:string,x:number,y:number,size:number,color:string,weight=700)=>{
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.textBaseline='top';ctx.fillText(value,x,y);
 };
 const center=(value:string,y:number,size:number,color:string,weight=700)=>{
  ctx.font=weight+' '+size+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  label(value,Math.max(2,Math.floor((128-ctx.measureText(value).width)/2)),y,size,color,weight);
 };
 const spark=(x:number,y:number)=>{
  rect(x-1,y-3,3,7,accent);rect(x-3,y-1,7,3,accent);rect(x,y,1,1,light);
 };
 ctx.imageSmoothingEnabled=false;rect(0,0,128,64,dark);
 rect(0,0,128,1,accent);rect(0,63,128,1,accent);
 if(phase==='title'){
  spark(15,22);spark(114,38);rect(11,43,106,1,accent);
  center(kana?'ひだまり':'SUNBEAM',7,15,light);
  center(kana?'けいさんしつ':'SUMS',25,14,base);
  center(kana?'Aで はじめる':'A · START',47,9,light);return;
 }
 if(phase==='library'||phase==='finished'){
  spark(15,20);spark(113,20);rect(8,31,112,1,accent);
  center(phase==='finished'?(kana?'ぜんぶクリア':'ALL ROOMS CLEAR'):(kana?'へやを えらぶ':'CHOOSE ROOM'),7,9,light);
  center(phase==='finished'?String(best):(String(stage+1).padStart(2,'0')+' / '+unlocked),19,11,base);
  if(phase==='library')center(kana?off[stage]??'けいさん':english[stage]??'Sums',36,10,light);
  center(phase==='finished'?(kana?'Aで へやへ':'A · ROOMS'):(kana?'← →  Aで すすむ':'← →  A · ENTER'),52,8,base);return;
 }
 if(!frame)return;
 const {metrics:m,answers}=frame;
 label(untimed?(kana?'じかんせいげんなし':'NO TIME LIMIT'):(kana?'のこり':'TIME'),4,3,8,light);label(m.correct+'/'+m.goal,104,3,8,light);
 const lit=untimed?0:Math.max(0,Math.min(12,Math.ceil(m.time/m.max*12)));
 if(!untimed)for(let i=0;i<12;i++)rect(40+i*5,6,4,4,i<lit?(lit<4?light:accent):'#575d54');
 if(paused){
  center(kana?'やすみちゅう':'PAUSED',24,11,light);
  center(kana?'Bで さいかい':'B · RESUME',43,8,base);return;
 }
 if(m.phase){
  spark(13,34);spark(113,34);
  center(m.phase===1?(kana?'クリア！':'CLEAR!'):(kana?'じかんぎれ':'TIME UP'),18,13,light);
  center(String(m.correct)+' / '+String(m.goal),37,11,base);
  if(!m.trial)center(m.phase===1?(kana?'Aで つぎ':'A · NEXT'):(kana?'Bで もういちど':'B · RETRY'),51,8,light);
  return;
 }
 const sign=['+','−','×','÷'][m.op];
 center(String(m.a)+' '+sign+' '+String(m.b)+' = ?',15,15,light);
 const msg=m.feedback===1?(m.gain&&!untimed? (kana?'せいかい！ じかん＋':'YES · TIME +'):(kana?'せいかい！':'CORRECT')) :
  m.feedback===-1?(kana?'こたえ ':'ANSWER ')+String(m.op===0?m.a+m.b:m.op===1?m.a-m.b:m.op===2?m.a*m.b:m.a/m.b):
  (kana?'えらんで A':'SELECT · A');
 center(msg,34,8,m.feedback===-1?light:accent);
 for(let i=0;i<5;i++){
  const x=4+i*24,sel=i===m.choice;
  rect(x,47,22,12,sel?base:'#3e514d');
  if(sel){rect(x,44,22,2,light);rect(x,59,22,2,light);}
  const v=String(answers[i]);label(v,x+Math.max(1,11-3*v.length),47,10,sel?dark:light);
 }
}
