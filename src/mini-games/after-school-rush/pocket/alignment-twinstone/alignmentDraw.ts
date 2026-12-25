import type {AlignmentPalette,AlignmentScene,AlignmentState} from './alignmentCore';
export function drawAlignment(c:CanvasRenderingContext2D,scene:AlignmentScene,s:AlignmentState|undefined,stage:number,open:number,best:number,lang:number,palette:AlignmentPalette,paused:boolean,cut:boolean){
 const p=palette==='pocket'?['#203621','#b2c899','#4d6b49','#7e9969','#e9f6d5','#e9f6d5','#a6bb86','#76945f','#476e43','#d3dfa9']:['#253045','#d5e9f0','#486780','#8cadc3','#fff6d9','#f5b76d','#83dbb4','#c3a3f5','#eb8ba2','#c5d6df'];
 const [ink,paper,dark,steel,light,g1,g2,g3,g4,glow]=p,colors=[g1,g2,g3,g4];
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,v:string,size=7,color=light)=>{c.fillStyle=color;c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(v,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 // Four distinct silhouettes and interior marks remain distinguishable at
 // monochrome palette luminances; colour is not required for matching.
 function stone(x:number,y:number,k:number,edge=ink){
  const col=colors[(k-1)%4];
  if(k===1){box(x+2,y,3,7,col);box(x,y+2,7,3,col);box(x+3,y+3,1,1,edge);}
  else if(k===2){box(x,y,7,7,col);box(x+2,y+2,3,3,edge);box(x+3,y+3,1,1,col);}
  else if(k===3){box(x+3,y,1,7,col);box(x+2,y+1,3,5,col);box(x+1,y+2,5,3,col);box(x,y+3,7,1,col);box(x+3,y+3,1,1,edge);}
  else{box(x+3,y,1,2,col);box(x+2,y+2,3,2,col);box(x+1,y+4,5,2,col);box(x,y+6,7,1,col);box(x+3,y+4,1,1,edge);}

 }
 function heart(x:number,y:number,filled:boolean){
  const col=filled?g4:steel;box(x+1,y,2,2,col);box(x+4,y,2,2,col);box(x,y+2,7,2,col);box(x+1,y+4,5,1,col);box(x+2,y+5,3,1,col);box(x+3,y+6,1,1,col);
  if(!filled){box(x+2,y+2,3,2,ink);box(x+3,y+4,1,1,ink);}
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,ink);
 if(scene==='title'){
  txt(5,3,tr('双晶の仕分け室','TWINSTONE LAB','ふたごの しわけ'),10);
  txt(6,16,tr('同じ形をそろえよう','PAIR THE MARKS','おなじ かたちを'),7);
  for(let k=1;k<=4;k++){const x=10+(k-1)*30;box(x-3,35,17,15,dark);stone(x,26,k);stone(x,41,k);}
  txt(5,55,tr('A はじめる B 説明','A START  B GUIDE','A はじめる B せつめい'),7);return;
 }
 if(scene==='guide'){
  txt(5,3,tr('仕分けの方法','SORT THE CRYSTALS','しわけの ほうほう'),9);
  stone(8,19,1);stone(21,19,1);txt(38,20,tr('同じ形で消去','PAIR → CLEAR','おなじ かたち'),7);
  stone(8,32,2);stone(21,32,3);txt(38,33,tr('A 列を交換','A SWAP STACKS','A れつを こうかん'),7);
  box(7,47,25,1,light);txt(38,45,tr('B 二つを落とす','B DROP BOTH','B ふたつ おとす'),7);
  txt(5,56,tr('A 続き　B 最初','A RESUME B FIRST','A つづき B さいしょ'),7);return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(5,3,scene==='complete'?tr('全室仕分け完了！','ALL 8 LABS CLEAR!','ぜんぶ クリア！'):tr('実験室を選ぶ','SELECT LAB','へやを えらぶ'),9);
  for(let i=0;i<8;i++){const x=5+30*(i%4),y=18+17*Math.floor(i/4);box(x,y,26,14,i===stage?steel:dark);txt(x+3,y+3,i<open?String(i+1):'?',8,i===stage?ink:light);if(i<open)stone(x+15,y+2,(i%4)+1);}
  txt(5,55,tr('記録','BEST','きろく')+' '+best+'   A ▶',7);return;
 }
 if(!s)return;
 // Each shaft is a clear 15px laboratory rack. Stacks are visibly bounded.
 box(24,0,80,64,dark);box(27,9,74,54,paper);box(27,10,74,8,steel);
 const laneX=(k:number)=>30+k*18;
 for(let k=0;k<4;k++){
  const x=laneX(k);box(x-1,18,15,44,steel);box(x,19,13,43,paper);
  if(s.spillMask&(1<<k))box(x,19,13,43,glow);
  for(let r=0;r<5;r++){box(x+1,61-r*8,11,1,dark);if(r<s.rack[k].length)stone(x+3,53-r*8,s.rack[k][r],ink);}
  if(s.clearMask&(1<<k)){box(x,20,13,1,g2);box(x,20,1,41,g2);box(x+12,20,1,41,g2);}
  txt(x+3,10,String(k+1),7,ink);
 }
 // Falling tokens visibly share the same descent clock but keep separate
 // destination shafts. A bright bracket indicates the selected rack pair.
 const fallingY=(lane:number)=>1+Math.floor((Math.max(10,53-s.heights[lane]*8)-1)*s.fall/Math.max(1,s.period));
 stone(laneX(s.firstLane)+3,fallingY(s.firstLane),s.firstKind,ink);stone(laneX(s.secondLane)+3,fallingY(s.secondLane),s.secondKind,ink);
 const bx=laneX(s.cursor);box(bx-1,62,33,2,light);box(bx-1,59,2,4,light);box(bx+30,59,2,4,light);
 box(0,0,24,64,ink);txt(2,1,tr('命','HP','いのち'),7);for(let k=0;k<3;k++)heart(2,11+k*9,s.health>k);
 txt(2,42,tr('組','PAIR','くみ'),7);txt(2,50,s.matched+'/'+s.goal,8);
 box(104,0,24,64,ink);txt(106,1,tr('室','LAB','へや'),7);txt(108,10,s.trial?'★':String(s.level+1),9);txt(106,32,tr('点','PTS','てん'),7);txt(106,40,String(s.score),7);
 box(106,54,19,2,dark);box(106,54,Math.floor(19*s.fall/Math.max(1,s.period)),2,glow);
 if(s.phase||paused||cut){
  box(10,17,108,32,ink);box(10,17,108,1,light);box(10,48,108,1,light);
  const t=cut?tr('時間切れ','TIME OVER','じかんぎれ'):paused?tr('一時停止','PAUSED','おやすみ'):s.phase===1?tr('仕分け完了！','SORT CLEAR!','しわけ クリア！'):tr('ラックが満杯','RACKS OVERFLOW','ラック いっぱい');
  txt(18,22,t,10);txt(18,37,cut?tr('終了','END','おわり'):paused?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A 再挑戦','A RETRY','A もういちど'),7,glow);
 }
}
