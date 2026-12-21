import type {ChalkFrame,Palette,Scene} from './chalkCore';
const names=[["はじめのスラローム","First Slalom"],["あさひのこうてい","Morning Yard"],["しおかぜコーナー","Tide Corner"],["あめあがりのにわ","After the Rain"],["かえでのカーブ","Maple Curve"],["しもはしり","Frost Sprint"],["つきかげのにわ","Moonlight Yard"],["ほしぞらスキッド","Starlight Skids"],["おためし","Practice"]];
export function drawChalk(c:CanvasRenderingContext2D,scene:Scene,m:ChalkFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',i=m?.stage??stage,ink=mono?'#ebf7d0':'#fff3dc',bg=mono?'#172a20':'#1b263b';
 const track=mono?'#405442':['#38495d','#45536f','#3d5969','#464666','#554556','#465d71','#414662','#473b62','#395765'][i];
 const dim=mono?'#83966d':'#95a0ae',pulse=mono?'#d2eb9b':['#f7c570','#efa88c','#85decc','#edbbda','#ffb989','#c1e3ff','#daccff','#efb8f5','#f2d689'][i];
 const cap=mono?'#273c29':'#314054';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const t=(s:string,x:number,y:number,size=7,col=ink)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=col;c.textBaseline='top';c.fillText(s,x,y);};
 function pavement(offset:number){
  box(0,9,128,46,track);box(0,9,128,3,cap);box(0,52,128,3,cap);
  for(let x=-12;x<140;x+=14){
   const p=x-(offset%14);box(p,11,8,1,dim);box(p,51,8,1,dim);
   box(p,(i%2?30:32),4,1,dim);
  }
  for(let x=-16;x<132;x+=17){const p=x-(offset%17);for(let a=0;a<2;a++)box(p+2*a,13+((x+16)*3+i)%34,1,1,cap);}
  box(0,8,128,1,dim);box(0,55,128,1,dim);
 }
 function flag(x:number,y:number,dir:number){
  box(x,y-7,2,15,pulse);box(x-5,y-7,5,2,ink);box(x-5,y+6,5,2,ink);
  box(x+3,y-4,1,8,pulse);for(let n=0;n<3;n++)box(x+3-n,y+dir*(4-n),1+n*2,1,pulse);
 }
 function car(x:number,y:number,head:number){
  const bend=Math.round(head/3);
  box(x-8,y-3,12,7,bg);box(x-7,y-3,10,7,ink);
  box(x-4,y-4,5,2,pulse);box(x-4,y+3,5,2,pulse);
  box(x-4,y-1,4,3,cap);box(x+3,y-2+bend,4,5,ink);box(x+7,y+bend,3,1,pulse);
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  pavement(0);box(3,11,79,40,bg);flag(115,36,1);car(97,33,-8);for(let x=87;x>80;x-=2)box(x,34+(x%3),1,1,ink);
  t(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ クリア！':'ALL COURSES'):names[stage][+!ja],5,13,8);
  t(scene==='title'?(ja?'チョークドリフト':'CHALK DRIFT'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,26,8,pulse);
  if(best&&scene==='routes')t((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,42);
  t(scene==='routes'?(ja?'A で しゅっぱつ':'A: DEPART'):(ja?'A で えらぶ':'A: CHOOSE COURSE'),4,57,7,pulse);return;
 }
 pavement(Math.floor(m.distance/16));c.save();c.beginPath();c.rect(0,9,128,46);c.clip();
 const flagX=27+(m.length-m.distance)/16;
 if(flagX<131)flag(flagX,m.goalY,m.direction);
 else{t(m.direction<0?'▲':'▼',112,m.goalY-5,8,pulse);box(123,m.goalY-5,1,9,pulse);}
 for(let j=m.marks.length-1;j>=0;j--){const y=m.marks[j];if(y)box(22-j*2,y/16,j<3?3:2,1,j<4?ink:pulse);}
 car(27,m.y/16,m.head);c.restore();
 t(names[i][+!ja],4,0,7,pulse);t(m.taken+'/'+m.total,77,0);t((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',105,0,7,pulse);
 const cue=m.waiting?(m.report===3?(ja?'せんが ひけた！':'CHALK MARK!'):m.report===2?(ja?'せんが たりない':'NEED A CHALK TRACE'):(ja?'はたを ねらおう':'AIM FOR THE FLAG')):
  m.gateIn>17?(ja?'Aで かそく':'A: SPRINT'):m.gateIn>9?(m.direction>0?(ja?'↓したへ':'STEER DOWN'):(ja?'↑うえへ':'STEER UP')):
  (m.direction>0?(ja?'B＋↑うえ':'B + UP'):(ja?'B＋↓した':'B + DOWN'));
 t(cue,4,56,7,m.trail?pulse:ink);
 for(let q=0;q<4;q++)box(82+6*q,57,4,4,q<m.trail?pulse:dim);
 for(let q=0;q<2;q++){box(111+7*q,57,5,5,q<m.stock?ink:dim);box(112+7*q,58,3,3,bg);}
 if(cut||pause||m.phase){
  box(17,23,94,17,bg);box(17,23,94,1,pulse);box(17,39,94,1,pulse);
  t(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'かんそう できた！':'COURSE COMPLETE!'):(ja?'チョークぎれ':'OUT OF CHALK'),21,27,8,pulse);
 }
}