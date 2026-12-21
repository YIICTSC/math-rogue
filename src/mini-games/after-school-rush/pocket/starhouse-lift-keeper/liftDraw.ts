import type {LiftFrame,Palette,Scene} from './liftCore';
const rows=[43,29];
export function drawLift(c:CanvasRenderingContext2D,scene:Scene,m:LiftFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const [bg,fg,dim,frame,amber,mint]=palette==='pocket'?['#182637','#f4f3da','#263c4d','#678c8d','#f3c775','#9ada95']:['#1e2526','#f2f3df','#343c3d','#8d9a96','#eee6ce','#cbdbc1'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function seed(x:number,y:number,id:number,k=mint){
  rect(x-4,y+1,9,2,k);rect(x-3,y+3,7,3,k);rect(x,y-5,1,6,k);rect(x-2,y-5,2,1,k);
  if(id%3!==1)rect(x+1,y-7,2,2,k);
  if(id%3!==0)rect(x-2,y-8,2,2,k);
 }
 function shelf(y:number,x:number){
  rect(5,y,x-13,2,frame);rect(x+8,y,115-x,2,frame);
  rect(x-8,y-3,1,5,fg);rect(x+7,y-3,1,5,fg);
  rect(x-9,y+2,1,1,mint);rect(x+8,y+2,1,1,mint);
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'なえが そろった！':'EVERY SEEDLING SAFE!'):(ja?'ほしの おんしつ リフトがかり':'STARHOUSE LIFT KEEPER'),6,11);
  rect(33,22,62,25,dim);rect(33,19,62,2,mint);rect(31,22,1,25,frame);rect(97,22,1,25,frame);
  for(let i=0;i<3;i++){rect(39+i*20,35,13,1,frame);seed(46+i*19,37,i);}
  rect(58,22,12,2,amber);rect(64,24,1,7,amber);
  txt(ja?'A で はじめる':'PRESS A',40,59,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'おんしつを えらぶ':'CHOOSE A GREENHOUSE',8,12);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,stage===i?mint:dim);txt(i<open?String(i+1):'·',x+3,32,stage===i?bg:fg);}
  txt((ja?'きろく ':'BEST ')+best,9,52);txt('A ▶',103,52,amber);return;
 }
 if(!m)return;
 for(let i=0;i<3;i++)rect(4+i*5,4,3,4,i<m.tries?mint:dim);
 txt(m.care+'/'+m.count,24,9);txt(m.hold===2?(ja?'よこへ':'GUIDE'):m.hold===1?(ja?'あげる':'LIFT'):(ja?'なえを たなへ':'SEED TO SHELF'),51,9,mint);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',108,9,fg);
 rect(6,12,117,1,frame);rect(4,60,119,1,frame);rect(4,14,1,47,dim);rect(123,14,1,47,dim);
 for(let y=18;y<58;y+=6){rect(10,y,1,1,dim);rect(118,y,1,1,dim);}
 shelf(rows[0],m.low);shelf(rows[1],m.high);
 rect(m.dock-6,15,13,1,amber);rect(m.dock-7,15,1,5,amber);rect(m.dock+7,15,1,5,amber);
 rect(m.mx-4,11,9,3,fg);rect(m.mx-2,14,5,1,amber);
 if(m.hold===1){for(let y=18;y<=Math.max(20,m.y-4);y+=4){rect(m.mx-7,y,1,2,mint);rect(m.mx+7,y,1,2,mint);}}
 else if(m.hold===2){for(let x=m.mx-10;x<=m.mx+10;x+=4)rect(x,m.y+2,2,1,amber);}
 else {rect(m.mx-8,16,1,3,frame);rect(m.mx+8,16,1,3,frame);}
 seed(m.x,m.y,m.pot,m.recovery%4>1?amber:mint);
 if(cut||pause||m.phase>1){rect(12,23,104,20,bg);rect(12,23,104,1,amber);rect(12,42,104,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'なえを おけた！':'SEEDLINGS SAFE!'):(ja?'もういちど やろう':'TRY AGAIN'),20,36);
 }
}
