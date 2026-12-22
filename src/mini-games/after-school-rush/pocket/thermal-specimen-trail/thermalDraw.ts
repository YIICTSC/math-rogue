import type {Palette,Scene,Survey} from './thermalCore';

const terrains=[['わきみずの おか','SPRINGBANK'],['きりの こみち','MIST WALK'],['しろい いわば','PALE ROCK'],['あおの たに','BLUE VALE'],
 ['こけの いずみ','MOSS WELL'],['やまぎわの ゆ','RIDGE SPRING'],['ゆうやけの かげ','DUSK SHADE'],['ほしふる みさき','STAR HEADLAND']];
const tones={
 original:['#122c32','#203e3e','#365c50','#69815e','#b2ce86','#f8eac0','#d89049','#f3b66a','#85e3d1','#e58265'],
 pocket:['#142a20','#253f2c','#425e3b','#6c8555','#a6b574','#f5e9ac','#92985f','#cad588','#cfdfa4','#daaa7b'],
};
const symbol={post:['00100','01110','11011','01110','00100','00100'],camp:['00100','01110','11111','10001','11111'],flag:['11100','10000','11100','10000','10000','11000'],hot:['10001','01010','00100','01010','10001'],heart:['01010','11111','11111','01110','00100']};
export function paint(ctx:CanvasRenderingContext2D,scene:Scene,s:Survey|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,hold:boolean,cut:boolean,untimed:boolean){
 const [deep,bark,lichen,moss,light,paper,ochre,fire,stream,vent]=tones[palette];
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 const line=(x:number,y:number,w:number,color:string)=>rect(x,y,w,1,color);
 const frame=(x:number,y:number,w:number,h:number,c:string)=>{line(x,y,w,c);line(x,y+h-1,w,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
 const word=(v:string,x:number,y:number,color=paper,size=7)=>{ctx.font='bold '+size+'px sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=color;ctx.fillText(v,x,y);};
 const icon=(f:keyof typeof symbol,x:number,y:number,c:string,sc=1)=>{for(const [j,r] of symbol[f].entries())for(let i=0;i<r.length;i++)if(r[i]==='1')rect(x+i*sc,y+j*sc,sc,sc,c);};
 rect(0,0,128,64,deep);
 for(let y=2;y<63;y+=6){line(0,y,128,bark);line((y*17)%112,y+2,11,lichen);}
 if(scene==='field'&&s){
  rect(0,0,128,10,bark);line(0,10,128,stream);word(ja?'ゆけむり ちょうさ':'THERMAL SURVEY',5,2,stream,6);
  word(s.room<0?(ja?'おためし':'TRIAL'):terrains[s.room][ja?0:1],67,1,paper,7);
  const X=(i:number)=>4+i%7*11,Y=(i:number)=>13+(i/7|0)*8;
  rect(3,12,78,41,moss);rect(4,13,76,39,deep);
  for(let i=0;i<35;i++){
   const v=s.cells[i],x=X(i),y=Y(i);
   if(v&32){
    if(i%7<6&&(s.cells[i+1]&32))rect(x+9,y+3,3,1,stream);
    if(i<28&&(s.cells[i+7]&32))rect(x+4,y+6,1,3,stream);
   }
   const route=v&32,opened=v&1,onpost=v&8;
   rect(x,y,10,7,v&4?deep:route?light:opened?moss:bark);
   if(v&4){line(x+1,y+1,7,lichen);line(x+3,y+3,5,moss);line(x+2,y+5,6,lichen);}
   else if(v&64)icon('hot',x+2,y+1,vent);
   else if(v&2)icon('flag',x+3,y,fire);
   else if(v&16)icon('camp',x+2,y+1,deep);
   else if(onpost)icon('post',x+2,y,route?deep:ochre);
   else if(opened){const n=v>>8;if(n)word(String(n),x+3,y-1,route?deep:paper,7);else rect(x+4,y+3,2,1,route?lichen:light);}
   else {
    line(x+(i%3)+1,y+2,3,lichen);line(x+3,y+5,4,moss);
   }
   if(i===s.cursor){
    const c=route?deep:paper;
    line(x,y,3,c);line(x+7,y,3,c);line(x,y+6,3,c);line(x+7,y+6,3,c);
    rect(x,y+1,1,2,c);rect(x+9,y+4,1,2,c);
   }
  }
  rect(84,12,42,41,bark);frame(84,12,42,41,lichen);
  word(ja?'とうだい':'POSTS',87,15,paper,5);word(s.beacons+'/2',112,14,stream,7);
  word(ja?'れんけい':'SWEEP',87,25,paper,5);word(s.calibration?'OK':'--',112,24,s.calibration?stream:fire,7);
  word(ja?'たいねつ':'SHIELD',87,34,paper,5);
  for(let i=0;i<2;i++)icon('heart',109+i*8,33,i<2-s.heat?fire:lichen);
  word(untimed?(ja?'じっくり':'UNTIMED'):(ja?'みち '+s.route:'PATH '+s.route),88,44,light,6);
  rect(0,55,128,9,bark);line(0,55,128,lichen);
  const messages=ja?['A しらべる    B しるし','よこ・たてで みちを つなごう','しるしを たてた','しるしを とった','れんけい ちょうさ！','とうだいを しらべた','あつい！ たいねつ -1','すうじと しるしを あわせよう','ふたつの とうだいへ！','ねつで ちょうさを ちゅうし']
  :['A SCAN     B FLAG','CONNECT A SAFE PATH','FLAG PLACED','FLAG REMOVED','CALIBRATED SWEEP!','BEACON SURVEYED','HEAT! SHIELD -1','MATCH GIVEN COUNT TO FLAGS','TWO BEACONS CONNECTED!','HEAT ENDED THE SURVEY'];
  word(messages[s.event]??messages[0],5,56,paper,7);
  if(hold||cut||s.phase){
   rect(15,22,98,22,lichen);rect(17,24,94,18,deep);frame(17,24,94,18,s.phase===1?stream:fire);
   word(hold?(ja?'いちじていし':'PAUSED'):cut?(ja?'ここまで':'TIME UP'):s.phase===1?(ja?'ちょうさ せいこう！':'SURVEY COMPLETE!'):(ja?'ちょうさ ちゅうし':'SURVEY STOPPED'),25,29,paper,8);
  }
  return;
 }
 rect(7,9,114,44,bark);frame(7,9,114,44,moss);line(10,11,108,lichen);
 if(scene==='title'){
  word(ja?'ゆけむりの':'THERMAL',16,17,stream,10);word(ja?'ひょうほんみち':'SPECIMEN TRAIL',16,29,paper,9);
  word(ja?'A はじめる':'A START',16,42,fire,7);
  icon('post',98,23,light,2);icon('camp',87,35,ochre);icon('hot',111,39,vent);
 }else if(scene==='complete'){
  word(ja?'ぜんぶの みちを つないだ！':'ALL TRAILS CONNECTED!',19,19,stream,8);word('BEST '+best,43,34,paper,7);
 }else{
  word(ja?'ちょうさちを えらぶ':'CHOOSE SURVEY',22,15,stream,7);
  word((room+1)+' '+terrains[room][ja?0:1],18,26,paper,8);
  for(let i=0;i<8;i++){rect(19+i*11,42,8,6,i===room?fire:i<open?light:lichen);if(i<open)line(21+i*11,44,4,bark);}
 }
}
