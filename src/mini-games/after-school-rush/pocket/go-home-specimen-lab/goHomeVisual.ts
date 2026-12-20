import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {GoPhase,type GoPalette,type GoScreen} from './goHomeCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};

const extra:Readonly<Record<string,readonly string[]>>={
 づ:['0000101','0111000','1000100','0000010','0000010','0000100','0011000'],
 き:['0010000','1111100','0010000','0111110','0001000','0100000','0011100'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ゴ:['0000101','0110010','0111110','0000010','0000010','0000010','0111110'],
 ホ:['0001000','0111110','0001000','0011100','0101010','1001001','0001000'],
 ラ:['0111110','0000000','1111110','0000010','0000100','0001000','0110000'],
 ボ:['0001010','0111110','0001001','0011100','0101010','1001001','0001000'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 や:['0010100','0010110','1110001','0010001','0001000','0001000','0000100'],
 か:['0010010','0010001','0111001','0010100','0100100','0100100','1001000'],
};
const word={
 title:'ゴーホーム',sub:'ラボ',start:'はじめる',next:'つづき',clear:'クリア',
 trial:'おためし',all:'おしまい',undo:'もどす',reset:'やりなおす',dock:'かえす',
};
export const goKanaComplete=()=>Object.values(word).every(s=>[...s].every(c=>!!extra[c]||hasLcdKana(c)));
type Ctx=CanvasRenderingContext2D;
const fill=(c:Ctx,x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
function rect(c:Ctx,x:number,y:number,w:number,h:number,k:string){
 fill(c,x,y,w,1,k);fill(c,x,y+h-1,w,1,k);fill(c,x,y,1,h,k);fill(c,x+w-1,y,1,h,k);
}
function text(c:Ctx,s:string,x:number,y:number,ink:string,kana:boolean){
 if(kana)for(const [i,char] of [...s].entries()){
  const g=extra[char];
  if(!g)drawLcdKana(c,char,x+8*i,y,ink);
  else for(const [j,row] of g.entries())for(let k=0;k<7;++k)if(row[k]==='1')fill(c,x+8*i+k,y+j,1,1,ink);
 }
 else for(const [i,char] of [...s].entries())for(const [j,n] of (glyph[char]??[]).entries()){
  for(let k=0;k<3;++k)if(n&(4>>k))fill(c,x+i*4+k,y+j,1,1,ink);
 }
}
const themes={
 original:{bg:'#101616',dark:'#191f20',mesh:'#2d3637',border:'#4d5a5a',wall:'#687675',metal:'#a5b4af',light:'#e7f0e7',warm:'#f3fbef',pad:'#bacebd'},
 pocket:{bg:'#11172a',dark:'#1c2442',mesh:'#2a3b54',border:'#4a586f',wall:'#586b86',metal:'#a1b7c7',light:'#e1f0cb',warm:'#f5c77d',pad:'#86d8b8'},
};
export function renderGo(c:Ctx,s:GoScreen,palette:GoPalette,ja:boolean){
 const p=themes[palette];
 const label=(j:string,en:string,x:number,y:number,ink=p.light)=>text(c,ja?j:en,x,y,ink,ja);
 const ascii=(v:string,x:number,y:number,ink=p.light)=>text(c,v,x,y,ink,false);
 const centre=(j:string,en:string,y:number,ink=p.light)=>label(j,en,Math.floor((129-(ja?j.length*8:en.length*4))/2),y,ink);
 const dock=(x:number,y:number,lift=false)=>{
  rect(c,x,y,7,7,lift?p.warm:p.pad);
  fill(c,x+3,y+1,1,5,p.pad);fill(c,x+1,y+3,5,1,p.pad);
  fill(c,x+1,y+1,1,1,p.dark);fill(c,x+5,y+1,1,1,p.dark);
 };
 const bot=(x:number,y:number,lift=false)=>{
  fill(c,x+3,y+6,3,1,p.dark);
  fill(c,x+1,y+1,5,5,lift?p.warm:p.light);
  fill(c,x+1,y+2,1,4,p.metal);fill(c,x+5,y+2,1,4,p.metal);
  fill(c,x+2,y+2,3,2,p.bg);fill(c,x+3,y+2,1,1,p.warm);
  fill(c,x+2,y+5,3,1,p.wall);fill(c,x+2,y+6,1,1,p.light);fill(c,x+4,y+6,1,1,p.light);
 };
 c.imageSmoothingEnabled=false;
 fill(c,0,0,128,64,p.bg);
 rect(c,0,0,128,64,p.border);
 for(let y=10;y<54;y+=7)for(const x of [3,122]){fill(c,x,y,3,1,p.mesh);fill(c,x+1,y+1,1,3,p.mesh);}
 if(s.phase===GoPhase.Title){
  fill(c,9,5,110,53,p.dark);rect(c,9,5,110,53,p.wall);rect(c,13,8,102,45,p.mesh);
  centre(word.title,'GO HOME',12,p.warm);centre(word.sub,'SPECIMEN LAB',23,p.pad);
  for(let i=0;i<3;++i){bot(32+i*13,35);dock(78+i*9,35);}
  fill(c,70,38,5,1,p.pad);fill(c,73,37,1,3,p.pad);
  ascii('A',18,47,p.warm);label(word.start,'NEW',25,45);
  ascii('B',70,47,p.warm);label(word.next,'CONTINUE',77,45);
  return;
 }
 label(s.trial?word.trial:word.sub,s.trial?'TRIAL':'LAB',8,2,p.pad);
 if(!s.trial)ascii(String(s.stage+1)+'/'+String(s.levels),37,3,p.warm);
 for(let i=0;i<3;++i){
  rect(c,97+i*8,3,5,5,i<s.docks?p.warm:p.mesh);
  if(i<s.docks)fill(c,99+i*8,5,1,1,p.warm);
 }
 if(s.phase===GoPhase.Clear){
  fill(c,57,1,35,9,p.dark);
  label(s.stage===s.levels-1?word.all:word.clear,s.stage===s.levels-1?'ALL CLEAR':'CLEAR',59,1,p.warm);
 }
 // Keep the puzzle readable on the 128×64 panel: larger cells for guided
 // 4-row labs, regular cells for the densest original six-row boards.
 const step=Math.max(7,Math.min(11,Math.floor(43/s.boardHeight)));
 const x0=Math.floor((128-s.boardWidth*step)/2),y0=11+Math.floor((43-s.boardHeight*step)/2);
 const offX=(s.w-s.boardWidth)>>1,offY=(s.h-s.boardHeight)>>1;
 const pad=Math.floor((step-7)/2);
 rect(c,x0-2,y0-2,s.boardWidth*step+4,s.boardHeight*step+4,p.border);
 for(let y=0;y<s.boardHeight;++y)for(let x=0;x<s.boardWidth;++x){
  const tx=x0+x*step,ty=y0+y*step,t=s.tiles[(offY+y)*s.w+offX+x]; 
  fill(c,tx,ty,step,step,(x+y)&1?p.dark:p.mesh);
  if(t===1){
   fill(c,tx,ty,step,step,p.wall);fill(c,tx,ty,step,1,p.metal);
   fill(c,tx,ty+step-1,step,1,p.border);fill(c,tx+3+pad,ty+2+pad,1,3,p.dark);
   if((x+y)%3===0)fill(c,tx+4+pad,ty+2+pad,2,1,p.pad);
  }else if(t===2||t===4){
   if(step>7)rect(c,tx+1,ty+1,step-2,step-2,t===4?p.warm:p.border);
   dock(tx+pad,ty+pad,t===4);
  }else fill(c,tx+3+pad,ty+3+pad,1,1,p.border);
  if(t===3||t===4)bot(tx+pad,ty+pad,t===4);
 }
 ascii('A',8,57,s.undo?p.warm:p.wall);label(word.undo,'UNDO',15,56,s.undo?p.light:p.wall);
 ascii('B',46,57,p.warm);label(word.reset,'RESET',53,56);
 ascii(String(s.moves),108,57,p.metal);
}
