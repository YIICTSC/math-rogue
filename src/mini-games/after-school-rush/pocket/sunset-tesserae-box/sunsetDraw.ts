import type {Palette,Scene,State} from './sunsetCore';
const labels=[['あかねの ちょう','Sunset Moth'],['あさつゆ','Dew Window'],['こかげの はね','Shade Feathers'],['わたぐもの なみ','Cloud Tide'],['ちいさな けいこく','Painted Canyon'],['すみれの みち','Violet Walk'],['ゆうぞらの とう','Evening Tower'],['ほしふる おか','Falling Star Hill']];
const colors={original:{night:'#1e1830',wood:'#432640',frame:'#89516b',cream:'#ffe3b0',soft:'#c4ada9',tiles:['','#ef9171','#e4cb78','#86c6bd','#a495d9']},
 pocket:{night:'#142018',wood:'#243c2a',frame:'#486347',cream:'#dde7ab',soft:'#aabe82',tiles:['','#d1d997','#b2ca80','#c4d897','#bdcc88']}};
const glyphs=[
 [],['010','111','010'],['101','010','101'],['111','101','111'],['110','011','110'],
];
export function drawSunset(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const c=colors[palette];
 const box=(x:number,y:number,w:number,h:number,v:string)=>{ctx.fillStyle=v;ctx.fillRect(x,y,w,h);};
 const word=(tag:string,x:number,y:number,ink=c.cream,n=7)=>{ctx.font='bold '+n+'px sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=ink;ctx.fillText(tag,x,y)};
 function tessera(n:number,x:number,y:number,highlight:boolean){
  box(x+1,y,5,7,c.tiles[n]);box(x,y+1,7,5,c.tiles[n]);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(glyphs[n][j][i]==='1')box(x+2+i,y+2+j,1,1,c.night);
  if(highlight){box(x,y,2,1,c.cream);box(x+5,y+6,2,1,c.cream);box(x,y,1,2,c.cream);box(x+6,y+5,1,2,c.cream);}
 }
 box(0,0,128,64,c.night);
 for(let i=0;i<23;i++){const x=(i*29+4)%127,y=(i*19+7)%62;box(x,y,i%7===0?2:1,1,c.frame);}
 box(0,59,128,5,c.wood);box(0,57,128,1,c.frame);
 if(scene==='field'&&s){
   const ox=40,oy=7;
   box(38,5,52,52,c.frame);box(39,6,50,50,c.wood);box(40,7,48,48,c.night);
   for(let i=0;i<36;i++){
    const x=ox+i%6*8,y=oy+Math.floor(i/6)*8,cell=s.cells[i];
    if(cell)tessera(cell,x,y,s.marked[i]&&s.group>1);
    else box(x+3,y+3,1,1,c.wood);
    if(i===s.cursor){
     box(x-1,y-1,3,1,c.cream);box(x-1,y-1,1,3,c.cream);box(x+5,y+7,3,1,c.cream);box(x+7,y+5,1,3,c.cream);
    }
   }
   word(ja?'ゆうやけ':'SUNSET',2,12,c.cream);word(ja?'はこ':'BOX',2,21,c.cream);
   word((room+1)+'/8',5,36,c.soft);
   if(s.ticks>=0)word(Math.ceil(s.ticks/30)+'s',4,47,c.soft);
   word(ja?'のこり':'LEFT',93,12,c.soft);word(String(s.left),93,21,c.cream,9);
   word(ja?'まとまり':'GROUP',93,36,c.soft);word(String(s.group),93,45,c.cream,9);
   if(s.event===2&&!paused&&!cut&&!s.phase)word(ja?'２つから':'NEED TWO',2,52,c.cream,6);
   if(paused||cut||s.phase){
    box(22,23,84,22,c.frame);box(23,24,82,20,c.night);
    const msg=paused?(ja?'いちじていし':'PAUSED'):s.phase===1?((ja?'クリア ':'CLEAR ')+s.score):s.phase===2?(ja?'Bで もどす':'B: UNDO'):(ja?'じかんぎれ':'TIME OUT');
    word(msg,s.phase===1?38:33,30,c.cream,8);
   }
   return;
 }
 box(9,9,110,47,c.frame);box(10,10,108,45,c.wood);box(11,11,106,43,c.night);
 if(scene==='title'){
   word(ja?'ゆうやけいろの':'SUNSET TESSERAE',ja?34:28,14,c.cream,9);
   word(ja?'ひょうほんばこ':'BOX',ja?35:53,25,c.cream,9);
   for(let i=1;i<=4;i++){tessera(i,32+i*12,38,i===1);}
   word(ja?'A: はじめる':'A: START',45,49,c.soft,6);
 }else if(scene==='complete'){
   word(ja?'ぜんぶの はこを せいりした':'All collections sorted',22,21,c.cream,8);word('BEST '+best,44,39,c.soft);
 }else{
   word(ja?'はこを えらぶ':'CHOOSE A BOX',41,15,c.soft);
   word((room+1)+' '+labels[room][ja?0:1],22,29,c.cream,8);
   for(let i=0;i<8;i++){const x=27+i*10;if(i<open)tessera(1+i%4,x,41,i===room);else box(x+1,43,5,4,c.wood);}
 }
}
