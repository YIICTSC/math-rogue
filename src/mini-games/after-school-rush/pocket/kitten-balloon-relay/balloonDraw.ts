import type {BalloonFrame,Palette} from './balloonCore';
export type Scene='title'|'routes'|'field'|'complete';
export function drawBalloon(c:CanvasRenderingContext2D,scene:Scene,m:BalloonFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette!=='pocket',p=mono?['#142427','#e1f0d3','#4d6a64','#a9c3a0','#f5ffee']:['#18253d','#fff4cf','#54668d','#79dfca','#ff9a82'];
 const rect=(x:number,y:number,w:number,h:number,col=p[1])=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(s:string,x:number,y:number,col=p[1])=>{c.fillStyle=col;c.font='8px system-ui,sans-serif';c.fillText(s,x,y,126-x);};
 function cat(x:number,y:number) {
  rect(x-6,y-5,12,5,p[3]);rect(x-6,y-7,3,4,p[3]);rect(x+3,y-7,3,4,p[3]);
  rect(x-4,y-4,2,1,p[0]);rect(x+2,y-4,2,1,p[0]);rect(x-1,y-3,2,1,p[4]);
 }
 function ball(x:number,y:number,shade=p[4]){
  rect(x-2,y-3,4,1,shade);rect(x-3,y-2,6,4,shade);rect(x-2,y+2,4,1,shade);rect(x,y+3,1,3,shade);rect(x-1,y-2,1,2,p[1]);
 }
 function hoop(x:number,y:number,r:number,high:boolean) {
  const ink=high?p[4]:p[3];
  rect(x-r-1,y-4,1,9,ink);rect(x+r,y-4,1,9,ink);
  rect(x-r-2,y-4,3,1,ink);rect(x+r-1,y-4,3,1,ink);rect(x-r-2,y+4,3,1,ink);rect(x+r-1,y+4,3,1,ink);
  if(high){rect(x-1,y-8,2,1,ink);rect(x-3,y-7,6,1,ink);}
  else rect(x-3,y+7,6,1,ink);
  line(high?'A':'B',x-2,y+2,p[2]);
 }
 rect(0,0,128,64,p[0]);
 for(let i=0;i<8;i++){rect((i*29+13+stage*7)%126,17+(i*13)%28,1,1,p[2]);}
 if(scene==='title'||scene==='complete'){
  line(scene==='complete'?(ja?'ぜんコート クリア！':'ALL COURTS CLEAR!'):(ja?'こねこの ふうせんリレー':'KITTEN BALLOON RELAY'),8,13);
  hoop(86,26,9,true);cat(42,53);ball(58,32);
  line(ja?'A で はじめる':'A  START',72,57,p[3]);return;
 }
 if(scene==='routes'){
  line(ja?'コートを えらぶ':'CHOOSE A COURT',8,13);
  for(let i=0;i<8;i++){
   const x=10+i*14;rect(x,23,11,12,i===stage?p[3]:p[2]);line(i<open?String(i+1):'·',x+3,32,p[0]);
  }
  line((ja?'きろく ':'BEST ')+best,9,51);line('A  ▶',98,51,p[3]);return;
 }
 if(!m)return;
 for(let j=0;j<m.target;j++)rect(5+7*j,8,5,3,j<m.stamps?p[3]:p[2]);
 line((ja?'わ ':'HOOP ')+m.stamps+'/'+m.target,42,11);
 if(m.left>=0)line(Math.max(0,Math.ceil(m.left/60))+'s',103,11,p[4]);
 for(let j=0;j<3;j++)rect(j*5+5,60,3,2,j<m.miss?p[4]:p[2]);
 rect(0,56,128,1,p[2]);
 for(let j=0;j<128;j+=8)rect(j,57,2,1,p[2]);
 if(m.serve>0){line(ja?'よーい':'READY',44,26,p[3]);}
 if(m.power===0&&m.vx===0&&!pause&&m.phase===1){for(let y=41;y<54;y+=3)rect(m.x,y,1,1,p[2]);}
 hoop(m.hoop,m.hoopY,m.radius,m.high);cat(m.player,55);ball(m.x,m.y);
 if(pause||cut||m.phase>1){
  rect(14,22,100,22,p[0]);rect(14,22,100,1,p[2]);rect(14,43,100,1,p[2]);
  line(cut||m.phase===4?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===2?(ja?'せいこう！':'CLEARED!'):(ja?'おとしてしまった':'MISSED'),23,36);
 }
}
