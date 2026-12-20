import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {RingMode,RingPhase,type RingPalette,type RingScreen} from './ringPuzzleCore';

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
 'ン':['1100000','0010000','0000001','0000010','0000100','0001000','1110000'],
 'グ':['0010101','0010101','0111110','0100010','1000100','0001000','0110000'],
 'パ':['0000010','0000101','0001010','0010100','0010100','0100010','1000001'],
 'ズ':['1110101','0001101','0001000','0010100','0100010','1000001','0000000'],
 'わ':['0100000','1110000','0101110','0110001','1100001','0100010','0101100'],
 'え':['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 'ら':['0011000','0000100','0100000','0101100','0110010','0000010','0011100'],
 'ぶ':['0010101','0000101','0001000','1001001','1010101','0010001','0011000'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'ば':['0100101','0100101','0111110','0100100','0100100','0101110','0110101'],
};
const jp={
 title:'リングパズル',sub:'まどのばん',start:'はじめる',select:'えらぶ',rotate:'まわす',look:'みほん',
 clear:'クリア',moves:'てすう',next:'つぎ',completion:'おしまい',random:'おたのしみ',
};
export const ringKanaComplete=()=>Object.values(jp).every(word=>[...word].every(c=>extra[c]||hasLcdKana(c)));
function text(ctx:CanvasRenderingContext2D,word:string,x:number,y:number,ink:string,scale=1){
 ctx.fillStyle=ink;
 [...word].forEach((c,i)=>(glyph[c]??[]).forEach((row,dy)=>{
  for(let dx=0;dx<3;dx++)if(row&(4>>dx))ctx.fillRect(x+(i*4+dx)*scale,y+dy*scale,scale,scale);
 }));
}
function kana(ctx:CanvasRenderingContext2D,word:string,x:number,y:number,ink:string){
 [...word].forEach((c,i)=>{
  const shape=extra[c];
  if(!shape){drawLcdKana(ctx,c,x+i*8,y,ink);return;}
  ctx.fillStyle=ink;
  shape.forEach((line,dy)=>[...line].forEach((t,dx)=>{if(t==='1')ctx.fillRect(x+i*8+dx,y+dy,1,1);}));
 });
}
function box(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,ink:string){
 ctx.fillStyle=ink;ctx.fillRect(x,y,w,1);ctx.fillRect(x,y+h-1,w,1);ctx.fillRect(x,y,1,h);ctx.fillRect(x+w-1,y,1,h);
}

export function renderRing(ctx:CanvasRenderingContext2D,s:RingScreen,style:RingPalette,isKana:boolean){
 const p=style==='original'
  ?{base:'#0b1012',panel:'#1d2527',edge:'#567377',dim:'#b7cdcb',ink:'#f2f8ef',first:'#f2f8ef',cat:['#293638','#304042','#3b4c4c','#415653']}
  :{base:'#121829',panel:'#28293c',edge:'#636492',dim:'#a8b6d1',ink:'#fff1c8',first:'#ffca77',cat:['#2c555f','#54477f','#355379','#744754']};
 const word=(ja:string,en:string,x:number,y:number,ink=p.ink)=>isKana?kana(ctx,ja,x,y,ink):text(ctx,en,x,y,ink);
 const centre=(ja:string,en:string,y:number,ink=p.ink)=>{
  const width=isKana?ja.length*8-1:en.length*4-1; word(ja,en,Math.floor((128-width)/2),y,ink);
 };
 const tile=(x:number,y:number,size:number,i:number,side:number)=>{
  const label=1+(i%side)*side+Math.floor(i/side),group=i%side;
  ctx.fillStyle=p.cat[group];ctx.fillRect(x+1,y+1,size-2,size-2);
  if(size>=10){ctx.fillStyle=p.dim;ctx.fillRect(x+2,y+2,group+1,1);}
  const str=String(label);
  text(ctx,str,x+Math.floor((size-(str.length*4-1))/2),y+Math.floor((size-5)/2)+1,p.ink);
 };
 ctx.imageSmoothingEnabled=false;ctx.fillStyle=p.base;ctx.fillRect(0,0,128,64);
 if(s.phase!==RingPhase.Play&&s.phase!==RingPhase.Clear){
  box(ctx,2,2,124,60,p.edge);box(ctx,5,5,118,54,p.panel);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){tile(11+i*8,18+j*8,8,i*3+j,3);tile(94+i*8,18+j*8,8,i*3+j,3);}
  centre(jp.title,'RING PUZZLE',10,p.first);
  centre(s.phase===RingPhase.End?jp.completion:jp.sub,s.phase===RingPhase.End?'ALL CLEAR':'WINDOW STUDY',26);
  if(s.phase===RingPhase.Shelf){
   centre(s.stage===12?jp.random:jp.select,s.stage===12?'SHUFFLE':'SELECT',36,p.dim);
   const label=String(s.stage+1)+'/'+String(s.unlocked);
   text(ctx,label,Math.floor((128-label.length*4)/2),49,p.ink);
  }else{
   text(ctx,'A',43,49,p.first);
   word(s.phase===RingPhase.End?jp.select:jp.start,s.phase===RingPhase.End?'SELECT':'START',50,48);
  }
  return;
 }
 const n=s.side,size=n===3?15:12;
 const ox=8,oy=8;
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
  const at=x*n+y,id=s.mode===RingMode.Preview?at:s.tiles[at];
  tile(ox+x*size,oy+y*size,size,id,n);
  if(id===at){ctx.fillStyle=p.first;ctx.fillRect(ox+x*size+size-3,oy+y*size+size-3,1,1);}
 }
 box(ctx,ox-1,oy-1,n*size+2,n*size+2,p.edge);
 if(s.mode!==RingMode.Preview){
  const sx=ox+s.x*size,sy=oy+s.y*size;
  box(ctx,sx,sy,size,size,p.first);
  ctx.fillStyle=p.first;
  ctx.fillRect(sx+3,oy-5,size-6,s.mode===RingMode.Rotate?2:1);
  ctx.fillRect(sx+3,oy+n*size+3,size-6,s.mode===RingMode.Rotate?2:1);
  ctx.fillRect(ox-5,sy+3,s.mode===RingMode.Rotate?2:1,size-6);
  ctx.fillRect(ox+n*size+3,sy+3,s.mode===RingMode.Rotate?2:1,size-6);
 }
 ctx.fillStyle=p.panel;ctx.fillRect(68,6,58,51);
 box(ctx,67,5,60,53,p.edge);
 const time=Math.floor(s.elapsed/60),mm=String(Math.floor(time/60)).padStart(2,'0'),ss=String(time%60).padStart(2,'0');
 text(ctx,s.trial?'3X3':'4X4',73,9,p.dim);
 if(!s.trial)text(ctx,String(s.stage+1),110,9,p.first);
 word(jp.moves,'MOVES',73,18,p.dim);text(ctx,String(s.moves),106,19,p.ink);
 text(ctx,mm+':'+ss,73,29,p.ink);
 if(s.phase===RingPhase.Clear){
  word(jp.clear,'CLEAR',73,40,p.first);
  if(!s.trial){text(ctx,'A',73,50,p.ink);word(jp.next,'NEXT',80,49,p.dim);}
 }else if(s.mode===RingMode.Preview)word(jp.look,'PREVIEW',73,42,p.first);
 else{
  text(ctx,'A',73,40,p.first);word(jp.rotate,'TURN',80,39,s.mode===RingMode.Rotate?p.first:p.ink);
  text(ctx,'B',73,50,p.first);word(jp.look,'TARGET',80,49,p.dim);
 }
}
