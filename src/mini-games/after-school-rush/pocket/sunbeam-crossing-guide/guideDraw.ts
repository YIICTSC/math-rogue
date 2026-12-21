import type {GuideFrame,Palette,Scene} from './guideCore';
const posts=[24,48,77,102];
export function drawGuide(c:CanvasRenderingContext2D,scene:Scene,m:GuideFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette!=='pocket';
 const [bg,fg,dark,soft,amber,mint]=mono?['#171b20','#f4f4ef','#343b41','#9babae','#f0f1e9','#b4c3c1']:['#1c2c38','#fff5d9','#2c5260','#96b7bc','#f9bd6b','#88dfc1'];
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,127-x);};
 const dash=(y:number)=>{for(let x=7;x<128;x+=9)rect(x,y,4,1,soft);};
 function mark(x:number,y:number,id:number,k=fg){
  if(id===0){rect(x-2,y-2,5,1,k);rect(x-2,y+2,5,1,k);rect(x-2,y-1,1,3,k);rect(x+2,y-1,1,3,k);}
  if(id===1){rect(x,y-2,1,5,k);rect(x-2,y,5,1,k);}
  if(id===2){rect(x-2,y-2,1,5,k);rect(x+2,y-2,1,5,k);rect(x-1,y-1,3,1,k);rect(x-1,y+1,3,1,k);}
  if(id===3){rect(x,y-2,1,5,k);rect(x-1,y-1,3,3,k);rect(x-2,y,5,1,k);}
 }
 function cart(x:number,y:number,d:number,stop:boolean){
  rect(x-7,y-2,15,4,stop?soft:amber);rect(x-5,y-4,8,3,stop?soft:amber);
  rect(x-4,y-3,3,1,bg);rect(x-4,y+2,2,2,fg);rect(x+4,y+2,2,2,fg);
  if(stop)rect(x-1,y-1,3,1,bg);else rect(x+(d>0?6:-7),y-1,2,1,fg);
 }
 function guest(x:number,y:number,id:number,active:boolean,flash:boolean){
  const k=flash?amber:active?fg:mint;
  rect(x-3,y-1,7,4,k);rect(x-2,y-3,5,2,k);rect(x-3+(id===1?5:0),y-4,2,2,k);
  rect(x-1,y,1,1,bg);rect(x+1,y,1,1,bg);if(id===2)rect(x-3,y-4,7,1,k);
  if(active){rect(x-5,y-3,1,6,fg);rect(x+5,y-3,1,6,fg);}
 }
 rect(0,0,128,64,bg);
 if(scene==='title'||scene==='complete'){
  txt(scene==='complete'?(ja?'みんな わたれた！':'EVERY PLAZA CLEAR!'):(ja?'ひだまり おうだん サポート':'SUNBEAM CROSSING GUIDE'),6,11);
  rect(0,25,128,14,dark);dash(32);
  for(let y=23;y<=39;y+=4){rect(53,y,21,1,fg);rect(57,y+1,13,1,soft);}
  cart(34,32,1,false);cart(97,32,-1,false);guest(61,19,0,true,false);guest(68,46,1,false,false);
  txt(ja?'A で はじめる':'PRESS A',38,59,amber);return;
 }
 if(scene==='routes'){
  txt(ja?'ひろばを えらぶ':'CHOOSE A PLAZA',8,12);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,stage===i?mint:dark);txt(i<open?String(i+1):'·',x+3,32,stage===i?bg:fg);}
  txt((ja?'きろく ':'BEST ')+best,9,52);txt('A ▶',103,52,amber);return;
 }
 if(!m)return;
 rect(0,11,128,1,dark);for(let i=0;i<3;i++)rect(4+i*6,4,4,4,i<m.attention?mint:dark);
 txt(m.passed+'/'+m.count,24,9);
 txt(ja?'しるし':'MARK',49,9,soft);mark(79,6,m.targets[m.pick],fg);
 txt(m.sign?'B':m.hold>0?'Ⅱ':'·',92,9,m.sign?amber:soft);
 if(m.left>=0)txt(Math.ceil(Math.max(0,m.left)/30)+'s',107,9,fg);
 for(let lane=0;lane<2;lane++){
  const y=25+lane*22;rect(0,y-6,128,13,dark);dash(y);
  for(let i=0;i<posts.length;i++)mark(posts[i],y+7,i,i===m.targets[m.pick]&&m.pick%2===lane?fg:soft);
  const stopped=m.held===lane;cart(m.traffic[lane],y,m.speeds[lane],stopped);if(stopped){rect(0,y-5,2,11,amber);rect(126,y-5,2,11,amber);}
 }
 for(let i=0;i<m.count;i++){
  const lane=i%2,y=25+lane*22,x=posts[m.marks[i]],sgn=i===1?-1:1;
  const progress=m.done[i]?1:m.walk[i]?Math.min(1,m.walk[i]/15):0;
  guest(x,y+sgn*(progress*18-9),i,i===m.pick,m.grace[i]%4>1);
 }
 if(cut||pause||m.phase>1){
  rect(12,23,104,20,bg);rect(12,23,104,1,amber);rect(12,42,104,1,amber);
  txt(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'みんな わたれた！':'SAFE CROSSING!'):(ja?'もういちど やってみよう':'TRY AGAIN'),19,36);
 }
}
