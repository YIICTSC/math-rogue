import type {Palette,Scene,SprintFrame} from './sprintCore';
const names=[['あさの わたり','DAWN SPAN'],['からくりの まち','CLOCK TOWN'],['きいろい はし','AMBER WAY'],['あおぞらだな','BLUE SHELF'],['はなぞのびん','GARDEN POST'],['こだまの みち','ECHO RAIL'],['のぼりかぜ','UPDRAFT'],['よいの そら','NIGHT SKY']]as const;
export function drawSprint(c:CanvasRenderingContext2D,scene:Scene,m:SprintFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#1c2721':'#132630',panel=mono?'#26382b':'#213946',track=mono?'#3f543a':'#32535a',line=mono?'#86a06e':'#688f98';
 const dim=mono?'#a6bd83':'#9acfc0',cream=mono?'#eff4c2':'#faf2c2',amber=mono?'#d7e29b':'#ffc176',sky=mono?'#c3da92':'#85e8e1',warn=mono?'#ccd696':'#ff9b83';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,size=7,col=cream)=>{c.fillStyle=col;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const card=(x:number,y:number,col=amber)=>{box(x+1,y,4,1,col);box(x,y+1,6,3,col);box(x+1,y+2,4,1,bg);box(x+2,y+4,2,1,col);};
 const wagon=(x:number,y:number)=>{box(x-4,y-2,8,5,cream);box(x-5,y-1,2,3,sky);box(x+4,y-1,2,3,amber);box(x-2,y-1,3,2,track);box(x-3,y+3,5,1,bg);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(3,4,122,56,panel);box(4,5,120,1,line);box(4,58,120,1,line);
  for(let i=0;i<3;i++){box(7,17+i*13,39,2,line);box(11,20+i*13,28,1,track);box(14,20+i*13,2,4,line);}
  card(34,16);card(22,30,sky);wagon(23,44);
  if(scene==='title'){txt(ja?'そらばしの':'SKYBRIDGE',51,13,8);txt(ja?'しわけびん':'SORT SPRINT',51,25,8);txt(ja?'A はじめる':'A: START',51,44,7,sky);}
  else if(scene==='levels'){txt(ja?'びんを えらぶ':'PICK A ROUTE',51,10,7);txt(String(stage+1)+'/'+open,110,10,7);txt(names[stage][ja?0:1],51,27,7);txt((ja?'きろく ':'BEST ')+best,51,43,7,sky);}
  else{txt(ja?'ぜんぶ とどいた！':'ALL MAIL IN!',51,23,8);txt(ja?'A びんへ':'A: ROUTES',51,44,7,sky);}
  return;
 }
 box(0,0,91,9,panel);box(91,0,1,64,line);txt(ja?'そらばしの びん':'SKYBRIDGE',3,0,7);
 txt(stage===8?(ja?'おためし':'TRIAL'):String(stage+1).padStart(2,'0'),65,0,6,sky);
 const yy=(d:number,l:number)=>18+(2-d)*16+(l-1)*4;
 for(let d=0;d<3;d++){
  const y=yy(d,1);box(0,y-7,91,14,track);box(0,y-7,91,1,d===m.deck?sky:line);box(0,y+6,91,1,line);
  for(let x=9-(Math.floor(m.distance/2)%12);x<88;x+=12){
    box(x,y-3,5,1,panel);box(x,y+2,5,1,panel);
    box(x+3,y+7,1,3,line);
  }
  txt(String(d+1),2,y-4,6,dim);
 }
 const xx=(z:number)=>24+Math.floor((z-m.distance)/2);
 c.save();c.beginPath();c.rect(10,9,80,53);c.clip();
 for(const b of m.carts){
  const x=xx(b.z),y=yy(b.deck,b.lane);if(x<15||x>95)continue;
  box(x-3,y-2,7,5,warn);box(x-2,y,5,1,bg);box(x-2,y+3,5,1,line);
 }
 for(const [i,f] of m.gates.entries()){
  const x=xx(f.z),y=yy(f.deck,f.lane);if(x<13||x>95)continue;
  const good=(i>=m.gcursor)||(i===m.gcursor-1&&m.event===5);
  card(x-3,y-2,good?amber:line);
  if(x>39&&i>=m.gcursor){box(x-8,y-10,17,7,panel);txt(f.lo+'–'+f.hi,x-6,y-10,5,amber);}
 }
 if(xx(m.finish)<93){const x=xx(m.finish);for(let y=12;y<61;y+=4)box(x,y,1,2,cream);}
 wagon(24,yy(m.deck,m.lane));c.restore();
 txt(ja?'はやさ':'PACE',95,1,6,sky);
 for(let i=0;i<5;i++)box(95+i*6,11-i,5,3+i,i<m.speed?amber:track);
 txt(ja?'にふだ':'TAGS',95,19,6,sky);txt(m.stamps+'/'+m.needed,112,18,7);
 txt(ja?'てん':'PTS',95,31,6,sky);txt(String(m.points),108,30,7,m.points>=m.quota?cream:amber);
 for(let i=0;i<m.shields;i++)box(96+i*7,44,4,2,warn);
 const ratio=Math.floor(29*m.distance/m.finish);box(95,60,29,1,track);box(95,60,ratio,1,sky);
 const next=m.gates[m.gcursor];const cue=m.event===7?(ja?'じょうげ':'BUMP'):next?(ja?'つぎ ':'NEXT ')+(next.deck+1):'≥'+m.quota;
 txt(cue,95,51,6,m.event===7?warn:cream);
 if(pause||cut||m.phase){box(15,23,98,20,panel);box(15,23,98,1,line);box(15,42,98,1,line);
  txt(pause?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):m.phase===1?(ja?'とどいた！':'DELIVERY IN!'):(ja?'はいそう しっぱい':'ROUTE MISSED'),22,28,8);
 }
}
