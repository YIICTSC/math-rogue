import type {Palette,Scene,TunnelCore,TunnelFrame} from './tunnelCore';
const W=128,H=64,CX=30;
const mono={dark:'#0a1017',sky:'#202a35',distant:'#34414e',deep:'#161e27',top:'#536272',bottom:'#495663',rim:'#a5b5bf',soft:'#728391',ink:'#eef8fa',heat:'#e9d8bf',star:'#87949d',hit:'#fff5c2'};
const inksets=[
 {dark:'#0d162b',sky:'#142d47',distant:'#25526d',deep:'#111e37',top:'#29395b',bottom:'#383358',rim:'#61b7bc',soft:'#645685',ink:'#e5f7e1',heat:'#ffca61',star:'#73e7e2',hit:'#ff9c8b'},
 {dark:'#101b22',sky:'#173a3e',distant:'#236067',deep:'#131f25',top:'#255454',bottom:'#384848',rim:'#95c8a7',soft:'#778e72',ink:'#eff8d9',heat:'#ffcc6e',star:'#84eee3',hit:'#ff9777'},
 {dark:'#1b1630',sky:'#292044',distant:'#453c70',deep:'#211b36',top:'#493765',bottom:'#433353',rim:'#9b9bdc',soft:'#785f91',ink:'#f8f1f3',heat:'#ffd574',star:'#aedcfa',hit:'#ff8f91'},
 {dark:'#131624',sky:'#2c324a',distant:'#405870',deep:'#1d2035',top:'#3d4860',bottom:'#4b3a54',rim:'#96bec5',soft:'#8c697f',ink:'#ffefd0',heat:'#ffbe61',star:'#a9efca',hit:'#ff928c'},
];
type Ink=typeof mono;
function fill(c:CanvasRenderingContext2D,k:string,x:number,y:number,w:number,h:number){c.fillStyle=k;c.fillRect(x|0,y|0,w|0,h|0);}
function line(c:CanvasRenderingContext2D,k:string,x1:number,y1:number,x2:number,y2:number){
 c.strokeStyle=k;c.beginPath();c.moveTo((x1|0)+.5,(y1|0)+.5);c.lineTo((x2|0)+.5,(y2|0)+.5);c.stroke();
}
function label(c:CanvasRenderingContext2D,k:string,text:string,x:number,y:number,align:CanvasTextAlign='left',size=8){
 c.fillStyle=k;c.font=`bold ${size}px "Noto Sans CJK JP", sans-serif`;c.textAlign=align;c.fillText(text,x,y);
}
function poly(c:CanvasRenderingContext2D,k:string,p:number[]){
 c.fillStyle=k;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill();
}
function frame(c:CanvasRenderingContext2D,k:string,x:number,y:number,w:number,h:number){c.strokeStyle=k;c.strokeRect(x+.5,y+.5,w-1,h-1);}
function glider(c:CanvasRenderingContext2D,k:Ink,x:number,y:number,engaged:boolean,trim:boolean,blink:boolean,tilt:number){
 c.save();c.translate(x|0,y|0);if(tilt)c.transform(1,tilt,0,1,0,0);
 if(engaged&&!blink){poly(c,k.star,[-6,0,-13,-1,-10,1,-15,2,-6,2]);fill(c,k.ink,-9,0,3,1);}
 if(trim){line(c,k.rim,-7,-4,-4,-2);line(c,k.rim,-7,4,-4,2);}
 poly(c,k.dark,[-8,1,-6,-2,-3,-4,2,-4,6,-2,8,0,5,4,-2,5,-6,3]);
 poly(c,blink?k.hit:k.heat,[-7,1,-4,-1,-2,-3,3,-3,7,0,5,2,-4,3]);
 poly(c,k.soft,[-4,1,3,1,0,4,-3,3]);
 fill(c,k.ink,1,-2,3,2);fill(c,k.dark,3,-2,1,1);fill(c,k.ink,5,0,2,1);
 c.restore();
}
function ring(c:CanvasRenderingContext2D,k:Ink,x:number,y:number,kind:number){
 const color=kind===1?k.star:kind===2?k.hit:k.heat;
 // Open oval and punched centre ticks are deliberately distinct even on monochrome.
 line(c,color,x-3,y-4,x-1,y-6);line(c,color,x-1,y-6,x+2,y-6);line(c,color,x+2,y-6,x+4,y-3);
 line(c,color,x+4,y-3,x+4,y+4);line(c,color,x+4,y+4,x+2,y+6);line(c,color,x+2,y+6,x-1,y+6);line(c,color,x-1,y+6,x-3,y+4);
 line(c,color,x-3,y-4,x-3,y+4);
 if(kind===1){line(c,k.ink,x-1,y,x,y+2);line(c,k.ink,x,y+2,x+2,y-2);}
 else if(kind===2){line(c,k.ink,x-1,y-1,x+2,y+2);line(c,k.ink,x+2,y-1,x-1,y+2);}
 else fill(c,k.ink,x,y,1,1);
}
function menuArt(c:CanvasRenderingContext2D,k:Ink){
 fill(c,k.sky,0,0,W,H);
 poly(c,k.top,[0,0,128,0,128,11,104,15,90,10,73,12,54,11,30,18,17,14,0,17]);
 poly(c,k.bottom,[0,48,22,44,35,51,60,48,78,46,94,51,113,43,128,48,128,64,0,64]);
 for(let i=0;i<36;++i){const px=(i*37)%W,py=18+(i*23)%27;fill(c,k.distant,px,py,1+(i%3===0?2:0),1);}
 line(c,k.rim,0,17,17,14);line(c,k.rim,17,14,30,18);line(c,k.rim,78,46,94,51);line(c,k.rim,94,51,113,43);line(c,k.rim,113,43,128,48);
 ring(c,k,109,33,0);ring(c,k,95,27,0);glider(c,k,27,35,true,false,false,0);
}
function status(c:CanvasRenderingContext2D,k:Ink,m:TunnelFrame,ja:boolean,stage:number){
 fill(c,k.dark,0,0,128,12);fill(c,k.rim,0,11,128,1);
 label(c,k.ink,stage===8?(ja?'おためし':'TRY'):(ja?'ふうどう':'TUNNEL')+' '+(stage+1),4,9);
 for(let i=0;i<m.needed;i++){
  const px=52+i*8,yes=(m.mask&(1<<i))!==0;
  frame(c,yes?k.star:k.soft,px,3,6,6);if(yes){fill(c,k.star,px+1,4,4,4);fill(c,k.dark,px+2,5,2,2);}
  else if(i<m.passed){line(c,k.hit,px+1,4,px+4,7);line(c,k.hit,px+4,4,px+1,7);}
 }
 for(let i=0;i<3;i++){const px=84+i*6; frame(c,i<m.shields?k.ink:k.soft,px,3,5,6);if(i<m.shields)fill(c,k.ink,px+1,4,3,4);}
 frame(c,k.rim,107,4,18,4);fill(c,k.heat,108,5,Math.floor(m.charge*16/56),2);
}
export function drawTunnel(c:CanvasRenderingContext2D,core:TunnelCore,scene:Scene,m:TunnelFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const k=palette==='pocket'?inksets[(stage===8?0:stage)%inksets.length]:mono;
 c.imageSmoothingEnabled=false;
 if(!m||scene!=='field'){
  menuArt(c,k);
  if(scene==='levels'){
   fill(c,k.deep,13,18,102,28);frame(c,k.rim,13,18,102,28);
   label(c,k.ink,ja?'ふうどう を えらぶ':'SELECT TUNNEL',64,28,'center');
   label(c,k.heat,`◀  ${String(stage+1).padStart(2,'0')} / ${open}  ▶`,64,41,'center',10);
   label(c,k.ink,(ja?'きろく ':'BEST ')+best,64,57,'center');return;
  }
  fill(c,k.deep,17,13,94,40);frame(c,k.rim,17,13,94,40);
  label(c,k.ink,scene==='complete'?(ja?'たっせい！':'COMPLETE'):(ja?'ふうどう の':'WIND-TUNNEL'),64,27,'center',11);
  label(c,k.heat,scene==='complete'?(ja?'ぜんぶの ふうどう':'ALL TUNNELS'):ja?'そくふうびん':'WEATHER COURIER',64,42,'center',9);
  label(c,k.ink,ja?'Aで すすむ':'A  START',64,61,'center');return;
 }
 fill(c,k.sky,0,0,W,H);
 const head=m.x/256,camera=head-CX;
 for(let dx=0;dx<W;dx++){
  const world=Math.floor(camera)+dx,t=core.tunnel_wall(world,0)>>8,f=core.tunnel_wall(world,1)>>8;
  fill(c,k.top,dx,0,1,t);fill(c,k.bottom,dx,f,1,H-f);
  fill(c,k.rim,dx,t-1,1,1);fill(c,k.rim,dx,f,1,1);
  fill(c,k.deep,dx,t+2,1,1);fill(c,k.deep,dx,f-2,1,1);
  if(((world>>2)&1)===0){fill(c,k.soft,dx,t-4,1,1);fill(c,k.soft,dx,f+3,1,1);}
  if(((world+31)&31)===0){fill(c,k.deep,dx,12,1,Math.max(0,t-15));fill(c,k.deep,dx,f+4,1,Math.max(0,H-f-5));}
  if(((world*19)&15)===6){const hy=t+5+((world*13)&7);fill(c,k.distant,dx,hy,1,1);}
 }
 for(let i=0;i<12;i++){
  const wx=(Math.floor(camera/2)+i*11+1337)%13;
  const yy=17+(i*17)%44;
  if(wx<6)fill(c,k.distant,i*11+wx,yy,2+(m.wind?2:0),1);
 }
 for(const [i,b] of m.rings.entries()){
  const px=Math.floor(b.x-camera);if(px<-4||px>=132)continue;
  const kind=(m.mask&(1<<i))!==0?1:i<m.passed?2:0;
  ring(c,k,px,b.y,kind);
  if(kind===0){fill(c,k.heat,px-7,b.y,2,1);fill(c,k.heat,px+6,b.y,2,1);}
 }
 const end=Math.floor(m.finish-camera);
 if(end>=0&&end<W){const ceil=core.tunnel_wall(m.finish,0)>>8,floor=core.tunnel_wall(m.finish,1)>>8;
  for(let yy=ceil+2;yy<floor;yy+=3)fill(c,yy%2===0?k.ink:k.soft,end,yy,2,2);}
 const prev=m.passed<m.rings.length?m.rings[m.passed]:undefined;
 if(prev&&prev.x>camera+W-4){
  const y=Math.min(49,Math.max(20,prev.y));poly(c,k.heat,[120,y-3,125,y,120,y+3]);
 }
 glider(c,k,CX,Math.round(m.y/256),!!m.motor,!!m.trim,m.guard>0&&m.age%5<2,m.velocity/1550);
 status(c,k,m,ja,stage);
 if(!m.active&&!cut&&!m.phase){fill(c,k.deep,40,48,48,12);frame(c,k.rim,40,48,48,12);label(c,k.ink,ja?'Bで はっしん':'B  LIFT',64,57,'center',7);}
 if(pause||cut||m.phase){
  const text=pause?(ja?'いちじていし':'PAUSED'):cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):m.phase===1?(ja?'クリア！':'CLEAR!'):(ja?'そくてい しっぱい':'SURVEY FAILED');
  fill(c,k.deep,15,23,98,24);frame(c,m.phase===2?k.hit:k.rim,15,23,98,24);
  label(c,k.ink,text,64,33,'center',9);
  label(c,k.heat,pause?'B':(ja?'とくてん ':'SCORE ')+m.points,64,43,'center',7);
 }
}
