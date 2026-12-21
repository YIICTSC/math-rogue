import type {CoilFrame,Palette,Scene} from './coilCore';
const names=[["こはくのみなと","Amber Pier"],["ふたばのいりえ","Clover Basin"],["こもれびのとまり","Sunbeam Moor"],["しおさいのうら","Tide Pool"],["あかつきドック","Dawn Dock"],["こなゆきのせ","Frost Quay"],["つきなみのみち","Moonwake"],["ほしあかりのと","Starlight Locks"],["おためし","Practice"]];
export function drawCoil(c:CanvasRenderingContext2D,scene:Scene,m:CoilFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',index=m?.stage??stage;
 const ink=mono?'#eff8d5':'#fff4de',bg=mono?'#15291d':'#182537';
 const water=mono?'#39513b':['#314762','#2c5359','#295a68','#3f4c78','#634c56','#3e6473','#424364','#48426b','#365064'][index];
 const dim=mono?'#80a278':['#799599','#83a997','#8bb19a','#7d97b6','#bd8980','#8dacbe','#969bc8','#a998bd','#8ca9a5'][index];
 const pulse=mono?'#c9e395':'#fcce76',cold=mono?ink:'#9eebe9',hot=mono?ink:'#ffd1ab';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const label=(s:string,x:number,y:number,size=7,col=ink)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=col;c.textBaseline='top';c.fillText(s,x,y);};
 function boat(i:number,x:number,y:number,lit=true){
  const hue=lit?(i?hot:cold):dim;
  if(i){box(x-3,y+1,7,2,hue);box(x-2,y+3,5,1,hue);box(x-1,y-3,1,4,hue);box(x,y-2,2,2,hue);}
  else{box(x-3,y,7,1,hue);box(x-2,y+1,5,2,hue);box(x-1,y+3,3,1,hue);box(x-2,y-2,4,2,hue);box(x,y-1,1,1,bg);}
 }
 function waterway(t:number){
  box(2,9,124,47,water);
  for(let i=-1;i<12;i++){
   const x=i*13+(Math.floor(t/5)%13),y=12+((i+13)*11+index*3)%40;
   box(x,y,5+(i+1)%4,1,dim);box(x+5,y+2,3,1,water);
  }
  const bank=4+index%3*2;
  box(0,9,bank,47,bg);box(128-bank,9,bank,47,bg);
  for(let i=0;i<7;i++){box(bank,10+i*7,3+(index+i)%3,2,dim);box(124-bank,11+i*7,4,1,dim);}
  box(0,8,128,1,dim);box(0,55,128,1,dim);
 }
 function dock(x:number,y:number,i:number,occupied=false){
  const hue=occupied?pulse:i?hot:cold;
  box(x-8,y-2,2,6,hue);box(x+7,y-2,2,6,hue);box(x-8,y+4,17,1,hue);
  box(x-3,y+2,7,1,hue);if(i)box(x,y,1,5,hue);
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  waterway(0);box(3,11,74,42,bg);
  for(let i=0;i<4;i++){const y=16+i*8;box(83,y,13+i*6,1,dim);}
  dock(92,42,0,true);dock(115,42,1,true);boat(0,91,25);boat(1,112,28);
  label(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ とどけた！':'ALL HARBORS'):names[stage][+!ja],5,14,8);
  label(scene==='title'?(ja?'じしゃくの ほしぶね':'POLARIS COIL'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,27,8,pulse);
  if(best&&scene==='routes')label((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,42);
  label(scene==='routes'?(ja?'A で しゅっぱつ':'A: BEGIN'):(ja?'A で えらぶ':'A: CHOOSE HARBOR'),4,56,7,pulse);
  return;
 }
 waterway(m.ticks);
 c.save();c.beginPath();c.rect(9,9,110,46);c.clip();c.translate(0,Math.min(0,49-m.mouth));
 const leftKind=m.target,rightKind=1-m.target;
 const good=m.gliders.every((g,i)=>Math.abs(g.ghost-(i===leftKind?m.dockLeft:m.dockRight))<=7);
 for(let i=0;i<14;i++){
  const px=m.x-43+i*6,dy=(i%2?1:-1)*15;
  box(px,m.y+dy,3,1,m.powered&&m.gliders.some(g=>!!g.v)?pulse:dim);
 }
 for(let i=0;i<5;i++)for(const side of [-1,1])box(m.x+side*43,m.y-12+i*6,1,3,dim);
 box(m.x-5,m.y-5,11,11,bg);
 box(m.x-4,m.y-4,1,9,dim);box(m.x+4,m.y-4,1,9,dim);
 box(m.x-3,m.y-3,6,2,pulse);box(m.x-3,m.y+2,6,2,pulse);
 label(m.polarity?'+‹':'›+',m.x-5,m.y-5,7,ink);
 dock(m.dockLeft,m.mouth,leftKind,m.gliders[leftKind].land===1);
 dock(m.dockRight,m.mouth,rightKind,m.gliders[rightKind].land===1);
 for(const [i,g] of m.gliders.entries()){
  if(!g.land){
   box(g.ghost-2,m.mouth-3,5,1,good?pulse:dim);if(i)box(g.ghost,m.mouth-5,1,5,good?pulse:dim);
   box(g.x-1,g.y-6,3,1,dim);box(g.x,g.y-8,1,1,dim);
  }
  boat(i,g.x,g.y,!g.land||g.land===1);
 }
 c.restore();
 label(names[index][+!ja],4,0,7,pulse);label(m.taken+'/'+m.total,78,0);label((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',105,0,7,pulse);
 const hint=m.waiting?(m.last===3?(ja?'そろって ついた！':'PAIR DOCKED!'):(ja?'ふたりで みなとへ':'DOCK BOTH')):good?(ja?'A を はなす':'RELEASE A'):m.target!==m.polarity?(ja?'B で はんてん':'B: REVERSE'):(ja?'A で じしゃく':'HOLD A: COIL');
 label(hint,4,56,7,good?pulse:ink);
 for(let i=0;i<2;i++){box(110+8*i,57,5,5,i<m.stock?pulse:dim);box(111+8*i,58,3,3,bg);}
 if(cut||pause||m.phase){
  box(17,23,94,17,bg);box(17,23,94,1,pulse);box(17,39,94,1,pulse);
  label(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'にゅうこう できた！':'ALL DOCKED!'):(ja?'よびぎれ':'OUT OF SPARES'),21,27,8,pulse);
 }
}