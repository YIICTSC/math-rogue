
import type {TailwindFrame,TailwindPalette} from './tailwindCore';
export type TailwindScene='title'|'choose'|'board'|'end';
const colors={
 original:{night:'#242027',panel:'#433846',dim:'#8b838f',sheet:'#f6e9da',accent:'#e8d2a7',good:'#dfdcb9',poor:'#ddacaf'},
 pocket:{night:'#20203f',panel:'#3b385a',dim:'#918bb7',sheet:'#fff0ff',accent:'#ffd88b',good:'#a8f0d0',poor:'#ffb7c6'},
} as const;
const speed=[1,4,8],cost=[0,1,3];
const signed=(n:number)=>(n<0?'−':n>0?'+':'')+Math.abs(n);
export function drawTailwind(c:CanvasRenderingContext2D,scene:TailwindScene,m:TailwindFrame|undefined,stage:number,open:number,palette:TailwindPalette,kana:boolean,paused:boolean,trial:boolean,untimed=false){
 const pal=colors[palette],j=(ja:string,en:string)=>kana?ja:en;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,n=8,color:string=pal.sheet,align:CanvasTextAlign='left')=>{
  c.font='700 '+n+'px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';
  c.fillStyle=color;c.textBaseline='top';c.textAlign=align;c.fillText(s,x,y);
 };
 const arrow=(x:number,y:number,k:number,color:string)=>{
  if(k===0){rect(x-2,y-1,5,2,color);rect(x-1,y-2,3,4,color);return;}
  for(let i=0;i<k;i++){
   c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x-3+i*3,y-3);c.lineTo(x+i*3,y);c.lineTo(x-3+i*3,y+3);c.stroke();
  }
 };
 c.imageSmoothingEnabled=false;rect(0,0,128,64,pal.night);rect(0,0,128,1,pal.panel);rect(0,63,128,1,pal.panel);
 if(scene==='title'){
  for(let i=0;i<8;i++){rect(6+15*i,30,8,1,pal.dim);rect(100-12*i,33,5,1,pal.panel);}
  rect(54,25,20,3,pal.accent);rect(72,27,6,1,pal.accent);arrow(103,27,2,pal.good);arrow(24,27,1,pal.good);
  text(j('おいかぜバトン','TAILWIND'),64,6,13,pal.sheet,'center');
  text(j('こうぼう','HANDOFF LAB'),64,38,11,pal.accent,'center');
  text(j('Aで はじめる','A · START'),64,53,8,pal.sheet,'center');return;
 }
 if(scene==='choose'||scene==='end'){
  text(scene==='end'?j('ぜんぶ クリア','ALL ROUTES CLEAR'):j('コースを えらぶ','CHOOSE A RELAY'),64,8,11,pal.sheet,'center');
  for(let i=0;i<8;i++){
   const x=8+14*i;rect(x,28,11,12,scene==='choose'&&i===stage?pal.accent:pal.panel);
   text(String(i+1),x+5.5,29,8,scene==='choose'&&i===stage?pal.night:pal.sheet,'center');
   if(i>=open)rect(x,38,11,2,pal.night);
  }
  text(scene==='end'?j('Aで コースへ','A · ROUTES'):j('← →   Aで はじめる','← →   A · PLAY'),64,51,8,pal.dim,'center');return;
 }
 if(!m)return;
 if(paused||m.phase){
  text(paused?j('ひとやすみ','PAUSED'):m.phase===1?j('リレーせいこう！','RELAY COMPLETE!'):m.phase===2?j('じかんぎれ','TIME UP'):j('バトンが とどかない','MISSED HANDOFFS'),64,15,12,pal.sheet,'center');
  text(m.pass+' / '+m.required,64,32,11,pal.accent,'center');
  if(!trial)text(paused?j('メニューで つづける','MENU · RESUME'):m.phase===1?j('Aで つぎ','A · NEXT'):j('Bで もういちど','B · RETRY'),64,51,8,pal.dim,'center');
  return;
 }
 const fit=m.gap>=m.minGap&&m.gap<=m.maxGap&&m.effort<=m.charge;
 text(j('バトン','RELAY')+' '+(m.station+1)+'/'+m.stations,3,2,8,pal.sheet);
 if(trial&&!untimed){rect(66,5,20,2,pal.panel);rect(66,5,Math.ceil(m.time/570*20),2,pal.accent);}
 else{for(let k=0;k<m.stations;k++)rect(53+6*k,5,4,3,k<m.pass?pal.good:k===m.station?pal.accent:pal.panel);}
 text(m.pass+'/'+m.required,124,2,8,pal.accent,'right');
 rect(2,12,124,25,pal.panel);
 text(j('めやす','TARGET'),5,14,7,pal.dim);
 text(signed(m.minGap)+'…'+signed(m.maxGap),32,13,9,pal.accent);
 text(j('よそう','GAP'),5,25,7,pal.dim);
 text(signed(m.gap),32,23,11,fit?pal.good:pal.poor);
 arrow(57,29,fit?1:0,fit?pal.good:pal.poor);
 text(j('あいて','PEER'),73,14,7,pal.dim);text(String(m.partner),120,12,10,pal.sheet,'right');
 text(j('かぜ','WIND'),73,25,7,pal.dim);text(signed(m.wind),120,23,10,pal.sheet,'right');
 for(let i=0;i<3;i++){
  const x=3+i*41;rect(x,39,39,15,i===m.choice?pal.accent:pal.panel);
  if(i===m.choice)rect(x+1,40,37,13,pal.night);
  arrow(x+10,46,i,pal.sheet);text(String(speed[i]),x+22,40,9,pal.sheet);
  if(cost[i]===0)text('0',x+32,42,7,pal.dim);
  else for(let u=0;u<cost[i];u++)rect(x+30+(u%2)*3,43+Math.floor(u/2)*3,2,2,pal.dim);
 }
 text(j('げんき','CHARGE'),4,55,7,pal.dim);
 for(let i=0;i<m.capacity;i++)rect(41+5*i,58,4,3,i<m.charge?pal.good:pal.panel);
 text(m.refill?j('B おわり','B USED'):j('B きゅうけい','B REST'),123,55,7,m.refill?pal.dim:pal.accent,'right');
}
