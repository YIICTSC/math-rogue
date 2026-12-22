import {drawLcdKana,hasLcdKana} from '../lcdKana';
import type {JunctionFrame,Palette,Scene} from './junctionCore';

const glyphs:Readonly<Record<string,readonly number[]>>={
 'ぶ':[17,10,0,24,42,73,24], 'ふ':[24,4,8,16,8,36,42], 'だ':[17,18,126,16,44,32,60], 'ざ':[17,10,126,16,16,8,62], 'ぜ':[9,42,126,40,40,32,28], 'っ':[0,0,0,0,28,2,12],
 'き':[8,62,8,126,4,32,28], 'ひ':[80,84,86,68,68,68,56],'け':[36,36,63,36,36,40,48],
 'は':[36,36,47,36,36,58,21], 'ず':[65,2,126,8,20,8,16], 'が':[17,18,126,21,21,37,8],
 '！':[8,8,8,8,8,0,8], 'え':[24,2,62,4,8,23,34], 'ら':[24,0,32,62,2,34,28],
 'と':[16,16,12,24,32,32,30], 'げ':[73,74,95,72,72,72,16], 'か':[16,16,126,21,21,37,8], 'れ':[16,16,44,50,82,18,17],
};
const palettes=[
 ['#101b38','#253659','#536e94','#fff1c3','#ffffec'],['#2b1833','#473053','#925779','#ffe09d','#fff2d7'],
 ['#102829','#244746','#45837b','#caf5ba','#f0fff0'],['#201733','#3b2c54','#72598c','#f1c5ff','#fff1f7'],
 ['#3a261e','#563925','#90714e','#fee7a2','#fff2dd'],['#172640','#294668','#5788a1','#bbf3f7','#f0fff6'],
 ['#192d29','#2f5045','#5b8876','#fff1ad','#f8ffed'],['#302044','#473464','#78569a','#edbfff','#fdf2ff'],
] as const;
const inks=['#eec56f','#7de0e4','#f3a8bb','#b9e584','#b5aff5'];
const dx=[1,0,-1,0],dy=[0,1,0,-1];
export function drawJunction(c:CanvasRenderingContext2D,scene:Scene,m:JunctionFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const [night,tile,grid,gold,ink]=mono?['#17261f','#284538','#52765e','#ddecac','#f2f9d9']:palettes[stage];
 const color=(q:number)=>mono?gold:inks[q];
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const pixel=(x:number,y:number,col:string)=>box(x,y,1,1,col);
 const frame=(x:number,y:number,w:number,h:number,col:string)=>{
  box(x,y,w,1,col);box(x,y+h-1,w,1,col);box(x,y,1,h,col);box(x+w-1,y,1,h,col);
 };
 const text=(s:string,x:number,y:number,col=ink)=>{c.fillStyle=col;c.font='bold 7px monospace';c.textBaseline='top';c.fillText(s,x,y);};
 const label=(j:string,e:string,x:number,y:number,col=ink)=>{
  if(!ja){text(e,x,y,col);return;}
  for(const [i,ch] of [...j].entries()){
   const xx=x+i*8;
   if(ch===' ')continue;
   if(hasLcdKana(ch)){drawLcdKana(c,ch,xx,y,col);continue;}
   for(const [row,bits] of (glyphs[ch]??[]).entries())for(let k=0;k<7;k++)if(bits&(64>>k))pixel(xx+k,y+row,col);
  }
 };
 const sigil=(x:number,y:number,n:number,col=color(n))=>{
  const forms=[[[0,-2],[-1,-1],[-2,0],[-1,1],[0,2],[1,1],[2,0],[1,-1]],[[0,0],[0,-1],[-1,0],[1,0],[0,1]],
   [[0,-2],[0,-1],[-2,0],[-1,0],[0,0],[1,0],[2,0],[0,1],[0,2]],[[0,-1],[-2,-2],[2,-2],[-1,-1],[1,-1],[0,0],[0,1],[0,2]],
   [[-2,-2],[-1,-2],[0,-2],[1,-2],[2,-2],[-2,-1],[2,-1],[-2,0],[2,0],[-2,1],[2,1],[-2,2],[-1,2],[0,2],[1,2],[2,2]]];
  for(const [rx,ry] of forms[n])pixel(x+rx,y+ry,col);
 };
 const star=(x:number,y:number,col:string)=>{
  box(x-3,y,7,1,col);box(x,y-3,1,7,col);
  for(const d of [-1,1])for(const k of [-1,1])pixel(x+d,y+k,col);
 };
 const chip=(x:number,y:number,a:number,b:number,edge:string,dim=false)=>{
  box(x,y,18,9,night);frame(x,y,18,9,edge);box(x+8,y+2,1,5,grid);
  sigil(x+4,y+4,a,dim?grid:color(a));sigil(x+13,y+4,b,dim?grid:color(b));
 };
 c.imageSmoothingEnabled=false;
 box(0,0,128,64,night);box(0,8,128,1,grid);box(0,54,128,1,grid);
 if(scene!=='field'||!m){
  for(let k=0;k<23;k++){const x=(k*17+15)%120+4,y=(k*11+13)%43+10;pixel(x,y,grid);}
  for(const [x,y,q] of [[92,18,1],[102,37,2],[119,24,3],[80,46,4]])star(x,y,color(q));
  chip(79,28,1,1,gold);chip(105,44,2,3,gold);
  box(0,11,72,42,night);
  if(scene==='title'){label('ほしの つぎめ','STAR JUNCTION',4,19,gold);label('せいざ','CONSTELLATIONS',4,34);}
  else if(scene==='complete'){label('ぜんぶ クリア','ALL CHARTS CLEAR',3,26,gold);}
  else{label('せいざ','CHART',4,16,gold);text((stage+1)+' / '+open,4,29);if(best)text('BEST '+best,4,41);}
  text('A',4,56,gold);label('えらぶ','SELECT',14,56);return;
 }
 const px=(x:number)=>5+x*8,py=(y:number)=>11+y*6;
 box(79,9,1,44,grid);
 for(let j=0;j<63;j++){
  const x=px(j%9),y=py(Math.floor(j/9)),v=m.board[j],cell=v&7,wires=v>>3;
  if(cell===0){pixel(x,y,grid);continue;}
  if(cell===1){
   frame(x-2,y-2,5,5,tile);pixel(x-1,y-1,grid);pixel(x,y,grid);pixel(x+1,y+1,grid);continue;
  }
  const edge=color(cell-2);
  box(x-2,y-2,5,5,tile);
  if(wires&1)box(x,y,5,1,edge);
  if(wires&2)box(x,y,1,4,edge);
  if(wires&4)box(x-4,y,5,1,edge);
  if(wires&8)box(x,y-3,1,4,edge);
  sigil(x,y,cell-2,edge);
 }
 for(const goal of m.goal){
  const x=px(goal&15),y=py((goal>>4)&15),inkId=(goal>>8)&7,on=!!(goal&2048),col=color(inkId);
  if(on){star(x,y,ink);pixel(x,y,col);}
  else{pixel(x-3,y-3,col);pixel(x+3,y-3,col);pixel(x-3,y+3,col);pixel(x+3,y+3,col);sigil(x,y,inkId,col);}
 }
 const rx=px(m.rootX),ry=py(m.rootY);pixel(rx-3,ry-2,ink);pixel(rx+3,ry-2,ink);
 for(const [index,p] of m.ports.entries()){
  if(!(p&8192))continue;
  const x=p&15,y=(p>>4)&15,d=(p>>8)&3,n=(p>>10)&7,x1=x+dx[d],y1=y+dy[d],x2=x1+dx[d],y2=y1+dy[d];
  const ax=px(x)+dx[d]*4,ay=py(y)+dy[d]*3;
  pixel(ax,ay,index===m.port?ink:color(n));
  if(index===m.port){
   const busy=!!(m.board[y1*9+x1]||m.board[y2*9+x2]);
   pixel(ax+dy[d],ay-dx[d],ink);pixel(ax-dy[d],ay+dx[d],ink);
   for(const [tx,ty] of [[x1,y1],[x2,y2]]){
    const xx=px(tx),yy=py(ty),cc=busy?grid:ink;
    pixel(xx-3,yy-2,cc);pixel(xx-3,yy+2,cc);pixel(xx+3,yy-2,cc);pixel(xx+3,yy+2,cc);
   }
   if(m.selected>=0) {
    const t=m.tiles[m.selected]&31,from=m.flipped?t%5:Math.floor(t/5);
    sigil(124,40,n);
    if(n===from&&!busy){pixel(116,40,ink);pixel(117,41,ink);pixel(118,40,ink);pixel(119,39,ink);}
   }
  }
 }
 label('ほし','STARS',3,0,gold);text(m.count+'/'+m.total,21,0);
 label(m.trial?'おためし':'せいざ',m.trial?'TRIAL':'CHART '+(m.stage+1),49,0);
 text(m.left<0?'--':Math.ceil(m.left/30)+'s',111,0,gold);
 label('ふだ','TILE',84,11,gold);
 if(m.selected>=0){
  const t=m.tiles[m.selected]&31,a=m.flipped?t%5:Math.floor(t/5),b=m.flipped?Math.floor(t/5):t%5;
  chip(85,21,a,b,ink);text((m.selected+1)+'/'+m.nTiles,107,22,gold);
 }
 for(let i=0;i<m.nTiles;i++){const xx=84+i*4;box(xx,34,3,2,m.used&(1<<i)?grid:i===m.selected?ink:gold);}
 for(let i=0;i<4;i++){pixel(85+i*5,43,i<m.stock?gold:grid);pixel(86+i*5,43,i<m.stock?gold:grid);pixel(86+i*5,44,i<m.stock?gold:grid);}
 const msg:Record<number,readonly[string,string]>={
  1:['しるし ちがい','END DOES NOT MATCH'],2:['ふさがってる','PATH BLOCKED'],3:['ほしと ちがう','WRONG STAR SYMBOL'],
  5:['ぶんき した','JUNCTION OPEN'],6:['ほしが ついた','STAR CONNECTED'],7:['クリア！','CHART CLEAR'],8:['つなげない','NO PATH LEFT'],9:['じかんぎれ','TIME OVER'],
 };
 const [j,e]=msg[cut?9:m.report]??['つなげよう','ATTACH A TILE'];label(j,e,3,56,gold);
 if(cut||pause||m.phase){
  box(13,20,102,23,night);frame(13,20,102,23,gold);
  if(cut||m.phase===3)label('じかんぎれ','TIME OVER',20,28);
  else if(pause)label('いちじていし','PAUSED',20,28);
  else if(m.phase===1)label('クリア！','CHART CLEAR',20,28,ink);
  else label('つなげない','NO PATH LEFT',20,28);
 }
}
