import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {BangiPhase as P,type BangiPalette,type BangiView} from './bangiCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],
 O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],X:[5,5,2,5,5],Y:[5,5,2,2,2],
};
const extras:Readonly<Record<string,readonly string[]>>={
 'ね':['0100000','1111110','0100001','0111001','1101001','0101011','0100111'],
 'ら':['0111000','0000010','0100000','0111100','0100010','0000010','0011100'],
 'は':['1000100','1000100','1001111','1000100','1000100','1001110','0101011'],
};
const txt={title:['ほしの たね','STAR SEEDS'],direct:['A はじめる','A START'],pick:['えらぶ','SELECT'],count:['たね','PAIRS'],try:['のこり','LEFT'],
 flip:['いれかえ','FLIP'],launch:['とぶ','SPLIT'],yes:['そろう','PAIRED'],no:['あわない','NO MATCH'],
 pause:['いちじていし','PAUSED'],win:['クリア','CLEAR'],all:['すべて クリア','ALL CLEAR'],
 again:['A もういちど','A RETRY'],next:['A つぎ','A NEXT'],timeout:['じかんぎれ','TIME UP']} as const;
const missing:Readonly<Record<string,readonly string[]>>={
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'え':['0011000','0000000','0111110','0000100','0011000','0100101','1000010'],
 'と':['0100000','0100000','0100111','0111000','1000000','1000000','0111111'],
 'ぶ':['0010101','0001000','0010000','0000100','0100001','1001010','0000100'],
 'そ':['0111100','0000100','0010000','1111111','0001100','0010000','0001110'],
 'わ':['0100000','1101100','0110010','0110001','1100001','0100010','0100100'],
 'ろ':['0111100','0000100','0011000','0111110','0000001','0000001','0011110'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
};
const own=(ch:string)=>extras[ch]??missing[ch];
export const bangiKanaComplete=()=>Object.values(txt).every(([ja,en])=>[...ja].every(ch=>!!glyph[ch]||!!own(ch)||hasLcdKana(ch))&&[...en].every(ch=>ch===' '||!!glyph[ch]));
const schemes={original:['#101c1d','#1c302d','#42584c','#86a17c','#f4e9c5','#ffe098','#b8dbd1','#f0a681'],
 pocket:['#231e35','#392d48','#664f68','#ae8497','#fff3cf','#ffd98a','#afe7d2','#ffa98c']} as const;
const xOf=(unit:number)=>9+Math.floor(unit*2.5);
export function drawBangi(ctx:CanvasRenderingContext2D,v:BangiView,palette:BangiPalette,kana:boolean){
 const [base,board,rail,dim,paper,sun,aqua,warn]=schemes[palette];
 const f=(x:number,y:number,w:number,h:number,c:string=paper)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h);};
 const rect=(x:number,y:number,w:number,h:number,c:string=paper)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 const spark=(x:number,y:number,c:string=dim)=>{f(x-2,y,5,1,c);f(x,y-2,1,5,c);};
 function word(p:readonly[string,string],x:number,y:number,c:string=paper){
  [...p[kana?0:1]].forEach((ch,a)=>{
   const small=glyph[ch],gx=x+(kana?8:4)*a;
   if(small){small.forEach((r,dy)=>{for(let dx=0;dx<3;dx++)if(r&(4>>dx))f(gx+(kana?2:0)+dx,y+1+dy,1,1,c);});return;}
   if(!kana||ch===' ')return;
   const local=own(ch);
   if(local)local.forEach((r,dy)=>{for(let dx=0;dx<7;dx++)if(r[dx]==='1')f(gx+dx,y+dy,1,1,c);});
   else drawLcdKana(ctx,ch,gx,y,c);
  });
 }
 const midpoint=(q:readonly[string,string],y:number,c?:string)=>word(q,((128-(kana?8*q[0].length:4*q[1].length))/2)|0,y,c);
 const numbers=(q:string,x:number,y:number,c:string=sun)=>[...q].forEach((ch,i)=>(glyph[ch]??[]).forEach((r,dy)=>{for(let dx=0;dx<3;dx++)if(r&(4>>dx))f(x+4*i+dx,y+dy,1,1,c);}));
 const mark=(x:number,y:number,shape:number,c:string,filled=true,sz=3)=>{
  if(shape===0){
   if(filled){f(x-sz+1,y-sz,2*sz-1,2*sz+1,c);f(x-sz,y-sz+1,2*sz+1,2*sz-1,c);}
   else {f(x-sz+1,y-sz,2*sz-1,1,c);f(x-sz+1,y+sz,2*sz-1,1,c);f(x-sz,y-sz+1,1,2*sz-1,c);f(x+sz,y-sz+1,1,2*sz-1,c);}
  }else for(let dy=-sz;dy<=sz;dy++){
   const w=sz-Math.abs(dy);
   if(filled)f(x-w,y+dy,2*w+1,1,c);else{f(x-w,y+dy,1,1,c);f(x+w,y+dy,1,1,c);}
  }
 };
 f(0,0,128,64,base);
 // Pencil-width rails, vivid shapes and etched corner marks: original printmaking bench.
 if(v.phase===P.Cover||v.phase===P.Shelf||v.phase===P.Finish){
  f(4,3,120,58,board);rect(4,3,120,58,rail);rect(8,7,112,50,dim);
  for(const [x,y] of [[15,13],[21,39],[107,13],[113,47],[34,31],[91,34]])spark(x,y);
  f(26,32,76,1,rail);mark(40,31,0,aqua,true,6);mark(88,31,1,sun,true,7);
  f(62,23,4,16,dim);f(59,27,10,8,paper);
  midpoint(v.phase===P.Cover?txt.title:v.phase===P.Shelf?txt.pick:txt.all,11);
  if(v.phase===P.Shelf)numbers(String(v.shelf+1)+'/'+String(v.open),57,46);
  else midpoint(v.phase===P.Finish?txt.win:txt.direct,44,sun);
  return;
 }
 f(0,0,128,10,board);
 word(txt.count,4,1);numbers(String(v.lanes.filter((_l,i)=>v.lit&(1<<i)).length)+'/'+String(v.lanes.length),kana?24:28,3);
 word(txt.try,kana?88:96,1);numbers(String(v.tries),119,3);
 const icon=(shape:number)=>shape===0?aqua:sun;
 v.lanes.forEach(([l,r,a,b,c,flip],i)=>{
  const y=19+i*15;const lit=!!(v.lit&(1<<i)),chosen=v.active===i&&!lit;
  f(2,y-6,124,13,board);if(chosen)rect(2,y-6,124,13,rail);
  for(let x=7;x<122;x+=5)f(x,y,2,1,lit?dim:rail);
  for(const [n,shape] of [[l,flip],[r,1-flip]]){
   const x=xOf(n*4);f(x-4,y-4,9,9,board);mark(x,y,shape,icon(shape),lit,4);
   if(lit)spark(x,y,paper);
  }
  if(lit)return;
  [a,b,c].forEach((n,j)=>{
   const x=xOf(n*4),sel=chosen&&v.socket===j;
   f(x-2,y+4,5,1,sel?paper:dim);
   if(sel&&!v.running){
    f(x-7,y-6,15,4,board);mark(x-4,y-5,v.flip,icon(v.flip),true,2);mark(x+4,y-5,1-v.flip,icon(1-v.flip),true,2);
   }
  });
  if(!chosen||!v.running)return;
  for(const [pos,s,shape,d] of [[v.left,v.leftState,v.flip,-1],[v.right,v.rightState,1-v.flip,1]]){
   if(!s)continue;
   const x=xOf(pos);
   if(s===1){f(x-5*d-1,y,3,1,dim);f(x-8*d,y,2,1,rail);}
   mark(x,y,shape,icon(shape),true,s===2?2:3);
  }
 });
 f(0,56,128,8,board);
 const message=v.last===3&&v.remaining?txt.no:v.last===4&&v.remaining?txt.yes:v.running?txt.launch:v.last===1?txt.flip:null;
 if(message)midpoint(message,56,v.last===3?warn:sun);
 else {f(47,59,34,1,rail);f(49,61,30,1,dim);}
 if(v.phase===P.Clear||v.phase===P.Out||v.phase===P.Time||v.phase===P.Pause){
  f(11,20,106,27,base);rect(11,20,106,27,sun);
  midpoint(v.phase===P.Clear?txt.win:v.phase===P.Out?txt.no:v.phase===P.Time?txt.timeout:txt.pause,25);
  if(v.phase===P.Clear&&!v.trial)midpoint(txt.next,36,sun);
  if(v.phase===P.Out&&!v.trial)midpoint(txt.again,36,sun);
  spark(19,34,dim);spark(108,34,dim);
 }
}
