import {drawLcdKana,hasLcdKana} from '../lcdKana';
import type {Palette,Scene,WingFrame} from './paperwingCore';
const add:Readonly<Record<string,number[]>>={
 'ら':[24,0,32,62,2,34,28], 'ぜ':[9,42,126,40,40,32,28],'ぶ':[17,10,0,24,42,73,24], 'か':[16,16,126,21,21,37,8], 'ひ':[80,84,86,68,68,68,56], 'だ':[17,18,126,16,44,32,60], 'え':[24,2,62,4,8,23,34],
 'ろ':[60,4,8,60,2,34,28], 'の':[0,28,42,73,73,74,52], 'そ':[30,4,8,126,16,32,28], 'ぬ':[8,30,42,74,82,44,43],
 'わ':[16,16,28,50,82,18,28], 'を':[16,124,16,60,26,48,30], 'け':[36,36,63,36,36,40,48], 'ば':[37,34,47,36,36,58,21],
 'は':[36,36,47,36,36,58,21], 'ね':[16,16,28,50,82,58,21], 'が':[17,18,126,21,21,37,8], 'れ':[16,16,44,50,82,18,17],
 '！':[8,8,8,8,8,0,8], 'や':[16,20,86,60,16,8,8], 'ず':[65,2,126,8,20,8,16], 'き':[8,62,8,126,4,32,28],
};
const backdrops=[
 ['#173551','#4d7c94','#6ad5cf','#fecc92'],['#40314b','#906477','#ffe6b0','#f4aaba'],
 ['#18424b','#4d8892','#ace498','#ffcb92'],['#372c55','#62618a','#e7c0f6','#95d8dc'],
 ['#3b3c2c','#7a8353','#ead67d','#adede4'],['#253d58','#668da1','#bde5ff','#f9b2bc'],
 ['#422f4b','#a26e86','#efb3ec','#bce9d4'],['#232c49','#626eaf','#dac9ff','#ffc895'],
] as const;
export function drawWing(c:CanvasRenderingContext2D,scene:Scene,m:WingFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const [sky,mid,lime,rose]=mono?['#20352b','#537756','#cde9a1','#e5edbe']:backdrops[m?.stage??stage];
 const navy=mono?'#111d19':'#132233',ink=mono?'#f1f8d4':'#fff1d5';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(a:number,b:number,x:number,y:number,col:string)=>{
  a=Math.round(a);b=Math.round(b);x=Math.round(x);y=Math.round(y);
  const dx=Math.abs(x-a),dy=-Math.abs(y-b),sx=a<x?1:-1,sy=b<y?1:-1;
  let e=dx+dy;for(let s=0;s<260;s++){box(a,b,1,1,col);if(a===x&&b===y)break;const q=2*e;if(q>=dy){e+=dy;a+=sx;}if(q<=dx){e+=dx;b+=sy;}}
 };
 const text=(s:string,x:number,y:number,col=ink)=>{c.fillStyle=col;c.font='bold 7px monospace';c.textBaseline='top';c.fillText(s,x,y);};
 const label=(j:string,e:string,x:number,y:number,col=ink)=>{
  if(!ja){text(e,x,y,col);return;}
  for(const [i,ch] of [...j].entries()){
   if(ch===' ')continue;const px=x+i*8;
   if(hasLcdKana(ch))drawLcdKana(c,ch,px,y,col);
   else for(const [row,m] of (add[ch]??[]).entries())for(let k=0;k<7;k++)if(m&(1<<(6-k)))box(px+k,y+row,1,1,col);
  }
 };
 const bird=(x:number,y:number,form:number,col:string)=>{
  line(x-7,y-1,x+7,y-1,col);line(x-7,y-2,x,y+4,col);line(x+7,y-2,x,y+4,col);
  line(x,y-5,x-2,y+1,ink);line(x,y-5,x+2,y+1,ink);box(x,y-3,1,8,col);
  if(form===1){box(x-5,y-1,2,3,ink);box(x+4,y-1,1,1,ink);}
  if(form===2){box(x+3,y-2,3,3,ink);box(x-5,y-1,1,1,ink);}
 };
 const ring=(x:number,y:number,span:number,dir:number,on:boolean)=>{
  const color=on?ink:rose;
  line(x-span-4,y,x-span,y-5,color);line(x-span,y-5,x+span,y-5,color);
  line(x+span,y-5,x+span+4,y,color);line(x-span-4,y,x-span,y+5,color);
  line(x+span+4,y,x+span,y+5,color);
  for(let q=-span;q<=span;q+=3)box(x+q,y+5,1,1,color);
  for(let p=1;p<4;p++){box(x-span-2,y+p-2,2,1,color);box(x+span+1,y+p-2,2,1,color);}
  line(x-2,y-dir*2,x,y+dir*2,color);line(x+2,y-dir*2,x,y+dir*2,color);
 };
 c.imageSmoothingEnabled=false;box(0,0,128,64,navy);box(0,9,128,46,sky);
 for(let k=0;k<9;k++){
  const x=((k*19+31-(m?.ticks??0)/6)%144+144)%144-8,y=13+((k*11+stage*3)%39);
  box(x,y,3+(k%4),1,mid);box(x+2,y-1,2,1,mid);if(k%3===0)box(x+5,y+1,2,1,mid);
 }
 for(let x=0;x<128;x+=8){box(x,53,3,1,mid);box(x+3,54,2,1,mid);}
 box(0,8,128,1,mid);box(0,55,128,1,mid);
 if(scene!=='field'||!m){
  bird(91,32,0,lime);bird(75,40,1,rose);bird(106,42,2,rose);ring(105,19,10,-1,false);
  box(1,13,69,36,navy);
  if(scene==='title'){label('かみのはね','PAPERWING',4,17,lime);label('そらのひろば','FORMATION',4,31);}
  else if(scene==='complete'){label('ぜんぶ クリア！','ALL ROUTES DONE',4,20,lime);}
  else{label('ひろば','FIELD',4,15,lime);text((stage+1)+' / '+open,4,28,ink);if(best)text('BEST '+(best/30).toFixed(1)+'s',4,40);}
  label('えらぶ','CHOOSE',13,57,lime);text('A',5,57,lime);return;
 }
 const x=m.x/8,y=m.y/8,lx=m.lx/8,ly=m.ly/8,rx=m.rx/8,ry=m.ry/8;
 ring(m.archX/8,m.archY,m.wide,m.dir,m.steady>=16);
 for(const [xx,yy,fit] of [[x-m.span,y+m.leftDy,m.fit&1],[x+m.span,y+m.rightDy,m.fit&2]]){
  box(xx-3,yy,7,1,fit?ink:mid);box(xx,yy-3,1,7,fit?ink:mid);
 }
 if(m.guides&1)line(x-4,y+1,lx,ly,mid);
 if(m.guides&2)line(x+4,y+1,rx,ry,mid);
 bird(lx,ly,1,m.guides&1?rose:mid);bird(rx,ry,2,m.guides&2?lime:mid);bird(x,y,0,ink);
 label(m.total===2?'おためし':'ひろば',m.total===2?'PRACTICE':'FIELD',4,0,lime);
 text(m.stage+1+'   '+m.count+'/'+m.total,43,0);
 text(m.left<0?'--':Math.ceil(m.left/30)+'s',112,0,rose);
 if(m.steady>=16)label('わを ぬける','FLY THROUGH',3,57,lime);
 else if(m.report===2)label('はねが はなれた','WINGS APART',3,57,rose);
 else if(m.guides===3)label('そろえる','HOLD THE V',3,57,lime);
 else {text('A / B',3,57,lime);label('はね','WINGS',30,57);}
 for(let s=0;s<4;s++)box(74+6*s,58,4,4,s*4<m.steady?lime:mid);
 for(let s=0;s<3;s++){box(103+s*7,57,5,5,s<m.stock?rose:mid);box(104+s*7,59,3,1,navy);}
 if(cut||pause||m.phase){
  box(15,22,98,20,navy);box(15,22,98,1,lime);box(15,41,98,1,lime);
  if(cut||m.phase===3)label('じかんぎれ','TIME OVER',24,29,rose);
  else if(pause)label('いちじていし','PAUSED',24,29,rose);
  else if(m.phase===1)label('クリア！','FORMATION CLEAR',24,29,lime);
  else label('きろく なし','NO FORMATION',24,29,rose);
 }
}
