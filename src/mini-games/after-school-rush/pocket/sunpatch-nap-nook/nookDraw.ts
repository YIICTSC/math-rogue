import type {NookFrame,Palette,Scene} from './nookCore';
export function drawNook(c:CanvasRenderingContext2D,scene:Scene,m:NookFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette!=='pocket',colors=mono?['#222023','#f1e8dc','#766a6b','#b8a89f','#fffaf0']:['#282446','#fff3dc','#615977','#f0aacc','#f0cb81'];
 const [bg,fg,dim,pink,gold]=colors;
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function mark(x:number,y:number,id:number,k=fg){
  if(id===0){rect(x-3,y-3,7,1,k);rect(x-2,y-1,5,1,k);rect(x-1,y+1,3,1,k);}
  else if(id===1){rect(x-4,y-3,9,6,k);rect(x-2,y-1,5,1,bg);rect(x-2,y+1,3,1,bg);}
  else {rect(x,y-3,1,5,k);rect(x-2,y+1,3,2,k);rect(x+1,y-3,2,1,k);}
 }
 function guest(x:number,y:number){
  rect(x-4,y-2,9,5,pink);rect(x-4,y-4,2,2,pink);rect(x+3,y-4,2,2,pink);
  rect(x-2,y-1,1,1,bg);rect(x+2,y-1,1,1,bg);rect(x,y,1,1,gold);
 }
 const label=ja?['カーテン','もうふ','しずかに']:['SHADES','BLANKET','QUIET'];
 rect(0,0,128,64,bg);rect(0,13,128,1,dim);
 if(scene==='title'||scene==='complete'){
  line(scene==='complete'?(ja?'みんな おひるね！':'EVERY VISITOR RESTED!'):(ja?'こもれび おひるね そうだんしつ':'SUNPATCH NAP NOOK'),6,11);
  for(let j=0;j<5;j++){rect(39+j*10,20,1,10,dim);rect(38+j*10,30,7,1,gold);}
  rect(34,44,60,2,dim);guest(64,39);line(ja?'A で はじめる':'A START',42,57,pink);
  return;
 }
 if(scene==='routes'){
  line(ja?'おへやを えらぶ':'CHOOSE A ROOM',8,11);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,i===stage?pink:dim);line(i<open?String(i+1):'·',x+3,32,bg);}
  line((ja?'きろく ':'BEST ')+best,9,51);line('A  ▶',98,51,pink);return;
 }
 if(!m)return;
 for(let i=0;i<m.budget;i++)rect(5+i*6,5,4,4,i<m.attention?pink:dim);
 line((m.care)+'/'+m.count,30,11,pink);
 if(m.need>=0){mark(56,7,m.need,pink);line(label[m.need],64,11);}
 else line(ja?'Bで きく':'B LISTEN',62,11);
 if(m.left>=0)line(Math.ceil(Math.max(0,m.left)/30)+'s',109,11,gold);
 for(let p=0;p<15;p++){
  const x=11+(p%5)*25,y=22+Math.floor(p/5)*15;
  rect(x-8,y+6,15,1,dim);
  if(m.walls&(1<<p)){
   rect(x-7,y-4,14,8,dim);rect(x-5,y-2,10,1,bg);rect(x-5,y+1,10,1,bg);continue;
  }
  if(p===m.seat){guest(x,y);if(!m.ready)line('B',x+6,y-2,pink);}
  const t=m.stations.indexOf(p);
  if(t>=0){
   const marked=t===m.need,k=marked?gold:dim;mark(x,y,t,k);
   rect(x-7,y-5,1,9,k);rect(x+7,y-5,1,9,k);
   if(marked)line('A',x+9,y+3,gold);
  }
  if(m.slot===p){rect(x-10,y+5,20,2,fg);rect(x-9,y+2,3,2,fg);rect(x+6,y+2,3,2,fg);}
 }
 if(cut||pause||m.phase>1){rect(14,23,100,20,bg);rect(14,23,100,1,dim);rect(14,42,100,1,dim);
  line(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'おちついた！':'ALL SETTLED!'):(ja?'また きいてみよう':'TRY AGAIN'),23,36);
 }
}
