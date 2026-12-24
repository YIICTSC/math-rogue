import type {DriftPalette,DriftScene,DriftState} from './driftCore';
export function drawDrift(c:CanvasRenderingContext2D,scene:DriftScene,s:DriftState|undefined,stage:number,open:number,best:number,lang:number,palette:DriftPalette,pause:boolean,cut:boolean){
 const p=palette==='pocket'?['#20352b','#b8c990','#849568','#647b50','#425941','#e1e9bf','#f6f9dc','#f1f5d2','#253a2e']:['#081d32','#182e46','#775044','#ae7859','#43586d','#8faaa7','#86e4e2','#ffe5a2','#f18c7e'];
 const [bg,air,soil,grain,wall,stone,gem,light,red]=p;
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const text=(x:number,y:number,t:string,size=7,col=light)=>{c.fillStyle=col;c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(t,x,y);};
 const choose=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 function crystal(x:number,y:number){
  rect(x+3,y+1,2,1,gem);rect(x+2,y+2,4,1,gem);rect(x+1,y+3,6,2,gem);rect(x+2,y+5,4,1,gem);rect(x+3,y+6,2,1,gem);
  rect(x+2,y+3,2,1,light);rect(x+4,y+5,1,1,bg);
 }
 function rock(x:number,y:number){
  rect(x+2,y+1,4,6,stone);rect(x+1,y+2,6,4,stone);rect(x+2,y+2,3,1,light);rect(x+5,y+5,1,1,bg);
 }
 function hero(x:number,y:number){
  rect(x+2,y,4,2,light);rect(x+1,y+2,6,1,light);rect(x+2,y+3,4,2,red);rect(x+3,y+3,1,1,bg);
  rect(x+1,y+5,6,2,gem);rect(x+2,y+7,1,1,light);rect(x+5,y+7,1,1,light);
 }
 if(scene==='title'){
  for(let i=0;i<16;i++){rect(i*8,48+(i%3)*2,8,16,wall);rect(i*8+1,49+(i%3)*2,6,2,stone);}
  crystal(18,38);crystal(104,39);rock(100,12);hero(60,42);
  text(13,5,choose('結晶洞の探査便','CRYSTAL DRIFT','けっしょうどう'),10);
  text(21,21,choose('土を掘って結晶採取','DIG • COLLECT','ほって あつめる'),8);
  text(34,34,choose('A つづき  B 案内','A START  B INFO','A はじめる'),7);
  return;
 }
 if(scene==='info'){
  text(4,3,choose('洞窟探査のしおり','CAVE FIELD GUIDE','たんさの しおり'),9);
  text(5,17,choose('十字：土を掘る','D-PAD: DIG','じゅうじで ほる'),8);
  text(5,29,choose('落下する石と結晶に注意','DODGE ROCKS & GEMS','おちる いしに ちゅうい'),7);
  text(5,41,choose('全結晶を集めて完了','COLLECT ALL CRYSTALS','ぜんぶ あつめよう'),7);
  text(5,55,choose('A 続き  B 最初','A RESUME  B FIRST','A つづき B さいしょ'),7);
  return;
 }
 if(scene==='levels'||scene==='complete'){
  text(5,3,scene==='complete'?choose('全8洞窟 調査完了！','ALL 8 SURVEYED!','8つ ぜんぶ クリア！'):choose('調査する洞窟','SELECT CAVE','どうくつを えらぶ'),9);
  for(let i=0;i<8;i++){
   const x=5+30*(i%4),y=18+17*Math.floor(i/4);
   rect(x,y,26,14,i===stage?stone:air);
   text(x+4,y+3,i<open?String(i+1):'?',8,i<open?light:grain);
   if(i<open)crystal(x+15,y+3);
  }
  text(4,54,choose('記録','BEST','きろく')+' '+best+'  A ▶',8);
  return;
 }
 if(!s)return;
 rect(0,0,128,8,bg);text(1,0,choose('結晶','GEMS','いし')+' '+s.collected+'/'+s.goal,7);
 text(79,0,choose('洞','CAVE','どう')+' '+(stage===8?'S':stage+1),7,gem);
 for(let i=0;i<s.grid.length;i++){
  const x=(i%16)*8,y=8+Math.floor(i/16)*8,t=s.grid[i];
  rect(x,y,8,8,air);
  if(t===1){
   rect(x,y,8,8,soil);for(let j=0;j<5;j++)rect(x+(i*3+j*5)%7,y+(i+3*j)%7,1,1,grain);
  }else if(t===2){
   rect(x,y,8,8,wall);rect(x,y,8,1,stone);rect(x+(i%2?3:5),y+1,1,6,bg);rect(x,y+7,8,1,bg);
  }else if(t===3){rock(x,y);}
  else if(t===4){crystal(x,y);}
  else if(t===5||t===6){
   rect(x+2,y+2,4,4,red);rect(x+1,y+3,6,2,red);rect(x+(t===5?5:2),y+3,1,1,light);
   rect(x+(s.ticks%2?1:2),y+1,2,1,light);rect(x+5,y+6,2,1,light);
  }
 }
 const x=(s.player%16)*8,y=8+Math.floor(s.player/16)*8;
 if(s.phase!==2)hero(x,y);else{rect(x+1,y+1,6,6,red);rect(x+2,y+2,4,4,bg);rect(x+3,y+3,2,2,light);}
 if(s.phase||pause||cut){
  const title=cut?choose('時間切れ','TIME OVER','じかんぎれ'):pause?choose('一時停止','PAUSE','おやすみ'):s.phase===1?choose('探査完了！','SURVEY CLEAR!','たんさ クリア！'):s.reason===1?choose('落下に注意！','FALLING OBJECT','おちる いし！'):choose('生物に注意！','CRAWLER HIT','むしに ちゅうい！');
  rect(16,19,96,30,bg);rect(16,19,96,1,stone);rect(16,48,96,1,stone);text(24,24,title,9);
  const detail=cut||stage===8&&s.phase===2?choose('探査終了','SURVEY ENDED','たんさ おわり'):pause?choose('A 再開','A RESUME','A つづき'):s.phase===1?choose('記録','SCORE','きろく')+' '+s.score:choose('A もう一度','A RETRY','A もういちど');
  text(24,38,detail,7,gem);
 }
}
