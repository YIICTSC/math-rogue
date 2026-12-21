import type {GridPalette,GridScene,GridState} from './gridCore';
const digits=[
 ['111','101','101','101','111'],['010','110','010','010','111'],['111','001','111','100','111'],
 ['111','001','111','001','111'],['101','101','111','001','001'],
];
const rooms=[
 ['ひかりの おか','Lantern Hill'],['こぐまの にわ','Little Bear Garden'],
 ['あかつきの いけ','Dawn Pool'],['つきの たに','Moon Hollow'],
 ['ほしぞらの もり','Starlit Woods'],['こおりの はし','Frost Bridge'],
 ['ながれぼしの さか','Meteor Ridge'],['きたの とう','Northern Tower'],
];
const colors={original:['#101526','#212c42','#394e61','#62918b','#f9dda7','#db8b79'],pocket:['#101c14','#1c3022','#34513b','#74955c','#e1e9af','#d6bd79']};
const stars=[[8,8],[23,4],[35,20],[15,29],[4,40],[24,47],[15,57],[35,61],[107,5],[118,10],[123,30],[111,38],[126,47],[114,58],[8,52],[31,26]];
export function drawGrid(ctx:CanvasRenderingContext2D,scene:GridScene,s:GridState|undefined,room:number,open:number,best:number,ja:boolean,palette:GridPalette,frozen:boolean,cut:boolean){
 const [base,blue,soft,mint,paper,warn]=colors[palette];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(txt:string,x:number,y:number,c=paper,size=7)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText(txt,x,y);};
 const star=(x:number,y:number,c:string,big=false)=>{rect(x,y,1,1,c);if(big){rect(x-2,y,5,1,c);rect(x,y-2,1,5,c);}};
 const digit=(n:number,x:number,y:number,c:string,m=1)=>{
  const lines=digits[n];if(!lines)return;
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(lines[j][i]==='1')rect(x+i*m,y+j*m,m,m,c);
 };
 rect(0,0,128,64,base);
 for(const [i,[x,y]] of stars.entries())star(x,y,i%4===1?mint:soft,i%4===1);
 if(scene==='field'&&s){
  const left=40,top=5,sz=13;
  rect(left-3,top-3,58,58,blue);rect(left-2,top-2,56,56,mint);rect(left-1,top-1,54,54,base);
  const sx=s.cursor%4,sy=s.cursor>>2;
  for(let n=0;n<16;n++){
   const x=n%4,y=n>>2,px=left+x*sz,py=top+y*sz;
   const selected=n===s.cursor,related=x===sx||y===sy||((x>>1)===(sx>>1)&&(y>>1)===(sy>>1));const clash=!!(s.clash&(1<<n));
   const g=s.givens[n],bg=selected?paper:clash?warn:related?soft:((x>>1)===(y>>1))?blue:base;
   rect(px,py,12,12,bg);
   if(g){const ink=selected?soft:paper;rect(px+2,py+2,1,1,ink);rect(px+3,py+2,1,1,ink);rect(px+2,py+3,1,1,ink);}
   if(selected||clash){
    const k=selected?base:paper;
    rect(px,py,3,1,k);rect(px,py,1,3,k);rect(px+9,py+11,3,1,k);rect(px+11,py+9,1,3,k);
   }
   if(s.cells[n])digit(s.cells[n],px+5,py+4,selected||clash?base:g?paper:palette==='pocket'&&related?paper:'#b9f5dd');
   else if(!selected)rect(px+6,py+6,1,1,related?paper:mint);
  }
  label(ja?'ほしの':'STAR',2,12,paper,7);label(ja?'すうじばん':'GRID',2,21,paper,7);
  label((room+1)+'/8',3,35,mint,7);
  if(s.ticks>=0)label(Math.ceil(s.ticks/30)+'s',3,45,paper,7);
  label(ja?'のこり':'LEFT',99,12,mint,7);label(String(s.empty),104,22,paper,8);
  label(ja?'えらぶ':'PICK',99,34,mint,7);
  rect(99,44,23,15,blue);
  if(s.pencil)digit(s.pencil,107,46,paper,2);else rect(105,51,10,1,paper);
  if(s.invalid&&!s.givens[s.cursor]){rect(117,46,1,5,warn);rect(117,53,1,1,warn);}
  if(s.clash)label(ja?'かさなり':'CLASH',2,54,warn,6);
  if(s.event===6&&s.givens[s.cursor])label(ja?'こてい':'CLUE',6,54,warn,6);
  if(frozen||s.phase||cut){
   rect(24,24,80,21,base);rect(25,25,78,19,mint);rect(26,26,76,17,blue);
   if(frozen)label(ja?'いちじていし':'PAUSED',37,31,paper,8);
   else if(s.phase===1)label((ja?'クリア ':'CLEAR ')+s.score,38,31,paper,8);
   else label(ja?'じかんぎれ':'TIME OUT',37,31,paper,8);
  }
  return;
 }
 rect(9,11,110,45,blue);rect(10,12,108,43,base);rect(11,13,106,1,mint);rect(11,53,106,1,mint);
 if(scene==='title'){
  star(22,25,paper,true);star(104,25,paper,true);star(27,36,mint);
  label(ja?'ほしの すうじばん':'STAR NUMBER GRID',ja?29:23,18,paper,9);
  label(ja?'ほしの きろくを そろえよう':'Arrange the star catalog',ja?21:26,33,mint,7);
  label(ja?'A: はじめる':'A: START',45,44,paper,7);
 }else if(scene==='complete'){
  label(ja?'ぜんぶの ほしが そろった':'All eight star charts complete',19,22,paper,8);label('BEST '+best,43,39,mint,7);
 }else{
  label(ja?'ほしの きろく':'STAR CATALOG',39,15,mint,7);
  label((room+1)+' '+rooms[room][ja?0:1],ja?25:21,28,paper,8);
  for(let n=0;n<8;n++){
   const x=27+n*10;rect(x,42,5,5,n===room?paper:n<open?mint:soft);
   if(n>=open)rect(x+1,43,3,3,base);
  }
 }
}
