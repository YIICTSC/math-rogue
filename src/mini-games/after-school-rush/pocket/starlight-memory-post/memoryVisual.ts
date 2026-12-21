import type {PocketPalette} from '../appearance';
import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
import type {MemoryCore} from './memoryCore';
export type MemoryScene='title'|'select'|'map'|'complete';
const words={
 title:['ほしの しるし','STARLIGHT POST'],start:['はじめる','START'],select:['みちを えらぶ','CHOOSE A ROUTE'],
 preview:['よくみて','MEMORIZE'],recall:['すすめ','DELIVER'],stamp:['クリア','DELIVERED'],
 time:['じかん','TIME UP'],loss:['おしまい','TOO MANY MISSES'],paused:['おやすみ','PAUSED'],
 complete:['ぜんぶ クリア','ALL ROUTES CLEAR']
} as const;
// Three small forms are authored for this game; the other letters use the existing owned LCD forms.
const extra:Readonly<Record<string,string>>={
 'え':'0011100/0000000/0111100/0001000/0011100/0101010/1000011',
 'ら':'0011100/0000010/0100000/0111100/0100010/0000010/0011100',
 'ぶ':'0010101/0001000/0010100/0001000/1001010/1001010/0101110',
 'は':'0100100/0101111/0100100/0100100/0101110/0101011/0101110',
 'を':'0010000/1111100/0100000/0110110/1101000/0010000/0001110',
 'か':'0100100/1110010/0101001/0101000/1001000/1010000/0100000',
 'や':'0100100/0111110/1100010/0100110/0100000/0010000/0010000',
 'ぜ':'0000101/0100100/1111111/0100100/0100000/0100000/0011110'
};
export const memoryGlyphsOK=()=>Object.values(words).every(([s])=>[...s].every(c=>Object.hasOwn(extra,c)||hasLcdKana(c)));
const palette=[
 ['#0a1322','#202f42','#34445c','#596d84','#b0bdd0','#edf5f3','#fcf2bd','#e9aeac'],
 ['#14152c','#2b2548','#524267','#775888','#b6a6d1','#f5ecd9','#ffd391','#fcaeac'],
 ['#0d2427','#18383d','#305758','#5a8274','#a5bdad','#ecf5dd','#fce7a4','#f4aca8'],
 ['#232337','#343249','#514258','#78667f','#b3abd6','#f1f0e2','#ffe3a9','#f1a2ae']
] as const;
export function paintMemory(c:CanvasRenderingContext2D,s:MemoryScene,core:MemoryCore,lang:string,ink:PocketPalette,stage:number,unlocked:number,pause:boolean,trial:boolean,untimed=false){
 const [night,panel,board,muted,trail,white,sun,wrong]=palette[ink==='original'?0:1+stage%3];
 const px=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const outline=(col:string,x:number,y:number,w:number,h:number)=>{px(col,x,y,w);px(col,x,y+h-1,w);px(col,x,y,1,h);px(col,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,col:string=white,center=false)=>{
  c.textBaseline='top';c.font='bold 7px monospace';c.textAlign=center?'center':'left';c.fillStyle=col;c.fillText(s,x,y);
 };
 const label=(k:keyof typeof words,x:number,y:number,col:string=white,center=false)=>{
  const [ja,en]=words[k];if(lang==='ENGLISH'){txt(en,x,y,col,center);return;}
  if(center)x-=Math.floor(lcdKanaWidth(ja)/2);
  for(const ch of ja){
   const glyph=extra[ch];
   if(glyph)glyph.split('/').forEach((row,dy)=>[...row].forEach((p,dx)=>{if(p==='1')px(col,x+dx,y+dy);}));
   else drawLcdKana(c,ch,x,y,col);
   x+=8;
  }
 };
 const star=(x:number,y:number,col:string)=>{px(col,x-1,y,3);px(col,x,y-1,1,3);};
 const envelope=(col:string,x:number,y:number)=>{outline(col,x-3,y-2,7,5);px(col,x-2,y-1);px(col,x+2,y-1);px(col,x-1,y);px(col,x+1,y);px(col,x,y+1);};
 px(night,0,0,128,64);c.imageSmoothingEnabled=false;
 if(s!=='map'){
  for(let i=0;i<37;++i){const x=(i*43+11)%124+2,y=(i*29+7)%57+3;if(i%8===0)star(x,y,sun);else px(i%5?muted:trail,x,y);}
  px(panel,4,8,120,48);outline(board,4,8,120,48);px(muted,6,55,116);
  const post=()=>{px(board,93,26,17,24);px(white,96,28,11,1);px(sun,96,35,11,4);px(night,98,36,7,2);px(muted,95,46,13,2);envelope(sun,101,22);};
  if(s==='title'){label('title',10,15,white);label('start',10,37,sun);txt('A',43,45);post();}
  if(s==='select'){
   label('select',64,15,white,true);
   for(let j=0;j<10;j++){const x=12+j*10;outline(j===stage?sun:board,x,33,10,13);txt(j<unlocked?String(j+1):'-',x+5,36,j===stage?sun:j<unlocked?white:muted,true);}
  }
  if(s==='complete'){label('complete',64,18,sun,true);envelope(white,64,40);}
  return;
 }
 const g=core.sm_get,mode=g(0),x=g(5),y=g(6),goal=core.sm_route(g(8)),routeStart=core.sm_route(0);
 const ax=(v:number)=>7+(v%9)*14,ay=(v:number)=>18+Math.floor(v/9)*12;
 px(panel,1,13,126,48);outline(board,1,13,126,48);
 for(let iy=0;iy<4;++iy)for(let ix=0;ix<9;++ix){
  const bx=ax(ix),by=ay(iy*9);
  outline(board,bx-5,by-4,11,9);px(muted,bx,by);
 }
 const trailTo=mode===0?g(8):g(9);
 for(let i=0;i<=trailTo;++i){
  const v=core.sm_route(i),bx=ax(v),by=ay(v),col=mode===0?sun:trail;
  if(i){
   const a=core.sm_route(i-1),xx=ax(a),yy=ay(a);
   px(col,Math.min(bx,xx),Math.min(by,yy),Math.abs(xx-bx)+1,Math.abs(yy-by)+1);
  }
  star(bx,by,col);
 }
 envelope(white,ax(goal),ay(goal));outline(trail,ax(routeStart)-3,ay(routeStart)-3,7,7);
 if(g(19)>0&&g(17)>=0){
  const fx=ax(g(17)),fy=ay(g(18)*9);
  outline(wrong,fx-4,fy-4,9,9);
  for(let i=-2;i<=2;++i){px(wrong,fx+i,fy+i);px(wrong,fx+i,fy-i);}
 }
 const bx=ax(x),by=ay(y*9);
 px(night,bx-3,by-3,7,7);px(white,bx-2,by-3,5,6);px(white,bx-3,by-1,7,3);px(night,bx-1,by-1,3,1);px(sun,bx,by+1);
 label(mode===0?'preview':'recall',5,2,mode===0?sun:white);
 txt(String(stage+1)+'/'+(trial?'2':'10'),80,2,trail);
 if(trial&&!untimed)txt(Math.max(0,Math.ceil(g(20)/30))+'s',109,2,white);
 px(board,2,62,124);
 const bar=mode===0?(g(4)-g(3))/g(4):trial&&!untimed?g(20)/810:0;
 if(bar>0)px(mode===0?sun:trail,2,62,Math.max(1,Math.floor(124*bar)));
 if(pause||mode>=2){
  px(night,13,24,102,20);outline(mode===2||mode===3?sun:muted,13,24,102,20);
  label(pause?'paused':mode===4?'time':mode===5?'loss':'stamp',64,30,mode===2||mode===3?sun:white,true);
 }
}
