import {POST_ROUTES,type PostFrame,type PostInk} from './pressCore';
export type PostScene='cover'|'select'|'gallery'|'end';
const words=[
 ['かつじの こみち','LETTERPRESS'],['かみの たび','PAPER PATH'],['はじめる','START'],
 ['えらぶ','ROUTES'],['とどけた','PRINTS'],['クリア','PRINTED'],['おしまい','RETRY'],['おやすみ','PAUSED'],
 ['ぜんぶ クリア','ALL PRINTED'],['もつ','PICK UP'],['わたす','PRINT'],['まつ','WAIT'],
 ['とぶ','VAULT'],['おもい','HEAVY']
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
  も:'01000/11110/01000/11110/01110',
  ど:'01011/01000/01110/10000/01111',
};
export const allPressKana=()=>words.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
const palette=[
 ['#252125','#352b2c','#523f39','#775747','#a7886c','#d9c6a2','#fff2d5','#ffd88e'],
 ['#262a2b','#3b3530','#644d3a','#89714d','#c2a675','#edc996','#fff0c9','#ffa979'],
 ['#261e2b','#3a263b','#644655','#8d645c','#c2948b','#efd1ae','#fff5db','#a9dcd5'],
 ['#142a29','#24413a','#3d5d50','#688e72','#99aa79','#e2d6a1','#fff5cc','#ffbc85'],
 ['#262331','#3b374d','#565678','#7b7ca1','#a4acce','#d5d9db','#fffae7','#fbcc99']
] as const;
export function drawPost(c:CanvasRenderingContext2D,scene:PostScene,view:PostFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:PostInk,jp:boolean,clock:number){
 const [floor,dim,deep,middle,board,cream,bright,warm]=palette[ink==='original'?0:1+stage%4];
 const px=(color:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const rect=(color:string,x:number,y:number,w:number,h:number)=>{
  px(color,x,y,w);px(color,x,y+h-1,w);px(color,x,y,1,h);px(color,x+w-1,y,1,h);
 };
 const txt=(label:string,x:number,y:number,color:string=bright,n=6)=>{
  c.fillStyle=color;c.font='bold '+n+'px monospace';c.textBaseline='top';c.fillText(label,x,y);
 };
 const word=(i:number,x:number,y:number,color:string=bright)=>{
  if(!jp){txt(words[i][1],x,y,color);return;}
  for(const ch of words[i][0]){
   glyph[ch]?.split('/').forEach((p,j)=>[...p].forEach((v,k)=>{if(v==='1')px(color,x+k,y+j);}));
   x+=ch===' '?3:6;
  }
 };
 function circle(color:string,x:number,y:number,r:number){
  for(let i=-r;i<=r;i++){const w=Math.floor(Math.sqrt(r*r-i*i));px(color,x-w,y+i,w*2+1);}
 }
 function roller(x:number,y:number,r:number,t:number){
  circle(deep,x,y,r+1);circle(board,x,y,r);circle(dim,x,y,r-2);
  px(warm,x-1,y-1,3,3);
  for(let i=0;i<6;i++){const rad=(i*1.0472+t/35);px(cream,x+Math.round(Math.cos(rad)*(r-1)),y+Math.round(Math.sin(rad)*(r-1)));}
 }
 const xy=(col:number,lane:number)=>[8+16*col,lane?48:29];
 const person=(x:number,y:number,armed:boolean,look:number,t:number)=>{
  px(dim,x-4,y,9);
  px(bright,x-2,y-7,5,4);px(warm,x-3,y-7,5);
  px(floor,x+look,y-5);px(board,x-2,y-3,5,2);
  px(cream,x-2-(t%4===0?1:0),y-1,2);px(cream,x+1+(t%4===0?1:0),y-1,2);
  if(armed){px(dim,x+(look>0?3:-7),y-6,5,4);rect(warm,x+(look>0?3:-7),y-6,5,4);}
 };
 const a=view?.a,t=a?.[1]??clock;
 px(floor,0,0,128,64);px(dim,0,11,128,45);px(deep,0,43,128,10);
 for(let i=0;i<10;i++){
  const x=i*14+(stage%2?2:0);
  px(deep,x,17+(i*3)%8,8,35-i%3);px(middle,x-1,18+(i*3)%8,10);
  for(let j=0;j<3;j++)px(i%3===0?board:middle,x+j*2,30+j*2,1,2);
 }
 for(let i=0;i<22;i++){
  const x=(i*77+Math.floor(t/8))%126,y=14+(i*41)%40;
  px(i%7===0?cream:board,x,y,1,1);
 }
 if(scene==='cover'||scene==='end'){
  roller(105,28,13,t);roller(113,42,7,-t);
  person(100,45,true,1,t);px(cream,95,52,26,1);
  px(floor,6,14,78,35);rect(middle,6,14,78,35);rect(board,8,16,74,31);
  word(scene==='end'?8:0,14,20);word(1,14,30,warm);
  txt('A',14,40,cream);word(2,23,40,cream);return;
 }
 if(scene==='select'){
  px(floor,8,15,112,33);rect(board,8,15,112,33);word(3,14,20);txt((stage+1)+' / '+POST_ROUTES,85,20,warm);
  for(let i=0;i<8;i++){const x=14+13*i;rect(i===stage?warm:middle,x,32,10,9);txt(i<unlocked?String(i+1):'-',x+3,33,i<unlocked?cream:board);}
  return;
 }
 if(!a||!view)return;
 const state=a[0], lane=a[2],col=a[3],cross=a[29],loaded=!!a[10],press=!!a[28],limit=a[27];
 px(board,0,10,128);px(board,0,54,128);
 word(4,3,2);txt(a[9]+'/'+a[11],34,2,warm);txt(String(a[16]).padStart(2,'0'),65,2,cream);
 for(let i=0;i<a[31];i++)rect(i<a[16]?cream:middle,74+i*4,3,3,4);
 txt(limit?String(Math.max(0,Math.ceil((limit-t)/30)))+'S':String(a[12]).padStart(4,'0'),103,2,cream);
 for(let y=0;y<2;y++)for(let x=0;x<8;x++){
  const [cx,cy]=xy(x,y),st=view.walks[y][x];
  if(st===3){px(middle,cx-7,cy+1,15,4);px(board,cx-7,cy,15,1);}
  else if(st>0){px(st===1?board:cream,cx-6,cy,13);px(deep,cx-6,cy+1,13,2);
   for(let i=-5;i<=5;i+=3)px(st===1?dim:board,cx+i,cy+2,1);}
  else{px(deep,cx-6,cy+1,13,1);for(let i=-5;i<6;i+=4)px(middle,cx+i,cy);}
  if(x>0&&x<7&&!(cross&(1<<x))&&view.targets[y][x]>0)px(warm,cx,cy+4,1,1);
  if(!y&&cross&(1<<x)){px(board,cx-5,cy+3,1,17);
   for(let i=4;i<18;i+=3)px(board,cx-5,cy+i,3);}
 }
 const [permitX,permitY]=xy(7,1);
 rect(press?warm:middle,permitX-5,permitY-12,11,10);
 if(press){px(warm,permitX-2,permitY-8,5);px(bright,permitX,permitY-7,1,4);}
 else{px(middle,permitX-3,permitY-9,7);px(middle,permitX-3,permitY-6,7);}
 const [x,y]=xy(col,lane);
 const [xx,yy]=xy(a[5],a[4]);const p=a[6]?1-a[6]/Math.max(1,a[7]):0;
 const jumping=a[6]?Math.sin(p*Math.PI)*(a[8]?9:3):0;
 const sendX=x+(xx-x)*p,sendY=y+(yy-y)*p-jumping;
 if(!a[21]||t%4<2)person(sendX,sendY,loaded,a[17],t);
 txt('A',4,56,warm);word(loaded?(press?10:11):9,13,56,cream);
 txt('B',66,56,warm);word(loaded?13:12,75,56,cream);
 if(state||paused){
  px(floor,31,18,66,26);rect(warm,31,18,66,26);
  word(paused?7:state===1?6:5,42,22);txt(String(a[12]).padStart(4,'0'),45,33,warm,8);
 }
}
