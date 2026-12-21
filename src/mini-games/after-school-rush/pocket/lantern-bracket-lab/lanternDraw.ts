import type {LanternState,Palette,Phase} from './lanternCore';
const names=[['じゅんびしつ','Atrium'],['ほしのまど','Star Window'],['ひるのろうか','Day Corridor'],['あめのまど','Rain Window'],['えほんのへや','Reading Room'],['ゆきのとびら','Frost Door'],['つきのかべ','Moon Alcove'],['あさのてんじ','Dawn Gallery']];
const accent=['#e6bc5d','#d690ed','#73cac3','#83affe','#dabcaa','#a4d9ef','#db9d93','#ffe09a'];
export function drawLantern(c:CanvasRenderingContext2D,scene:Phase,b:LanternState|undefined,current:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',night=mono?'#17201b':'#171b28',wall=mono?'#25332a':'#313147',
 lamp=mono?'#e6efcc':accent[current],dark=mono?'#57705d':'#63627a',text=mono?'#f0f8d9':'#fff1d8';
 const box=(x:number,y:number,w:number,h:number,value:string)=>{c.fillStyle=value;c.fillRect(x,y,w,h);};
 const label=(t:string,x:number,y:number,size=7,fill=text)=>{c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.textBaseline='top';c.fillStyle=fill;c.fillText(t,x,y);};
 const cutouts=(x:number,y:number,w:number,h:number)=>{box(x+3,y,w-6,h,wall);box(x,y+4,w,h-4,wall);box(x+1,y+2,w-2,2,wall);};
 const glint=(x:number,y:number)=>{box(x+1,y,1,3,lamp);box(x,y+1,3,1,lamp);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,night);
 if(scene!=='field'||!b){
  cutouts(90,8,34,33);box(93,37,28,2,dark);for(let i=0;i<4;i++){box(95+i*6,19-(i%2)*3,3,12,i%2?lamp:dark);}
  glint(95,12);glint(115,15);glint(105,9);
  const title=scene==='title'?(ja?'ひかりの':'LANTERN'):scene==='complete'?(ja?'ぜんぶ ひかった':'All windows lit'):(names[current]?.[+!ja]??'');
  label(title,5,9,9);
  label(scene==='title'?(ja?'はさみばん':'BRACKET LAB'):scene==='levels'?(current+1)+' / '+open:(ja?'ベスト ':'BEST ')+best,5,24,8,lamp);
  label(scene==='levels'?(ja?'Aで はじめる':'A: Start'):(ja?'Aで えらぶ':'A: Choose room'),5,54);
  return;
 }
 cutouts(3,10,57,48);box(65,10,59,47,wall);box(65,57,59,1,dark);
 for(let i=0;i<42;i++){
  const val=b.cells[i],v=val%4,need=val>=4,x=7+(i%7)*7,y=13+Math.floor(i/7)*7;
  if(v===3){box(x+1,y+1,2,4,night);box(x+3,y+4,2,1,night);}
  else{
   box(x,y,6,6,v===2?lamp:night);
   if(v===0)box(x+2,y+2,1,1,dark);
   if(v===1){box(x+1,y+1,4,4,dark);box(x+1,y+1,1,1,text);box(x+4,y+4,1,1,text);}
   if(v===2){box(x+2,y+1,2,4,night);box(x+1,y+2,4,2,night);if(need)box(x+2,y+2,2,2,text);}
   if(need&&v===1){box(x+2,y,2,1,lamp);box(x+2,y+5,2,1,lamp);box(x,y+2,1,2,lamp);box(x+5,y+2,1,2,lamp);}
  }
  if(i===b.cursor&&!b.phase&&!cut&&!paused){
   const ink=b.canFlip?text:lamp;
   box(x-1,y-1,3,1,ink);box(x-1,y-1,1,3,ink);
   box(x+4,y+6,3,1,ink);box(x+6,y+4,1,3,ink);
  }
 }
 label(b.room===8?(ja?'おためし':'TRIAL'):(names[current]?.[+!ja]??''),5,1,7,lamp);
 if(b.ticks>=0)label(Math.ceil(b.ticks/30)+'s',106,1,7,lamp);
 label((ja?'あと ':'Dark ')+b.dark,70,14,8);
 label((ja?'おける ':'Moves ')+(b.cap-b.moves),70,26,8,lamp);
 label(cut||b.phase===3?(ja?'じかんぎれ':'Time over'):paused?(ja?'いちじていし':'Paused'):b.phase===1?(ja?'ひかった！':'Lit!'):b.phase===2?(b.room===8?(ja?'かずが たりない':'No moves left'):(ja?'Bで もどす':'B: Undo')):(ja?'Aで おく':'A: Place'),70,39,7);
 if(!b.phase&&!cut&&!paused)label(ja?'Bで もどす':'B: Undo',70,48,7,lamp);
 label(b.canFlip&&!b.phase&&!cut&&!paused?(ja?b.canFlip+'まい ひかる':b.canFlip+' to light'):(ja?'ひかりを はさもう':'Bracket the glass'),5,56,7);
}
