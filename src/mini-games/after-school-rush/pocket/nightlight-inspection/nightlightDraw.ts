import type {NightlightPalette,NightlightScene,NightlightState} from './nightlightCore';
const labels={
 title:['夜間照明点検','NIGHT CHECK','あかり てんけん'],
 subtitle:['全部の照明を消そう','ALL LIGHTS OFF','あかりを けそう'],
 select:['点検レベル','LEVEL','レベル'],record:['記録','BEST','きろく'],
 start:['A:開始','A:START','A:はじめる'],
 lit:['点灯','LIT','あかり'],left:['あと','LEFT','あと'],
 flip:['A:切替','A:FLIP','A:かえる'],see:['B:予測','B:VIEW','B:みる'],
 on:['予測中','PREVIEW','みている'],off:['全消灯！','ALL DARK!','ぜんぶ きえた！'],
 lose:['手数切れ','NO MOVES','かいすう おわり'],all:['全点検クリア！','ALL LEVELS CLEAR','ぜんぶ クリア！'],
 pause:['一時停止','PAUSED','おやすみ'],time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
export function drawNightlight(c:CanvasRenderingContext2D,scene:NightlightScene,s:NightlightState|undefined,stage:number,open:number,best:number,lang:Lang,palette:NightlightPalette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const col=mono?{bg:'#14231b',ink:'#eaf4c7',wall:'#405c42',dark:'#273a2b',bright:'#e9f5ac',grid:'#17271b',cursor:'#fff8d5',preview:'#a2c78e',pale:'#789567',glass:'#9ab674'}
  :{bg:'#142632',ink:'#eaf4dd',wall:'#365a65',dark:'#203a49',bright:'#f6dc83',grid:'#142630',cursor:'#fff4cc',preview:'#72dedf',pale:'#90bec4',glass:'#d09f58'};
 c.imageSmoothingEnabled=false;c.fillStyle=col.bg;c.fillRect(0,0,128,64);
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const label=(k:keyof typeof labels,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(labels[k][lang],x,y)};
 const num=(n:number,x:number,y:number,size=10,align:CanvasTextAlign='left')=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(String(n),x,y)};
 function windowTile(x:number,y:number,on:boolean,dim=10){
  rect(x,y,dim,dim,col.wall);rect(x+1,y+1,dim-2,dim-2,on?col.bright:col.dark);
  if(on){rect(x+2,y+2,dim-4,1,col.cursor);rect(x+2,y+Math.floor(dim/2),dim-4,1,col.glass);rect(x+Math.floor(dim/2),y+2,1,dim-4,col.glass);}
  else{rect(x+2,y+dim-3,dim-4,1,col.wall);rect(x+Math.floor(dim/2),y+2,1,dim-4,col.wall);}
 }
 if(scene==='title'){
  label('title',64,4,'center',10);
  for(let y=0;y<3;y++)for(let x=0;x<7;x++)windowTile(29+x*10,17+y*10,(x+2*y)%3===0);
  label('subtitle',64,49,'center',7);label('start',64,57,'center',6);return;
 }
 if(scene==='levels'){
  label('select',64,4,'center',9);
  for(let i=0;i<8;i++){let x=14+(i%4)*25,y=19+Math.floor(i/4)*13;rect(x,y,21,11,i===stage?col.ink:col.wall);
   c.fillStyle=i===stage?col.bg:col.ink;c.font='8px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(i<open?String(i+1):'?',x+10,y+2);}
  label('record',10,50);num(best,35,50,8);label('start',118,50,'right');return;
 }
 if(scene==='complete'){
  label('all',64,10,'center',10);for(let y=0;y<3;y++)for(let x=0;x<7;x++)windowTile(29+x*10,25+y*10,false);
  label('record',14,57,'left',6);num(best,40,56,7);return;
 }
 if(!s)return;
 const ox=38,oy=6,step=10;
 rect(ox-2,oy-2,54,54,col.wall);rect(ox-1,oy-1,52,52,col.grid);
 for(let i=0;i<25;i++){
  let x=ox+i%5*step,y=oy+Math.floor(i/5)*step;const on=!!(s.board&(1<<i));
  windowTile(x,y,on);
  if(s.preview&&(s.cross&(1<<i))&&i!==s.cursor){
   // Four corner highlights say which switches react; never alter the pattern.
   for(const [dx,dy] of [[0,0],[8,0],[0,8],[8,8]])rect(x+dx,y+dy,2,2,col.preview);
  }
  if(i===s.cursor){c.strokeStyle=col.cursor;c.lineWidth=1;c.strokeRect(x+.5,y+.5,9,9);rect(x+4,y,2,2,col.cursor);rect(x+4,y+8,2,2,col.cursor);}
 }
 label('lit',3,5);num(s.lit,3,14,12);
 label('left',3,35);num(s.remaining,3,44,12);
 label('flip',94,7);label('see',94,21);if(s.preview)label('on',94,35,'left',6);
 const overlay=cut?'time':pause?'pause':s.phase===1?'off':s.phase===2?'lose':null;
 if(overlay){rect(12,23,104,18,col.bg);c.strokeStyle=col.cursor;c.strokeRect(12.5,23.5,103,17);label(overlay,64,28,'center',9);}
}
