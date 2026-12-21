
import type {LedgerFrame,LedgerPalette} from './ledgerCore';
export type LedgerScene='title'|'choose'|'board'|'end';
const palettes={
 original:{night:'#172723',panel:'#364d46',dim:'#82988d',paper:'#edf8e2',star:'#f4e1b5',cool:'#d4ddc4',bad:'#d9a6a7'},
 pocket:{night:'#192842',panel:'#334971',dim:'#849ec0',paper:'#ecfaff',star:'#ffcf85',cool:'#92e9d5',bad:'#ffbcc7'},
} as const;
export function drawLedger(c:CanvasRenderingContext2D,scene:LedgerScene,m:LedgerFrame|undefined,stage:number,open:number,palette:LedgerPalette,kana:boolean,paused:boolean,trial:boolean,untimed=false){
 const p=palettes[palette],j=(ja:string,en:string)=>kana?ja:en;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,n=8,color:string=p.paper,align:CanvasTextAlign='left')=>{
  c.font='700 '+n+'px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';
  c.fillStyle=color;c.textBaseline='top';c.textAlign=align;c.fillText(s,x,y);
 };
 const seal=(x:number,y:number,color:string,box=false)=>{
  if(box){rect(x-3,y-3,7,7,color);rect(x-2,y-2,5,5,p.night);return;}
  c.beginPath();c.moveTo(x,y-4);c.lineTo(x+4,y);c.lineTo(x,y+4);c.lineTo(x-4,y);c.closePath();c.fillStyle=color;c.fill();
 };
 c.imageSmoothingEnabled=false;rect(0,0,128,64,p.night);rect(0,0,128,1,p.panel);rect(0,63,128,1,p.panel);
 if(scene==='title'){
  text(j('ぎんがの かずふだ','ORBIT LEDGER'),64,6,12,p.paper,'center');
  rect(8,32,112,1,p.dim);seal(21,32,p.star);seal(106,32,p.cool,true);
  text('15 / 31',64,23,17,p.star,'center');
  text(j('Aで はじめる','A · START'),64,52,9,p.paper,'center');return;
 }
 if(scene==='choose'||scene==='end'){
  text(scene==='end'?j('ぜんぶ クリア','ALL LEDGERS SEALED'):j('しわけだいを えらぶ','CHOOSE A TABLE'),64,8,11,p.paper,'center');
  for(let i=0;i<8;i++){
   const x=8+i*14;rect(x,29,11,12,scene==='choose'&&i===stage?p.star:p.panel);
   text(String(i+1),x+5.5,30,8,scene==='choose'&&i===stage?p.night:p.paper,'center');
   if(i>=open)rect(x,39,11,2,p.night);
  }
  text(scene==='end'?j('Aで だいへ','A · TABLES'):j('← →   Aで はじめる','← →   A · PLAY'),64,51,8,p.dim,'center');return;
 }
 if(!m)return;
 if(m.phase||paused){
  text(paused?j('ひとやすみ','PAUSED'):m.phase===1?j('しわけ せいこう！','BOTH LEDGERS SEALED!'):m.phase===2?j('じかんぎれ','TIME UP'):j('ぴったりに できない','TARGETS MISSED'),64,15,11,p.paper,'center');
  text(m.low+'/15   '+m.high+'/31',64,34,11,p.star,'center');
  if(!trial)text(paused?j('メニューで つづける','MENU · RESUME'):m.phase===1?j('Aで つぎ','A · NEXT'):j('Bで もういちど','B · RETRY'),64,52,8,p.dim,'center');
  return;
 }
 text(j('しわけ','LEDGER'),3,3,8,p.paper);
 if(trial&&!untimed){rect(43,6,21,2,p.panel);rect(43,6,Math.ceil(m.time/600*21),2,p.star);}
 text(j('かずふだ','CARDS'),78,3,8,p.paper);
 const totals=[m.low,m.high],used=[m.lowUsed,m.highUsed],limit=[m.lowMax,m.highMax],colors=[p.star,p.cool];
 for(let i=0;i<2;i++){
  const y=13+21*i,d=colors[i];rect(2,y,58,19,m.bay===i?d:p.panel);rect(3,y+1,56,17,p.night);
  seal(10,y+7,d,Boolean(i));text(totals[i]+'/'+(i===0?15:31),17,y+1,9,p.paper);
  for(let n=0;n<limit[i];n++)rect(18+n*5,y+13,4,3,n<used[i]?d:p.panel);
  if(m.seals&(1<<i)){rect(49,y+5,5,7,d);rect(50,y+4,3,9,d);}
  else if(m.bay===i){rect(50,y+6,3,3,d);}
 }
 for(let i=0;i<m.cardsCount;i++){
  const x=64+i%4*15,y=14+Math.floor(i/4)*18,isUsed=Boolean(m.used&(1<<i));
  rect(x,y,14,15,i===m.cursor?p.cool:p.panel);
  rect(x+1,y+1,12,13,isUsed?p.panel:p.night);
  if(isUsed){rect(x+2,y+5,10,1,p.dim);rect(x+3,y+8,8,1,p.dim);}
  else text(String(m.cards[i]),x+7,y+2,9,p.paper,'center');
 }
 text(m.undo?j('B もどす','B UNDO'):j('B おわり','B USED'),4,55,7,m.undo?p.cool:p.dim);
 if(m.last===3)text(j('いれられない','DOES NOT FIT'),68,55,7,p.bad);
 else if(m.last===2)text(j('ぴったり！','SEALED!'),68,55,7,p.star);
 else if(m.last===5)text(j('Bで もどそう','B · UNDO'),68,55,7,p.bad);
 else if(m.last===4)text(j('もどした','UNDONE'),68,55,7,p.cool);
 else text(j('Aで いれる','A · PLACE'),68,55,7,p.paper);
}
