import {rooms,type CompassFrame,type Palette,type Scene} from './turnCore';
export function drawCompass(c:CanvasRenderingContext2D,scene:Scene,m:CompassFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original', bg=mono?'#1c2223':'#142539',floor=mono?'#303a36':'#24405a',walk=mono?'#3c4842':'#2c4a66',wall=mono?'#536051':'#3d5570';
 const edge=mono?'#bacbbb':'#78b4b8',chalk=mono?'#f6f1d7':'#fff0c5',brass=mono?'#d7d6ab':'#fcbc6a';
 const jade=mono?'#e4eedb':'#91f0cb',rose=mono?'#c9d0b9':'#ffa3a2',shadow=mono?'#17201f':'#101c2b';
 const box=(x:number,y:number,w:number,h:number,hue:string)=>{c.fillStyle=hue;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,hue=chalk)=>{c.fillStyle=hue;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 function head(x:number,y:number,angle:number,col:string,n=2){
  const dx=[0,1,0,-1][angle],dy=[-1,0,1,0][angle];
  for(let j=0;j<=n;j++){const tx=x+j*dx,ty=y+j*dy;box(tx,ty,1,1,col);
   if(j===n-1){box(tx+dy,ty+dx,1,1,col);box(tx-dy,ty-dx,1,1,col);}
  }
 }
 function compass(x:number,y:number,a:number,n:number,color:string) {
  c.strokeStyle=edge;c.lineWidth=1;c.beginPath();c.moveTo(x,y-n);c.lineTo(x+n,y);c.lineTo(x,y+n);c.lineTo(x-n,y);c.closePath();c.stroke();
  box(x-1,y-1,3,3,shadow);head(x,y,a,color,n-2);box(x,y,1,1,chalk);
 }
 const room=rooms[stage];c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  for(let i=0;i<128;i+=8){box(i,0,4,1,edge);box(i,63,4,1,edge);}
  box(3,4,122,54,shadow);box(4,5,120,52,floor);
  if(scene==='title'){compass(25,29,1,16,brass);txt(ja?'ほういの ねじれ':'COMPASS TURN',47,16,8,brass);
   txt(ja?'かんそくじょ':'OBSERVATORY',47,30,8);txt(ja?'Aで はじめる':'A: START',47,46);return;}
  if(scene==='complete'){compass(25,31,0,14,jade);txt(ja?'ぜんぶ クリア':'ALL SURVEYS',48,20,8,jade);txt(ja?'Aで えらぶ':'A: MAPS',48,42);return;}
  txt(ja?'かんそくじょ':'OBSERVATORIES',9,10,8,brass);txt((stage+1)+' / '+open,91,10);
  compass(24,36,stage&3,13,brass);txt(room[ja?'ka':'en'],45,31,7);
  txt((ja?'ベスト ':'BEST ')+best,45,46,7,edge);txt(ja?'Aで すすむ':'A: GO',9,53,6);return;
 }
 box(79,0,49,64,shadow);box(79,0,1,64,edge);box(0,0,79,9,wall);
 txt(ja?'ねじれ かんそく':'TURN SURVEY',3,1,7,chalk);txt((m.room+1).toString().padStart(2,'0'),65,1,7,brass);
 for(let y=0;y<6;y++)for(let x=0;x<9;x++){
  const tile=room.rows[y][x],px=3+x*8,py=10+y*8;const k=y*9+x;
  box(px,py,7,7,(x+y)%2===0?floor:walk);
  if(tile==='#'){box(px,py,7,7,wall);box(px+1,py+1,5,1,edge);box(px+4,py+4,2,1,bg);continue;}
  if(tile==='S'){box(px+2,py+2,3,3,edge);box(px+3,py+3,1,1,shadow);}
  if(tile==='>'||tile==='<'||tile==='*'){
   box(px+1,py+1,5,5,shadow);box(px,py+3,7,1,brass);box(px+3,py,1,7,brass);
   box(px+1,py+(tile==='<'?1:5),2,1,brass);box(px+4,py+(tile==='<'?5:1),2,1,brass);
   if(tile==='*'){box(px+1,py+1,1,1,jade);box(px+5,py+5,1,1,jade);}
  }
  if(tile>='a'&&tile<='c'){
   const t=tile.charCodeAt(0)-97;box(px+1,py+1,5,5,shadow);box(px+1,py+1,1,5,t<m.marked?jade:edge);head(px+3,py+3,room.need[t]??0,t<m.marked?jade:chalk);
   if(t===m.marked){box(px,py,1,1,brass);box(px+6,py+6,1,1,brass);}
  }
  if(k===m.pos){
   box(px,py,7,7,shadow);box(px+1,py+1,5,5,(m.event===2||m.event===9)?brass:jade);
   box(px+1,py+1,1,1,chalk);head(px+3,py+3,m.bearing,shadow);
  }
 }
 txt(ja?'ほうい':'BEARING',84,3,7,brass);
 if(m.preview){
  for(let i=0;i<4;i++){
   const x=90+(i%2)*18, y=19+(i>>>1)*13;
   box(x-5,y-5,15,11,floor);head(x-3,y,i,edge,2);head(x+5,y,(i+m.bearing)&3,jade,3);
  }
 }else compass(102,27,m.bearing,12,jade);
 txt(ja?'やじるし':'TARGET',83,42,6,edge);if(m.required>=0)head(116,45,m.required,brass,3);
 for(let p=0;p<m.goal;p++){box(85+p*10,52,7,5,p<m.marked?jade:floor);if(p<m.marked)box(88+p*10,53,1,3,shadow);}
 for(let p=0;p<m.ink;p++)box(85+p*5,60,3,2,rose);
 const t=m.left>=0?Math.ceil(m.left/30)+'s':m.preview?(ja?'Bで とじる':'B: HIDE'):(ja?'B ほうい':'B: MAP');
 txt(t,3,58,6,edge);
 if(paused||cut||m.phase){
  box(12,22,103,24,bg);box(13,23,101,22,shadow);box(15,25,97,1,brass);
  txt(paused?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):m.phase===1?(ja?'かんそく クリア':'SURVEY CLEAR'):(ja?'インクぎれ':'OUT OF INK'),19,29,9,m.phase===1?jade:chalk);
 }
}
