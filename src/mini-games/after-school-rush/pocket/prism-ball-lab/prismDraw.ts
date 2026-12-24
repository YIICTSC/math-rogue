import type {PrismPalette,PrismScene,PrismState} from './prismCore';
const words={
 title:['ダイヤモンズ','DIAMONDS','ダイヤモンズ'],subtitle:['虹球実験室','PRISM BALL LAB','にじたま じっけん'],
 start:['A:開始','A:START','A:はじめる'],select:['実験室を選択','LAB SELECT','へやを えらぶ'],
 record:['記録','BEST','きろく'],mode:['模様','MARK','もよう'],left:['残り','LEFT','のこり'],life:['耐久','LIFE','いのち'],
 locked:['封印中','SEALED','とじた'],open:['出口！','EXIT!','でぐち！'],win:['実験完了！','PRISM CLEAR!','じっけん クリア！'],
 lose:['球がこわれた','LAB FAILED','たまが こわれた'],all:['全8室クリア！','ALL 8 LABS CLEAR','8へや ぜんぶ クリア！'],
 pause:['一時停止','PAUSED','おやすみ'],time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
export function drawPrism(c:CanvasRenderingContext2D,scene:PrismScene,s:PrismState|undefined,stage:number,open:number,best:number,lang:Lang,palette:PrismPalette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const col=mono?{bg:'#172620',field:'#20352d',grid:'#284537',wall:'#628169',ink:'#eef5ce',dark:'#0c251b',hazard:'#e8eeb1',seal:'#b4cd89',marks:['#a0b982','#b8cf9a','#d2dcab','#e2eabb','#f8ffd5']}
 :{bg:'#152631',field:'#1b3440',grid:'#264755',wall:'#7799a6',ink:'#fff5dd',dark:'#132832',hazard:'#f3a58b',seal:'#f2c777',marks:['#b5def0','#f7c66b','#8ddcc4','#f4a7cf','#b9bdfd']};
 c.imageSmoothingEnabled=false;c.fillStyle=col.bg;c.fillRect(0,0,128,64);
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const label=(k:keyof typeof words,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.textAlign=align;c.textBaseline='top';c.font=size+'px sans-serif';c.fillStyle=col.ink;c.fillText(words[k][lang],x,y);};
 const num=(n:number,x:number,y:number,size=9,align:CanvasTextAlign='left')=>{c.textAlign=align;c.textBaseline='top';c.font='bold '+size+'px monospace';c.fillStyle=col.ink;c.fillText(String(n),x,y);};
 // Five unrelated pixel shapes, readable on monochrome LCD without colour.
 const patterns=[['010','101','010'],['010','111','010'],['111','101','111'],['111','000','111'],['101','010','101']] as const;
 function mark(m:number,x:number,y:number,scale:number,color:string){
  for(let yy=0;yy<3;yy++)for(let xx=0;xx<3;xx++)if(patterns[m]?.[yy]?.[xx]==='1')rect(x+xx*scale,y+yy*scale,scale,scale,color);
 }
 function tile(t:number,x:number,y:number,unlocked=false){
  if(t>=10&&t<15){const m=t-10,fill=col.marks[m];rect(x+1,y+1,6,6,fill);rect(x+1,y+1,5,1,col.ink);mark(m,x+2,y+2,1,col.dark);rect(x+5,y+5,1,1,col.dark);}
  else if(t>=20&&t<25){const m=t-20;rect(x,y,8,8,col.wall);rect(x+1,y+1,6,6,col.field);rect(x+1,y+1,1,1,col.ink);rect(x+6,y+6,1,1,col.ink);mark(m,x+2,y+2,1,col.marks[m]);rect(x+2,y+6,4,1,col.marks[m]);}
  else if(t===30){rect(x,y,8,8,col.seal);rect(x+1,y+1,6,6,col.dark);if(unlocked){rect(x+1,y+4,6,2,col.seal);rect(x+3,y+1,2,6,col.seal);}else{rect(x+2,y+1,4,3,col.seal);rect(x+2,y+2,1,2,col.dark);rect(x+2,y+4,4,3,col.seal);rect(x+4,y+5,1,1,col.dark);}}
  else if(t===31){rect(x+1,y+1,6,6,col.hazard);for(let p=0;p<3;p++){rect(x+1+2*p,y+1,1,3,col.dark);rect(x+2+2*p,y+4,1,3,col.dark);}}
  else if(t===1){rect(x,y,8,8,col.wall);rect(x+1,y+1,6,6,col.field);for(let p=1;p<8;p+=3)rect(x+p,y+1,1,6,col.wall);}
 }
 if(scene==='title'){
  label('title',64,3,'center',10);label('subtitle',64,15,'center',8);
  for(let i=0;i<5;i++){const xx=16+21*i;tile(TARGETS[i],xx,30);tile(20+i,xx+8,30);mark(i,xx+6,43,2,col.marks[i]);}
  rect(11,26,106,1,col.wall);label('start',64,55,'center',8);return;
 }
 if(scene==='levels'){
  label('select',64,3,'center',9);
  for(let i=0;i<8;i++){
   const xx=13+i%4*27,yy=19+Math.floor(i/4)*14;
   rect(xx,yy,22,11,i===stage?col.seal:col.wall);rect(xx+1,yy+1,20,9,i===stage?col.field:col.bg);
   num(i<open?i+1:0,xx+11,yy+1,8,'center');if(i>=open)rect(xx+7,yy+4,8,3,col.bg);
  }
  label('record',5,52);num(best,35,51);label('start',123,52,'right');return;
 }
 if(scene==='complete'){
  label('all',64,12,'center',10);
  for(let i=0;i<8;i++)tile(30,17+i*13,31,true);
  label('record',35,51);num(best,74,50);return;
 }
 if(!s)return;
 const ox=1,oy=4;
 rect(0,3,98,58,col.wall);rect(ox,oy,96,56,col.field);
 // Small lab grid, visible but subordinate to collision geometry.
 for(let yy=0;yy<7;yy++)for(let xx=0;xx<12;xx++){
  const px=ox+xx*8,py=oy+yy*8;rect(px,py,1,1,col.grid);tile(s.tiles[yy*12+xx],px,py,s.remaining===0);
 }
 const bx=ox+Math.round(s.x/16),by=oy+Math.round(s.y/16);
 rect(bx-2,by-1,5,3,col.ink);rect(bx-1,by-2,3,5,col.ink);mark(s.mode,bx-1,by-1,1,col.dark);
 // Active mark is deliberately enlarged, so the five 3x3 symbols are legible
 // as controls even on the smallest 128x64 display.
 label('mode',113,2,'center',6);
 rect(108,10,10,10,col.marks[s.mode]);mark(s.mode,110,12,2,col.dark);
 label('left',112,22,'center',6);num(s.remaining,113,29,11,'center');
 label('life',112,42,'center',6);
 for(let i=0;i<s.startLives;i++)rect(101+6*i,49,4,4,i<s.lives?col.ink:col.wall);
 label(s.remaining===0?'open':'locked',113,56,'center',6);
 const overlay=cut?'time':pause?'pause':s.phase===1?'win':s.phase===2?'lose':null;
 if(overlay){rect(9,22,110,20,col.bg);c.strokeStyle=col.seal;c.strokeRect(9.5,22.5,109,19);label(overlay,64,28,'center',9);}
}
const TARGETS=[10,11,12,13,14] as const;
