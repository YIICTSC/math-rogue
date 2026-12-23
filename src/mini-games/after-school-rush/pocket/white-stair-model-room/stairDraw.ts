import type {Palette,Scene,StairFrame} from './stairCore';
const labels=[
 ['まえに すすむ','FIRST STEP'],['かがみのみち','MIRROR PATH'],['ながい たな','LONG SHELF'],['たかいろうか','HIGH HALL'],
 ['ひろい ひろば','BROAD RACK'],['ふたつの すきま','TWIN GAPS'],['にだん おとす','DOUBLE DROP'],['うしろへのみち','FAR RETURN'],
] as const;
export function drawStair(c:CanvasRenderingContext2D,scene:Scene,m:StairFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const bg=mono?'#17221c':'#16152a',deep=mono?'#1f3026':'#211d3a',mark=mono?'#e2edbb':'#fee0a6',line=mono?'#77986e':'#7772ae';
 const soil=mono?'#3a5440':'#4e495f',grain=mono?'#557b57':'#79638a',chalk=mono?'#b8caa0':'#addef1',shadow=mono?'#769272':'#6399b5';
 const pulse=mono?'#fbfbdc':'#fff6b5',error=mono?'#a8bd95':'#ffaaa1',blue=mono?'#809774':'#5969b9';
 const box=(x:number,y:number,w:number,h:number,ink:string)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,size=7,col=mark)=>{c.fillStyle=col;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const chalkbox=(x:number,y:number)=>{box(x,y,10,6,chalk);box(x+1,y+1,8,4,shadow);box(x+2,y+1,5,1,chalk);box(x+2,y+3,1,1,deep);box(x+7,y+4,1,1,deep);};
 const pupil=(x:number,y:number)=>{
  box(x+2,y,4,2,bg);box(x+1,y+2,5,3,pulse);box(x+2,y+2,2,1,deep);
  box(x+1,y+5,5,2,mark);box(x+1,y+7,2,1,pulse);box(x+5,y+7,2,1,pulse);
 };
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(3,4,122,56,deep);box(4,5,120,1,line);box(4,58,120,1,line);
  box(7,48,36,4,grain);
  for(let j=0;j<3;j++)for(let y=0;y<=j;y++)chalkbox(7+j*12,42-7*y);
  pupil(35,20);
  if(scene==='title'){
   txt(ja?'しろい かいだん':'WHITE STAIR',48,14,8,pulse);
   txt(ja?'もけいしつ':'MODEL ROOM',48,26,8);
   txt(ja?'A はじめる':'A: START',48,44,7,line);
  }else if(scene==='levels'){
   txt(ja?'もけいを えらぶ':'PICK A MODEL',48,11,7,pulse);
   txt(String(stage+1)+' / '+open,104,11,7);
   txt(labels[stage][ja?0:1],48,27,7);txt((ja?'きろく ':'BEST ')+best,48,43,7,line);
  }else{txt(ja?'ぜんぶ できた！':'ALL MODELS!',48,22,8,pulse);txt(ja?'A もけいへ':'A: ROOMS',48,43,7);}
  return;
 }
 box(0,0,91,9,deep);box(0,8,91,1,line);box(91,0,1,64,grain);
 txt(ja?'もけいの たな':'MODEL RACK',3,0,7,pulse);
 txt(stage===8?(ja?'おためし':'TRIAL'):String(stage+1).padStart(2,'0'),66,0,6,line);
 for(let r=1;r<=5;r++)for(let x=3;x<88;x+=4)box(x,56-r*7,2,1,deep);
 box(2,56,87,3,soil);box(2,59,87,2,grain);
 for(let col=0;col<7;col++){
   const i=col as 0|1|2|3|4|5|6, x=4+i*12;
   const bed=m[`floor${i}`],heap=m[`pile${i}`];
   if(col>=m.lo&&col<=m.hi)box(x+1,62,8,1,line);
   for(let h=1;h<=bed;h++){
     const y=56-h*7;box(x,y,10,7,soil);box(x,y,10,1,grain);
     box(x+2+(h%2)*3,y+3,4,1,grain);box(x+7,y+5,2,1,bg);
   }
   for(let h=bed+1;h<=bed+heap;h++)chalkbox(x,56-h*7);
   if(m.aim===col){
    box(x+4,10,3,1,pulse);box(x+3,11,5,1,pulse);box(x+4,12,3,1,pulse);box(x+5,13,1,2,pulse);
    for(let y=17;y<55-(bed+heap)*7;y+=4)box(x+5,y,1,2,line);
   }
   for(let goal=0;goal<m.goal;goal++){
    const g=goal as 0|1|2;if(m[`goalx${g}`]!==col)continue;
    const center=x+8,y=56-m[`goalh${g}`]*7;
    if(goal<m.marked){box(center-1,y-5,2,1,pulse);box(center,y-4,2,1,pulse);box(center+1,y-6,1,2,pulse);}
    else{box(center,y-6,1,6,goal===m.marked?pulse:line);box(center-4,y-6,4,1,goal===m.marked?pulse:line);box(center-4,y-5,2,1,goal===m.marked?pulse:line);}
   }
   if(m.body===col)pupil(x+1,56-(bed+heap)*7-8);
 }
 txt(ja?'きろく':'STAMP',95,4,7,pulse);txt(m.marked+' / '+m.goal,95,13,8);
 for(let i=0;i<m.ink;i++)box(96+i*7,25,4,2,error);
 txt(ja?'はこ':'BOXES',95,31,6,shadow);txt(String(m.boxes),117,31,7,pulse);
 txt(ja?'おちた':'ROWS',95,41,6,shadow);txt(String(m.rows),117,41,7,pulse);
 const cue=m.event===2?(ja?'たかい':'STEP!'):m.event===6?(ja?'ちがう':'HEIGHT!'):(m.left>=0?Math.ceil(m.left/30)+'s':ja?'B しるす':'B: LOG');
 txt(cue,95,54,6,m.event===2||m.event===6?error:mark);
 if(pause||cut||m.phase){
   box(15,22,98,21,deep);box(15,22,98,1,line);box(15,42,98,1,line);
   txt(pause?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):
      m.phase===1?(ja?'きろく できた！':'MODEL CLEAR'):(ja?'インクぎれ':'OUT OF INK'),23,29,9,m.phase===1?pulse:mark);
 }
}
