import type {KeywayPalette,KeywayScene,KeywayState} from './keywayCore';
const words={
 title:['鍵道の書庫','KEYWAY ARCHIVE','かぎみち しょこ'],intro:['鍵を集め、出口へ','FIND THE EXIT','かぎで でぐちへ'],
 stage:['書庫を選ぶ','CHOOSE ARCHIVE','しょこを えらぶ'],best:['記録','BEST','きろく'],start:['A:開始','A:START','A:はじめる'],
 room:['部屋','ROOM','へや'],key:['鍵','KEY','かぎ'],door:['扉','DOOR','とびら'],
 map:['書庫の地図','ARCHIVE MAP','しょこの ちず'],return:['B:戻る','B:BACK','B:もどる'],
 jump:['A:ジャンプ','A:JUMP','A:ジャンプ'],mapButton:['B:地図','B:MAP','B:ちず'],
 win:['出口に到着！','EXIT FOUND!','でぐちに ついた！'],lose:['鍵が足りない！','NO KEY ROUTE!','かぎが たりない！'],
 all:['全書庫クリア！','ALL ARCHIVES CLEAR','ぜんぶ クリア！'],pause:['一時停止','PAUSED','おやすみ'],
 time:['時間切れ','TIME OVER','じかんぎれ'],need:['鍵が必要','KEY NEEDED','かぎが いる']
} as const;
type Lang=0|1|2;
export function drawKeyway(c:CanvasRenderingContext2D,scene:KeywayScene,s:KeywayState|undefined,stage:number,open:number,best:number,lang:Lang,palette:KeywayPalette,pause:boolean,cut:boolean){
 const mono=palette==='original',col=mono?{bg:'#14231b',ink:'#e7f0cd',wall:'#455d46',floor:'#81906d',dark:'#263c30',light:'#e5efb4',lock:'#a4c187',shadow:'#12221b',key:'#f7f3c9'}
 :{bg:'#172538',ink:'#f3ead4',wall:'#405771',floor:'#759ca9',dark:'#263a50',light:'#b8dfcc',lock:'#e9ad69',shadow:'#152534',key:'#ffe29b'};
 c.imageSmoothingEnabled=false;const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 rect(0,0,128,64,col.bg);
 const text=(k:keyof typeof words,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(words[k][lang],x,y)};
 const num=(n:number,x:number,y:number,size=8)=>{c.font='bold '+size+'px monospace';c.textAlign='left';c.textBaseline='top';c.fillStyle=col.ink;c.fillText(String(n),x,y)};
 function key(x:number,y:number){rect(x-4,y-8,4,4,col.key);rect(x-3,y-7,2,2,col.dark);rect(x,y-6,6,2,col.key);rect(x+4,y-4,2,2,col.key);}
 function gate(x:number,y:number,open:boolean,dir:number){
  const wall=open?col.light:col.lock;
  rect(x-5,y-12,10,12,wall);rect(x-3,y-10,6,10,open?col.shadow:col.dark);
  if(!open){rect(x-2,y-6,4,4,col.lock);rect(x-1,y-7,2,2,col.key);}
  if(dir===4||dir===8){
   const a=y-15;rect(x-1,a,3,2,col.ink);rect(x,a+(dir===4?-1:2),1,3,col.ink);rect(x-2,a+(dir===4?1:0),5,1,col.ink);
  }
 }
 function person(x:number,y:number){rect(x-2,y-1,5,1,col.shadow);rect(x-2,y-7,5,3,col.key);rect(x-1,y-8,3,1,col.light);rect(x-2,y-4,5,3,col.light);rect(x+1,y-6,1,1,col.dark);rect(x-2,y-1,1,1,col.ink);rect(x+2,y-1,1,1,col.ink);}
 function ledge(x:number,w:number,y:number){rect(x,y,w,3,col.floor);rect(x,y+3,w,2,col.wall);for(let i=x+4;i<x+w;i+=7)rect(i,y+1,2,1,col.dark);}
 if(scene==='title'){
  text('title',64,3,'center',10);ledge(10,108,44);gate(88,44,false,2);key(35,43);person(51,44);
  text('intro',64,50,'center');text('start',64,57,'center',6);return;
 }
 if(scene==='levels'){
  text('stage',64,4,'center',9);for(let i=0;i<8;i++){let x=14+(i%4)*25,y=19+Math.floor(i/4)*13;rect(x,y,21,11,i===stage?col.ink:col.wall);c.fillStyle=i===stage?col.bg:col.ink;c.font='8px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(i<open?String(i+1):'?',x+10,y+2);}
  text('best',10,50);num(best,36,50);text('start',118,50,'right');return;
 }
 if(scene==='complete'){text('all',64,10,'center',10);ledge(10,108,44);gate(78,44,true,2);person(64,44);text('best',20,55);num(best,61,55);return;}
 if(!s)return;
 function overlay(){const k=cut?'time':pause?'pause':s!.phase===1?'win':s!.phase===2?'lose':null;if(k){rect(8,24,112,17,col.bg);c.strokeStyle=col.ink;c.strokeRect(8.5,24.5,111,16);text(k,64,28,'center',9);}}
 if(s.map){
  text('map',64,1,'center',8);text('key',2,1);num(s.inventory,23,1);
  const xs=s.rooms.map(r=>r[0]),ys=s.rooms.map(r=>r[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,my=(Math.min(...ys)+Math.max(...ys))/2;
  const points=s.rooms.map(r=>[Math.round(64+(r[0]-mx)*20),Math.round(33+(r[1]-my)*11)]);
  s.doors.forEach(([a,b],i)=>{let [ax,ay]=points[a],[bx,by]=points[b],color=s.opened&(1<<i)?col.light:col.wall;rect(Math.min(ax,bx),Math.min(ay,by),Math.abs(ax-bx)+1,Math.abs(ay-by)+1,color);
   if(!(s.opened&(1<<i)))rect((ax+bx)/2-1,(ay+by)/2-1,3,3,col.lock);});
  s.rooms.forEach((r,i)=>{const [x,y]=points[i];rect(x-6,y-4,13,9,s.visited&(1<<i)?col.floor:col.dark);rect(x-5,y-3,11,7,col.bg);
   if(i===s.room){c.strokeStyle=col.key;c.strokeRect(x-5.5,y-3.5,12,8);}
   if(i===s.goalRoom){rect(x-2,y-2,5,5,col.light);rect(x-1,y-1,3,3,col.shadow);}
   else if((s.visited&(1<<i))&&(r[2]&~s.picked)){rect(x-2,y-1,4,3,col.key);}
  });text('return',125,57,'right',6);overlay();return;
 }
 // Original one-way library galleries. Background shelf silhouettes do not block motion.
 for(let i=12;i<124;i+=16){rect(i,12,2,36,col.dark);rect(i+3,32,7,1,col.wall);rect(i+3,45,7,1,col.wall);}
 rect(0,9,128,1,col.wall);rect(0,52,128,4,col.floor);
 ledge(12,27,39);ledge(90,27,39);ledge(40,49,24);
 for(const [i,d] of s.doors.entries()){
  let other=d[0]===s.room?d[1]:d[1]===s.room?d[0]:-1;if(other<0)continue;
  const p=s.rooms[s.room],q=s.rooms[other],dir=q[0]<p[0]?1:q[0]>p[0]?2:q[1]<p[1]?4:8;
  gate(dir===1?5:dir===2?123:dir===4?50:78,dir<=2?52:24,!!(s.opened&(1<<i)),dir);
 }
 s.keys.forEach(([room,x,y],i)=>{if(room===s.room&&!(s.picked&(1<<i)))key(x,y);});
 if(s.room===s.goalRoom){rect(59,s.goalY-12,11,12,col.light);rect(61,s.goalY-10,7,10,col.dark);rect(63,s.goalY-8,3,6,col.key);}
 person(s.x,s.y/16);
 text('room',2,1);num(s.room+1,26,1);text('key',47,1);num(s.inventory,65,1);text('door',86,1);num(s.spent,109,1);
 if(s.blocked)text('need',64,57,'center',6);else{text('jump',2,57,'left',6);text('mapButton',126,57,'right',6);}
 overlay();
}
