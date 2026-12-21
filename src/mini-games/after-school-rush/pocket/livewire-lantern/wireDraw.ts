import type {WireFrame,Palette,Scene} from './wireCore';
const names=[["ひかりのぶたい","Entry Stage"],["ガラスざ","Glass Hall"],["つきのてんじ","Moon Gallery"],["くものぶたい","Cloud Stage"],["ふうりんのとおり","Chime Hall"],["ゆきのせんろ","Snow Stage"],["うみべのげきじょう","Seaside Theater"],["あかつきのホール","Dawn Hall"],["おためし","Practice"]];
export function drawWire(c:CanvasRenderingContext2D,scene:Scene,m:WireFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#132018':'#11192e',stageColor=mono?'#2e442f':'#2b3651',dark=mono?'#62816a':'#586e8c';
 const bright=mono?'#f0ffd8':'#f2f2da',accent=mono?'#cfe79c':['#ffd993','#88e8d3','#d6b5ff','#b0eaf4','#fab1c0','#95d7fb','#c8eb99','#f5a98d','#f9cf9a'][m?.stage??stage];
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(t:string,x:number,y:number,size=7,ink=bright)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=ink;c.textBaseline='top';c.fillText(t,x,y);};
 const star=(x:number,y:number,ink:string)=>{box(x-3,y,7,1,ink);box(x,y-3,1,7,ink);box(x-1,y-1,3,3,ink);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(76,8,47,40,stageColor);box(76,8,4,40,dark);box(119,8,4,40,dark);
  box(80,43,39,3,accent);box(88,30,3,12,dark);box(90,30,13,2,dark);box(101,19,2,11,dark);
  star(102,18,accent);star(112,30,bright);star(94,37,bright);
  text(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ ついた！':'ALL ROOMS LIT!'):names[stage][+!ja],5,10,8);
  text(scene==='title'?(ja?'ひかりのまがりかど':'LIVEWIRE LANTERN'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,24,8,accent);
  if(best&&scene==='routes')text((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,38,7);
  text(scene==='routes'?(ja?'A で はじめる':'A: Open room'):(ja?'A で えらぶ':'A: Choose rooms'),5,53,7);return;
 }
 const xy=(i:number)=>[13+i%10*11,15+Math.floor(i/10)*9] as const;
 box(4,10,120,46,stageColor);
 for(let i=0;i<50;i++){const [x,y]=xy(i);box(x,y,1,1,dark);}
 for(const i of m.walls)if(i>=0){const [x,y]=xy(i);box(x-4,y-3,9,7,dark);box(x-2,y-1,5,1,bg);box(x-3,y+1,7,1,bg);}
 const [sx,sy]=xy(m.start);box(sx-3,sy-3,7,7,bright);box(sx-2,sy-2,5,5,bg);box(sx-1,sy-1,3,3,accent);
 m.lamps.forEach((l,i)=>{
  if(l<0)return;const [x,y]=xy(l);
  if(i<m.progress){star(x,y,bright);box(x-2,y+3,5,1,accent);}
  else{box(x-4,y-4,9,9,i===m.progress?accent:dark);box(x-3,y-3,7,7,bg);text(String(i+1),x-2,y-3,7,i===m.progress?bright:dark);}
 });
 for(const [i,l] of [m.tailB,m.tailA].entries())if(l>=0){const [x,y]=xy(l);box(x-i,y-i,1+2*i,1+2*i,dark);}
 if(m.live){
  const [x,y]=xy(m.cell);star(x,y,accent);box(x-1,y-1,3,3,bright);
  const dx=(m.dir===2?1:0)-(m.dir===1?1:0),dy=(m.dir===8?1:0)-(m.dir===4?1:0);
  box(x+4*dx-1,y+4*dy-1,3,3,bright);
 }
 text(names[m.stage][+!ja],3,1,7,accent);text(m.progress+'/'+m.count,70,1);text((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',103,1,7,accent);
 for(let i=0;i<3;i++){box(105+i*7,59,5,3,i<m.attempts?accent:dark);if(i>=m.attempts)box(106+i*7,60,3,1,bg);}
 text(m.live?(ja?'じゅうじで まがる':'PAD: BEND  B: RECALL'):(ja?'A で ひかりを おくる':'A: SEND LIGHT'),4,57,6);
 if(cut||pause||m.phase){
  box(17,25,94,15,bg);box(17,25,94,1,accent);box(17,39,94,1,accent);
  text(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'ぜんぶ ついた！':'ALL LIT!'):(ja?'ひかりが ない':'NO LIGHTS LEFT'),22,29,8,accent);
 }
}
