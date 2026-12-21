import type {Palette,Scene,State} from './trailCore';
import {TrailWords} from './trailWords';
const names=[['きのみの みち','Acorn Path'],['ふゆの まど','Winter Window'],['うみかぜ','Sea Breeze'],['あめの にじ','Rain and Sky'],['なみの おと','Tidal Cottage'],['まきばの あさ','Morning Hearth'],['ひつじの おか','Sheep Hill'],['あさひの もり','Sunrise Woods']];
const inks={original:['#202d31','#3b5150','#56776b','#ffdb92','#edf2cf','#d48d70'],pocket:['#1a291d','#355037','#526c46','#cbd381','#e0e5ad','#a8bd7d']};
export function drawTrail(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const [ink,wood,moss,ticket,ivory,foil]=inks[palette];
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const phrase=(v:string,x:number,y:number,color=ivory,size=8)=>{ctx.fillStyle=color;ctx.textBaseline='top';ctx.textAlign='left';ctx.font='bold '+size+'px sans-serif';ctx.fillText(v,x,y);};
 const punch=(x:number,y:number)=>{box(x+2,y,5,9,ink);box(x,y+2,9,5,ink);box(x+4,y+1,1,7,ticket);box(x+1,y+4,7,1,ticket);};
 box(0,0,128,64,ink);box(0,60,128,4,wood);
 for(let i=0;i<11;i++){box(i*11+2,1,5,1,wood);box(i*11+4,61,5,1,moss);}
 if(scene==='field'&&s){
  const nums=TrailWords[s.short?8:room][s.index],chars=nums[ja?0:1];
  const label=chars.slice(0,s.length);
  box(5,4,43,9,ticket);phrase(ja?'さがす':'FIND',7,5,ink,7);phrase(label,50,3,ivory,9);
  for(let i=0;i<3;i++){box(104+i*6,6,4,5,i<s.ink?ticket:wood);box(105+i*6,4,2,2,i<s.ink?ticket:wood);}
  const cx=12,cy=16,w=13,h=10;
  box(cx-2,cy-2,108,44,moss);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
   const bx=cx+i*w,by=cy+j*h;
   const selected=s.axis?i===s.x&&j>=s.y&&j<s.y+s.length:j===s.y&&i>=s.x&&i<s.x+s.length;
   box(bx,by,w-1,h-1,selected?ticket:((i+j)%2===0?wood:ink));
   phrase(chars[s.cells[j*8+i]-1]??' ',bx+3,by,selected?ink:ivory,8);
  }
  // Continuous corner rails, not color alone, encode the frame's orientation and exact extent.
  const bx=cx+s.x*w,by=cy+s.y*h,rw=(s.axis?1:s.length)*w-1,rh=(s.axis?s.length:1)*h-1;
  box(bx-1,by-1,rw+2,1,ivory);box(bx-1,by+rh,rw+2,1,ivory);box(bx-1,by-1,1,rh+2,ivory);box(bx+rw,by-1,1,rh+2,ivory);
  phrase(s.axis?(ja?'たて':'DOWN'):(ja?'よこ':'ACROSS'),4,57,ticket,6);
  phrase(s.sent+'/2',53,57,ivory,6);
  if(s.ticks>=0)phrase(Math.ceil(s.ticks/30)+'s',105,57,ivory,6);
  if(s.flash){box(44,57,54,7,ink);phrase(ja?'きっぷ OK':'STAMPED!',51,57,ticket,6);}
  if(cut||s.phase||frozen){
   box(20,23,88,21,ticket);box(21,24,86,19,ink);
   phrase(frozen?(ja?'いちじていし':'PAUSED'):s.phase===1?((ja?'クリア ':'CLEAR ')+s.score):s.phase===2?(ja?'インクぎれ':'NO INK'):(ja?'じかんぎれ':'TIME OUT'),37,30,ivory,8);
  }
  return;
 }
 box(8,9,112,46,ticket);box(9,10,110,44,wood);
 for(let j=12;j<55;j+=6){box(9,j,2,2,ink);box(117,j,2,2,ink);}
 if(scene==='title'){
  punch(92,18);punch(103,29);phrase(ja?'ことばの':'KANA TRAIL',18,16,ivory,10);phrase(ja?'たんけんきっぷ':'TICKETS',18,30,ticket,9);phrase(ja?'A: はじめる':'A: START',18,44,ivory,7);
 }else if(scene==='complete'){phrase(ja?'ぜんぶの きっぷに はんこ！':'Every ticket stamped!',22,19,ivory,8);phrase('BEST '+best,42,38,ticket,8);}
 else{phrase(ja?'きっぷ えらび':'CHOOSE TICKET',35,15,ticket,7);phrase((room+1)+' '+names[room][ja?0:1],22,29,ivory,8);
  for(let i=0;i<8;i++)box(27+i*10,42,5,5,i===room?ivory:i<open?ticket:moss);
 }
}
