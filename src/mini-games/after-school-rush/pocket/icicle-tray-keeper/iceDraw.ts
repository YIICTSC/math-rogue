import type {IceFrame,Palette,Scene} from './iceCore';
export function drawIce(c:CanvasRenderingContext2D,scene:Scene,m:IceFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const [bg,fg,dim,line,amber,mint,ice]=palette==='pocket'?['#1b2744','#fbf8e4','#334662','#6a99ad','#ffa876','#b2e0d6','#a7deff']:['#242727','#f6efe0','#424850','#849096','#ede1bb','#d9e2d3','#e1e9e9'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,128-x);};
 function chunk(x:number,y:number,k=ice){
  rect(x+3,y,5,1,fg);rect(x+1,y+1,9,2,k);rect(x+2,y+3,7,2,k);
  rect(x+5,y+5,2,1,k);rect(x+2,y+2,2,1,line);rect(x+7,y+3,1,1,fg);
 }
 function tray(x:number,y:number,hot:boolean){
  const k=hot?mint:amber;rect(x,y,2,4,k);rect(x+12,y,2,4,k);
  rect(x+1,y+3,12,2,k);rect(x+3,y+5,9,1,line);
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'ぜんぶ うけとった！':'EVERY TRAY FULL!'):(ja?'つららだなの うけざら':'ICICLE TRAY KEEPER'),7,12);
  for(let i=0;i<4;i++){
   const x=16+i*25;rect(x+6,17,1,5,line);chunk(x,23+(i%2)*6);rect(x-1,33+(i%2)*6,13,2,amber);
  }
  tray(58,46,true);txt(ja?'A で はじめる':'PRESS A',40,62,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'たなを えらぶ':'CHOOSE A RACK',7,11);
  for(let i=0;i<8;i++){
   const x=10+i*14;rect(x,22,11,13,stage===i?mint:dim);
   txt(i<open?String(1+i):'·',x+3,32,stage===i?bg:fg);
  }
  txt((ja?'きろく ':'BEST ')+best,9,51);txt('A ▶',104,51,amber);return;
 }
 if(!m)return;
 txt((ja?'うけた ':'CAUGHT ')+m.done+'/'+m.goal,3,8,mint);
 txt((ja?'おとし ':'MISSED ')+m.miss,63,8,amber);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',108,8);
 const y0=11;
 for(let x=0;x<6;x++){
  const xx=15+x*17;rect(xx,y0,1,37,dim);rect(xx+14,y0,1,37,dim);
  for(let y=0;y<6;y++){
   const i=y*6+x,yy=y0+y*6,cell=m.board[i];
   rect(xx+2+(y%2)*9,yy,1,1,dim);
   if(cell==='o')chunk(xx+2,yy,m.columns&(1<<x)?mint:ice);
   else if(cell==='='){
    const color=m.pending===i?(m.age%2?fg:amber):line;
    rect(xx+1,yy+2,13,2,color);rect(xx+3,yy+4,2,1,color);rect(xx+10,yy+4,2,1,color);
   }else if(cell==='#'){rect(xx+1,yy+1,13,5,dim);rect(xx+3,yy+3,8,1,line);}
   if(i===m.cursor&&!m.held){
    rect(xx+1,yy,3,1,amber);rect(xx+1,yy,1,3,amber);
    rect(xx+11,yy+5,3,1,amber);rect(xx+13,yy+3,1,3,amber);
   }
  }
  if(m.mask&(1<<x))rect(xx+7,55,1,2,mint);else if(m.needs&(1<<x))rect(xx+7,56,1,1,line);
 }
 const sx=15+m.tray*17;
 tray(sx,48,!!(m.drop&(1<<m.tray))||!!m.held);
 txt(m.held?(ja?'うけざら を うごかす':'SLIDE TRAY'):(ja?'A たなを はずす　 B＋←→ うける':'A UNCLIP     B+LEFT/RIGHT TRAY'),4,63);
 if(pause||cut||m.phase!==1){
  rect(12,22,104,21,bg);rect(12,22,104,1,amber);rect(12,42,104,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'うけとった！':'ALL CAUGHT!'):(ja?'おとしてしまった':'TRY ANOTHER TRAY'),22,36);
 }
}
