
import type {CanalFrame,CanalPalette} from './canalCore';
export type CanalScene='title'|'choose'|'board'|'end';
const colors={
 original:{night:'#152624',ridge:'#38534d',tint:'#789086',paper:'#edf5d2',marker:'#dceabe',pool:'#233e39',dye:['#f4f0c4','#accbad','#fae7a5','#d9d3bd']},
 pocket:{night:'#17263c',ridge:'#344f70',tint:'#6cb8be',paper:'#edf9ff',marker:'#f6d88c',pool:'#30446b',dye:['#f9cb7a','#8bded4','#b5dd87','#e5a7ee']},
} as const;
export function drawCanal(c:CanvasRenderingContext2D,scene:CanalScene,m:CanalFrame|undefined,stage:number,open:number,palette:CanalPalette,kana:boolean,paused:boolean,trial:boolean,untimed=false){
 const pal=colors[palette],j=(jp:string,en:string)=>kana?jp:en;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const word=(s:string,x:number,y:number,n=8,fill:string=pal.paper,align:CanvasTextAlign='left')=>{
  c.font='700 '+n+'px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=fill;c.fillText(s,x,y);};
 const poly=(points:readonly number[][],color:string,line=false)=>{
  c.beginPath();for(const [i,[x,y]] of points.entries()){if(!i)c.moveTo(x,y);else c.lineTo(x,y);}
  if(line){c.strokeStyle=color;c.lineWidth=1;c.stroke();}else{c.closePath();c.fillStyle=color;c.fill();}
 };
 const star=(x:number,y:number,color:string)=>poly([[x,y-3],[x+1,y-1],[x+3,y],[x+1,y+1],[x,y+3],[x-1,y+1],[x-3,y],[x-1,y-1]],color);
 const ink=(k:number,x:number,y:number,color:string,size=1)=>{
  const u=size;
  if(k===0)rect(x-u,y-u,2*u+1,2*u+1,color);
  if(k===1)poly([[x,y-3*u],[x+3*u,y],[x,y+3*u],[x-3*u,y]],color);
  if(k===2){rect(x-3*u,y-u,7*u,u,color);rect(x-3*u,y+u,7*u,u,color);}
  if(k===3){for(let n=-2;n<=2;n++){rect(x+n*u,y+n*u,u,u,color);rect(x+n*u,y-n*u,u,u,color);}}
 };
 c.imageSmoothingEnabled=false;rect(0,0,128,64,pal.night);rect(0,0,128,1,pal.ridge);rect(0,63,128,1,pal.ridge);
 if(scene==='title'){
  for(let x=7;x<125;x+=12){rect(x,27,6,1,pal.tint);rect(x+4,28,5,1,pal.ridge);}
  for(let i=0;i<4;i++)ink(i,27+24*i,32,pal.dye[i],1);
  word(j('にじいろすいろ','CANAL'),64,7,13,pal.paper,'center');
  word(j('こうぼう','COLORWORKS'),64,40,10,pal.marker,'center');
  word(j('Aで はじめる','A · START'),64,53,8,pal.paper,'center');
  return;
 }
 if(scene==='choose'||scene==='end'){
  word(scene==='end'?j('ぜんぶ クリア','ALL CANALS OPEN'):j('すいろを えらぶ','CHOOSE A CANAL'),64,8,11,pal.paper,'center');
  for(let i=0;i<8;i++){
   const x=8+14*i;rect(x,28,11,12,scene==='choose'&&i===stage?pal.marker:pal.ridge);
   word(String(i+1),x+5.5,29,8,scene==='choose'&&i===stage?pal.night:pal.paper,'center');
   if(i>=open)rect(x,38,11,2,pal.night);
  }
  word(scene==='end'?j('Aで すいろへ','A · CANALS'):j('← →   Aで はじめる','← →   A · PLAY'),64,51,8,pal.tint,'center');
  return;
 }
 if(!m)return;
 if(paused||m.phase){
  word(paused?j('ひとやすみ','PAUSED'):m.phase===1?j('みずが とどいた！','CANAL COMPLETE!'):m.phase===2?j('じかんぎれ','TIME UP'):j('てかず おしまい','NO MOVES LEFT'),64,15,12,pal.paper,'center');
  word(m.wet+' / '+m.goal,64,32,11,pal.marker,'center');
  if(!trial)word(paused?j('メニューで つづける','MENU · RESUME'):m.phase===1?j('Aで つぎ','A · NEXT'):j('Bで もういちど','B · RETRY'),64,51,8,pal.tint,'center');
  return;
 }
 word(j('みず','FLOW')+' '+m.wet+'/'+m.goal,4,3,8,pal.paper);
 if(trial&&!untimed){rect(51,6,19,2,pal.ridge);rect(51,6,Math.ceil(m.time/660*19),2,pal.marker);}
 for(let i=0;i<35;i++){
  const x=3+i%7*10,y=13+Math.floor(i/7)*9,k=m.tiles[i],flooded=k>=4;
  rect(x,y,9,8,k<0?pal.ridge:flooded?pal.pool:pal.night);rect(x,y+8,9,1,pal.ridge);rect(x+9,y,1,8,pal.ridge);
  if(k<0){rect(x+3,y+2,3,1,pal.tint);rect(x+1,y+4,3,1,pal.tint);rect(x+4,y+6,3,1,pal.tint);}
  if(flooded)rect(x,y,9,1,pal.tint);
  if(k>=0)ink(k&3,x+4,y+4,pal.dye[k&3]);
  if(i===m.intake){
   rect(x,y,9,1,pal.marker);rect(x,y+7,9,1,pal.marker);rect(x,y,1,8,pal.marker);rect(x+8,y,1,8,pal.marker);
   if(!flooded)star(x+4,y+4,pal.dye[k&3]);
  }
  if(i===m.source){rect(x+1,y+1,6,1,pal.paper);rect(x+1,y+6,6,1,pal.paper);}
 }
 rect(75,4,1,55,pal.ridge);
 word(j('そめる','DYE'),79,4,8,pal.tint);
 for(let i=0;i<4;i++){
  const x=79+12*i;rect(x,16,11,12,i===m.selected?pal.marker:pal.ridge);
  if(i===m.selected)rect(x+1,17,9,10,pal.night);
  ink(i,x+5,22,pal.dye[i]);
  if(m.dye===i)rect(x+3,29,5,1,pal.paper);
 }
 word(j('てかず','MOVES'),79,34,7,pal.tint);
 word(String(m.budget-m.used),123,33,9,pal.paper,'right');
 star(83,53,m.port?pal.marker:pal.tint);
 word(m.port?j('とどいた','INTAKE!'):j('ほしまで','TO INTAKE'),90,49,7,m.port?pal.marker:pal.paper);
}
