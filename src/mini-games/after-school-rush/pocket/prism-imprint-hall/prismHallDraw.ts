import {HALLS,type PrismHallFrame,type Palette,type Scene} from './prismHallCore';
const LANE=[23,36,49];
export function drawPrismHall(c:CanvasRenderingContext2D,scene:Scene,m:PrismHallFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#132319':'#121924',ink=mono?'#e4f5cb':'#fff3d5',muted=mono?'#8ba993':'#78929d',panel=mono?'#2b4030':'#253442';
 const polarity=[mono?'#d0e8b5':'#ffd575',mono?'#accc9e':'#6ae0de'];
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const label=(s:string,x:number,y:number,sz=7,color=ink)=>{c.font='bold '+sz+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.fillStyle=color;c.textBaseline='top';c.fillText(s,x,y);};
 function sign(n:number,x:number,y:number,col:string,r=3){
  if(n){rect(x-1,y-r,3,r*2+1,col);rect(x-r,y-1,r*2+1,3,col);}
  else {rect(x-r,y-r,r*2+1,1,col);rect(x-r,y+r,r*2+1,1,col);rect(x-r,y-r,1,r*2+1,col);rect(x+r,y-r,1,r*2+1,col);}
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 const map=HALLS[area];
 if(scene!=='field'||!m){
  rect(80,7,45,44,panel);rect(84,11,37,36,bg);rect(101,11,1,36,muted);rect(84,29,37,1,muted);
  sign(0,93,19,polarity[0],5);sign(1,112,38,polarity[1],5);
  if(scene==='title'){label(ja?'ひかりの しるし':'PRISM IMPRINT',4,12,9);label(ja?'ろうか':'HALL',4,27,10,polarity[1]);}
  else if(scene==='complete'){label(ja?'ぜんぶ おしまい':'All halls done',4,12,9);label((ja?'ベスト ':'BEST ')+best,4,27,9,polarity[1]);}
  else{label(ja?map.kana:map.en,4,12,8);label((area+1)+' / '+open,4,28,9,polarity[1]);}
  label(scene==='halls'?(ja?'Aで はじめる':'A: Start hall'):(ja?'Aで えらぶ':'A: Choose hall'),4,53);
  return;
 }
 rect(3,14,122,43,panel);
 for(let i=0;i<3;i++){const y=LANE[i];rect(4,y-4,120,8,bg);for(let x=5;x<125;x+=6)rect(x,y+4,2,1,muted);}
 rect(0,0,128,13,bg);
 label(ja?map.kana:map.en,3,2,7);
 label('B',80,2,7,muted);sign(m.polarity,90,5,polarity[m.polarity]);
 for(let i=0;i<3;i++){rect(102+i*7,3,4,4,i<m.faults?muted:ink);if(i<m.faults)rect(103+i*7,4,2,2,bg);}
 for(const [[x,lane,gap],index] of map.g.map((v,i)=>[v,i] as const)){
  const band=(m.beams>>index)&1,marked=!!(m.marks&(1<<index)),charge=!!(m.charge&(1<<index));
  const hue=polarity[band];
  for(let i=0;i<3;i++)if(i!==gap){const y=LANE[i];for(let j=-5;j<=5;j++)if(band?((j+5)%3!==1):((j+5)%3===1))rect(x,y+j,1,1,hue);sign(band,x,y,hue,2);}
  const standX=x+8,standY=LANE[lane];
  rect(standX-3,standY-4,7,9,marked?ink:panel);rect(standX-2,standY-3,5,7,marked?bg:charge?hue:bg);
  label(marked?'✓':charge?'A':'+',standX-2,standY-4,6,marked?ink:charge?bg:muted);
 }
 const ready=m.marks===(1<<m.need)-1, end=ready?polarity[1]:muted;
 for(const y of LANE){rect(117,y-5,6,10,end);rect(118,y-4,4,8,ready?panel:bg);if(ready){rect(120,y-2,1,5,end);}}
 if(!m.blink||m.t%3!==0){const y=LANE[m.lane];rect(m.x-3,y-4,7,8,bg);rect(m.x-2,y-4,5,1,ink);sign(m.polarity,m.x,y,polarity[m.polarity],2);}
 rect(0,56,128,8,bg);
 label(ja?'しるし':'MARKS',3,57,6);
 for(let i=0;i<m.need;i++){rect(30+i*8,58,5,4,m.marks&(1<<i)?ink:muted);if(!(m.marks&(1<<i)))rect(31+i*8,59,3,2,bg);}
 const hint=m.left>=0?Math.ceil(m.left/30)+'s':ready?(ja?'でぐちへ':'EXIT OPEN'):m.denied&&m.event===8?(ja?'まだ インクなし':'Charge first'):(ja?'Aで うつす':'A: Print');
 label(hint,77,57,6,ready?end:ink);
 if(pause||cut||m.phase){
  rect(11,28,106,12,bg);rect(11,28,106,1,polarity[1]);
  const message=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'しるし そろった！':'All stamps collected'):(ja?'ひかり ちがい':'Wrong phase contact');
  label(message,16,31,8);
 }
}
