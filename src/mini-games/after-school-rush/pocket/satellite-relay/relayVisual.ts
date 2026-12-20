import {RELAY_ROUTES,type RelayFrame,type RelayInk} from './relayCore';
export type RelayScene='cover'|'select'|'gallery'|'end';
const words=[
 ['ほしを つなぐ','STAR RELAY'],['せいびびん','WORKSHOP'],['はじめる','START'],
 ['えらぶ','ROUTES'],['つないだ','LINKS'],['クリア','LINKED'],['おしまい','RETRY'],
 ['おやすみ','PAUSED'],['ぜんぶ クリア','ALL LINKED'],['あわせる','ALIGN'],
 ['おす','LINK'],['かえる','CYCLE']
] as const;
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
  じ:'10011/10000/10000/10001/01110',を:'00100/11110/00100/11010/01110',び:'10011/01000/10100/10101/01010',
 め:'01010/11110/10101/11001/01010',あ:'00100/11111/01100/10111/01110',
 わ:'00100/10100/01110/01001/01010',
};
export const allRelayKana=()=>words.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
const inks=[
 ['#142226','#243539','#44595b','#758787','#aebfb9','#e0e4cc','#faffdf','#f4d68a'],
 ['#0f2034','#193552','#314c65','#627989','#86b4c6','#d2ebd7','#f9ffe4','#ffce8b'],
 ['#24182c','#38263d','#524057','#80647d','#ac97b0','#efc2c4','#fff4df','#f6cb74'],
 ['#142726','#1e3b34','#34574d','#527d70','#9db899','#d9eccc','#f9ffe7','#faad81'],
 ['#221e2e','#3b354d','#5d5877','#817792','#beb1b7','#e4d6be','#fff6e9','#a8e4cd']
] as const;
const forms=[[-8,0,8,0],[0,-8,0,8],[-6,6,6,-6]];
export function drawRelay(c:CanvasRenderingContext2D,scene:RelayScene,f:RelayFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:RelayInk,jp:boolean,clock:number){
 const [floor,voidInk,dark,mid,stone,lit,white,star]=inks[ink==='original'?0:1+stage%4];
 const box=(color:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const outline=(color:string,x:number,y:number,w:number,h:number)=>{
  box(color,x,y,w,1);box(color,x,y+h-1,w,1);box(color,x,y,1,h);box(color,x+w-1,y,1,h);
 };
 const txt=(t:string,x:number,y:number,color:string=white,pix=6)=>{
  c.textBaseline='top';c.font='bold '+pix+'px monospace';c.fillStyle=color;c.fillText(t,x,y);
 };
 const phrase=(i:number,x:number,y:number,color:string=white)=>{
  if(!jp){txt(words[i][1],x,y,color);return;}
  for(const ch of words[i][0]){
   glyph[ch]?.split('/').forEach((row,j)=>[...row].forEach((b,k)=>{if(b==='1')box(color,x+k,y+j);}));
   x+=ch===' '?3:6;
  }
 };
 const dot=(color:string,x:number,y:number,r:number)=>{
  for(let j=-r;j<=r;j++){const radius=Math.floor(Math.sqrt(r*r-j*j));box(color,x-radius,y+j,2*radius+1);}
 };
 const line=(color:string,x:number,y:number,xx:number,yy:number,d=0)=>{
  const count=Math.max(Math.abs(x-xx),Math.abs(y-yy));
  for(let i=0;i<=count;i++)if(!d||i%d===0){const p=i/(count||1);box(color,x+(xx-x)*p,y+(yy-y)*p);}
 };
 const relay=(x:number,y:number,forming:number,live:boolean)=>{
  const [a,b,d,e]=forms[forming];
  line(live?mid:dark,x+a,y+b,x+d,y+e,2);
  const col=live?lit:mid;
  outline(col,x+a-3,y+b-3,7,7);
  for(let j=-3;j<=3;j++){const i=3-Math.abs(j);box(col,x+d-i,y+e+j);box(col,x+d+i,y+e+j);}
  box(col,x-1,y,3);box(col,x,y-1,1,3);
 };
 const satellite=(x:number,y:number,which:number,color:string=white)=>{
  if(which){box(color,x-1,y,3);box(color,x,y-1,1,3);}else{box(color,x-1,y-1,3,3);box(floor,x,y);}
 };
 const glider=(x:number,y:number,sx:number,sy:number,tx:number,ty:number,light:boolean)=>{
  line(mid,x,y,x+sx,y+sy);line(mid,x,y,x+tx,y+ty);
  satellite(x+sx,y+sy,0,light?star:lit);satellite(x+tx,y+ty,1,light?star:lit);
  box(mid,x-4,y-1,9,3);box(white,x-2,y-2,5,5);box(voidInk,x-1,y-1,3,2);
  box(white,x,y-3);box(stone,x-3,y+2);box(stone,x+3,y+2);box(mid,x,y+3);
 };
 const a=f?.a;
 box(floor,0,0,128,64);box(voidInk,0,12,128,42);
 for(let i=0;i<60;i++){
  const x=(i*29+stage*17+(i%10?0:Math.floor(clock/9)))%128,y=12+(i*19+stage*4)%41;
  box(i%11===0?lit:i%5?dark:mid,x,y);if(i%11===0)box(stone,x-1,y,3);
 }
 for(let x=8;x<128;x+=12)for(let y=15;y<54;y+=8)box(dark,x,y);
 if(scene==='cover'||scene==='end'){
  dot(dark,105,26,19);dot(mid,109,25,13);dot(voidInk,112,23,11);
  for(let i=0;i<21;i++)box(stone,89+i,42+Math.round(Math.sin(i/4)*4));
  glider(100,31,-9,-6,9,6,true);
  outline(mid,6,13,74,35);outline(dark,8,15,70,31);box(floor,9,16,68,29);
  phrase(scene==='end'?8:0,13,20);phrase(1,13,30,star);
  txt('A',13,39,lit);phrase(2,21,39,lit);return;
 }
 if(scene==='select'){
  box(floor,6,14,116,34);outline(stone,6,14,116,34);phrase(3,12,20);txt((stage+1)+' / '+RELAY_ROUTES,80,18,star,8);
  for(let i=0;i<RELAY_ROUTES;i++){
   const x=13+13*i;outline(stage===i?star:mid,x,32,10,9);txt(i<unlocked?String(i+1):'-',x+3,33,i<unlocked?lit:stone);
   if(i===stage)box(white,x+2,43,6);
  }
  return;
 }
 if(!a||!f)return;
 const [phase,tick,x,y,sx,sy,tx,ty,form,stable,done,goal,score,,,,,,,,level,limit]=a;
 box(mid,0,10,128);box(mid,0,54,128);
 phrase(4,4,2);txt(done+'/'+goal,32,2,star);
 txt(String(level).padStart(2,'0'),64,2,lit);txt(limit?String(Math.max(0,Math.ceil((limit-tick)/30)))+'S':String(score).padStart(4,'0'),103,2,lit);
 const ny=11;
 for(const [ox,oy,r] of f.debris){
  dot(dark,ox,oy+ny,r+1);dot(mid,ox,oy+ny,r-1);box(stone,ox-1,oy+ny-1,2);
  box(dark,ox+1,oy+ny+1,2);
 }
 for(let i=0;i<f.nodes.length;i++){
  const [gx,gy,shape]=f.nodes[i],prev=f.nodes[i-1];
  if(prev)line(i<done?lit:dark,prev[0],prev[1]+ny,gx,gy+ny,3);
  if(i===done)relay(gx,gy+ny,shape,true);
  else{dot(i<done?star:mid,gx,gy+ny,i<done?2:1);}
 }
 glider(x,y+ny,sx,sy,tx,ty,stable>=7);
 if(stable>0){outline(mid,x-5,y+ny+5,11,3);box(star,x-4,y+ny+6,Math.max(1,Math.round(9*stable/7)));}
 txt('B'+(form+1),4,56,star);phrase(11,16,56,lit);
 txt('A',70,56,star);phrase(stable>=7?10:9,78,56,lit);
 if(phase||paused){
  box(floor,31,20,66,24);outline(star,31,20,66,24);
  phrase(paused?7:phase===1?5:6,41,23);txt(String(score).padStart(4,'0'),44,33,star,8);
 }
}
