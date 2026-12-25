import type {AreaPalette,AreaScene,AreaState} from './areaCore';
export function drawArea(c:CanvasRenderingContext2D,scene:AreaScene,s:AreaState|undefined,stage:number,open:number,best:number,lang:number,palette:AreaPalette,paused:boolean,cut:boolean){
 const p=palette==='pocket'?['#233a27','#b0c897','#5f7d52','#e8f4d6','#d9e8bc','#668b5a','#426340','#9ab47d','#f1f8de','#7b9766']:['#243246','#e0edf0','#819aaa','#fff6dc','#f0b65b','#77d5bd','#bd99ec','#e58ca2','#ffecd0','#53728b'];
 const [ink,paper,steel,light,amber,mint,violet,rose,mark,dark]=p,tones=[amber,mint,violet];
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,t:string,n=7,color=light)=>{c.fillStyle=color;c.font=n+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(t,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 function heart(x:number,y:number,alive:boolean){const col=alive?rose:steel;box(x+1,y,2,2,col);box(x+4,y,2,2,col);box(x,y+2,7,2,col);box(x+1,y+4,5,1,col);box(x+2,y+5,3,1,col);box(x+3,y+6,1,1,col);if(!alive){box(x+2,y+2,3,2,ink);box(x+3,y+4,1,1,ink);}}
 const outline=(x:number,y:number,w:number,h:number,color:string)=>{box(x,y,w,1,color);box(x,y+h-1,w,1,color);box(x,y,1,h,color);box(x+w-1,y,1,h,color);};
 // Every visibly filled unit cell has identical size in all compared grids.
 // Empty cells and holes remain unfilled and clearly bounded in both palettes.
 function grid(x:number,y:number,n:number,cells:number[],tone:string){
  box(x,y,6*n,6*n,paper);
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   const px=x+i*n,py=y+j*n;
   box(px,py,n,1,steel);box(px,py,1,n,steel);
   if(cells[j*6+i]){box(px+1,py+1,n-1,n-1,tone);if(n>=5){box(px+1,py+1,n-2,1,light);box(px+n-1,py+2,1,n-3,dark);}}
  }
  outline(x,y,6*n+1,6*n+1,steel);
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,ink);
 if(scene==='title'){
  txt(6,3,tr('面積図工室','AREA STUDIO','めんせき ずこう'),10);
  txt(6,17,tr('色のマスを数えよう','COUNT FILLED CELLS','マスを かぞえよう'),8);
  const a=Array.from({length:36},(_,i)=>i%6===1&&i>=6&&i<30||i>=24&&i<28?1:0);
  const b=Array.from({length:36},(_,i)=>i%6>=1&&i%6<=3&&i>=6&&i<24?1:0);
  grid(12,30,3,a,amber);grid(50,30,3,b,mint);grid(95,30,3,a,violet);
  txt(5,55,tr('A はじめる B 説明','A START  B GUIDE','A はじめる B せつめい'),7);return;
 }
 if(scene==='guide'){
  txt(5,2,tr('面積を見よう','MEASURE THE AREA','めんせき を みよう'),9);
  txt(8,17,tr('① 大きい方を選ぶ','1 CHOOSE THE LARGER','1 おおきい ほう'),8,amber);
  txt(8,30,tr('② 同じ面積に切る','2 CUT EQUAL AREAS','2 おなじに わける'),8,mint);
  txt(8,43,tr('③ 同面積の2枚','3 PICK EQUAL SHAPES','3 おなじ ふたつ'),8,violet);
  txt(4,56,tr('A 続き B 最初','A RESUME B FIRST','A つづき B さいしょ'),7);return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(5,3,scene==='complete'?tr('全室クリア！','ALL 8 STUDIOS CLEAR!','ぜんぶ クリア！'):tr('図工室を選ぶ','SELECT STUDIO','へやを えらぶ'),9);
  for(let i=0;i<8;i++){const x=5+30*(i%4),y=18+17*Math.floor(i/4);box(x,y,26,14,i===stage?steel:dark);txt(x+3,y+3,i<open?String(i+1):'?',8,i===stage?ink:light);
   if(i<open){box(x+15,y+4,5,5,tones[i%3]);box(x+18,y+7,5,5,tones[i%3]);}}
  txt(5,55,tr('記録','BEST','きろく')+' '+best+'   A ▶',7);return;
 }
 if(!s)return;
 const label=s.kind===0?tr('大きい面積は？','LARGER AREA?','おおきい ほう？'):s.kind===1?tr('同じ面積に切る','EQUAL CUT','おなじに わける'):tr('同じ面積の2枚','EQUAL PAIR','おなじ ふたつ');
 txt(2,0,label,8);
 txt(83,1,(s.number+1)+'/'+s.goal,7);
 for(let i=0;i<3;i++)heart(104+i*8,1,s.life>i);
 box(0,9,128,1,dark);
 const reveal=!!s.feedback;
 if(s.kind===0||s.kind===2){
  const pair=s.kind===2,locations=pair?[5,49,93]:[17,81];
  locations.forEach((x,i)=>{
   const y=15,n=5;
   outline(x-3,y-3,37,37,s.cursor===i?mark:dark);
   if(s.picked===i){box(x-2,y-2,35,2,mint);txt(x+11,48,'✓',8,mint);}
   grid(x,y,n,s.cells[i],tones[i]);
   txt(x+1,48,reveal?String(s.areas[i])+' '+tr('個','CELLS','こ'):String(i+1),7,s.cursor===i?mark:light);
  });
 }else{
  const x=43,y=11,n=7;
  grid(x,y,n,s.cells[0],mint);
  const offset=s.cutAt*n;
  if(s.axis===0){box(x+offset-1,y,2,43,ink);box(x+offset,y,1,43,amber);box(x+offset-3,y-1,7,2,amber);box(x+offset-3,y+43,7,2,amber);}
  else{box(x,y+offset-1,43,2,ink);box(x,y+offset,43,1,amber);box(x-3,y+offset-3,4,7,amber);box(x+43,y+offset-3,3,7,amber);}
  txt(2,18,s.axis===0?tr('縦','VERT','たて'):tr('横','HORIZ','よこ'),8,amber);txt(2,31,tr('切る','CUT','きる'),7);txt(2,41,'A ▶',7);
  if(reveal){txt(92,16,(s.axis===0?tr('左','L','ひだり'):tr('上','TOP','うえ')),7);txt(92,25,String(s.subLeft),9,amber);txt(92,38,(s.axis===0?tr('右','R','みぎ'):tr('下','BOT','した')),7);txt(92,47,String(s.subRight),9,amber);}
  else{txt(93,20,tr('向き','AXIS','むき'),7);txt(95,32,'B ↔',8);}
 }
 box(0,56,128,8,ink);
 const note=s.feedback===1?tr('○ 正解！ A 次','OK! A NEXT','せいかい A つぎ'):s.feedback===2?tr('× もう一度 A','TRY AGAIN A','もういちど A'):s.kind===2&&s.picked>=0?tr('2枚目を A','PICK SECOND A','2つめを A'):tr('A 決定','A CONFIRM','A けってい');
 txt(2,56,note,7,s.feedback===2?rose:light);
 txt(100,56,String(s.score),7,mark);
 if(s.phase||paused||cut){
  box(9,19,110,30,ink);outline(9,19,110,30,light);
  const message=cut?tr('時間切れ','TIME OVER','じかんぎれ'):paused?tr('一時停止','PAUSED','おやすみ'):s.phase===1?tr('面積クリア！','AREA CLEAR!','めんせき クリア！'):tr('3回の誤答','3 MISTAKES','3かい まちがえた');
  txt(17,23,message,10);
  txt(17,38,cut?tr('終了','END','おわり'):paused?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A 再挑戦','A RETRY','A もういちど'),7,amber);
 }
}
