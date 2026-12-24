import type {Palette,Scene,PulseFrame} from './pulseCore';
const mono={bg:'#101720',tile:'#29333b',alt:'#202a33',wall:'#404e57',wallDark:'#283339',edge:'#6a7a83',dry:'#d1d5c8',wet:'#f6fff6',low:'#757e91',white:'#f1f6fd',warn:'#f6e0a7',glass:'#adbabe'};
const colors=[
 {bg:'#101c2b',tile:'#303f50',alt:'#253345',wall:'#54455f',wallDark:'#39334e',edge:'#8572a1',dry:'#dec27c',wet:'#6aefdf',low:'#6e758b',white:'#f2ecdc',warn:'#fc9f75',glass:'#a4c9d3'},
 {bg:'#132325',tile:'#304547',alt:'#263c3f',wall:'#36595a',wallDark:'#253e3c',edge:'#669289',dry:'#f1c675',wet:'#9cf3d1',low:'#587b86',white:'#e9f4d5',warn:'#feae86',glass:'#ade1c6'},
 {bg:'#21182e',tile:'#3d3348',alt:'#332a40',wall:'#584568',wallDark:'#413651',edge:'#9c72a1',dry:'#e7bc72',wet:'#89e5f3',low:'#6d7394',white:'#f3e4ec',warn:'#ff98a6',glass:'#b0c2e6'},
 {bg:'#1f1c2b',tile:'#373a4b',alt:'#302e41',wall:'#53475e',wallDark:'#3a374d',edge:'#9a8ab2',dry:'#efc579',wet:'#87e6d1',low:'#747793',white:'#f9f0d9',warn:'#ff9b8a',glass:'#bddcda'},
];
type Ink=typeof mono;
const cx=(i:number)=>3+i%9*10,cy=(i:number)=>12+Math.floor(i/9)*10;
const u=1,r=2,d=4,l=8;
const ports=[0,l|r,u|d,u|r,r|d,d|l,u|l,l|r,u|d,l|r,u|d,u|d,l|r,r,l,0];
const dx=[0,0,1,0,-1],dy=[0,-1,0,1,0],bits=[0,u,r,d,l];
function rect(c:CanvasRenderingContext2D,k:string,x:number,y:number,w:number,h:number){c.fillStyle=k;c.fillRect(x|0,y|0,w|0,h|0);}
function line(c:CanvasRenderingContext2D,k:string,x:number,y:number,x2:number,y2:number){
 c.strokeStyle=k;c.beginPath();c.moveTo((x|0)+.5,(y|0)+.5);c.lineTo((x2|0)+.5,(y2|0)+.5);c.stroke();
}
function frame(c:CanvasRenderingContext2D,k:string,x:number,y:number,w:number,h:number){
 c.strokeStyle=k;c.strokeRect(x+.5,y+.5,w-1,h-1);
}
function txt(c:CanvasRenderingContext2D,k:string,s:string,x:number,y:number,align:CanvasTextAlign='left',sz=8){
 c.fillStyle=k;c.font=`bold ${sz}px "Noto Sans CJK JP", sans-serif`;c.textAlign=align;c.fillText(s,x,y);
}
function arrow(c:CanvasRenderingContext2D,k:string,x:number,y:number,dir:number){
 const tx=dx[dir],ty=dy[dir];
 line(c,k,x+tx*2,y+ty*2,x-tx,y-ty);
 line(c,k,x+tx*2,y+ty*2,x-ty,y+tx);
 line(c,k,x+tx*2,y+ty*2,x+ty,y-tx);
}
function unit(c:CanvasRenderingContext2D,k:Ink,part:number,x:number,y:number,wet=false,odd=false){
 rect(c,odd?k.alt:k.tile,x,y,9,9);
 if(part===0){rect(c,k.edge,x+4,y+4,1,1);return;}
 if(part===15){
  rect(c,k.wall,x,y,9,9);rect(c,k.wallDark,x+1,y+1,7,6);
  for(let i=1;i<8;i+=3)line(c,k.edge,x+i,y+2,x+i-1,y+4);
  line(c,k.edge,x+1,y+7,x+7,y+7);return;
 }
 const fg=wet?k.wet:k.dry;
 for(let v=1;v<=4;v++)if(ports[part]&bits[v]){
  const xx=x+4,yy=y+4;
  if(v%2){const ys=yy+dy[v]*4;rect(c,k.bg,xx-2,Math.min(yy,ys),5,5);rect(c,fg,xx-1,Math.min(yy,ys),3,5);rect(c,k.glass,xx,Math.min(yy,ys),1,5);}
  else{const xs=xx+dx[v]*4;rect(c,k.bg,Math.min(xx,xs),yy-2,5,5);rect(c,fg,Math.min(xx,xs),yy-1,5,3);rect(c,k.glass,Math.min(xx,xs),yy,5,1);}
 }
 if(part<7){rect(c,fg,x+3,y+3,3,3);rect(c,k.glass,x+4,y+4,1,1);return;}
 if(part===7||part===8){
  rect(c,k.bg,x+1,y+1,7,7);frame(c,k.white,x+1,y+1,7,7);
  for(let i=0;i<3;i++)rect(c,wet?k.wet:k.edge,x+3,y+2+i*2,3,1);return;
 }
 if(part>=9&&part<=12){
  rect(c,k.bg,x+2,y+2,5,5);arrow(c,fg,x+4,y+4,[2,3,1,4][part-9]);return;
 }
 if(part===13){
  rect(c,k.bg,x+1,y+1,7,7);frame(c,k.white,x+1,y+1,6,7);
  rect(c,k.wet,x+2,y+4,4,3);rect(c,k.wet,x+4,y+3,2,1);rect(c,k.white,x+3,y,2,2);return;
 }
 if(part===14){
  rect(c,k.bg,x+2,y+1,6,7);frame(c,wet?k.wet:k.white,x+2,y+3,6,5);
  rect(c,k.white,x+4,y+1,2,3);rect(c,wet?k.wet:k.edge,x+3,y+6,4,1);
 }
}
function pip(c:CanvasRenderingContext2D,k:Ink,x:number,y:number,v:boolean){
 frame(c,v?k.wet:k.edge,x,y,7,6);
 if(v){line(c,k.wet,x+1,y+3,x+3,y+4);line(c,k.wet,x+3,y+4,x+5,y+1);}
}
function emblem(c:CanvasRenderingContext2D,k:Ink){
 rect(c,k.bg,0,0,128,64);
 for(let j=0;j<8;j++)for(let i=0;i<16;i++)if((i*3+j*7)%11<2)rect(c,j%2?k.tile:k.alt,i*8,j*8,7,7);
 const p=[13,1,6,2,3,7,9,1,14];
 p.forEach((n,i)=>unit(c,k,n,5+i*12,47+(i===2?2:0),i<3));
}
export function drawPulse(c:CanvasRenderingContext2D,scene:Scene,m:PulseFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const k=palette==='pocket'?colors[(stage===8?0:stage)%4]:mono;c.imageSmoothingEnabled=false;
 if(!m||scene!=='field'){
  emblem(c,k);
  if(scene==='levels'){
   rect(c,k.bg,13,7,102,34);frame(c,k.edge,13,7,102,34);
   txt(c,k.white,ja?'すいろ を えらぶ':'SELECT A LINE',64,18,'center');
   txt(c,k.dry,`◀  ${String(stage+1).padStart(2,'0')} / ${open}  ▶`,64,31,'center',10);
   txt(c,k.white,(ja?'きろく ':'BEST ')+best,69,59,'center',7);return;
  }
  rect(c,k.bg,14,6,100,38);frame(c,k.edge,14,6,100,38);
  txt(c,k.white,scene==='complete'?(ja?'たっせい！':'COMPLETE'):(ja?'すいしつ じっけん':'WATER LAB'),64,21,'center',10);
  txt(c,k.dry,scene==='complete'?(ja?'ぜんぶの すいろ':'ALL LAB LINES'):ja?'パルス すいろ':'PULSE LINE',64,35,'center',10);
  txt(c,k.white,ja?'Aで すすむ':'A  START',64,61,'center',7);return;
 }
 rect(c,k.bg,0,0,128,64);line(c,k.edge,1,10,94,10);
 txt(c,k.white,stage===8?(ja?'おためし':'TRY'):(ja?'すいろ':'LINE')+' '+(stage+1),3,8);
 txt(c,k.glass,ja?'つぎ':'NEXT',111,8,'center',7);
 txt(c,k.dry,String(m.points).padStart(3,'0'),89,8,'right',7);
 m.grid.forEach((p,i)=>unit(c,k,p,cx(i),cy(i),!!m.wet[i],(i%2)>0));
 const hx=cx(m.head)+4,hy=cy(m.head)+4;
 if(m.phase===0){
  if(m.settling){frame(c,k.white,hx-3,hy-3,7,7);rect(c,k.wet,hx,hy,1,1);}
  else{
   const d=m.heading===1?1:m.heading===2?2:m.heading===4?3:4;
   arrow(c,k.white,hx,hy,d);
  }
 }
 const px=cx(m.cursor),py=cy(m.cursor);
 for(const [sx,sy]of [[0,0],[8,0],[0,8],[8,8]]){
  rect(c,k.white,px+sx+(sx===8?-2:0),py+sy,3,1);rect(c,k.white,px+sx,py+sy+(sy===8?-2:0),1,3);
 }
 frame(c,k.edge,97,10,29,36);
 for(const [i,p]of m.queue.entries()){
  unit(c,k,p,107,12+i*11);if(i===0)frame(c,k.dry,106,11,11,11);
 }
 const dy=49;
 pip(c,k,98,dy,!!m.filtered);pip(c,k,107,dy,!!m.valved);
 for(let i=0;i<2;i++){frame(c,i<m.pressure?k.dry:k.edge,117+i*5,dy,4,6);if(i<m.pressure)rect(c,k.dry,118+i*5,dy+1,2,4);}
 if(m.fault)txt(c,k.warn,'!',112,62,'center',8);
 else if(m.filtered||m.valved)txt(c,k.glass,m.remaining.toString(),112,62,'center',7);
 if(pause||cut||m.phase){
  rect(c,k.bg,15,23,98,24);frame(c,m.phase===2?k.warn:k.edge,15,23,98,24);
  txt(c,k.white,pause?(ja?'いちじていし':'PAUSED'):cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):m.phase===1?(ja?'ろか せいこう！':'SAMPLE PASSED'):(ja?'みずもれ':'LEAK'),64,33,'center',9);
  txt(c,k.dry,pause?'B':(ja?'とくてん ':'SCORE ')+m.points,64,43,'center',7);
 }
}
