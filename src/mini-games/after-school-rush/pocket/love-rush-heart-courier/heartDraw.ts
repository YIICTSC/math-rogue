import type {Palette,Scene,HeartFrame} from './heartCore';
const names=[['そよかぜ','BREEZE'],['はなの そら','FLOWER SKY'],['あさやけ','SUNRISE'],['にじのみち','RAINBOW'],['ひかりの たき','LIGHT FALL'],['ほしの くも','STAR CLOUD'],['よぞらの うみ','NIGHT SEA'],['ひかりの もん','BRIGHT GATE']]as const;
export function drawHeart(c:CanvasRenderingContext2D,scene:Scene,m:HeartFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#17271f':'#172c47',panel=mono?'#25392b':'#233e5c',track=mono?'#3b563b':'#315579',line=mono?'#739262':'#6592ad';
 const dim=mono?'#acce8a':'#b2e9dd',cream=mono?'#f1f4bb':'#fff3d8',pink=mono?'#dfeaa8':'#ff9ab4',cyan=mono?'#cde49e':'#8ceadd',warn=mono?'#92a475':'#c4a7ed',gold=mono?'#e4edac':'#ffe18c';
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h);};
 const txt=(s:string,x:number,y:number,n=7,color=cream)=>{c.fillStyle=color;c.font='bold '+n+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const heart=(x:number,y:number,color=pink)=>{box(x-3,y-2,3,2,color);box(x+1,y-2,3,2,color);box(x-3,y,7,2,color);box(x-2,y+2,5,1,color);box(x-1,y+3,3,1,color);box(x,y+4,1,1,color);box(x-2,y-1,1,1,cream);};
 const cloud=(x:number,y:number)=>{box(x-2,y-3,4,1,warn);box(x-4,y-2,8,2,warn);box(x-5,y,10,3,warn);box(x-3,y+3,6,1,warn);box(x-3,y+1,2,1,bg);box(x+1,y+1,2,1,bg);box(x,y+3,1,2,cream);};
 const cell=(x:number,y:number)=>{box(x-2,y-3,4,7,cyan);box(x-1,y-4,2,1,cream);box(x-1,y,2,2,bg);box(x-1,y-1,2,1,gold);};
 const shine=(x:number,y:number)=>{box(x,y-4,1,9,gold);box(x-4,y,9,1,gold);box(x-2,y-2,5,5,cream);box(x,y,1,1,bg);};
 const kite=(x:number,y:number,b:boolean)=>{box(x,y-5,1,1,cream);box(x-1,y-4,3,3,cream);box(x-4,y-1,9,2,pink);box(x-6,y+1,13,2,cyan);box(x-2,y+3,5,1,cream);box(x-1,y+4,3,1,gold);box(x,y-2,1,4,bg);if(b){box(x-7,y-4,1,7,gold);box(x+7,y-4,1,7,gold);box(x-4,y+6,9,1,gold);}};
 c.imageSmoothingEnabled=false; box(0,0,128,64,bg);
 // Screen art is deliberately independent of the noncommercial artwork of the reference.
 if(scene!=='field'||!m){
  box(3,3,122,58,panel);box(4,4,120,1,line);box(4,59,120,1,line);box(47,7,1,49,line);
  for(let i=0;i<7;i++){box(9+(i*19)%33,9+i*6,1,2,dim);box(12+(i*11)%30,10+i*5,1,1,line);}
  heart(19,16);heart(35,11);cloud(30,32);shine(12,39);kite(22,49,true);
  if(scene==='title'){txt(ja?'ラブラッシュ':'LOVE RUSH',53,12,8);txt(ja?'ハートびん':'HEART COURIER',53,24,7,pink);txt(ja?'A はじめる':'A: START',53,46,7,cyan);}
  else if(scene==='levels'){txt(ja?'びんを えらぶ':'PICK A ROUTE',52,10,7);txt(String(stage+1)+'/'+open,108,10,6);txt(names[stage][ja?0:1],52,27,7,gold);txt((ja?'きろく ':'BEST ')+best,52,44,7,cyan);}
  else {txt(ja?'ぜんぶ とどいた！':'ALL LOVE IN!',52,20,7,pink);txt(ja?'A びんへ':'A: ROUTES',52,43,7,cyan);}
  return;
 }
 box(0,0,87,8,panel);box(87,0,1,64,line);
 txt(ja?'ハートびん':'HEART MAIL',2,0,7);txt(stage===8?(ja?'おためし':'TRIAL'):String(stage+1).padStart(2,'0'),58,0,6,cyan);
 c.save();c.beginPath();c.rect(0,8,87,56);c.clip();
 for(let l=0;l<5;l++){const x=11+l*15;box(x-7,8,14,56,l===m.lane?panel:bg);
   for(let j=0;j<5;j++){const y=9+((j*13+Math.floor(m.scroll/4)+l*7)%55);box(x-7,y,1,3,line);box(x+5,(y+7)%55+8,1,1,dim);}
 }
 for(const d of m.drops){if(!d.type)continue;const x=11+d.lane*15,y=Math.floor(d.y/4);
  if(d.type===1)heart(x,y);else if(d.type===2)cloud(x,y);else if(d.type===3)cell(x,y);else shine(x,y);
 }
 for(const p of m.rays)if(p.active){const x=11+p.lane*15,y=Math.floor(p.y/4);box(x,y-2,1,5,gold);box(x-1,y,3,1,cream);}
 kite(11+m.lane*15,28+m.row*8,m.breeze>0);c.restore();
 txt(ja?'ハート':'LOVE',90,1,6,pink);txt(m.hearts+'/'+m.quota,106,0,6);
 txt(ja?'くも':'CLOUD',90,11,6,warn);txt(m.clouds+'/'+m.needCloud,107,10,6);
 txt(ja?'てん':'PTS',90,21,6);txt(String(m.points),105,20,7,gold);
 txt(ja?'まもり':'SHIELD',90,31,6,cyan);txt(String(m.shields),118,30,7);
 txt(ja?'でんち':'CHARGE',90,41,6,dim);box(90,50,35,4,track);box(90,50,Math.max(1,Math.floor(m.fuel*35/100)),4,m.fuel<25?warn:cyan);
 if(m.left>=0)txt(String(Math.ceil(m.left/30))+'s',90,56,6,gold);else txt((ja?'はやさ ':'SPD ')+m.speed,90,56,6,dim);
 if(cut||m.phase||pause){
  box(8,22,72,22,panel);box(8,22,72,1,line);box(8,43,72,1,line);
  const msg=cut||m.phase===3?(ja?'じかんぎれ':'TIME UP'):m.phase===1?(ja?'とどいた！':'DELIVERED!'):m.phase===2?(ja?'でんち・まもりなし':'NO CHARGE / GUARD'):(ja?'いちじていし':'PAUSED');
  txt(msg,10,27,m.phase===2?5:8,m.phase===1?pink:cream);
 }
}
