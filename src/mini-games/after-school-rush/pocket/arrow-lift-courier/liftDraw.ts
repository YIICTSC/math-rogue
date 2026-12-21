import type {Palette,Scene,State} from './liftCore';
const names=[['あしの はら','Reed Bank'],['ゆきどけ','Snowmelt'],['ひだまりぬま','Sunlit Marsh'],['ほたる いけ','Firefly Pond'],['かぜの かわ','Wind River'],['よるの みずべ','Night Bay'],['ひかり しまたち','Lantern Islets'],['あかつきの しま','Dawn Island']];
const inks={original:['#1c2638','#24364a','#405760','#94b788','#ffdd9b','#d98b70'],pocket:['#17261a','#263f2b','#476642','#9aaf65','#e0dfa2','#c6c37a']};
const arrow:Record<number,readonly[number,number]>={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
export function drawLift(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const [ink,water,reed,moss,gold,clay]=inks[palette];
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const word=(v:string,x:number,y:number,color=gold,size=8)=>{ctx.fillStyle=color;ctx.textBaseline='top';ctx.textAlign='left';ctx.font='bold '+size+'px sans-serif';ctx.fillText(v,x,y);};
 const lift=(d:number,x:number,y:number,lit:boolean)=>{const [dx,dy]=arrow[d];box(x,y+1,8,7,lit?gold:moss);box(x-1,y+7,10,1,ink);for(let i=-1;i<=2;i++)box(x+4+dx*i,y+4+dy*i,1,1,ink);
  box(x+4+dx-dy,y+4+dy-dx,1,1,ink);box(x+4+dx+dy,y+4+dy+dx,1,1,ink);};
 function parcel(x:number,y:number,c:string){box(x+1,y+2,6,5,c);box(x+3,y+1,2,7,ink);box(x+1,y+4,6,1,ink);}
 box(0,0,128,64,ink);
 for(let i=0;i<16;i++){const x=(17*i+19)%128,y=(11*i+4)%58;box(x,y,2+(i%3),1,reed);}
 if(scene==='field'&&s){
  const ox=18,oy=12,w=10,h=9;
  box(16,10,94,47,reed);box(17,11,92,45,water);
  for(let i=0;i<45;i++){
   const cx=i%9,cy=(i/9)|0,x=ox+cx*w,y=oy+cy*h,cell=s.cells[i];
   if(cell===1){box(x+1,y+1,8,7,reed);box(x+2,y+2,4,1,gold);box(x+1,y+7,8,1,ink);}
   else if(cell){
    box(x,y+1,9,7,moss);box(x,y+7,9,1,ink);
    if(cell===4&&!s.parcel)parcel(x+1,y,clay);
    else if(cell===5){box(x+1,y+1,7,6,s.ready?gold:reed);box(x+2,y+2,5,4,ink);
       if(s.ready)box(x+3,y+3,3,2,gold);else{box(x+3,y+2,3,1,reed);box(x+4,y+3,1,3,reed);}}
    else if(cell===2)box(x+3,y+2,3,4,reed);
   }else{box(x+(i*3)%6,y+5,3,1,reed);if(s.survey)box(x+4,y+4,1,1,gold);}
  }
  for(const [i,r] of s.rafts.entries()){
   const x=ox+r.pos%9*w,y=oy+((r.pos/9)|0)*h;lift(r.dir,x,y,s.rider===i||s.survey);
   if(s.mask&(1<<i))box(x,y+1,2,2,clay);
  }
  const x=ox+s.player%9*w,y=oy+((s.player/9)|0)*h;
  box(x+3,y,3,3,gold);box(x+2,y+3,5,2,ink);box(x+3,y+3,3,2,clay);
  word(ja?'やじるし':'LIFT',3,1,gold,7);word((room+1)+'/8',43,1,moss,7);
  if(s.ticks>=0)word(Math.ceil(s.ticks/30)+'s',105,1,gold,7);else word(ja?'わたろう':'CROSS',96,1,gold,7);
  word(s.survey?'A: '+(ja?'もどる':'RESUME'):s.rider>=0?'B: '+(ja?'のってすすむ':'RIDE'):(ja?'とびいしへ':'BOARD A RAFT'),3,58,gold,6);
  word(s.parcel?(ja?'にもつあり':'PARCEL'):(ja?'にもつを さがす':'FIND PARCEL'),74,58,s.parcel?moss:clay,6);
  if(frozen||cut||s.phase){
   box(23,24,82,19,gold);box(24,25,80,17,ink);
   word(frozen?(ja?'いちじていし':'PAUSED'):s.phase===1?((ja?'できた ':'CLEAR ')+s.score):(ja?'じかんぎれ':'TIME OUT'),37,29,gold,8);
  }
  return;
 }
 box(8,9,112,46,reed);box(9,10,110,44,water);
 if(scene==='title'){
  word(ja?'やじるし リフトの':'ARROW LIFT',17,16,gold,9);word(ja?'あかりびん':'COURIER',17,29,moss,10);
  lift(2,98,30,true);lift(4,110,15,false);word(ja?'A: はじめる':'A: START',17,44,gold,7);
 }else if(scene==='complete'){
  word(ja?'８しまへ とどいた':'All eight islands reached!',21,20,gold,8);word('BEST '+best,43,38,moss,8);
 }else{
  word(ja?'しまを えらぶ':'CHOOSE AN ISLAND',37,15,gold,7);word((room+1)+' '+names[room][ja?0:1],20,28,moss,8);
  for(let j=0;j<8;j++)box(27+j*10,42,6,5,j===room?gold:j<open?moss:reed);
 }
}
