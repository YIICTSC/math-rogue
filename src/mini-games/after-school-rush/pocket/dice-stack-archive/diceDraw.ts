import type {DicePalette,DiceScene,DiceState} from './diceCore';
const words={
 title:['数骰子束の整理棚','DICE STACK ARCHIVE','さいころの せいりだな'],
 subtitle:['二つの記録を完成','TWO ARCHIVE RECORDS','ふたつの きろく'],
 titleKey:['A 開始　B 説明','A START  B GUIDE','A はじめる  B せつめい'],
 guide:['上下：棚　左右：選択','UP/DOWN SHELF  L/R CUBE','じょうげ たな  さゆう えらぶ'],
 guide2:['A 束を持つ・置く','A LIFT OR PLACE SUFFIX','A たばを もつ・おく'],
 guide3:['B 元の棚に戻す','B RETURN BUNDLE','B もとの たなへ'],
 guide4:['同じ印の6→1で記録','SAME MARK 6 DOWN TO 1','おなじ しるし ろくから いち'],
 select:['整理棚を選ぶ','SELECT ROOM','たなを えらぶ'],
 record:['最少手数','BEST MOVES','さいしょう てかず'],
 resume:['続きから','RESUME','つづきから'],
 nodata:['未記録','NO RECORD','まだ きろくなし'],
 next:['A 次の棚　B 一覧','A NEXT    B LIST','A つぎ     B えらぶ'],
 start:['A 開始　B 説明','A PLAY    B GUIDE','A はじめる B せつめい'],
 clear:['整理完了！','ARCHIVE COMPLETE!','せいり クリア！'],
 retry:['A 再挑戦　B 一覧','A RETRY   B LIST','A もういちど B えらぶ'],
 lost:['整理できなくなった','NO LEGAL MOVES','うごかせない'],
 budget:['手数切れ','OUT OF MOVES','てかず ぎれ'],
 timed:['時間切れ','TIME OVER','じかん ぎれ'],
 pause:['休憩中','PAUSED','おやすみ'],
 paused:['A 再開　B 一覧','A RESUME   B LIST','A つづき   B えらぶ'],
 done:['全整理棚 完了！','ALL 8 COMPLETE!','ぜんぶ クリア！'],
 short:['整理','SORT','せいり'],
 moves:['残','LEFT','のこり'],
 held:['束','HELD','たば'],
 room:['棚','ROOM','たな']
} as const;
type Ink={bg:string;stripe:string;line:string;row:string;cursor:string;text:string;A:string;Apip:string;B:string;Bpip:string;lock:string;notice:string;shade:string};
const mono:Ink={bg:'#1a201d',stripe:'#303b34',line:'#829187',row:'#3b463e',cursor:'#f8f5c9',text:'#e6eee3',A:'#e7eede',Apip:'#303b32',B:'#414d48',Bpip:'#f2f8e2',lock:'#a9b6ac',notice:'#fff1aa',shade:'#101612'};
const color:Ink={bg:'#15273c',stripe:'#254058',line:'#6489a0',row:'#314e62',cursor:'#fff0b0',text:'#e9f3ec',A:'#edbd63',Apip:'#513928',B:'#3c759a',Bpip:'#ecf8f8',lock:'#c8d7bc',notice:'#ffc46e',shade:'#111b28'};
export function drawDice(c:CanvasRenderingContext2D,scene:DiceScene,s:DiceState|undefined,stage:number,open:number,best:number,records:number[],resumeStage:number,lang:number,palette:DicePalette,freeze:boolean,cut:boolean,notice:number){
 const p=palette==='pocket'?mono:color,w=(k:keyof typeof words)=>words[k][lang===1?1:lang===2?2:0];
 c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);
 function f(x:number,y:number,a:number,b:number,col:string){c.fillStyle=col;c.fillRect(x,y,a,b);}
 function txt(t:string,x:number,y:number,col=p.text,px=8,align:CanvasTextAlign='left'){c.textBaseline='top';c.textAlign=align;c.font=px+'px sans-serif';c.fillStyle=col;c.fillText(t,x,y,Math.max(1,align==='center'?126:128-x));}
 function die(x:number,y:number,v:number){
  const b=v>6,r=(v-1)%6+1,ink=b?p.B:p.A,pip=b?p.Bpip:p.Apip;
  if(b){f(x+1,y,8,8,p.line);f(x,y+1,10,6,p.line);f(x+1,y+1,8,6,ink);f(x+2,y,6,1,ink);f(x+2,y+7,6,1,ink);}
  else{f(x,y,10,8,ink);f(x,y,10,1,p.cursor);f(x,y+1,1,7,p.cursor);f(x+9,y+1,1,7,p.shade);f(x+1,y+7,8,1,p.shade);}
  // Actual pip arrangements, with a distinct frame silhouette for each class.
  const dots:Record<number,number[][]>={1:[[4,3]],2:[[2,1],[6,5]],3:[[2,1],[4,3],[6,5]],4:[[2,1],[6,1],[2,5],[6,5]],5:[[2,1],[6,1],[4,3],[2,5],[6,5]],6:[[2,1],[6,1],[2,3],[6,3],[2,5],[6,5]]};
  for(const [a,z] of dots[r])f(x+a,y+z,2,1,pip);
 }
 function sealed(x:number,y:number,b:boolean){f(x,y+1,10,6,p.lock);f(x+1,y,8,8,b?p.B:p.A);f(x+2,y+2,6,4,p.lock);f(x+2,y+2,6,1,p.shade);f(x+2,y+5,6,1,p.shade);f(x+4,y+1,2,6,b?p.B:p.A);f(x+4,y+3,2,2,p.shade);}
 f(0,0,128,64,p.bg);
 if(scene==='title'){txt(w('title'),64,4,p.text,10,'center');txt(w('subtitle'),64,17,p.text,8,'center');
  for(let i=0;i<6;i++)die(19+i*13,31,6-i);sealed(99,31,false);
  for(let i=0;i<6;i++)die(19+i*13,41,12-i);sealed(99,41,true);
  txt(w('titleKey'),64,54,p.text,8,'center');return;}
 if(scene==='guide'){txt(w('guide'),64,2,p.text,8,'center');txt(w('guide2'),64,13,p.text,8,'center');txt(w('guide3'),64,24,p.text,8,'center');txt(w('guide4'),64,35,p.text,8,'center');for(let i=0;i<6;i++)die(19+13*i,45,6-i);sealed(100,45,false);txt(w('start'),64,55,p.text,7,'center');return;}
 if(scene==='levels'){txt(w('select'),64,2,p.text,9,'center');for(let i=0;i<8;i++){const x=8+(i%4)*30,y=16+Math.floor(i/4)*15;f(x,y,22,12,i===stage?p.A:p.row);txt(i<open?String(i+1):'·',x+11,y+2,i===stage?p.Apip:p.text,8,'center');if(resumeStage===i)f(x+19,y+1,2,2,p.cursor);}
  txt(resumeStage===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('nodata'),64,48,p.text,8,'center');txt(w('start'),64,56,p.text,7,'center');return;}
 if(scene==='complete'){txt(w('done'),64,14,p.text,10,'center');txt('BEST '+best,64,32,p.text,8,'center');txt(w('next'),64,48,p.text,8,'center');return;}
 if(!s)return;
 f(0,0,128,8,p.shade);txt(stage===8?w('short'):w('room')+' '+(s.level+1),1,0,p.text,7);txt(w('moves')+' '+Math.max(0,s.limit-s.moves),62,0,p.text,7,'center');txt(String(s.archives)+'/2',112,0,p.text,7);
 f(0,8,128,9,p.stripe);txt(w('held'),1,8,p.text,7);
 s.held.forEach((v,i)=>die(17+i*13,8,v));
 for(let i=0;i<5;i++){
  const yy=18+i*9,selected=i===s.row;f(0,yy,128,9,selected?p.row:p.bg);if(selected){f(0,yy+1,2,6,p.cursor);f(2,yy,125,1,p.line);}txt(String(i+1),5,yy,p.text,7);
  let k=0;if(s.marks[i]&1)sealed(17+13*k++,yy,false);if(s.marks[i]&2)sealed(17+13*k++,yy,true);
  for(let j=0;j<s.piles[i].length;j++)die(17+13*(k+j),yy,s.piles[i][j]);
  if(selected){const pos=Math.min(7,k+(s.load?s.piles[i].length:s.col));const xx=17+13*pos;
   f(xx-2,yy,1,8,p.cursor);f(xx+11,yy,1,8,p.cursor);if(!s.load&&s.piles[i].length){f(xx-1,yy+7,12,1,p.cursor);}else f(xx-1,yy+3,1,2,p.cursor);
  }
 }
 if(notice===6)f(14,8,2,8,p.notice);
 if(s.phase||freeze||cut){f(7,19,114,27,p.shade);f(8,20,112,1,p.line);f(8,44,112,1,p.line);
  txt(cut||s.phase===3?w('timed'):freeze?w('pause'):s.phase===1?w('clear'):s.reason===1?w('lost'):w('budget'),64,23,p.text,9,'center');
  txt(stage===8?s.phase===1?'✓':cut||s.phase===3?'…':'×':freeze?w('paused'):s.phase===1?w('next'):w('retry'),64,36,p.cursor,8,'center');
 }
}
