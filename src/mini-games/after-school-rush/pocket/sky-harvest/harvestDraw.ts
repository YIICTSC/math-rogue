import type {HarvestPalette,HarvestScene,HarvestState} from './harvestCore';
const words={
 title:['落ち葉採集隊','SKY HARVEST','おちば さいしゅうたい'],
 intro:['高く捕って高得点','CATCH HIGH','たかく とってね'],
 levels:['区画を選ぶ','CHOOSE BAY','くかくを えらぶ'],
 record:['記録','BEST','きろく'],start:['A:開始','A:START','A:はじめる'],
 caught:['採集','GET','とる'],score:['得点','PTS','てん'],help:['A:左 B:右 採集器','A:LEFT B:RIGHT','A:ひだり B:みぎ'],
 win:['採集完了！','HARVESTED!','とれた！'],impact:['床が崩れた！','FLOOR LOST!','ゆかが くずれた！'],
 isolated:['移動できない！','TRAPPED!','うごけない！'],all:['全8区画クリア！','ALL BAYS CLEAR','8くかく クリア！'],
 pause:['一時停止','PAUSED','おやすみ'],time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
export function drawHarvest(c:CanvasRenderingContext2D,scene:HarvestScene,s:HarvestState|undefined,level:number,open:number,best:number,lang:Lang,palette:HarvestPalette,pause:boolean,cut:boolean){
 const mono=palette==='original',col=mono?{bg:'#18251b',ink:'#f2f0cb',frame:'#3b5240',glass:'#2c4031',leaf:'#b0c28c',sample:'#e5e8ae',stem:'#64865b',metal:'#dae2b2',dark:'#172a21',gap:'#142019',glow:'#ffffde'}
 :{bg:'#173139',ink:'#f5eed2',frame:'#32515a',glass:'#203e46',leaf:'#91cd8b',sample:'#e8bf73',stem:'#568f7c',metal:'#bce3dc',dark:'#1c3b42',gap:'#101e27',glow:'#ffead0'};
 c.imageSmoothingEnabled=false;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(k:keyof typeof words,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(words[k][lang],x,y);};
 const num=(n:number,x:number,y:number,align:CanvasTextAlign='left',size=8)=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(String(n),x,y);}
 rect(0,0,128,64,col.bg);
 function house(){
  rect(1,10,126,1,col.frame);rect(4,11,1,40,col.frame);rect(123,11,1,40,col.frame);
  for(const x of [28,64,100]){rect(x,11,1,39,col.glass);rect(x-4,12,9,1,col.frame);}
  rect(1,32,126,1,col.glass);
 }
 function floor(mask:number,lo:number,hi:number){for(let i=0;i<15;i++){const x=4+8*i;if(mask&(1<<i)){const light=i>=lo&&i<=hi;rect(x,53,7,3,light?col.stem:col.frame);rect(x+1,54,5,1,light?col.metal:col.glass);}else{rect(x,53,8,4,col.gap);rect(x,53,1,2,col.sample);rect(x+6,54,1,2,col.sample);}}}
 function leaf(x:number,y:number,kind:number){
  if(kind===0){rect(x-2,y-1,4,4,col.leaf);rect(x-1,y-2,3,1,col.sample);rect(x+1,y-3,1,1,col.glow);}
  else if(kind===1){rect(x-2,y-2,5,4,col.sample);rect(x,y-3,1,6,col.stem);rect(x-2,y,2,1,col.glow);}
  else{rect(x-1,y-3,3,6,col.leaf);rect(x-3,y-1,2,3,col.sample);rect(x+2,y-1,2,3,col.sample);}
 }
 function robot(x:number,arm:number,dir:number){
  const baseY=48,tipX=x+dir*arm/4,tipY=baseY-arm/2;
  if(arm>0){c.strokeStyle=col.metal;c.lineWidth=2;c.beginPath();c.moveTo(x,baseY);c.lineTo(tipX,tipY);c.stroke();
   for(let k=6;k<arm;k+=12)rect(x+dir*k/4-1,baseY-k/2,2,1,col.stem);
   rect(tipX-3,tipY-2,7,1,col.glow);rect(tipX-3,tipY-1,1,3,col.metal);rect(tipX+3,tipY-1,1,3,col.metal);
  }
  rect(x-4,45,9,7,col.metal);rect(x-3,46,7,3,col.dark);rect(x-2,46,2,1,col.glow);rect(x+1,46,2,1,col.leaf);rect(x-4,51,3,2,col.ink);rect(x+2,51,3,2,col.ink);
 }
 if(scene==='title'){text('title',64,3,'center',10);house();floor(32767,0,14);robot(64,56,-1);leaf(48,18,0);leaf(91,25,1);leaf(105,36,2);text('intro',64,57,'center',6);return;}
 if(scene==='levels'){text('levels',64,4,'center',9);for(let i=0;i<8;i++){const x=14+(i%4)*25,y=19+Math.floor(i/4)*13;rect(x,y,21,11,i===level?col.ink:col.frame);c.fillStyle=i===level?col.bg:col.ink;c.font='8px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(i<open?String(i+1):'?',x+10,y+2);}text('record',10,50);num(best,37,50);text('start',118,50,'right');return;}
 if(scene==='complete'){text('all',64,10,'center',10);house();floor(32767,0,14);robot(64,48,1);leaf(90,18,0);text('record',22,57,'left',6);num(best,58,55,'left',8);return;}
 if(!s)return;
 house();floor(s.panelMask,s.lo,s.hi);
 for(const [active,,at,y,kind] of s.leaves)if(active)leaf(8+8*at,y/2,kind);
 robot(8+8*s.col,s.arm,s.dir);
 if(s.lastCatch&&s.arm>0){rect(8+8*s.col+s.dir*s.arm/4,48-s.arm/2-4,1,1,col.glow);}
 text('caught',2,1);num(s.caught,21,0);rect(31,3,1,1,col.ink);num(s.quota,34,0);
 text('score',77,1);num(s.score,126,0,'right',9);text('help',64,57,'center',6);
 const k=cut?'time':pause?'pause':s.phase===2?(s.reason===2?'isolated':'impact'):s.phase===1?'win':null;
 if(k){rect(6,24,116,17,col.bg);c.strokeStyle=col.ink;c.strokeRect(6.5,24.5,115,16);text(k,64,28,'center',9);}
}
