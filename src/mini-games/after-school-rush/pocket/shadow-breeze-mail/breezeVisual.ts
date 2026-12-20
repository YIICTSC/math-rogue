import {BREEZE_LEVELS,type BreezeFrame,type BreezeInk} from './breezeCore';
export type BreezeScene='cover'|'select'|'gallery'|'end';
const words=[['シャドウランナー','SHADOW RUNNER'],['かぜの はいたつ','BREEZE MAIL'],['はいる','START'],['えらぶ','COURSES'],['よけた','DODGES'],['クリア','DELIVERED'],['おしまい','RETRY'],['おやすみ','PAUSED'],['ぜんぶ クリア','ALL DELIVERED'],['ジャンプ','JUMP'],['しゃがむ','DUCK'],['かいふく','REFILL']] as const;
const glyph:Record<string,string>={
 カ:'01000/11111/01001/01001/10011',タ:'00100/01111/10001/01110/00100',
 コ:'11111/00001/00001/00001/11111',ン:'10000/01001/00001/00010/11100',ベ:'00011/01000/10100/00010/00001',
 ほ:'10010/10111/10101/10111/01011',ね:'01000/11110/01001/11101/01010',の:'01110/10101/10101/11001/00010',
 し:'10000/10000/10000/10001/01110',ょ:'00000/00111/00100/01100/01011',こ:'01111/00000/00000/10000/01111',
 は:'10010/10111/10010/10111/11011',い:'10001/10001/10001/10100/01000',る:'01110/00010/11110/10101/01110',
 え:'01110/00000/11110/00100/11011',ら:'01110/10000/11110/00001/01110',ぶ:'01101/00010/10101/00100/10001',
 か:'01001/11101/01010/10010/10100',せ:'01010/11111/01010/01000/00111',き:'01111/00100/11111/00100/01011',
 ク:'00100/01111/10001/00010/01100',リ:'10010/10010/00010/00100/01000',ア:'11111/00001/00110/00100/01000',
 お:'01001/11100/01110/01001/10110',ま:'01110/00100/11111/00100/11011',
 や:'01010/11111/01001/01000/00100',す:'00100/11111/00100/01100/00100',み:'01110/00010/11111/10101/10010',
 ぜ:'10011/10100/11110/10100/01110',ん:'01000/01000/11100/10101/10010',
 ち:'00100/11111/01000/01111/00110',ず:'00101/11100/01100/00100/01000',
 で:'00011/11100/00100/01000/00110',ぐ:'00011/00100/01000/00100/00010',
 つ:'01110/10001/00001/00010/01100',け:'10010/10111/10010/10010/00100',た:'01000/11110/01000/10011/10000',
 だ:'01011/11100/01000/10011/10000',よ:'00100/00111/00100/11100/11011',
 に:'10000/10111/10000/10000/10111',な:'01010/11101/01001/10110/00101',

 シ:'10001/01001/00001/00010/11100',ャ:'00000/01000/11111/01001/00100',
 ド:'10011/10000/11100/10011/10000',ウ:'00100/11111/10001/00010/01100',
 ラ:'01111/00000/11111/00010/01100',ナ:'00100/11111/00100/00100/01000',
 ー:'00000/00000/11111/00000/00000',
 く:'00010/00100/01000/00100/00010',
 ゃ:'00000/01000/11111/01001/00100',ふ:'00110/00000/00100/10101/11010',
 ジ:'10011/00001/01001/00010/11100',プ:'00111/11101/00010/00100/11000',
 が:'01011/11100/01010/10010/10100',む:'01000/11110/01010/11001/01011',
 と:'01000/01000/00111/01000/00111',
};

export const allBreezeKana=()=>words.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
const inks=[
 ['#151923','#29313d','#3c4a58','#647587','#9bafb9','#d9e1dc','#faf1d0','#c1a479'],
 ['#101d2f','#233654','#395479','#576b90','#9fa9bd','#ffdcad','#fff4c9','#ffa970'],
 ['#292137','#4b3558','#684777','#9b658b','#ce949f','#ffd8ad','#fff5e4','#ffee7d'],
 ['#112e34','#244950','#3d6770','#609688','#a8b99a','#e0e6bb','#f6f6cf','#ffd380'],
 ['#29283c','#434461','#637397','#879bc0','#bdccd7','#e6edef','#fcf7e4','#e1a894'],
] as const;
export function drawBreeze(c:CanvasRenderingContext2D,scene:BreezeScene,f:BreezeFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:BreezeInk,jp:boolean,clock:number){
 const [black,dark,shade,mid,gold,pale,white,fire]=inks[ink==='original'?0:1+stage%4];
 const rect=(co:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=co;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(co:string,x:number,y:number,w:number,h:number)=>{rect(co,x,y,w);rect(co,x,y+h-1,w);rect(co,x,y,1,h);rect(co,x+w-1,y,1,h);};
 const ascii=(s:string,x:number,y:number,col:string=white,sz=6)=>{c.font='bold '+sz+'px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 const word=(i:number,x:number,y:number,col:string=white)=>{
  if(!jp){ascii(words[i][1],x,y,col);return;}
  for(const ch of words[i][0]){
   glyph[ch]?.split('/').forEach((row,j)=>[...row].forEach((n,k)=>{if(n==='1')rect(col,x+k,y+j);}));
   x+=ch===' '?3:6;
  }
 };
 function globe(cx:number,cy:number,r:number,col:string){
  for(let py=-r;py<=r;py++){
   const w=Math.round(Math.sqrt(r*r-py*py));rect(col,cx-w,cy+py,2*w+1);
  }
 }
 const a=f?.a,t=a?.[1]??clock*3;
 rect(black,0,0,128,64);
 rect(dark,0,20,128,30);rect(shade,0,34,128,16);
 const sunY=20+(stage%2)*5;
 globe(94,sunY,8,pale);for(let n=0;n<3;n++)rect(n%2?gold:mid,87+n,sunY+3+n*2,14-n*2);
 for(let i=0;i<18;i++){
  const x=((10+29*i-Math.floor(t/10)+4096)%137)-3;
  rect(i%3?gold:pale,x,12+i*11%30,3+(i%4),1);if(i%7===0)rect(pale,x+4,11+i*11%30);
 }
 for(let x=0;x<128;x++){
  const hi=42+Math.floor(Math.sin((x+t/7+stage*11)/17)*5)+Math.floor(Math.cos((x+t/7+30)/10)*4);
  rect(mid,x,hi,1,51-hi);
 }
 for(let i=0;i<12;i++){
  const x=((i*13-Math.floor(t/3)+4096)%147)-11;
  const y=47-(i*17+stage*7)%10;
  rect(shade,x,y,11,51-y);rect(mid,x,y,10);rect(gold,x+2,y-1,2);rect(dark,x+3,y+2,2,2);
 }
 rect(black,0,53,128,11);rect(gold,0,52,128);rect(mid,0,54,128);
 for(let x=Math.floor(-t*1.4)%16;x<128;x+=16){rect(shade,x,57,11);rect(mid,x+5,61,5);rect(gold,x+1,56,2);}
 if(scene==='cover'||scene==='end'){
  rect(black,7,13,83,37);edge(gold,7,13,83,37);edge(mid,9,15,79,33);
  word(scene==='end'?8:0,13,18,white);word(1,13,28,fire);
  ascii('A',13,39,pale);word(2,23,39,pale);
  const x=103,y=27;rect(white,x-8,y,17,8);edge(fire,x-8,y,17,8);rect(fire,x-4,y+2,9);rect(fire,x,y+4,2,2);
  for(let i=0;i<6;i++)rect(i%2?gold:fire,92-(clock+i*3)%16,26+i*2%9,2);return;
 }
 if(scene==='select'){
  rect(black,5,7,118,51);edge(gold,5,7,118,51);word(3,12,13,fire);
  for(let i=0;i<BREEZE_LEVELS;i++){const x=13+i*13;rect(i===stage?fire:dark,x,30,10,13);edge(i===stage?white:mid,x,30,10,13);
   ascii(''+(i+1),x+3,33,i===stage?black:i<unlocked?white:gold);
  }
  ascii('<   A    B   >',34,48,pale);return;
 }
 if(!f||!a)return;
 rect(black,0,0,128,9);rect(shade,0,8,128);word(4,4,1,pale);ascii(a[5]+'/'+a[14],27,1,white);
 edge(mid,50,1,36,6);const hp=Math.round(34*a[4]/128);if(hp>0)rect(a[4]>32?gold:fire,51,2,hp,4);
 for(let i=1;i<4;i++)rect(black,51+Math.floor(i*34/4),2,1,4);
 ascii(''+Math.max(0,Math.ceil((a[18]-t)/30)),107,1,fire);
 const meter=Math.max(0,Math.floor(124*t/a[18]));rect(mid,2,62,124);if(meter>0)rect(pale,2,62,meter);
 for(const [x,kind,judged]of f.marks){
  if(judged||x<-5||x>134)continue;
  if(kind===1){
   rect(black,x-5,48,11,4);rect(fire,x-5,44,11,5);
   rect(pale,x-1,43,2,7);rect(shade,x-4,47,9);rect(fire,x+2,47,2);rect(white,x+1,44,2,2);
  }else if(kind===2){
   rect(mid,x-6,18,1,18);rect(mid,x+5,20,1,12);rect(gold,x-6,30,12);
   rect(fire,x-4,30,8,7);rect(white,x-3,36,6,2);rect(pale,x-2,38,4,2);rect(fire,x-1,40,2,3);
  }else{
   globe(x,45,4,pale);rect(fire,x-2,42,4,6);rect(black,x,43,1,4);rect(white,x-2,45,5);
   if(clock%4<2){rect(white,x-5,44);rect(white,x+5,47);}
  }
 }
 const py=51-a[2],duck=a[3]===2,standing=a[3]===0,runFoot=Math.floor(t/3)%4;
 rect(black,18,52,14);
 if(a[2]>0)rect(mid,20,51,10);
 if(duck){
  rect(black,20,45,10,7);rect(fire,21,46,8,5);rect(pale,25,45,3,2);rect(white,22,47,3);rect(black,20,51,3);
 }else{
  rect(black,20,py-13,10,13);rect(fire,21,py-9,8,6);rect(pale,24,py-12,5,4);
  rect(white,26,py-10,3,2);rect(pale,21,py-7,4,4);rect(white,21,py-6,3);
  rect(gold,21+(standing?runFoot:1),py-3,3,2);rect(pale,24+(standing?3-runFoot:1),py-2,3,2);
 }
 if(a[12]>0&&a[11]===3||a[12]>0&&a[11]===5){
  for(let i=0;i<9;i++)rect(i%2?fire:white,25-8+(i*5+a[12])%17,31+(i*9)%20);
  if(a[11]===5){rect(black,38,20,29,8);word(11,40,22,fire);}
 }
 const mark=f.marks.find(([x,k,done])=>!done&&k!==3&&x>=32&&x<=98);
 if(mark&&a[0]===0&&!paused){
  const [x,k]=mark;if(x<78){rect(black,36,13,43,8);edge(mid,36,13,43,8);ascii(k===1?'B':'A',38,15,fire);word(k===1?9:10,46,15,pale);}
 }
 if(paused||a[0]){
  rect(black,24,22,80,24);edge(fire,24,22,80,24);word(paused?7:a[0]===1?5:6,31,29,white);
  if(!paused&&a[0]===1)ascii(''+a[13],68,37,fire);
 }
}
