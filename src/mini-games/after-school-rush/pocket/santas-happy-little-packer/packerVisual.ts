import {PackerPhase,type PackerGift,type PackerPalette,type PackerScreen} from './packerCore';
type Scene='cover'|'route'|'level'|'ending';
type Ink=readonly [string,string,string,string];
const palettes:readonly Ink[]=[
 ['#101c32','#32496e','#78b5c4','#fff0c8'],
 ['#202033','#63496e','#d38da2','#fff5d3'],
 ['#142a2e','#2f5666','#82ba94','#fff5bf'],
 ['#2b1c35','#634465','#cf9f82','#fff0cb'],
];
const gray:Ink=['#171d27','#45515c','#9eabba','#fff6dc'];
const k:Record<string,string>={
 'え':'01110/00000/11110/00100/01011','ら':'01110/10000/11110/00001/01110','ぶ':'01101/00010/10101/00100/10001',
 'お':'01001/11101/01100/11011/01101','く':'00010/00100/01000/00100/00010','の':'01110/10101/10101/11001/00010',
 'こ':'01110/00000/00000/10000/01111','り':'10010/10010/01010/00010/00100','ク':'00100/01111/10001/00010/01100',
 'リ':'10001/10001/10001/00010/00100','ア':'11111/00001/00110/00100/01000','か':'01001/11101/01010/10010/10100',
 'さ':'00100/11111/01000/11100/00111','な':'01010/11101/01000/00110/00101','や':'01010/11111/01001/01000/00100',
 'し':'10000/10000/10000/10001/01110','そ':'01110/00100/11111/00100/00011','へ':'00000/00100/01010/10001/00000',
 'ゆ':'10010/10111/11011/10010/00100','き':'01110/11111/00100/10000/01110','ぜ':'01011/11110/01010/01000/01111',
 'ん':'01000/01000/11100/10101/10010','つ':'00000/11110/00001/00010/00100','ぎ':'00101/11110/01110/00010/01100',
 'み':'01110/00010/11111/10101/01001','ち':'01000/11111/01000/01110/00110','め':'01010/00110/01011/10101/01010'
};
const copy=[['えらぶ','PICK'],['おく','PACK'],['のこり','LEFT'],['クリア','CLEAR'],['かさなり','OVERLAP'],['やりなおし','RESET'],['そりへ','LOAD SLEIGH'],['ゆきのそり','SNOW CARGO'],['ぜんぶ クリア','ALL CLEAR'],['つぎ','NEXT'],['みち','ROUTE']];
export function packerKanaComplete(){return copy.every(([x])=>[...x].every(ch=>ch===' '||ch in k));}
export function drawPacker(c:CanvasRenderingContext2D,page:Scene,s:PackerScreen|undefined,selected:number,unlocked:number,palette:PackerPalette,jp:boolean){
 const [bg,low,mid,ink]=palette==='pocket'?palettes[(s?.l??selected)%palettes.length]:gray;
 const f=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const edge=(color:string,x:number,y:number,w:number,h:number)=>{f(color,x,y,w,1);f(color,x,y+h-1,w,1);f(color,x,y,1,h);f(color,x+w-1,y,1,h);};
 const star=(color:string,x:number,y:number)=>{f(color,x-1,y,3,1);f(color,x,y-1,1,3);};
 const txt=(s:string,x:number,y:number,color=ink)=>{
  if([...s].every(t=>t===' '||t in k)){
   const w=[...s].reduce((n,ch)=>n+(ch===' '?4:6),-1);let a=Math.round(x-w/2);
   for(const ch of s){if(ch===' '){a+=4;continue;}k[ch].split('/').forEach((line,j)=>[...line].forEach((v,i)=>{if(v==='1')f(color,a+i,y+j,1,1);}));a+=6;}
  }else{c.fillStyle=color;c.font='bold 7px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(s,x,y);}
 };
 const label=(i:number,x:number,y:number,color=ink)=>txt(copy[i][jp?0:1],x,y,color);
 const gift=(x:number,y:number,w:number,id:number,style:'filled'|'ghost'|'bad'|'used'='filled')=>{
  if(style==='bad'){edge(mid,x,y,w,w);for(let i=1;i<w-1;i++)f(ink,x+i,y+i,1,1);return;}
  if(style==='ghost'){edge(ink,x,y,w,w);f(mid,x+2,y+2,Math.max(1,w-4),Math.max(1,w-4));return;}
  const tone=style==='used'?low:id%3===1?ink:mid;f(tone,x,y,w,w);
  if(w>=4){f(bg,x+(id%2?1:Math.floor(w/2)),y,1,w);f(bg,x,y+(id%2?Math.floor(w/2):1),w,1);}
  if(id%3===2)f(ink,x+w-2,y+w-2,1,1);
 };
 const silhouette=(n:PackerGift,x:number,y:number,size:number,id:number)=>{
  n.tiles.forEach((m,i)=>{if(m)gift(x+i%n.w*size,y+Math.floor(i/n.w)*size,size-1,id,n.used?'used':'filled');});
 };
 f(bg,0,0,128,64);
 if(page!=='level'){
  for(let i=0;i<33;i++){
   const x=5+(i*i*7+13*i)%118,y=4+(i*19)%57;
   if(x<28||x>102||y<11||y>51){if(i%8===0)star(ink,x,y);else f(i%4===0?mid:low,x,y,1,1);}
  }
  if(page==='cover'){
   label(7,64,10);txt('PACKER',64,20,mid);
   for(let i=0;i<3;i++)gift(58+i*8,30+(i===1?-6:0),7,i);
   for(let i=0;i<4;i++)f(mid,48+i*2,39+i,26,1);
   f(ink,51,45,31,1);f(ink,80,43,3,1);f(low,36,43,12,1);
   label(6,64,52);txt('A / B',103,52,mid);
  }else if(page==='route'){
   label(10,64,7);
   for(let i=0;i<12;i++){
    const x=15+(i%6)*17,y=20+Math.floor(i/6)*17,chosen=i===selected;
    edge(chosen?ink:low,x,y,14,12);
    if(i<unlocked)txt(String(i+1),x+7,y+3,chosen?ink:mid);
    else {f(low,x+5,y+5,4,4);f(low,x+6,y+4,2,3);}
   }
   txt('A / B',64,56);
  }else{
   for(const [x,y] of [[15,22],[29,10],[42,37],[46,17],[65,29],[84,38],[93,15],[108,22]])star(mid,x,y);
   gift(60,10,8,0);label(8,64,47);txt('A / B',64,55);
  }
  return;
 }
 if(!s)return;
 const left=11,top=16,n=7,fullW=s.w*n,fullH=s.h*n;
 label(s.phase===PackerPhase.Place?1:0,23,3);
 txt(String(s.l+1).padStart(2,'0'),58,3,mid);
 label(2,94,3,mid);txt(String(s.left).padStart(2,'0'),116,3);
 f(low,3,11,121,1);
 edge(mid,left-2,top-2,fullW+4,fullH+4);
 for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){
   const n0=s.grid[y*s.w+x],px=left+x*n,py=top+y*n;
   if(n0)gift(px,py,n-1,n0);
   else {edge(low,px,py,n-1,n-1);f(low,px+2,py+2,1,1);}
 }
 f(mid,left-3,top+fullH+4,fullW+11,1);f(mid,left+fullW+8,top+fullH+2,2,2);
 f(low,6,top+fullH+6,16,1);
 const shape=s.gifts[s.phase===PackerPhase.Place?s.active:s.selection];
 if(shape){
  if(s.phase===PackerPhase.Place)shape.tiles.forEach((value,i)=>{
    if(!value)return;
    const x=s.x+i%shape.w,y=s.y+Math.floor(i/shape.w);
    gift(left+x*n,top+y*n,n-1,s.active,s.grid[y*s.w+x]?'bad':'ghost');
  });
  edge(low,74,14,49,32);
  const sz=6;
  silhouette(shape,99-Math.floor(shape.w*sz/2),30-Math.floor(shape.h*sz/2),sz,s.selection);
  const start=Math.max(0,Math.min(s.gifts.length-6,s.selection-2));
  for(let i=start;i<Math.min(s.gifts.length,start+6);i++){
   const x=76+(i-start)*8,sel=i===s.selection;
   edge(sel?ink:low,x,48,7,8);
   if(s.gifts[i].used){f(low,x+2,52,3,1);f(mid,x+3,53,1,1);}
   else if(sel)f(mid,x+2,50,3,4);
   else f(mid,x+3,52,1,1);
  }
  txt((s.selection+1)+'/'+s.gifts.length,98,57,mid);
 }
 if(s.phase===PackerPhase.Clear){
   f(bg,34,17,60,28);edge(mid,34,17,60,28);star(ink,42,22);star(ink,85,38);
   label(3,64,23);txt(String(s.filled)+' / '+String(s.w*s.h),64,33);
 }else if(s.notice===1||s.notice===3){
   const i=s.notice===1?4:5;f(bg,32,24,64,13);edge(mid,32,24,64,13);label(i,64,28);
 }
}
