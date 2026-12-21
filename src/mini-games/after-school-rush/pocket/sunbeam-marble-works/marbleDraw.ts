import type {State,Scene,Palette} from './marbleCore';
const names=[["あさの きのみ","Morning Seeds"],["つばめの やね","Swallow Roof"],["あめつぶ ぐち","Rain Spout"],["ゆうやけ だな","Dusk Shelf"],["しずかな にわ","Quiet Garden"],["ひびきの かべ","Echo Wall"],["ほしあかり のき","Starlight Rafters"],["あかつき こうぼう","Dawn Workshop"]];
const ink={original:['#192d2f','#284647','#4b6f62','#8dab82','#fff1c2','#efaa6f','#8bc8c6','#f4ce71'],pocket:['#16261a','#263b2a','#466647','#8ca463','#e9e8a8','#c3c980','#bacb97','#d6db96']};
export function drawMarble(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const [night,wood,shadow,leaf,paper,clay,glass,mustard]=ink[palette];
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const edge=(x:number,y:number,w:number,h:number,c:string)=>{box(x,y,w,1,c);box(x,y+h-1,w,1,c);box(x,y,1,h,c);box(x+w-1,y,1,h,c);};
 const word=(v:string,x:number,y:number,c=paper,size=8)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(v,x,y);};
 function icon(shape:number,x:number,y:number,size=1){
  const a=['01110 11011 11011 11011 01110','00100 01110 11111 01110 00100','11111 10001 10001 10001 11111'][shape%3];
  for(const [r,l] of a.split(' ').entries())for(const [i,p] of [...l].entries())if(p==='1')box(x+i*size,y+r*size,size,size,[clay,glass,mustard][shape%3]);
 }
 box(0,0,128,64,night);
 for(let y=7;y<63;y+=6){box(1,y,126,1,wood);box((y*13)%109,y+2,9,1,shadow);}
 if(scene==='field'&&s){
  const X=(lane:number)=>9+lane*12,Y=(r:number)=>17+r*7;
  box(2,8,81,49,wood);edge(2,8,81,49,leaf);
  for(let i=0;i<7;i++){
   const x=X(i);box(x,15,1,31,shadow);
   box(x-4,10,8,3,s.entry===i?clay:shadow);
   const g=s.goals.indexOf(i);
   const active=g===s.placed;
   if(g>=0){box(x-5,48,11,8,active?clay:leaf);box(x-4,48,9,6,night);
    if(g<s.placed)box(x-3,52,7,2,leaf);
    icon(g,x-2,48);
   }else{box(x-4,50,9,5,shadow);box(x-3,50,7,2,night);}
   if(s.cup===i&&!s.flying){box(x-2,45,5,2,s.event===6?clay:paper);}
  }
  for(let n=0;n<35;n++){
   const p=s.pegs[n],x=X(n%7),y=Y((n/7)|0);
   if(p===1||p===2){
    const d=p===1?-1:1;box(x-1,y,3,2,leaf);box(x+d*2,y+1,1,2,paper);
   }else if(p===3||p===4){
    const d=p===3?-1:1;box(x-2,y,5,2,mustard);box(x+d*3,y+1,2,2,clay);box(x+d*4,y+3,1,1,paper);
   }else if(p===5){
    box(x-3,y+1,7,1,clay);box(x-2,y+2,1,1,clay);box(x+2,y+2,1,1,clay);
   }
  }
  const sx=X(s.col),sy=s.row<0?11:Y(s.row);
  if(!s.flying)edge(sx-5,sy-3,11,7,paper);
  if(s.flying){
   const f=s.sub/6, x= Math.round(X(s.oldX)+(X(s.x)-X(s.oldX))*f);
   const y=Math.round(s.y<0?10+7*f:Y(s.y)+7*f);
   icon(s.placed,x-2,y-3);box(x-3,y-2,1,2,paper);
  }
  word(ja?'ビーだま':'MARBLES',4,0,paper,7);
  word(s.room<0?(ja?'おためし':'TRIAL'):(room+1)+'/8',43,0,clay,7);
  if(s.ticks>=0)word(Math.ceil(s.ticks/30)+'s',103,0,paper,7);
  const tab=86;
  word(ja?'つぎの たま':'NEXT BALL',tab,11,paper,7);
  if(s.placed<s.goals.length)icon(s.placed,tab+14,21,2);
  else word(ja?'そろった':'MATCHED',tab,22,leaf,7);
  word((ja?'のこり ':'LEFT ')+s.balls,tab,35,paper,7);
  word(s.placed+'/'+s.goals.length,tab+11,44,clay,8);
  const msg=s.flying?(ja?'ころがる…':'ROLLING…'):s.event===6?(s.via?(ja?'うけざらが ちがう':'WRONG CUP'):(ja?'ばねを とおろう':'NEEDS SPRING')):
    s.event===4&&s.row>=0?(ja?'ばねは ねている':'SPRING IS SPENT'):(ja?'B ばねを かえる   A おとす':'B FLIP    A DROP');
  word(msg,10,58,paper,6);
  if(frozen||cut||s.phase){
   box(19,24,91,19,clay);box(20,25,89,17,night);
   word(frozen?(ja?'いちじていし':'PAUSED'):!cut&&s.phase===1?((ja?'そろった！ ':'MATCHED! ')+s.score):(ja?'ここまで':'WORKSHOP CLOSED'),31,29,paper,8);
  }
  return;
 }
 edge(6,9,116,46,leaf);box(8,11,112,42,wood);box(10,13,108,38,night);
 if(scene==='title'){
  word(ja?'こもれびの':'SUNBEAM',20,18,leaf,9);word(ja?'ビーだまこうぼう':'MARBLE WORKS',20,29,paper,9);
  word(ja?'A はじめる':'A START',20,43,clay,7);
  icon(0,98,16,2);icon(1,109,28,1);icon(2,99,37,2);
 }else if(scene==='complete'){
  word(ja?'はちだい そろった！':'ALL 8 BOARDS SOLVED!',24,19,paper,8); word('BEST '+best,44,34,clay,8);
 }else{
  word(ja?'だいを えらぶ':'CHOOSE A BOARD',36,16,leaf,7);word((room+1)+' '+names[room][ja?0:1],22,27,paper,8);
  for(let i=0;i<8;i++)box(22+i*11,43,7,6,i===room?clay:i<open?leaf:shadow);
 }
}
