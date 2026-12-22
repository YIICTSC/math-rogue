import type {EscortFrame,Palette,Scene} from './escortCore';
export function drawEscort(c:CanvasRenderingContext2D,scene:Scene,m:EscortFrame|undefined,board:string[],stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const [bg,fg,dim,frame,amber,mint,blue]=palette==='pocket'?['#17243c','#fff6de','#304455','#5b8497','#ffd685','#8bdfb5','#a6c9ee']:['#1d2427','#f8f1dc','#38484a','#768689','#f1e8c6','#d1dfc5','#c4d2d4'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,127-x);};
 const xOf=(p:number)=>8+(p%14)*8,yOf=(p:number)=>10+Math.floor(p/14)*8;
 function lantern(x:number,y:number,k=amber){
  rect(x+3,y,2,2,fg);rect(x+2,y+2,4,1,k);rect(x+1,y+3,6,3,k);rect(x+2,y+6,4,1,k);rect(x+3,y+4,2,1,bg);
 }
 function mascot(x:number,y:number,id:number,state:number,anim=0){
  const k=state===2?amber:id===1?blue:mint;
  rect(x+2,y+3,5,4,k);rect(x+1,y+4,7,2,k);
  if(id===0){rect(x+1,y+1,2,2,k);rect(x+5,y+1,2,2,k);}
  else if(id===1){rect(x+3,y,2,3,k);rect(x+5,y+1,1,2,k);}
  else{rect(x+1,y+2,6,1,k);rect(x+6,y+6,2,1,k);}
  rect(x+3,y+4,1,1,bg);rect(x+5,y+4,1,1,bg);
  rect(x+(anim?2:3),y+7,1,1,k);rect(x+(anim?5:6),y+7,1,1,k);
  if(state===2){rect(x,y,1,3,fg);rect(x,y+4,1,1,fg);}
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'みんな ぶじ！':'EVERYONE IS SAFE!'):(ja?'ほしあかりの いんそつノート':'STAR LANTERN ESCORT ROLL'),5,12);
  for(let i=0;i<8;i++){const x=12+i*14,y=21+(i*5)%11;rect(x,y,1+(i%2),1,frame);}
  for(let x=7;x<121;x+=6)rect(x,46,3,1,dim);
  lantern(98,27);mascot(78,33,0,1);mascot(58,34,1,1);mascot(38,35,2,1);
  rect(8,51,112,1,dim);txt(ja?'A で はじめる':'PRESS A',42,60,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'みちを えらぶ':'SELECT A PATH',8,12);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,stage===i?mint:dim);txt(i<open?String(i+1):'·',x+3,32,stage===i?bg:fg);}
  txt((ja?'きろく ':'BEST ')+best,9,52);txt('A ▶',103,52,amber);return;
 }
 if(!m)return;
 txt((ja?'れつ ':'LINE ')+m.done+'/'+m.count,3,8,mint);
 txt((ja?'マット ':'MAT ')+m.mat+'/'+m.count,51,8,amber);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',108,8);
 else {for(let i=0;i<3;i++)rect(110+i*5,4,3,3,i<3-m.loss?amber:dim);}
 for(let i=0;i<board.length;i++){
  const x=xOf(i),y=yOf(i),tile=board[i];
  if(tile==='#'){
   rect(x,y,8,7,dim);rect(x+(i%2?1:4),y+2,3,1,frame);rect(x+((i+1)%2?1:5),y+5,2,1,frame);
  }else if(tile==='G'){
   rect(x,y,8,8,frame);rect(x+1,y+1,6,6,bg);
   for(let q=0;q<4;q++)rect(x+1+(q%2)*3,y+1+Math.floor(q/2)*3,2,2,q===0||q===3?mint:dim);
  }else if(tile==='~'){
   rect(x,y,8,8,dim);rect(x+1,y+2,3,1,blue);rect(x+4,y+3,3,1,blue);
   rect(x+1,y+5,3,1,fg);rect(x+4,y+6,3,1,fg);
  }else if(i%3===0)rect(x+(i%2?3:5),y+6,1,1,frame);
 }
 for(const [id,f] of m.pups.entries()){
  const x=xOf(f.pos),y=yOf(f.pos);
  if(f.status===0){rect(x,y,8,1,frame);rect(x,y+7,8,1,frame);}
  mascot(x,y,id,f.status,Math.floor(m.ticks/8)%2);
 }
 lantern(xOf(m.leader),yOf(m.leader),m.hold?mint:amber);
 if(m.hold){const x=xOf(m.leader),y=yOf(m.leader);rect(x,y+1,1,5,fg);rect(x+7,y+1,1,5,fg);}
 const cue=m.hold?(ja?'よんでいる':'CALLING'):(ja?'A はやく　B まつ':'A DASH    B WAIT');
 txt(cue,4,63);txt(ja?'＊ゲート':'* SAFE',91,63,amber);
 if(cut||pause||m.phase!==1){
  rect(13,23,102,20,bg);rect(13,23,102,1,amber);rect(13,42,102,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'みんな ぶじ！':'SAFE TOGETHER!'):(ja?'もういちど':'TRY AGAIN'),24,36);
 }
}
