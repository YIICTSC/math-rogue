import {rainBedHint,type RainFrame,type RainPalette} from './rainCore';
export type RainScene='cover'|'select'|'bed'|'end';
const words={"title":["あまつぶ びん","RAIN GARDEN"],"select":["はちをえらぶ","CHOOSE A BED"],"start":["はじめる","START"],"water":["みず","WATER"],"time":["じかん","TIME"],"left":["ひだり","L"],"right":["みぎ","R"],"wait":["まつ","WAIT"],"done":["みずやりずみ","BED WATERED"],"dry":["みずをとる","GET WATER"],"ready":["とどける","WATER BED"],"full":["いっぱい","TANK FULL"],"clear":["そだった","BEDS IN BLOOM"],"over":["おしまい","TIME TO REST"],"pause":["やすみ","PAUSED"],"next":["つぎへ","NEXT"],"retry":["もういちど","RETRY"],"finish":["はなさかり","FULL BLOOM"]} as const;
const font:Readonly<Record<string,readonly number[]>>={"あ":[4,31,4,31,21],"ま":[4,31,4,31,21],"つ":[0,30,1,2,12],"ぶ":[13,2,21,4,17]," ":[0,0,0,0,0],"び":[19,18,22,26,10],"ん":[16,16,28,21,18],"は":[19,23,19,23,11],"ち":[8,31,8,14,2],"を":[8,31,10,20,7],"え":[14,0,30,8,27],"ら":[14,0,30,1,14],"じ":[19,17,16,17,14],"め":[2,23,26,18,13],"る":[14,4,14,21,14],"み":[14,2,31,21,18],"ず":[4,31,4,12,4],"か":[9,29,10,18,4],"ひ":[17,27,9,17,14],"だ":[21,30,11,8,19],"り":[18,18,2,4,24],"ぎ":[10,31,4,30,15],"と":[12,8,6,8,7],"ど":[10,9,6,8,7],"け":[18,31,18,18,20],"い":[17,17,17,20,8],"っ":[0,0,14,1,6],"ぱ":[21,21,19,17,17],"そ":[30,4,31,4,7],"た":[8,30,11,8,19],"お":[9,28,10,29,10],"し":[16,16,16,17,14],"や":[10,31,9,8,4],"す":[4,31,12,4,12],"へ":[0,4,10,17,0],"う":[14,0,14,17,14],"も":[4,31,4,31,14],"な":[10,31,10,10,13],"さ":[4,31,4,18,12]};
const mono=['#172b26','#294437','#4f6b54','#e7f4dc','#b2d7ad','#f6f9dd','#8eb08a'] as const;
type Ink=readonly [string,string,string,string,string,string,string];
const colors:readonly Ink[]=[
 ['#142f35','#22574a','#64846a','#f8f1c8','#84dfed','#ffd28a','#bde796'],
 ['#172837','#354c69','#527b88','#fff6d3','#a0dff2','#ffd48d','#a3dcb7'],
 ['#223337','#436b4d','#668b70','#fcf0cd','#98f0e5','#fdcf9a','#d4e6a5'],
 ['#253048','#4a5067','#6c8793','#fff7dd','#b8dfec','#ffcf90','#b5deb8'],
 ['#242e40','#4a5058','#70806b','#fcf6d4','#a5e2d9','#ffd282','#c3e6a6'],
 ['#242940','#474764','#6d7f92','#fff3db','#9fe1eb','#ffd2a0','#b6e1b5'],
 ['#28243d','#4a4962','#778496','#fbf0d9','#a1e3ed','#ffd794','#d1d8b1'],
 ['#162b29','#34544c','#5c796d','#f7f5d2','#9ee4e8','#ffd28a','#c5e7a6'],
];
export const allRainKana=()=>Object.values(words).every(w=>[...w[0]].every(c=>Object.hasOwn(font,c)));
const laneXs=[13,34,54,74,94,114];
const width=128;
export function paintRain(g:CanvasRenderingContext2D,scene:RainScene,frame:RainFrame|undefined,stage:number,unlocked:number,pause:boolean,palette:RainPalette,ja:boolean,trial=false){
 const [bg,glass,line,paper,water,light,leaves]=palette==='original'?mono:colors[stage%colors.length];
 const block=(c:string,x:number,y:number,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h);};
 const row=(c:string,x:number,y:number,w:number)=>block(c,x,y,w,1);
 const border=(c:string,x:number,y:number,w:number,h:number)=>{row(c,x,y,w);row(c,x,y+h-1,w);block(c,x,y,1,h);block(c,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,c:string=paper,size=7)=>{g.fillStyle=c;g.textBaseline='top';g.font='bold '+size+'px monospace';g.fillText(s,x,y);};
 const kana=(s:string,x:number,y:number,c:string)=>[...s].forEach((ch,col)=>font[ch]?.forEach((n,j)=>{for(let i=0;i<5;++i)if(n&(16>>i))block(c,x+col*6+i,y+j);}));
 const word=(k:keyof typeof words,x:number,y:number,c:string=paper)=>ja?kana(words[k][0],x,y,c):txt(words[k][1],x,y,c);
 const badge=(val:number,x:number,y:number,c:string=paper)=>txt(String(val).padStart(2,'0'),x,y,c);
 const drop=(x:number,y:number,c=water,s=1)=>{block(c,x-s,y,s*2+1,s*3);block(c,x,y-s,s,1);block(c,x-s*2,y+s,s*4+1,s);};
 const plant=(x:number,y:number,mature:boolean)=>{block(leaves,x,y-6,1,8);block(leaves,x-4,y-5,mature?8:5,2);block(leaves,x+1,y-7,3,2);
  if(mature){block(light,x-1,y-10,3,3);row(light,x-2,y-9,5);}row(line,x-5,y+1,11);};
 const glassRoof=(x:number,y:number,w:number,h:number)=>{
  for(let i=0;i<w/2;i++){block(line,x+i,y-(i>>1));block(line,x+w-i,y-(i>>1));}
  row(line,x,y,w+1);block(line,x,y,1,h);block(line,x+w,y,1,h);row(line,x,y+h-1,w+1);
  for(let i=5;i<w;i+=13){block(glass,x+i,y+3,1,h-5);row(glass,x+2,y+h-6,w-3);}
 };
 block(bg,0,0,width,64);
 if(scene==='cover'||scene==='end'){
  for(let i=0;i<22;i++){const x=(i*37+8)%128,y=(i*19+1)%61;block(i%3?glass:line,x,y,1,2);}
  glassRoof(82,34,40,24);block(glass,83,53,39,4);plant(90,52,true);plant(103,52,scene==='end');plant(115,52,true);
  drop(100,26,water,2);drop(111,32,water);block(light,89,31);block(light,117,27);
  block(glass,5,19,71,32);border(line,5,19,71,32);word(scene==='end'?'finish':'title',9,24,light);
  if(scene==='cover')txt('RELAY',9,34,water,8);
  txt('A',9,42,water);word('start',17,42);
  return;
 }
 if(scene==='select'){
  word('select',8,8,light);txt('A',114,8);
  for(let i=0;i<8;i++){
   const x=7+i%4*30,y=21+Math.floor(i/4)*18;
   block(glass,x,y,25,15);border(i===stage?light:line,x,y,25,15);
   if(i>=unlocked){border(line,x+4,y+7,7,5);border(line,x+5,y+3,5,5);}
   else plant(x+7,y+11,i<unlocked-1);
   badge(i+1,x+12,y+5,i===stage?light:paper);
  }
  return;
 }
 if(!frame)return;
 const {f,drops}=frame;
 const p=f.lane,x=laneXs[p];const lane=(i:number)=>laneXs[i];
 for(let i=0;i<14;i++)row(glass,9+i*8,19-Math.max(0,7-Math.abs(6-i)),7);
 for(let i=1;i<=4;i++){
  const a=lane(i);
  block(glass,a,17,1,29);row(line,a-4,18,9);border(line,a-2,19,5,3);
  for(let y=24;y<44;y+=4)block(glass,a,y);
  row(glass,a-4,46,9);
 }
 row(line,4,54,120);
 block(glass,4,55,120,8);
 for(let i=0;i<12;i++)block(line,5+i*10,57,4,1);
 word('water',3,4);
 for(let i=0;i<f.cap;i++){
  const px=18+i*5;
  border(i<f.water?water:line,px,4,4,5);
  if(i<f.water)block(water,px+1,5,2,3);
 }
 badge(f.stage+1,62,4,light);
 word('time',88,4);
 if(f.limit)badge(Math.ceil((f.limit-f.tick)/30),114,4);
 row(line,89,12,33);
 if(f.limit)row(leaves,89,12,Math.max(0,Math.floor(33*(f.limit-f.tick)/f.limit)));
 for(let s=0;s<2;s++){
  const bx=lane(s*5),gate=s===0?f['gate-west']:f['gate-east'];
  const wet=s===0?f.west:f.east,need=s===0?f['need-west']:f['need-east'],ready=gate>0&&wet<need;
  border(ready?light:line,bx-10,32,20,21);plant(bx,49,wet>=need);
  if(ready){row(light,bx-4,27,9);row(light,bx-3,28,7);row(light,bx-1,29,3);}
  else{row(line,bx-4,26,9);row(line,bx-4,29,9);block(line,bx,27,1,2);}
  txt(wet+'/'+need,bx-6,56,wet===need?light:paper);
  if(s===0&&p!==0)word('left',4,13,line);
  if(s===1&&p!==5)word('right',107,13,line);
 }
 for(const [i,age] of drops){
  const a=lane(i),y=20+Math.floor(25*Math.min(1,age/f.fall));
  drop(a,y,water);
  if(age>=f.fall)border(paper,a-4,y-3,9,9);
 }
 // A small original hooded greenhouse courier; the can is always visible.
 block(paper,x-2,46,5,2);row(paper,x-3,48,7);block(glass,x-1,48,1,2);
 block(paper,x-2,50,5,3);block(paper,x-2,53,1);block(paper,x+2,53,1);
 border(f.water?water:paper,x+4,48,5,5);block(f.water?water:paper,x+8,47,2);
 if(!f.phase&&!pause){
  if(p===0||p===5){
   const hint=rainBedHint(f);
   if(hint==='ready'){txt('A',34,56,light);word('ready',43,56,light);}
   else if(hint!=='interior')word(hint,34,56,paper);
  }
  else if(f.water===f.cap)word('full',49,56,light);
  else txt(String(f.score).padStart(3,'0'),53,56,water);
 }
 if(pause||f.phase){
  block(bg,19,23,90,26);border(light,19,23,90,26);
  word(pause?'pause':f.phase===1?'clear':'over',28,28,light);
  if(!pause){if(!trial){txt('A',28,39,water);word(f.phase===1?'next':'retry',38,39);}txt(String(f.score),87,39,water);}
 }
}
