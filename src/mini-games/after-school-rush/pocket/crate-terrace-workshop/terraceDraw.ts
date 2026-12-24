import type {TerracePalette,TerraceScene,TerraceState} from './terraceCore';
const copy={
 title:['立体工房','TERRACE LAB','りったいこうぼう'],
 subtitle:['箱をしるしへ運ぼう','MATCH THE CRATES','はこを しるしへ'],
 choose:['工房を選ぶ','CHOOSE TERRACE','ばしょを えらぶ'],
 record:['記録','BEST','きろく'],
 select:['Aで開始','A: START','Aで はじめる'],
 matched:['箱','BOX','はこ'],
 rotate:['A:回転','A:TURN','A:まわす'],
 push:['B+十字:押す','B+D-PAD:PUSH','B+じゅうじ:おす'],
 blocked:['行き止まり！','BOX STUCK!','つんだ！'],
 win:['運搬完了！','DELIVERED!','はこはこび クリア！'],
 all:['全工房クリア！','ALL TERRACES CLEAR','ぜんぶ クリア！'],
 pause:['一時停止','PAUSED','おやすみ'],
 time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
function round(n:number){return Math.round(n)}
export function drawTerrace(c:CanvasRenderingContext2D,scene:TerraceScene,s:TerraceState|undefined,stage:number,open:number,best:number,lang:Lang,palette:TerracePalette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const ink=mono?{bg:'#102018',fg:'#e1f3bd',top:['#50634b','#81956a','#becb91'],side:'#304536',front:'#415740',rim:'#102018',target:['#edf8d5','#dbe9b6'],box:['#c0db8d','#657c56'],hi:'#f1f8d8',shadow:'#14251e',accent:'#e9f8c7'}
 :{bg:'#172930',fg:'#fff1cc',top:['#49766e','#73a894','#b5c896'],side:'#34515e',front:'#3e686c',rim:'#142e36',target:['#ffcd7a','#e1c1ff'],box:['#e8ac5e','#9278cb'],hi:'#fff4da',shadow:'#273543',accent:'#f6d889'};
 c.imageSmoothingEnabled=false;c.fillStyle=ink.bg;c.fillRect(0,0,128,64);
 const label=(key:keyof typeof copy,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=ink.fg;c.fillText(copy[key][lang],x,y)};
 const num=(v:string,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=ink.fg;c.fillText(v,x,y)};
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(round(x),round(y),w,h)};
 const poly=(points:number[][],color:string,stroke?:string)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(round(x),round(y)):c.moveTo(round(x),round(y)));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.65;c.stroke()}};
 function tile(x:number,y:number,z:number){
  const height=3+z*4;
  poly([[x-8,y],[x,y+3],[x,y+3+height],[x-8,y+height]],ink.side,ink.rim);
  poly([[x+8,y],[x,y+3],[x,y+3+height],[x+8,y+height]],ink.front,ink.rim);
  poly([[x,y-3],[x+8,y],[x,y+3],[x-8,y]],ink.top[z],ink.rim);
  if(z>0){rect(x-5,y-1,2,1,ink.hi);if(z===2)rect(x-2,y,2,1,ink.hi);}
 }
 const crate=(x:number,y:number,id:number,solved:boolean)=>{
  const top=ink.box[id];
  poly([[x-4,y-4],[x,y-2],[x,y+1],[x-4,y-1]],ink.side,ink.rim);
  poly([[x,y-2],[x+4,y-4],[x+4,y-1],[x,y+1]],top,ink.rim);
  poly([[x,y-6],[x+4,y-4],[x,y-2],[x-4,y-4]],top,ink.rim);
  if(id===0)rect(x-1,y-5,2,2,ink.hi);
  else poly([[x,y-5],[x+2,y-4],[x,y-3],[x-2,y-4]],ink.hi);
  if(solved)rect(x-3,y-7,6,1,ink.accent);
 };
 const mark=(x:number,y:number,id:number)=>{
  if(id===0){c.strokeStyle=ink.target[0];c.lineWidth=1;c.strokeRect(x-3,y-2,6,4);rect(x-1,y-1,2,2,ink.shadow)}
  else {poly([[x,y-3],[x+5,y],[x,y+3],[x-5,y]],ink.target[1],ink.rim);rect(x-1,y-1,2,2,ink.shadow)}
 };
 function person(x:number,y:number){
  rect(x-2,y-1,5,1,ink.shadow);rect(x-1,y-5,3,4,ink.fg);rect(x-2,y-7,5,3,ink.accent);
  rect(x-1,y-8,3,1,ink.hi);rect(x+1,y-6,1,1,ink.shadow);rect(x-1,y,1,1,ink.fg);rect(x+1,y,1,1,ink.fg);
 }
 function emblem(y:number){for(let v=0;v<3;v++)for(let u=0;u<3;u++)tile(64+(u-v)*8,y+(u+v)*3-(u===1&&v===1?4:0),u===1&&v===1?1:0);mark(64-8,y+9,0);crate(64,y+2,0,false);person(72,y+3);}
 if(scene==='title'){label('title',64,3,'center',10);emblem(20);label('subtitle',64,42,'center');label('select',64,54,'center');return;}
 if(scene==='levels'){label('choose',64,4,'center',9);
  for(let i=0;i<8;i++){const x=16+(i%4)*25,y=18+Math.floor(i/4)*13;rect(x,y,20,11,i===stage?ink.fg:ink.front);c.fillStyle=i===stage?ink.bg:ink.fg;c.font='8px monospace';c.textAlign='center';c.fillText(i<open?String(i+1):'?',x+10,y+2);}
  label('record',10,49);num(String(best),37,49);label('select',118,49,'right');return;}
 if(scene==='complete'){label('all',64,9,'center',10);emblem(25);label('record',32,52);num(String(best),75,52);return;}
 if(!s)return;
 label('matched',2,1);num(s.matched+'/'+s.goal,25,1);label('rotate',126,1,'right');
 const n=s.width,r=s.rotation;
 const cells=Array.from({length:n*n},(_,i)=>{
  let u=i%n,v=Math.floor(i/n);
  for(let j=0;j<r;j++){const t=u;u=n-1-v;v=t}
  const z=s.floor[i];return {i,u,v,z,x:64+(u-v)*9,y:19+(u+v)*3-z*4};
 }).filter(t=>t.z>=0).sort((a,b)=>a.u+a.v-b.u-b.v||a.u-b.u);
 for(const {i,x,y,z} of cells){
  tile(x,y,z);
  if(i===s.target0)mark(x,y,0);
  if(i===s.target1)mark(x,y,1);
  if(i===s.crate0)crate(x,y,0,i===s.target0);
  if(i===s.crate1)crate(x,y,1,i===s.target1);
  if(i===s.player)person(x,y);
 }
 // In-view orientation indicator. The four axes rotate with the camera, not with the crate.
 num('NESW'[r],2,34,'left',8);
 label('push',64,56,'center',6);
 const overlay=cut?'time':pause?'pause':s.phase===1?'win':s.phase===2?'blocked':null;
 if(overlay){rect(6,23,116,18,ink.shadow);c.strokeStyle=ink.accent;c.strokeRect(6.5,23.5,115,17);label(overlay,64,28,'center',9);}
}
