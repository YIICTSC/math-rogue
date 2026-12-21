import type {FootworkFrame,Palette,Scene} from './footworkCore';
export function drawFootwork(c:CanvasRenderingContext2D,scene:Scene,m:FootworkFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette!=='pocket',colors=mono?['#18241c','#eafaed','#536759','#9fcbb8','#e7ffe8']:['#253553','#ffefd0','#597a8d','#9cf5d7','#ffb35e'];
 const [bg,fg,dim,mint,gold]=colors;
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function print(x:number,y:number,foot:number,k=fg){
  if(foot===0){rect(x-2,y-3,4,2,k);rect(x-2,y-1,2,4,k);rect(x,y+2,1,1,k);}
  else{rect(x-1,y-3,4,2,k);rect(x+1,y-1,2,4,k);rect(x,y+2,1,1,k);}
 }
 const ys=[25,39,53];
 rect(0,0,128,64,bg);rect(0,13,128,1,dim);
 if(scene==='title'||scene==='complete'){
  line(scene==='complete'?(ja?'ぜんコート かんそう！':'ALL COURTS FINISHED!'):(ja?'ほうかご フットワーク':'AFTER-SCHOOL SPLIT FOOTWORK'),7,11);
  for(let i=0;i<5;i++){rect(16+i*21,31+(i%2)*6,12,1,dim);print(22+i*21,27+(i%2)*6,i%2,i%2?gold:mint);}
  line(ja?'A で はじめる':'A   START',43,57,mint);
  return;
 }
 if(scene==='routes'){
  line(ja?'コートを えらぶ':'CHOOSE A COURT',8,11);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,i===stage?mint:dim);line(i<open?String(i+1):'·',x+3,32,bg);}
  line((ja?'きろく ':'BEST ')+best,9,51);line('A  ▶',98,51,mint);return;
 }
 if(!m)return;
 for(let i=0;i<3;i++)rect(5+i*6,5,4,4,i<m.reserve?mint:dim);
 line((ja?'マット ':'MAT ')+m.stamp+'/'+m.count,40,11);
 if(m.left>=0)line(Math.ceil(Math.max(0,m.left)/30)+'s',105,11,gold);
 for(let i=0;i<3;i++){
  const y=ys[i];rect(5,y+5,116,1,dim);rect(3,y+1,2,2,i===m.lane?mint:dim);
  for(let x=7;x<119;x+=8)rect(x,y+7,2,1,dim);
 }
 const x=m.mx,y=ys[m.ml],k=m.mf===0?mint:gold;
 rect(x,y-5,m.width+1,10,k);rect(x-3,y-6,1,11,k);rect(x+m.width+3,y-6,1,11,k);
 print(x+m.width+9,y,m.mf,k);
 line(m.mf===0?'A':'B',x-6,y-7,k);
 if(m.base>8){rect(m.base,16,1,45,dim);rect(m.base-2,58,5,1,mint);}
 print(m.x-4,ys[m.lane],m.last,fg);print(m.x+2,ys[m.lane]-3,1-m.last,m.last===0?gold:mint);
 if(m.bad&&m.event===4)rect(m.x-1,ys[m.lane]+3,5,1,gold);
 if(cut||pause||m.phase>1){
  rect(14,22,100,22,bg);rect(14,22,100,1,dim);rect(14,43,100,1,dim);
  line(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'マット クリア！':'MATS CLEARED!'):(ja?'バランス ぎれ':'BALANCE LOST'),23,36);
 }
}
