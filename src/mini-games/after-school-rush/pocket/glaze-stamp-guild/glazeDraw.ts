import type {Palette,Scene,State} from './glazeCore';
const names=[["すずの まど","Tin Window"],["はねの こうぼう","Feather Kiln"],["しずく かべ","Rain Wall"],["こもれび がま","Dappled Kiln"],["ほたるの え","Firefly Mural"],["つきの うつわ","Moon Vessel"],["ほしの えつけ","Starlight Glaze"],["あかつきの かべ","Dawn Pavilion"]];
const themes={original:{night:'#241237',frame:'#795075',line:'#553b66',paint:'#382348',paper:'#fff1c9',embers:'#fcbf87',glaze:['#f4a58b','#93ded1','#ffe7a3','#c8b7f9']},
 pocket:{night:'#15281b',frame:'#476546',line:'#354b36',paint:'#253927',paper:'#eeeea7',embers:'#d2d791',glaze:['#cdd48b','#a4bb78','#e2e89d','#9bad73']}};
export function drawGlaze(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const {night,frame,line,paint,paper,embers,glaze}=themes[palette];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const word=(v:string,x:number,y:number,c=paper,size=8)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(v,x,y);};
 const outline=(x:number,y:number,w:number,h:number,c:string)=>{rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
 function glyph(g:number,x:number,y:number,k=1,c=glaze[g]){
  const patterns=['01110 11011 10001 11011 01110','00100 01110 11111 01110 00100','10001 11011 01110 11011 10001','00100 01010 10001 11111 11111'];
  for(const [j,row] of patterns[g].split(' ').entries())for(const [i,on] of [...row].entries())if(on==='1')rect(x+i*k,y+j*k,k,k,c);
 }
 rect(0,0,128,64,night);rect(0,10,128,46,paint);
 for(let i=0;i<16;i++)rect((13+i*49)%124,11+(i*13)%43,i%4===1?3:2,1,line);
 rect(2,8,124,1,frame);rect(2,56,124,1,frame);
 if(scene==='field'&&s){
  const x0=14,y0=10,p=9;
  const goal=s.goals[s.stamps];
  outline(x0-2,y0-2,49,49,frame);
  for(let n=0;n<25;n++){
   const x=x0+n%5*p,y=y0+((n/5)|0)*p,lock=!!(s.locks&(1<<n));
   rect(x,y,8,8,lock?papershadow(palette):line);
   if(lock){rect(x,y+7,8,1,embers);rect(x+7,y,1,8,embers);rect(x,y,2,2,paper);}
   if(s.recent&(1<<n))rect(x+1,y+7,6,1,embers);
   if(s.guide&&goal&&(goal.pos===n||goal.axis===1&&Math.abs(goal.pos-n)===5||goal.axis===0&&((goal.pos/5)|0)===((n/5)|0)&&Math.abs(goal.pos-n)===1))rect(x,y,8,8,frame);
   glyph(s.ink[n],x+1,y+1,1,lock?night:undefined);
   if(goal?.pos===n){
    if(goal.axis){rect(x,y,1,7,paper);rect(x+7,y,1,7,paper);}
    else{rect(x,y,8,1,paper);rect(x,y+7,8,1,paper);}
   }
   if(s.pos===n){outline(x,y,8,8,s.armed?embers:paper);if(s.armed){rect(x,y,2,2,embers);rect(x+6,y+6,2,2,embers);}}
  }
  word(ja?'えつけ':'GLAZE',4,0,paper,7);
  word(s.room<0?(ja?'おためし':'TRIAL'):(s.room+1)+'/8',41,0,embers,7);
  if(s.ticks>=0)word(Math.ceil(s.ticks/30)+'s',103,0,paper,7);
  const panelX=66;
  word(ja?'つぎの しるし':'NEXT STAMP',panelX,11);
  for(const [i,g] of s.goals.entries()){
   const x=panelX+i*18,y=24;rect(x-2,y-2,16,17,i===s.stamps?embers:frame);rect(x-1,y-1,14,15,night);
   if(i<s.stamps){rect(x+2,y+7,3,3,paper);rect(x+4,y+8,2,2,paper);rect(x+5,y+6,2,3,paper);rect(x+7,y+3,2,5,paper);}
   else{
    glyph(g.ink,x+1,y,2);
    if(g.axis===1)rect(x+12,y+1,1,8,paper);else rect(x+2,y+11,8,1,paper);
   }
  }
  word((ja?'のこり ':'SWAPS ')+s.moves,panelX,46,embers);
  const status=s.guide?(ja?'A/B: とじる':'A/B CLOSE'):s.armed?(ja?'ほうこうを えらぶ':'CHOOSE DIRECTION'):
  s.event===3?(ja?'しるしが ちがう':'NOT THIS STAMP'):s.event===6?(ja?'やいた タイル':'TILE IS FIRED'):
  s.event===2?(ja?'みっつ そろわない':'NO TRIPLE'):(ja?'B: えらぶ    A: みほん':'B: SELECT   A: STENCIL');
  word(status,13,58,paper,6);
  if(frozen||cut||s.phase){
   rect(19,24,91,19,embers);rect(20,25,89,17,night);
   word(frozen?(ja?'いちじていし':'PAUSED'):!cut&&s.phase===1?((ja?'やけた！ ':'FIRED! ')+s.score):(ja?'ここまで':'FIRING ENDED'),33,29,paper);
  }
  return;
 }
 outline(6,9,116,46,frame);rect(8,11,112,42,line);rect(10,13,108,38,night);
 if(scene==='title'){
  word(ja?'いろつやの':'GLAZE STAMP',19,17,embers,9);word(ja?'さんれんこうぼう':'GUILD',19,29,paper,9);
  word(ja?'A: はじめる':'A: START',19,44,paper,7);
  glyph(0,91,17,2);glyph(3,102,27,2);glyph(1,89,38,2);
 }else if(scene==='complete'){
  word(ja?'はちまい やけた！':'ALL 8 MURALS FIRED!',26,19,embers,8);
  word('BEST '+best,44,34,paper,8);
 }else{
  word(ja?'えがらを えらぶ':'CHOOSE A MURAL',33,16,embers,7);
  word((room+1)+' '+names[room][ja?0:1],23,27,paper,8);
  for(let i=0;i<8;i++)rect(22+i*11,42,7,5,i===room?paper:i<open?embers:frame);
 }
}
function papershadow(p:Palette){return p==='original'?'#c38e95':'#94a976';}
