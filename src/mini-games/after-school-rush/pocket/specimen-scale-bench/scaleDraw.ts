import type {ScaleFrame,Palette,Scene} from './scaleCore';
const hooks=[17,34,51,77,94,111],arms=[-3,-2,-1,1,2,3];
export function drawScale(c:CanvasRenderingContext2D,scene:Scene,m:ScaleFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const [bg,fg,dim,frame,amber,mint]=palette==='pocket'?['#25283c','#fff3df','#37435b','#77949d','#f7c773','#91d5ba']:['#23272a','#f7f2e0','#454a4b','#899597','#efe5c6','#c8dbc7'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function block(x:number,y:number,weight:number,k=amber){
  rect(x-3,y-3,7,7,k);rect(x-2,y-4,5,1,k);rect(x-1,y-5,3,1,k);
  const width=weight*2-1;for(let i=0;i<weight;i++)rect(x-Math.floor(width/2)+i*2,y,1,2,bg);
 }
 function stone(x:number,y:number,weight:number,id:number){
  rect(x-4,y-2,9,6,mint);rect(x-3,y-3,7,1,mint);rect(x-2,y-4,5,1,mint);
  rect(x-2+(id%3),y-2,2,2,fg);txt(String(weight),x-2,y+4,bg);
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'ぜんぶ はかれた！':'EVERY SPECIMEN WEIGHED!'):(ja?'ひょうほん てんびん こうぼう':'SPECIMEN SCALE BENCH'),6,11);
  rect(26,36,76,1,fg);rect(63,36,2,12,frame);rect(54,48,20,2,frame);
  rect(36,35,1,7,frame);rect(90,35,1,7,frame);block(36,45,2);stone(90,45,2,0);
  rect(8,23,112,1,dim);txt(ja?'A で はじめる':'PRESS A',40,59,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'だいを えらぶ':'CHOOSE A BENCH',8,12);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,stage===i?mint:dim);txt(i<open?String(i+1):'·',x+3,32,stage===i?bg:fg);}
  txt((ja?'きろく ':'BEST ')+best,9,52);txt('A ▶',103,52,amber);return;
 }
 if(!m)return;
 for(let i=0;i<3;i++)rect(4+i*5,4,3,4,i<m.tries?mint:dim);
 txt(m.done+'/'+m.count,23,9);txt(m.age>0?(ja?'はかっている':'WEIGHING'):(ja?'おもりを えらぶ':'CHOOSE WEIGHT'),50,9);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',108,9,fg);
 rect(1,12,126,1,dim);rect(1,58,126,1,dim);
 for(let i=0;i<3;i++){
  const x=51+i*13;block(x,20,i+1,m.slots[i]>=0?frame:amber);
  if(i===m.pick){rect(x-5,16,1,10,fg);rect(x+5,16,1,10,fg);}
 }
 const beam=(x:number)=>35+Math.round((x-64)*m.angle/74);
 for(let x=12;x<=116;x++)rect(x,beam(x),1,1,fg);
 rect(63,35,2,18,frame);rect(55,53,17,2,frame);rect(62,34,4,4,amber);
 for(let i=0;i<hooks.length;i++){
  const x=hooks[i],y=beam(x);rect(x,y,1,9,frame);rect(x-3,y+2,7,1,softShade(i));
  if(i===m.specimen)stone(x,y+11,m.mass,m.item);
  else {const j=m.slots.indexOf(i);if(j>=0)block(x,y+11,j+1);else rect(x-2,y+8,5,1,frame);}
  if(i===m.cursor){rect(x-5,y-3,11,1,fg);rect(x,y-3,1,3,fg);}
  txt(String(Math.abs(arms[i])),x-2,57,frame);
 }
 function softShade(i:number){return i%2?mint:frame;}
 if(m.age>0){for(let i=0;i<12;i++)rect(40+i*4,61,2,1,i<m.steady?mint:frame);}
 if(cut||pause||m.phase>1){rect(12,23,104,20,bg);rect(12,23,104,1,amber);rect(12,42,104,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'つりあった！':'BALANCED!'):(ja?'もういちど はかろう':'TRY AGAIN'),20,36);
 }
}
