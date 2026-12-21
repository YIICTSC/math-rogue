import type {PrismFrame,PrismPalette} from './prismCore';
export type PrismScene='title'|'choose'|'board'|'end';
const hues={original:['#162421','#46644c','#a4b990','#ecffcf','#d2e4ac'],pocket:['#1c263b','#344d67','#8ccfc7','#fff0b5','#ffaa7c']} as const;
const stamps=[
 [[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],
 [[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
 [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]],
];
export function drawPrism(c:CanvasRenderingContext2D,scene:PrismScene,m:PrismFrame|undefined,stage:number,open:number,
 palette:PrismPalette,kana:boolean,paused:boolean,trial:boolean,untimed=false){
 const [night,wall,field,light,peach]=hues[palette];const copy=(a:string,b:string)=>kana?a:b;
 const r=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const line=(s:string,x:number,y:number,n=8,col:string=light,align:'left'|'center'='left')=>{
  c.font='700 '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  c.fillStyle=col;c.textBaseline='top';c.textAlign=align;c.fillText(s,x,y);
 };
 const face=(x:number,y:number,v:number,size=1)=>{
  for(const [a,b] of stamps[v-1]??[])r(x+a*size*2,y+b*size*2,size,size,light);
 };
 const diamond=(x:number,y:number,w:number,h:number,col:string)=>{
  c.fillStyle=col;c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath();c.fill();
 };
 c.imageSmoothingEnabled=false;r(0,0,128,64,night);r(0,0,128,1,field);r(0,63,128,1,field);
 if(scene==='title'){
  r(8,27,112,1,wall);diamond(16,25,9,7,field);diamond(112,25,9,7,field);
  line(copy('ほしのサイコロ','PRISM SEAL'),64,6,13,light,'center');
  line(copy('いんばん こうぼう','B E N C H'),64,31,10,peach,'center');
  line(copy('Aで はじめる','A · START'),64,50,9,light,'center');return;
 }
 if(scene==='choose'||scene==='end'){
  line(scene==='end'?copy('ぜんぶ クリア','ALL SEALS FILED'):copy('へやを えらぶ','CHOOSE TABLE'),64,8,12,light,'center');
  for(let i=0;i<8;i++){
   const x=10+i*14;
   r(x,29,10,11,i===stage&&scene==='choose'?peach:wall);
   line(String(i+1),x+3,29,7,i===stage&&scene==='choose'?night:light);
   if(i>=open)r(x,38,10,2,night);
  }
  line(scene==='end'?copy('Aで へやへ','A · TABLES'):copy('← →   Aで はじめる','← →   A · PLAY'),64,49,8,field,'center');return;
 }
 if(!m)return;
 if(paused||m.phase){
  const win=m.phase===1;
  line(paused?copy('ひとやすみ','PAUSED'):win?copy('クリア！','SEALED!'):m.phase===3?copy('てかず おしまい','NO MOVES LEFT'):copy('じかんぎれ','TIME UP'),64,17,13,light,'center');
  line(m.sealed+' / '+m.goal,64,35,11,peach,'center');
  if(!trial)line(paused?copy('メニューで つづける','MENU · RESUME'):win?copy('Aで つぎ','A · NEXT'):copy('Bで もういちど','B · RETRY'),64,51,8,field,'center');
  return;
 }
 for(let i=0;i<24;i++){
  const x=3+(i%6)*12,y=13+Math.floor(i/6)*12;
  const blocked=Boolean((m.blocked>>i)&1);
  r(x,y,11,11,blocked?wall:night);r(x,y+10,11,1,wall);r(x+10,y,1,11,wall);
  if(blocked){for(let h=1;h<10;h+=2)r(x+h,y+(9-h),2,1,field);}
  if(i===m.target){r(x,y,10,1,peach);r(x,y+9,10,1,peach);r(x,y,1,10,peach);r(x+9,y,1,10,peach);diamond(x+5,y+5,3,3,peach);}
  if(i===m.square){r(x+1,y+1,8,8,wall);r(x+1,y+1,8,1,field);r(x+1,y+8,8,1,field);face(x+5,y+5,m.top);}
 }
 line(copy('いんばん','SEALS')+' '+m.sealed+'/'+m.goal,4,3,8,light);
 if(trial&&!untimed){const lit=Math.ceil(m.time/660*22);r(51,7,22,2,wall);r(51,7,Math.max(0,lit),2,peach);}
 else line(String(Math.max(0,m.budget-m.used)),73,3,8,peach,'center');
 r(77,4,1,55,wall);
 line(copy('いま','NOW'),81,5,8,field);line(copy('めやす','GOAL'),81,29,8,peach);
 function side(x:number,y:number,v:number,tag:string,col:string){
  r(x,y,17,12,wall);face(x+8,y+6,v);line(tag,x+8,y+12,7,col,'center');
 }
 side(82,15,m.top,copy('うえ','TOP'),field);side(103,15,m.north,copy('きた','NTH'),field);
 side(82,39,m.wantTop,copy('うえ','TOP'),peach);side(103,39,m.wantNorth,copy('きた','NTH'),peach);
 if(m.square===m.target&&m.top===m.wantTop&&m.north===m.wantNorth)line(copy('Aで おす','A · STAMP'),103,54,8,light,'center');
}
