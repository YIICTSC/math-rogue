import {HALLS,type MoonshadeFrame,type Palette,type Scene} from './hallCore';
export function drawMoonshade(c:CanvasRenderingContext2D,scene:Scene,m:MoonshadeFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const monochrome=palette==='original';
 const bg=monochrome?'#101923':'#1d1934',floor=monochrome?'#38454b':'#49324f',edge=monochrome?'#728686':'#846485';
 const ink=monochrome?'#f5f7dc':'#fff1d3',warm=monochrome?'#e1e9c4':'#ffd477',cool=monochrome?'#c2dacd':'#99e4d9',alert=monochrome?'#e2e8cb':'#ffac97';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,hue=ink)=>{c.fillStyle=hue;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const loc=(i:number)=>[4+i%9*13,13+Math.floor(i/9)*10];
 const ring=(x:number,y:number,n:number,col:string)=>{
  if(n===0){rect(x,y-2,3,1,col);rect(x-1,y-1,1,3,col);rect(x+3,y-1,1,3,col);rect(x,y+2,3,1,col);}
  else if(n===1){rect(x,y-2,3,1,col);rect(x,y-1,1,3,col);rect(x+2,y-1,1,3,col);rect(x,y+2,3,1,col);}
  else{rect(x+1,y-2,1,1,col);rect(x,y-1,3,1,col);rect(x-1,y,5,1,col);rect(x+1,y+1,1,2,col);}
 };
 function arch(x:number,y:number,two=false){
  rect(x,y,12,2,edge);rect(x,y+1,1,7,edge);rect(x+11,y+1,1,7,edge);
  for(let i=1;i<5;i++)rect(x+i*2,y+(two?2+(i%2):3),1,1,warm);
  rect(x+1,y+8,10,1,edge);
 }
 function watcher(x:number,y:number,small:boolean){
  rect(x+1,y+4,9,5,bg);
  if(small){rect(x+4,y+5,6,3,cool);rect(x+2,y+6,3,2,cool);rect(x+3,y+8,2,1,ink);rect(x+8,y+8,2,1,ink);rect(x+9,y+5,1,1,ink);}
  else{rect(x+4,y+1,4,2,cool);rect(x+3,y+3,6,3,cool);rect(x+4,y+6,4,2,cool);rect(x+3,y+8,2,1,ink);rect(x+7,y+8,2,1,ink);rect(x+7,y+2,1,1,bg);}
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 const h=HALLS[area];
 if(scene!=='field'||!m){
  rect(87,14,37,35,floor);rect(86,49,39,2,edge);
  for(let x=0;x<3;x++){const q=x*12;rect(88+q,22,1,27,edge);rect(88+q,22,10,1,edge);if(x!==1)arch(88+q,33,true);}
  ring(103,24,2,warm);watcher(100,34,true);
  if(scene==='title'){txt(ja?'つきかげの':'MOONSHADE',5,13,10);txt(ja?'くぐりろうか':'CLEARANCE HALL',5,29,9,cool);}
  else if(scene==='complete'){txt(ja?'ぜんぶ みつけた！':'All halls found',5,15,8);txt((ja?'ベスト ':'BEST ')+best,5,31,8,cool);}
  else{txt(ja?h.kana:h.en,5,11,8);txt((area+1)+' / '+open,5,31,9,cool);}
  txt(scene==='halls'?(ja?'Aで しゅっぱつ':'A: Begin'):(ja?'Aで ろうかを えらぶ':'A: Pick a hall'),5,54);
  return;
 }
 txt((ja?'ほすう ':'STEPS ')+(m.limit-m.steps),4,3);
 txt(m.low?(ja?'かがみ':'DUCK'):(ja?'たつ':'UPRIGHT'),46,3,7,cool);
 for(let i=0;i<2;i++){rect(81+i*6,4,4,4,edge);if(m.passes&(1<<i))rect(82+i*6,5,2,2,warm);}
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',109,3,6,ink);
 const flat=h.rows.join('');
 for(let i=0;i<flat.length;i++){
  const [x,y]=loc(i),cell=flat[i];rect(x,y,12,9,floor);
  if(cell==='#'){rect(x,y,12,9,edge);for(let k=1;k<9;k+=3)rect(x+k,y+k%6,3,1,bg);}
  else if(cell!=='.')arch(x,y,cell==='b');
  else rect(x,y+8,12,1,edge);
  const n=h.mark.indexOf(i);
  if(n>=0){ring(x+5,y+3,n,(m.marks&(1<<n))?cool:warm);if(m.marks&(1<<n))rect(x+6,y+3,1,1,cool);}
 }
 const [x,y]=loc(m.pos);watcher(x,y,m.low!==0);
 const msg=m.evt===4?(ja?'ここでは たてない':'Too low to stand'):m.evt===5?(ja?'Bで かがんで くぐる':'B: Duck under the arch'):
 m.evt===6?(m.low?(ja?'たってから Aで しるし':'Stand before stamping'):(ja?'しるしの うえで A':'A: Stamp on a pedestal')):
 m.evt===7?(ja?'しるしを おした！':'Seal recorded!'):h.mark.includes(m.pos)&&m.evt===1?(m.low?(ja?'Bで たつ':'B: Stand here'):(ja?'Aで しるし':'A: Stamp here')):(ja?'じゅうじ あるく B かがむ A はん':'D-pad: Walk  B: Pose  A: Stamp');
 txt(msg,4,55,7,m.evt>=4&&m.evt<=6?alert:ink);
 if(pause||cut||m.phase){
  rect(11,24,106,15,bg);rect(11,24,106,1,cool);txt(cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'つきの しるし クリア！':'Moon seals complete!'):(ja?'あるききった':'Out of footsteps'),15,28,7);
 }
}
