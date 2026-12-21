import type {LanternFrame,LanternPalette} from './lanternCore';
export type LanternScene='title'|'select'|'map'|'complete';
const names=['はじめの みなと','かもめの いわば','あさつゆ みさき','こおりの うみ','かぜの そうこ','くもの しょとう','なみだち わん','あかりの まち'];
const en=['First Harbor','Gull Rocks','Dew Point','Frozen Sound','Wind Store','Cloud Isles','Choppy Bay','Beacon Town'];
const accent=['#eacb89','#93e9ef','#9ee7be','#d8f2ff','#ffb59e','#d3c7ff','#91eadf','#f7d5a7'];
const water=['#214454','#244457','#325257','#254462','#524851','#4e4163','#2c5264','#3b515a'];
const points=[[21,24],[52,19],[89,20],[107,34],[86,47],[54,46],[24,45]] as const;
export function drawLantern(ctx:CanvasRenderingContext2D,scene:LanternScene,m:LanternFrame|undefined,stage:number,unlocked:number,best:number,paused:boolean,hostCut:boolean,palette:LanternPalette,ja:boolean,lite:boolean,untimed=false){
 const back=palette==='original'?'#161f22':'#192a35',sea=palette==='original'?'#35474a':water[stage],
  light=palette==='original'?'#ecf3e9':accent[stage],soft=palette==='original'?'#9ab6b1':'#a6c4c9',ink='#101e26';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,n:number,c:string,middle=false)=>{
   ctx.font='bold '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';ctx.textBaseline='top';
   ctx.fillStyle=c;ctx.fillText(s,middle?Math.round(x-ctx.measureText(s).width*.5):x,y);
 };
 const line=(ax:number,ay:number,bx:number,by:number,c:string)=>{
   ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ax+.5,ay+.5);ctx.lineTo(bx+.5,by+.5);ctx.stroke();
 };
 function tower(x:number,y:number,c:string){
   box(x-2,y-3,5,7,c);box(x-3,y-4,7,2,c);box(x-1,y-2,3,2,ink);box(x-3,y+3,7,1,c);
 }
 function sun(x:number,y:number,c:string){
   box(x-2,y-1,5,3,c);box(x-1,y-2,3,5,c);
   box(x-4,y,1,1,c);box(x+4,y,1,1,c);box(x,y-4,1,1,c);box(x,y+4,1,1,c);
 }
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,back);box(0,12,128,42,sea);
 for(let i=0;i<24;i++){
   const x=(i*31+(i%3)*13+stage*4)%126,y=14+((i*17+stage*3)%36);
   box(x,y,2+(i%3),1,i%3===0?back:sea);
 }
 if(scene==='title'||scene==='select'||scene==='complete'||!m){
   tower(100,32,light);tower(110,43,soft);sun(83,37,light);
   line(103,29,119,24,soft);line(104,31,121,31,light);line(104,33,118,37,soft);
   box(5,6,80,30,back);box(5,6,80,1,light);
   text(scene==='title'?(ja?'とうだいめぐりびん':'Lantern Circuit'):scene==='complete'?(ja?'ぜんぶ とどいた！':'All beacons lit!'):(ja?names[stage]:en[stage]),9,13,8,light);
   text(scene==='select'?(stage+1)+' / '+unlocked:scene==='complete'?String(best):(ja?'ひかりを とどけよう':'Carry the light'),9,25,7,soft);
   text(ja?(scene==='select'?'A で しゅっぱつ':'A で つぎへ'):(scene==='select'?'A: set out':'A: continue'),6,54,8,light);
   return;
 }
 for(let i=0;i<points.length;i++){
   const [x,y]=points[i], [nx,ny]=points[(i+1)%7];line(x,y,nx,ny,back);
 }
 const destinations=[m.to0,m.to1,m.to2], costs=[m.cost0,m.cost1,m.cost2];
 const current=points[m.node];
 for(let i=0;i<3;i++){
   const [x,y]=points[destinations[i]];
   if(i===m.choice)line(current[0],current[1],x,y,light);
   else {const mx=Math.round((x+current[0])/2),my=Math.round((y+current[1])/2);box(mx,my,2,1,soft);}
 }
 const gates=[m.gate0,m.gate1,m.gate2];
 for(let i=0;i<points.length;i++){
   const [x,y]=points[i];
   const gate=gates.slice(0,m.goal).indexOf(i),chosen=destinations[m.choice]===i;
   if(i===m.node||chosen){box(x-6,y-6,13,13,light);box(x-5,y-5,11,11,sea);}
   if(gate>=0)tower(x,y,(m.done&(1<<gate))?light:soft);
   else if((m['sun-mask']&(1<<i))&&!(m.solar&(1<<i)))sun(x,y,light);
   else box(x-2,y-2,5,5,soft);
   if(i===m.node){box(x+3,y+3,4,3,light);box(x+4,y+2,2,1,light);}
 }
 box(0,0,128,11,back);box(0,54,128,10,back);
 const total=Number(!!(m.done&1))+Number(!!(m.done&2))+Number(!!(m.done&4));
 text((ja?'ひかり ':'PWR ')+m.energy+(untimed?'   ':'   '+Math.ceil(m.ticks/30)+'s   ')+total+'/'+m.goal,4,1,8,light);
 const bottom=hostCut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===1?(m.trial?(ja?'ぴかっ！ クリア':'Beacons lit!'):(ja?'クリア A で つぎ':'Clear • A: next')):paused?(ja?'いちじていし':'Paused'):m.beacon>=0?(ja?'B で てんとう ':'B: light ')+m.fee:(ja?'A で すすむ ':'A: travel ')+costs[m.choice];
 const reason=lite?'':m.reason===1?(ja?'+5':' +5'):m.reason===2?(ja?'ひかり なし':'No energy'):'';
 text(bottom,4,54,8,light);if(reason)text(reason,101,55,6,soft,true);
}
