import type {AviaryFrame,Palette,Scene} from './aviaryCore';
export function drawAviary(c:CanvasRenderingContext2D,scene:Scene,m:AviaryFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette!=='pocket',colors=mono?['#172a27','#ecf3d5','#607668','#b8cfa3','#fcfff2']:['#282141','#fff3ce','#716486','#91e4ca','#ffc382'];
 const [bg,fg,dim,leaf,warm]=colors;
 const rect=(x:number,y:number,w:number,h:number,k=fg)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(s:string,x:number,y:number,k=fg)=>{c.fillStyle=k;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function bird(x:number,y:number,facesRight:boolean){
  const d=facesRight?1:-1;
  rect(x-3,y-2,7,4,warm);rect(x-3,y+2,5,1,warm);rect(x+(d>0?1:-3),y-4,3,2,warm);
  rect(x+3*d,y-2,2,1,fg);rect(x+d,y-2,1,1,bg);rect(x-d*3-1,y-1,3,2,leaf);
 }
 function marker(x:number,y:number,id:number,k=fg){
  if(id===0){rect(x-2,y-1,5,3,k);rect(x-1,y-2,3,5,k);}
  else if(id===1){rect(x-2,y-2,5,5,k);rect(x-1,y-1,3,3,bg);}
  else{rect(x,y-2,1,1,k);rect(x-1,y-1,3,1,k);rect(x-2,y,5,2,k);}
 }
 const ys=[24,38,52];
 rect(0,0,128,64,bg); rect(0,13,128,1,dim);
 for(let i=0;i<9;i++)rect((17+i*29+stage*7)%128,15+(i*17)%47,1,1,dim);
 if(scene==='title'||scene==='complete'){
  line(scene==='complete'?(ja?'みんな おやすみ！':'EVERY BIRD SETTLED!'):(ja?'ゆうぐれ ことりのこや':'DUSK AVIARY GUIDE'),8,11);
  rect(48,34,33,1,leaf);bird(53,29,true);bird(75,29,false);marker(64,43,1,dim);
  line(ja?'A で はじめる':'A  START',43,58,leaf);return;
 }
 if(scene==='routes'){
  line(ja?'ことりごやを えらぶ':'CHOOSE AN AVIARY',8,11);
  for(let i=0;i<8;i++){const x=10+i*14;rect(x,23,11,12,i===stage?leaf:dim);line(i<open?String(i+1):'·',x+3,32,bg);}
  line((ja?'きろく ':'BEST ')+best,9,51);line('A  ▶',98,51,leaf);return;
 }
 if(!m)return;
 line((ja?'むれ ':'PAIR ')+(m.wave+1)+'/'+m.count,45,11);if(m.left>=0)line(Math.ceil(Math.max(0,m.left)/30)+'s',108,11,warm);
 for(let i=0;i<3;i++)rect(i*6+4,6,3,3,i<m.miss?warm:dim);
 rect(63,14,2,50,dim);
 for(const s of [0,1]){
  const g=s===0?39:89,way=s===0?1:-1,marked=m.perch[s],from=m.due[s];
  const arrived=m.age>=from&&m.age<from+m.window;
  const served=(m.served&(1<<s))!==0;
  for(let i=0;i<3;i++){
   const y=ys[i];rect(g-9,y+4,18,1,dim);marker(g+way*7,y,i,i===marked?fg:dim);
   if(i===marked){rect(g-10,y-5,1,8,arrived?warm:dim);rect(g+10,y-5,1,8,arrived?warm:dim);}
  }
  const gy=ys[m.keeper[s]];
  rect(g-3,gy-3,7,6,m.side===s?leaf:dim);rect(g-1,gy-2,1,1,bg);rect(g+2,gy-2,1,1,bg);
  if(m.side===s){rect(g-6,gy+5,13,2,leaf);rect(g-8,gy+3,2,2,leaf);}
  if(served){bird(g-way*10,ys[marked],s===0);line('✓',g-4,62,leaf);}
  else if(m.age<from+m.window){
   const space=Math.max(3,Math.min(26,Math.ceil((from-m.age)/2))),x=g-space*way;
   bird(x,ys[marked]-3,s===0);if(arrived)line('A',g-2,ys[marked]-7,warm);
   if(m.recall===s&&!arrived)line(ja?'まつ':'WAIT',s===0?5:104,60,leaf);
  }
 }
 if(pause||cut||m.phase>1){rect(14,22,100,22,bg);rect(14,22,100,1,dim);rect(14,43,100,1,dim);
  line(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'みんな おやすみ！':'BIRDS SETTLED!'):(ja?'また むかえよう':'TRY AGAIN'),24,36);
 }
}
