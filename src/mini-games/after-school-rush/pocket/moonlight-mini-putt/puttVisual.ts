import {HOLES,type PuttFrame,type PuttInk} from './puttCore';
export type PuttScene='title'|'select'|'green'|'complete';
const W=[
 ['つきの パット','MOONLIGHT PUTT'],['はじめる','START'],['えらぶ','CHOOSE HOLE'],['ねらう','AIM'],['パワー','POWER'],
 ['ホールイン','CUP!'],['クリア','CLEAR'],['じかんぎれ','TIME UP'],['おしまい','NO SHOTS'],['おやすみ','PAUSED'],['ぜんぶ クリア','ALL CLEAR']
] as const;
// Original hand-drawn 5×5 LCD forms; no external font assets.
const G:Record<string,string>={
 つ:'01110/10001/00001/00010/01100',き:'00100/11111/00100/01110/10011',の:'01110/10101/10101/11001/00010',
 パ:'00011/00011/01000/01010/10001',ッ:'00000/00000/10101/00001/00110',ト:'10000/10000/11100/10011/10000',
 は:'10010/10111/10010/10111/11011',じ:'10011/10000/10000/10001/01110',め:'01010/11110/10101/11001/01010',る:'01110/00010/11110/10101/01110',
 え:'01110/00000/11110/00100/11011',ら:'01110/10000/11110/00001/01110',ぶ:'01101/00010/10101/00100/10001',
 ね:'10000/11110/10101/10101/10011',う:'01110/00000/11111/00010/00100',ワ:'11111/10001/10001/00010/01100',ー:'00000/00000/11111/00000/00000',
 ホ:'00100/11111/00100/10101/00100',ル:'10100/10100/10101/10110/01100',イ:'00001/00010/01100/10100/00100',ン:'10000/01001/00001/00010/11100',
 ク:'00100/01111/10001/00010/01100',リ:'10010/10010/00010/00100/01000',ア:'11111/00001/00110/00100/01000',
 か:'01001/11101/01010/10010/10100',ん:'01000/01000/11100/10101/10010',ぎ:'01011/11100/01000/11100/01110',れ:'01000/11110/01001/11001/01010',
 お:'01001/11100/01110/01001/10110',し:'10000/10000/10000/10001/01110',ま:'01110/00100/11111/00100/11011',い:'10001/10001/10001/10100/01000',
 や:'01010/11111/01001/01000/00100',す:'00100/11111/00100/01100/00100',み:'01110/00010/11111/10101/10010',ぜ:'10011/10100/11110/10100/01110'
};
export const validPuttGlyphs=()=>W.every(([s])=>[...s].every(k=>k===' '||Object.hasOwn(G,k)));
const colors=[
 ['#182128','#3c4948','#637372','#7c8c84','#c6d1b9','#eaf0d3','#f6efd4','#9baf9d','#354951'],
 ['#171f32','#293653','#44635a','#557465','#9fb67e','#edf3cc','#ffdc8e','#d2ad7d','#39577d'],
 ['#22243b','#483659','#69605c','#7b6e63','#b5aa83','#fff0cb','#fbc0a3','#e3bc89','#405e79'],
 ['#13272d','#263f49','#416b64','#508073','#95bd93','#def1c9','#ffce76','#cdb287','#316272'],
 ['#161f30','#394256','#53615b','#647662','#afbd89','#f1eccd','#ffbd84','#cca875','#385b83'],
] as const;
export function drawPutt(c:CanvasRenderingContext2D,s:PuttScene,f:PuttFrame|undefined,index:number,unlocked:number,pause:boolean,ink:PuttInk,jp:boolean,clock:number){
 const [night,slate,grass,strip,leaf,paper,amber,sand,blue]=colors[ink==='original'?0:1+index%4];
 const p=(color:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(color:string,x:number,y:number,w:number,h:number)=>{p(color,x,y,w);p(color,x,y+h-1,w);p(color,x,y,1,h);p(color,x+w-1,y,1,h);};
 const line=(color:string,x:number,y:number,xx:number,yy:number)=>{c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x+.5,y+.5);c.lineTo(xx+.5,yy+.5);c.stroke();};
 function t(str:string,x:number,y:number,color:string=paper){
  c.font='bold 6px monospace';c.fillStyle=color;c.textBaseline='top';c.fillText(str,x,y);
 }
 function label(i:number,x:number,y:number,color:string=paper){
  if(!jp){t(W[i][1],x,y,color);return;}
  for(const ch of W[i][0]){if(ch===' '){x+=3;continue;}
   G[ch]?.split('/').forEach((r,yy)=>[...r].forEach((n,xx)=>{if(n==='1')p(color,x+xx,y+yy);}));
   x+=6;
  }
 }
 function flag(x:number,y:number){
  p(night,x-3,y-2,7,4);p(slate,x-2,y-3,5,6);
  p(paper,x,y-10,1,10);p(amber,x+1,y-10,5,3);p(amber,x+5,y-9,2,1);
 }
 c.imageSmoothingEnabled=false;p(night,0,0,128,64);
 if(s!=='green'||!f){
  for(let i=0;i<29;i++)p(i%4===0?amber:leaf,(i*33+6)%126,(i*7+2)%37);
  // Terraced school garden above the moonlit putting green.
  p(blue,0,45,128,19);p(slate,0,50,128,14);
  for(let i=0;i<6;i++)p(grass,20+i*-4,43+i*3,97+i*8,3);
  for(let i=0;i<7;i++)p(strip,27+i*12,54-i%2,3,5);
  p(slate,104,7,1,19);p(amber,96,11,16,10);p(night,102,10,11,9);
  flag(93,52);p(paper,27,50,3,3);p(amber,35+clock%10,49);
  p(night,8,11,83,28);edge(grass,8,11,83,28);
  label(s==='title'?0:s==='select'?2:10,13,16);
  if(s==='title')label(1,14,28,amber);
  if(s==='select'){
   for(let k=0;k<HOLES;k++){
    const x=13+k*9,col=k===index?amber:k<unlocked?paper:grass;
    if(k===index)edge(amber,x-1,27,8,8);
    t(String(k+1),x+1,28,col);
   }
  }
  return;
 }
 const a=f.a,[phase,ticks,hole,xQ,yQ,dir,power,charging,rolling,cups,strokes,, , , , ,gap,tx,ty,gx,gy,par,,,score,limit]=a;
 p(grass,3,10,122,51);edge(leaf,3,10,122,51);
 for(let y=13;y<58;y+=8)for(let x=5;x<122;x+=2)p(strip,x,y,2,4);
 for(let i=0;i<49;i++)p(leaf,5+(i*19)%118,13+(i*37)%45);
 edge(paper,tx-2,ty-2,5,5);p(slate,tx,ty);
 for(const [kind,x,y,w,h] of f.boxes){
  if(kind===1){
   p(night,x,y,w,h);edge(leaf,x,y,w,h);
   for(let xx=1;xx<w-1;xx+=4)for(let yy=(xx%8?2:4);yy<h-1;yy+=5)p(slate,x+xx,y+yy,2,2);
  }else if(kind===2){
   p(sand,x,y,w,h);edge(night,x,y,w,h);
   for(let yy=2;yy<h-1;yy+=3)for(let xx=2;xx<w-1;xx+=4)p(night,x+xx+(yy%2),y+yy);
  }else if(kind===3){
   p(blue,x,y,w,h);edge(night,x,y,w,h);
   for(let yy=2;yy<h-1;yy+=4)for(let xx=2;xx<w-3;xx+=6){p(paper,x+xx+(yy%3),y+yy,3);p(leaf,x+xx,y+yy+1,2);}
  }
 }
 flag(gx,gy);
 const x=Math.round(xQ/128),y=Math.round(yQ/128);
 if(!rolling&&!gap&&!phase){
  const angle=2*Math.PI*dir/16,len=8+(charging||power)*3;
  for(let r=5;r<=len;r+=3)p(r>8?paper:night,x+Math.cos(angle)*r,y+Math.sin(angle)*r);
  line(amber,x+Math.cos(angle)*4,y+Math.sin(angle)*4,x+Math.cos(angle)*7,y+Math.sin(angle)*7);
 }
 p(night,x-2,y-1,5,3);p(night,x-1,y-2,3,5);p(paper,x-1,y-1,3,3);
 t((hole+1)+(limit?'/2':'/'+HOLES),4,2);
 t('P'+par+'  '+strokes,28,2);
 if(limit)t(Math.max(0,Math.ceil((limit-ticks)/30))+'s',63,2);
 else t(String(score),67,2);
 for(let i=0;i<5;i++){edge(leaf,91+i*6,2,5,5);if(i<(charging||power))p(charging?amber:paper,92+i*6,3,3,3);}
 if(gap||pause||phase){
  p(night,22,24,84,18);edge(gap||phase===1?amber:leaf,22,24,84,18);
  label(pause?9:gap?5:phase===1?6:phase===2?8:7,33,30,gap||phase===1?amber:paper);
 }
 if(limit){p(slate,4,62,120);p(amber,4,62,Math.max(0,Math.floor(120*(limit-ticks)/limit)));}
}
