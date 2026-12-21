import type {Palette,Scene,State} from './trioCore';
const market=[['あさの いち','Opening Market'],['はなの あさ','Flower Row'],['ひるの のき','Sunlit Arcade'],['そよかぜ','Spring Breeze'],['おかの いち','Hill Stalls'],['あめの あーち','Rain Arcade'],['ゆうやけ','Evening Market'],['つきあかり','Moonlit Stalls']];
const tints={original:['#24293a','#38444d','#e8dcb0','#fa916e','#ebcd7d','#a6ca94','#82bbd1'],pocket:['#1c3020','#43593b','#e5e7ae','#bdd493','#cfdc94','#a8c681','#c0d299']};
const signs=[[],['010','111','110'],['111','101','111'],['100','111','101'],['101','111','010']];
export function drawTrio(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const u=tints[palette],dark=u[0],track=u[1],light=u[2];
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const text=(t:string,x:number,y:number,c=light,sz=7)=>{ctx.fillStyle=c;ctx.font='bold '+sz+'px sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText(t,x,y);};
 function badge(k:number,x:number,y:number){
  if(k<1||k>4)return;
  box(x+1,y,5,7,u[k+2]);box(x,y+1,7,5,u[k+2]);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(signs[k][i][j]==='1')box(x+j+2,y+i+2,1,1,dark);
 }
 function queue(arr:number[],x:number,y:number){arr.forEach((v,j)=>badge(v,x+j*8,y));}
 box(0,0,128,64,dark);
 if(scene==='field'&&s){
  text(ja?'あさいち':'MARKET',3,1,light,7);text(s.sent+'/'+s.count,53,1,light,8);
  if(s.ticks>=0)text(Math.ceil(s.ticks/30)+'s',103,1,light,7);
  else text(ja?'れつへ':'DOCK',101,1,light,7);
  for(let i=0;i<4;i++){
   const y=11+i*11,goal=i===s.lane,here=i===s.track;
   box(1,y,126,9,goal?light:track);
   box(28,y+1,98,7,track);
   for(let x=34;x<124;x+=7)box(x,y+4,3,1,dark);
   if(goal){queue(s.order,3,y+1);box(27,y+1,1,7,light);}
   else{box(4,y+2,19,5,dark);text(String(i+1),10,y+1,light,6);}
   if(here){box(122,y+1,4,1,light);box(125,y+2,1,6,light);}
   if(here&&!s.gap){
    const x=30+Math.round(Math.min(s.position,118)*66/118);box(x-1,y,26,9,dark);queue(s.tray,x,y+1);
   }
  }
  text(s.brake?(ja?'B: つかった':'B: USED'):(ja?'B: ブレーキ':'B: BRAKE'),3,57,u[4],6);
  if(s.gap)text(ja?'はこいり！':'PACKED!',77,57,u[4],6);
  else text(s.spin===0?(ja?'じゅん OK':'ORDER OK'):(ja?'A: まわす':'A: ROTATE'),80,57,u[4],6);
  if(frozen||cut||s.phase){
   box(22,24,84,21,light);box(23,25,82,19,dark);
   text(frozen?(ja?'いちじていし':'PAUSED'):s.phase===1?((ja?'できた ':'CLEAR ')+s.score):s.phase===2?(ja?'はこ ちがい':'WRONG DOCK'):(ja?'じかんぎれ':'TIME OUT'),37,31,light,8);
  }
  return;
 }
 box(8,9,112,46,track);box(9,10,110,44,dark);for(let i=10;i<118;i+=7)box(i,10,4,1,u[4]);
 if(scene==='title'){
  text(ja?'あさいちの':'MARKET TRIO',18,16,light,9);text(ja?'みつぐみびん':'CONVEYOR',18,28,u[4],8);queue([1,3,2],90,20);queue([4,2,1],90,30);
  text(ja?'A: はじめる':'A: START',18,43,light,7);
 }else if(scene==='complete'){text(ja?'８つの みせに とどいた':'All eight markets served',23,20,light,8);text('BEST '+best,42,38,u[4],8);}
 else{
  text(ja?'みせを えらぶ':'CHOOSE A MARKET',33,15,light,7);text((room+1)+' '+market[room][ja?0:1],25,29,u[4],8);
  for(let j=0;j<8;j++)box(26+j*10,42,6,5,j===room?light:j<open?u[4]:track);
 }
}
