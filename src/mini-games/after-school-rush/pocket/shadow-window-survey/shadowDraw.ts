import {rooms,type Palette,type Scene,type ShadowFrame} from './shadowCore';
export function drawShadow(c:CanvasRenderingContext2D,scene:Scene,f:ShadowFrame|undefined,room:number,open:number,best:number,kana:boolean,palette:Palette,pause:boolean,cut:boolean) {
 const mono=palette==='original';
 const bg=mono?'#131613':'#131b31',grid=mono?'#2a302a':'#27354b',wall=mono?'#687168':'#4a526b';
 const ink=mono?'#f6fff1':'#fff9d6',mist=mono?'#969f95':'#a8c8d6',light=mono?'#e4eedf':'#5ee2d4';
 const amber=mono?'#bcc7b5':'#ffc697',error=mono?'#d0d6cb':'#ff998f';
 const rect=(x:number,y:number,w:number,h:number,fill:string)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const txt=(value:string,x:number,y:number,size:number,color:string=ink)=>{c.font=`600 ${size}px "Noto Sans CJK JP","Hiragino Sans",sans-serif`;c.textBaseline='top';c.fillStyle=color;c.fillText(value,x,y);};
 const bar=(text:string,sub:string)=>{
  rect(5,18,118,28,grid);rect(5,18,118,1,amber);rect(5,45,118,1,light);
  txt(text,9,21,11);txt(sub,9,35,7,mist);
 };
 rect(0,0,128,64,bg);
 if(scene!=='field'||!f) {
  for(let i=0;i<16;i++)rect((i*23+7)%127,(i*13+9)%61,1,1,i%3?grid:mist);
  rect(8,7,111,1,light);rect(8,56,111,1,amber);
  if(scene==='title'){
   txt(kana?'かげまどの':'SHADOW WINDOW',13,13,12,ink);
   txt(kana?'にほうこう そくりょう':'TWO-WINDOW SURVEY',13,28,9,light);
   txt(kana?'Aで はじめる':'A  START',13,46,7);
   rect(106,41,3,10,amber);rect(102,45,11,2,light);
  }else if(scene==='levels'){
   txt(kana?'へやを えらぶ':'CHOOSE A ROOM',12,12,10,ink);
   txt((room+1)+'/'+open+'  '+(kana?rooms[room].ka:rooms[room].en),12,28,8,light);
   txt((kana?'Aで しゅっぱつ  ':'A: GO ')+(best? '★ '+best:''),12,45,7,ink);
  }else bar(kana?'ぜんぶ はかれた！':'ALL ROOMS SURVEYED',kana?'Aで へやを えらぶ':'A: CHOOSE ROOM');
  return;
 }
 const tiles=rooms[f.room].rows.join(''),baseX=3,baseY=10;
 const sx=(i:number)=>baseX+(i%12)*8,sy=(i:number)=>baseY+Math.floor(i/12)*8;
 txt(kana?rooms[f.room].ka:rooms[f.room].en,3,1,7,light);
 txt((f.room===8?'S':'0'+(f.room+1)),114,1,7,mist);
 rect(102,10,1,48,mist);
 for(let i=0;i<72;i++){
  const x=sx(i),y=sy(i),k=tiles[i];rect(x,y,7,7,grid);
  if(k==='#'){rect(x,y,7,7,wall);rect(x,y,7,1,mist);rect(x+1,y+4,5,1,bg);}
  else if(k==='a'||k==='b'){
   if(k===(f.gate?'a':'b')){rect(x,y,7,7,wall);for(let j=1;j<7;j+=2)rect(x+j,y+1,1,5,amber);}
   else{rect(x,y,1,7,amber);rect(x+6,y,1,7,amber);}
  }else if(k==='l'){
   rect(x+1,y+5,5,1,amber);rect(x+3,y+2,1,4,amber);rect(x+3+(f.gate?1:-1),y+1,2,2,amber);
  }else if(k==='1'||k==='2'){
   const n=Number(k);rect(x,y,7,1,light);rect(x,y+6,7,1,light);rect(x,y+1,1,5,light);rect(x+6,y+1,1,5,light);
   if(f.marked&n)rect(x+2,y+2,3,3,light);
   else if(n===1)rect(x+3,y+2,1,3,ink);
   else{rect(x+2,y+2,3,1,ink);rect(x+3,y+3,2,1,ink);rect(x+2,y+4,3,1,ink);}
  }else if(k==='*'){
   rect(x+3,y,1,7,light);rect(x,y+3,7,1,light);rect(x+2,y+2,3,3,ink);
  }else if((i%5)===2)rect(x+3,y+3,1,1,wall);
 }
 if(f.station){
  const ox=sx(f.pos)+3,oy=sy(f.pos)+3,tx=sx(f.marker)+3,ty=sy(f.marker)+3;
  const dx=Math.sign(tx-ox),dy=Math.sign(ty-oy);
  for(let d=5;d<f.range*8;d+=3)rect(ox+dx*d,oy+dy*d,1,1,f.view?light:error);
 }
 const x=sx(f.pos),y=sy(f.pos);rect(x+1,y+1,5,5,bg);rect(x+2,y+1,3,1,ink);
 rect(x+1,y+2,5,3,ink);rect(x+2,y+5,1,1,ink);rect(x+4,y+5,1,1,ink);rect(x+2,y+3,3,1,light);
 txt(kana?'まど':'LOG',106,11,6,mist);
 for(let n=1;n<=2;n++){const q=107+(n-1)*9;rect(q,20,7,7,wall);rect(q+1,21,5,5,f.marked&n?light:bg);txt(''+n,q+2,20,5,f.marked&n?bg:ink);}
 txt(kana?'でんち':'PWR',105,30,6,mist);
 for(let i=0;i<3;i++)rect(106+7*i,40,5,4,i<f.ink?amber:wall);
 txt(f.gate?'B':'A',106,47,7,amber);
 txt(f.left>=0?String(Math.ceil(f.left/30)):'∞',115,47,7,ink);
 const status=f.lever?(kana?'B ひかりの きりかえ':'B  SWITCH SHUTTERS'):f.station
  ? f.marked&f.station?(kana?'きろくずみ':'ALREADY LOGGED'):f.view?(kana?'A はかる：みえる！':'A  SURVEY: CLEAR'):(kana?'かげで みえない':'SHADOW BLOCKS VIEW')
  : (kana?'まどへ すすもう':'WALK TO A WINDOW');
 txt(status,4,57,6,f.station&&!f.view?error:mist);
 if(pause)bar(kana?'いちじていし':'PAUSED',kana?'Bで つづきから':'B: CONTINUE');
 else if(cut||f.phase===3)bar(kana?'じかんぎれ':'TIME UP',kana?'つぎの ゲームへ':'NEXT GAME');
 else if(f.phase===1)bar(kana?'そくりょう かんりょう！':'SURVEY COMPLETE!',kana?'2つの まどで きろく':'SAME MARKER LOGGED');
 else if(f.phase===2)bar(kana?'でんちが きれた':'BATTERY EMPTY',kana?'かげでは はかれない':'THE SHADOW BLOCKED THE MARK');
}
