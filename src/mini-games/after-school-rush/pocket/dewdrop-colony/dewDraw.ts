import type {DewPalette,DewScene,DewState} from './dewCore';
const copy={
 title:['オーブス','ORBS','オーブス'],subtitle:['露玉の群生','DEWDROP COLONY','つゆだまの むれ'],
 start:['A:開始','A:START','A:はじめる'],select:['群生区を選ぶ','COLONY','むれを えらぶ'],
 best:['記録','BEST','きろく'],left:['残り','LEFT','のこり'],size:['大きさ','MASS','おおきさ'],split:['分裂','SPLIT','わけた'],
 grow:['吸収','GROW','すう'],light:['分ける','DIVIDE','わける'],
 win:['群生観察クリア！','COLONY CLEAR!','むれの かんさつ クリア！'],lose:['露玉が消えた','DEWDROP LOST','つゆだまが きえた'],all:['全8群生区クリア！','ALL 8 COLONIES CLEAR','ぜんぶ クリア！'],pause:['一時停止','PAUSED','おやすみ'],time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
export function drawDew(c:CanvasRenderingContext2D,scene:DewScene,s:DewState|undefined,stage:number,open:number,best:number,lang:Lang,palette:DewPalette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const p=mono?{bg:'#15251e',field:'#253b31',grid:'#304b3a',edge:'#6c8868',ink:'#f1f6d3',little:'#86a47f',equal:'#bccaa0',large:'#d2e0b2',dark:'#192d23',light:'#fbffdc',player:'#cce8ba'}
 :{bg:'#172c37',field:'#203d49',grid:'#28505a',edge:'#779ea6',ink:'#f6f4d8',little:'#7bd5c4',equal:'#eed29b',large:'#e9a1a0',dark:'#1b4851',light:'#f4e8a4',player:'#e1f8d4'};
 c.imageSmoothingEnabled=false;c.fillStyle=p.bg;c.fillRect(0,0,128,64);
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const label=(k:keyof typeof copy,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=p.ink;c.fillText(copy[k][lang],x,y);};
 const num=(n:number,x:number,y:number,size=9,align:CanvasTextAlign='left')=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=p.ink;c.fillText(String(n),x,y);};
 function disk(cx:number,cy:number,r:number,kind:'little'|'equal'|'large'|'player',shield=false){
  // Integer circles and different interior textures keep the state readable
  // even if every droplet is rendered in a monochrome LCD palette.
  const base=p[kind],r2=r*r,in2=Math.max(0,(r-1)*(r-1));
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const v=x*x+y*y;if(v>r2)continue;
   let color=base;if(v>in2)color=p.ink;
   else if(kind==='large'&&(x+y+2*r)%3===0)color=p.dark;
   else if(kind==='equal'&&(x===0||y===0))color=p.dark;
   else if(kind==='little'&&x*x+y*y<=1)color=p.dark;
   else if(kind==='player'&&(x===0||y===0)&&Math.abs(x)+Math.abs(y)<=3)color=p.dark;
   rect(cx+x,cy+y,1,1,color);
  }
  if(r>=3){rect(cx-r+2,cy-r+2,1,1,p.light);if(r>=5)rect(cx-r+3,cy-r+2,1,1,p.light);}
  if(shield){
   const rr=r+2;
   for(let y=-rr;y<=rr;y++)for(let x=-rr;x<=rr;x++){const v=x*x+y*y;if(v<=rr*rr&&v>=(rr-1)*(rr-1)&&(x+y)%2===0)rect(cx+x,cy+y,1,1,p.light);}
  }
 }
 if(scene==='title'){
  label('title',64,3,'center',10);label('subtitle',64,15,'center',8);
  disk(25,36,7,'little');disk(48,42,4,'equal');disk(69,32,10,'player',true);disk(98,38,11,'large');
  rect(9,52,110,1,p.edge);label('start',64,55,'center',7);return;
 }
 if(scene==='levels'){
  label('select',64,3,'center',9);
  for(let i=0;i<8;i++){const xx=13+i%4*27,yy=18+Math.floor(i/4)*14;rect(xx,yy,22,11,i===stage?p.ink:p.edge);rect(xx+1,yy+1,20,9,i===stage?p.field:p.bg);
   if(i<open)num(i+1,xx+11,yy+1,8,'center');else rect(xx+8,yy+4,6,3,p.edge);}
  label('best',5,51);num(best,35,50);label('start',123,51,'right');return;
 }
 if(scene==='complete'){
  label('all',64,11,'center',9);for(let i=0;i<8;i++)disk(15+i*14,34,4,'player');
  label('best',33,51);num(best,72,50);return;
 }
 if(!s)return;
 const ox=1,oy=4;
 rect(0,3,98,58,p.edge);rect(ox,oy,96,56,p.field);
 for(let y=4;y<56;y+=8)for(let x=(y%16?4:0);x<96;x+=8)rect(ox+x,oy+y,1,1,p.grid);
 c.save();c.beginPath();c.rect(ox,oy,96,56);c.clip();
 for(const d of s.drops.filter(d=>d.mass>0).sort((a,b)=>b.mass-a.mass)){
  const r=Math.ceil(Math.sqrt(d.mass)),kind=d.mass>s.mass?'large':d.mass===s.mass?'equal':'little';
  disk(ox+Math.round(d.x/16),oy+Math.round(d.y/16),r,kind,d.settle>8);
 }
 if(s.pulseLife>0){const xx=ox+Math.round(s.pulseX/16),yy=oy+Math.round(s.pulseY/16);rect(xx-1,yy,3,1,p.light);rect(xx,yy-1,1,3,p.light);}
 if(s.mass>0){
  const xx=ox+Math.round(s.x/16),yy=oy+Math.round(s.y/16);
  disk(xx,yy,s.radius,'player',!!s.mode||s.grace>0);
  if(s.mode){const tip=s.radius+4;rect(xx+s.aimX*tip-1,yy+s.aimY*tip-1,3,3,p.light);}
 }
 c.restore();
 label('left',113,2,'center',6);num(s.remaining,113,9,11,'center');
 label('size',113,22,'center',6);num(s.mass,113,29,10,'center');
 label('split',113,41,'center',6);num(s.splits,113,47,8,'center');label(s.mode?'light':'grow',113,57,'center',6);
 const overlay=cut?'time':pause?'pause':s.phase===1?'win':s.phase===2?'lose':null;
 if(overlay){rect(5,22,118,20,p.bg);c.strokeStyle=p.edge;c.strokeRect(5.5,22.5,117,19);label(overlay,64,28,'center',9);}
}
