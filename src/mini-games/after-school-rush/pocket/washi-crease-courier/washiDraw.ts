import type {Palette,Scene,WashiState} from './washiCore';
const names=[['あさの ひとふで','Dawn fold'],['にかいの かど','Stair corner'],['しょだなの はし','Shelf bridge'],['まどぎわの たより','Window letter'],['ゆずの にわ','Yuzu garden'],['うらろうか','Back hall'],['つきの かいだん','Moon stairs'],['さいごの はがき','Final card']];
export function drawWashi(g:CanvasRenderingContext2D,scene:Scene,state:WashiState|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',frame=mono?'#243120':'#262237',deep=mono?'#18231b':'#171529',bright=mono?'#ecf3d3':'#ffedbb',
  soft=mono?'#bfc9a7':'#eac991',shadow=mono?'#869976':'#d0a57e',paper=mono?'#d7e2bd':'#f8deac',hole=mono?'#556849':'#7b5370',
  wall=mono?'#304a33':'#8d3d53',ink=mono?'#263f2b':'#4f2c45',edge=mono?'#698666':'#ab7786',
  active=mono?'#eef6d6':'#ffd96d',second=mono?'#a9bc95':'#83d8c9',post=mono?'#516852':'#465d80';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,n=7,color=bright)=>{
  g.fillStyle=color;g.font='bold '+n+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';g.textBaseline='alphabetic';g.fillText(s,x,y);
 };
 const point=(cell:number)=>[5+cell%8*8,10+Math.floor(cell/8)*8] as const;
 const envelope=(x:number,y:number,c:string)=>{
  rect(x,y,7,5,c);rect(x+1,y+1,5,1,ink);rect(x+2,y+2,3,1,ink);rect(x+3,y+3,1,1,ink);rect(x+5,y,2,2,bright);
 };
 g.imageSmoothingEnabled=false;rect(0,0,128,64,deep);
 if(scene!=='field'||!state){
  rect(4,4,120,56,frame);rect(5,5,118,1,shadow);rect(5,58,118,1,shadow);
  for(let x=13;x<40;x+=4)rect(x,14+(x%3),1,29,edge);
  rect(11,17,25,24,paper);rect(12,18,22,1,bright);rect(13,20,1,20,shadow);
  envelope(16,24,post);envelope(26,32,wall);rect(23,21,1,18,edge);rect(24,29,7,1,edge);
  if(scene==='title'){txt(ja?'わしの':'WASHI CREASE',44,20,9);txt(ja?'おりすじびん':'COURIER',44,33,9,soft);txt(ja?'Aで はじめる':'A: START',44,48);}
  else if(scene==='levels'){txt(ja?'だいしを えらぶ':'SELECT SHEET',43,18,8);txt((stage+1)+'/'+open+'  '+names[stage][ja?0:1],43,31,6,soft);txt((ja?'ベスト ':'BEST ')+best+'   A',43,46);}
  else{txt(ja?'ぜんぶ おとどけ':'ALL DELIVERED',43,20,8);txt((ja?'ベスト ':'BEST ')+best,43,33,7,soft);txt(ja?'Aで もどる':'A: SHEETS',43,49);}
  return;
 }
 const s=state;
 rect(4,9,65,49,shadow);
 for(let i=0;i<48;i++){
  const [x,y]=point(i);
  if(!s.floor[i]){
   rect(x,y,8,8,hole);for(let j=0;j<8;j+=2)rect(x+j,y+(j+(i%2)*2)%8,2,1,edge);
  }else{
   rect(x,y,7,7,(i+Math.floor(i/8))%2?paper:soft);
   if(i%3===1)rect(x+1,y+5,2,1,shadow);
  }
 }
 const seams=[s.low,s.mid,s.high];
 function edgeBox(e:number){
  const vertical=e>=42,p=vertical?e-42:Math.floor(e/7)*8+e%7,[x,y]=point(p);
  return vertical?[x,y+7,7,1]:[x+7,y,1,7];
 }
 for(let i=0;i<82;i++)if((seams[Math.floor(i/32)]>>>(i%32))&1){
  const [x,y,w,h]=edgeBox(i);rect(x,y,w,h,wall);
  if(w>1){rect(x,y-1,2,1,ink);rect(x+5,y-1,2,1,ink);}else{rect(x-1,y,1,2,ink);rect(x-1,y+5,1,2,ink);}
 }
 [s.first,s.second].forEach((e,i)=>{
  if(i<s.stamp)return;
  const [x,y,w,h]=edgeBox(e),c=i===0?active:second;
  if(w>1){rect(x,y,7,1,ink);rect(x+1,y,1,1,c);rect(x+3,y,1,1,c);rect(x+5,y,1,1,c);}
  else{rect(x,y,1,7,ink);rect(x,y+1,1,1,c);rect(x,y+3,1,1,c);rect(x,y+5,1,1,c);}
  txt(String(i+1),w>1?x+1:x-4,y-(w>1?1:-6),6,ink);
  if(s.guide&&i===s.stamp){if(w>1)rect(x,y+1,7,1,c);else rect(x+1,y,1,7,c);}
 });
 const [bx,by]=point(s.finish);rect(bx+1,by+1,5,5,post);rect(bx+2,by+2,3,1,bright);
 const [ax,ay]=point(s.pos);envelope(ax,ay+1,s.fold?wall:post);
 txt(ja?'おりすじ びん':'CREASE COURIER',5,7,6);
 txt(ja?'ふういん':'SEALS',74,17,7);
 for(let i=0;i<2;i++){
  const x=76+i*18,y=21;
  rect(x,y,12,11,i<s.stamp?second:frame);rect(x,y,12,1,soft);rect(x,y+10,12,1,soft);rect(x,y,1,10,soft);rect(x+11,y,1,10,soft);
  txt(i<s.stamp?'OK':String(i+1),i<s.stamp?x+2:x+4,y+8,6,i<s.stamp?ink:bright);
 }
 txt(s.fold?(ja?'A  おる':'A  FOLD'):(ja?'A  あるく':'A  WALK'),74,40,7,s.fold?active:bright);
 txt((ja?'のこり ':'LEFT ')+Math.max(0,s.cap-s.used),74,49,6,soft);
 txt(s.guide?(ja?'B  しるし':'B  GUIDE'):(ja?'B  てがかり':'B  GUIDE'),74,58,6,second);
 txt(ja?'ポストへ':'TO POST',5,63,5);
 if(pause||cut||s.phase){
  rect(18,18,91,28,frame);rect(18,18,91,1,soft);rect(18,45,91,1,soft);
  txt(pause?(ja?'いちじ ていし':'PAUSED'):cut||s.phase===3?(ja?'じかんぎれ':'TIME OVER'):
   s.phase===1?(ja?'おとどけ せいこう':'DELIVERED!'):(ja?'くりなおそう':'TRY AGAIN'),25,31,8);
  if(s.phase===1)txt((ja?'スコア ':'SCORE ')+s.score,25,40,7,second);
  else if(s.phase===2)txt(s.reason===1?(ja?'おりすぎ・じゅんばん':'FOLD OR ORDER'):(ja?'おれる かずが たりない':'TOO FEW FOLDS'),25,40,6,soft);
 }
}
