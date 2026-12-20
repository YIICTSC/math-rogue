import {IncherPhase,type IncherFrame,type IncherInk} from './incherCore';
export type IncherScene='cover'|'select'|'board'|'ending';
type Tone=readonly [string,string,string,string,string];
const mono:Tone=['#111916','#303e36','#829488','#f5fae9','#c3cfbc'];
const colors:readonly Tone[]=[
 ['#14271c','#294837','#84a55a','#fff2b5','#e0a86c'],
 ['#10252a','#255354','#70a9ad','#def5cf','#edb686'],
 ['#2c2427','#483a54','#92767d','#f1e4ad','#d9929b'],
 ['#20263b','#3b4e6c','#8396b5','#fff7da','#f7b06d'],
];
const glyph:Readonly<Record<string,string>>={
 'か':'01001/11101/01010/10010/10100','ぎ':'01101/00110/11111/00100/01110','を':'01000/11111/01100/00110/01111',
 'み':'01110/00010/11111/10101/10010','つ':'00000/11110/00001/00010/00100','け':'10010/10111/10010/10010/10100',
 'よ':'00100/00111/00100/11110/11101','う':'00110/00000/01110/10001/00110','に':'10000/10011/10000/10000/10011',
 'げ':'10011/10110/10010/10010/10100','ロ':'11111/10001/10001/10001/11111','ぐ':'00101/01010/10000/01000/00110',
 'ち':'00100/11111/01100/00010/01100','ゃ':'00000/10100/11110/01001/01000','あ':'00100/11111/00100/11111/10101',
 'し':'10000/10000/10000/10001/01110','い':'10001/10001/10001/10100/01000','も':'01110/00100/11110/00101/00110',
 'ど':'10011/01010/01100/10000/01110','る':'01110/00010/11110/10101/01110','く':'00010/00100/01000/00100/00010',
 'や':'01010/11111/01001/01000/00100','す':'00100/11111/00100/01100/00100','ひ':'10001/11011/01001/10001/01110',
 'と':'00001/01010/10100/10000/01111','マ':'11111/00010/00100/01000/00110','の':'01110/10101/10101/11001/00010',
 'え':'01110/00000/11110/00100/11011','ら':'01110/10000/11110/00001/01110','ぶ':'01101/00010/10101/00100/10001',
 'ば':'10001/11010/10111/10010/11010','ん':'01000/01000/11100/10101/10010','ご':'01101/00010/00000/10000/01111',
 'り':'10010/10010/01010/00010/00100','お':'00100/11110/00101/01110/10101','ま':'01110/00100/11111/00100/11011',
 'イ':'00001/00010/00100/11100/00100','ン':'10001/01001/00010/00100/11000','チ':'01110/00100/11111/00100/01000',
 'ー':'00000/00000/11111/00000/00000','ク':'00100/01111/10001/00010/01100','リ':'10001/10001/01010/00010/00100',
 'ア':'11111/00001/00110/00100/01000','れ':'01000/01010/11101/01001/01001',
 'ほ':'10010/11111/01110/11010/10011','ね':'01000/01010/11101/01011/01001','き':'01110/11111/00100/10000/01110',
 'わ':'01000/01010/11101/01001/01010','プ':'01101/00001/11110/00010/01100','ラ':'11111/00000/11111/00010/01100',
};
const words=[
 ['インチャー','INCHER'],['ひとマスの ぼうけん','ONE TILE AT A TIME'],['かいを えらぶ','SELECT FLOOR'],
 ['かぎ','KEY'],['して いく','READY'],['クリア','CLEAR'],['おしまい','GAME OVER'],['やすみ','PAUSE'],
 ['いきのこり','WORMS'],['かい','FL'],['ぼうけん クリア','EXPEDITION CLEAR'],['エンドレス','ENDLESS'],
 ['かぎを みつけよう','FIND THE KEY'],['にげよう','PATROL MOVING'],
] as const;
// Only arrays of new Pixel LCD letterforms, not game artwork or upstream font data.
const needed:Record<string,string>={'ス':'11110/00010/00100/01010/10001','ぼ':'10010/11011/10010/11010/10101',
 'ャ':'00000/01000/11111/01001/00100','て':'11111/00010/00100/00100/00011','こ':'01110/00000/00000/10000/01111',
 'エ':'11111/00100/00100/00100/11111','ド':'10011/10010/11100/10010/10000','レ':'10000/10000/10001/10010/11100'};
const letters={...glyph,...needed};
export function incherKanaComplete(){return words.every(([s])=>[...s].every(g=>g===' '||g in letters));}
const worm=['...##...', '..#.#...', '.###....','##++....','.#++++#.','..#####.'];
const patrol=['.+...+..', '..#.#...', '.#####..','.#.#.#..','+#####+.','..#.#...','.++..++.'];
export function drawIncher(c:CanvasRenderingContext2D,scene:IncherScene,frame:IncherFrame|undefined,selected:number,unlocked:number,paused:boolean,mode:IncherInk,jp:boolean,t:number){
 const [bg,deep,mid,ink,spark]=mode==='pocket'?colors[Math.min(colors.length-1,Math.floor((frame?.floor??selected)/3))]:mono;
 const p=(color:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const edge=(col:string,x:number,y:number,w:number,h:number)=>{p(col,x,y,w);p(col,x,y+h-1,w);p(col,x,y,1,h);p(col,x+w-1,y,1,h);};
 const s=(data:readonly string[],x:number,y:number,scale=1,flip=false)=>{
  data.forEach((row,j)=>[...row].forEach((bit,i)=>{
   if(bit!=='.')p(bit==='#'?ink:spark,x+(flip?row.length-i-1:i)*scale,y+j*scale,scale,scale);
  }));
 };
 const text=(str:string,x:number,y:number,scale=1,shade=ink)=>{
  if([...str].every(a=>a===' '||a in letters)){
   [...str].forEach((ch,i)=>letters[ch]?.split('/').forEach((row,j)=>[...row].forEach((bit,k)=>{
    if(bit==='1')p(shade,x+(i*6+k)*scale,y+j*scale,scale,scale);
   })));
  }else{
   c.font=(scale===2?'bold 14px':'7px')+' monospace';c.textBaseline='top';c.fillStyle=shade;c.fillText(str,x,y);
  }
 };
 const word=(i:number,y:number,scale=1,shade=ink)=>{
  const a=words[i][jp?0:1];const w=jp?(a.length*6-1)*scale:(a.length*(scale===2?8:4.3));
  text(a,Math.round((128-w)/2),y,scale,shade);
 };
 p(bg,0,0,128,64);c.imageSmoothingEnabled=false;
 const vines=()=>{
  edge(deep,2,2,124,60);edge(deep,4,4,120,56);
  for(let i=0;i<12;i++){p(mid,3+(i%2?119:0),7+i*4,2);p(mid,11+i*10,3,2);}
 };
 if(scene==='cover'||scene==='ending'){
  vines();word(scene==='ending'?10:0,9,scene==='ending'?1:2);
  for(let i=0;i<4;i++){const x=27+i*19,y=36+(i%2?2:-2);p(deep,x-2,y+10,15,3);s(worm,x,y-4,2,i%2===1);}
  word(1,53,1,spark);return;
 }
 if(scene==='select'){
  vines();word(2,12);const random=selected>=9;
  if(random)word(11,30,1,spark);
  else{
   word(9,26,1,mid);const floor=String(selected+1).padStart(2,'0');text(floor,56,35,2,spark);
   for(let i=0;i<9;i++){const x=24+i*9;edge(i<unlocked?ink:deep,x,51,7,4);if(i===selected)p(spark,x+1,52,5,2);}
  }
  return;
 }
 if(!frame)return;
 const f=frame, clock=Math.floor(t/8),twinkle=clock%2===0;
 for(let y=0;y<7;y++)for(let x=0;x<15;x++){
  const a=4+x*8,b=y*8,v=f.tiles[y*15+x];p(deep,a,b);
  if(v===1){p(deep,a+1,b+1,7,7);p(mid,a+1,b+1,7,1);p(mid,a+1,b+4,7);p(bg,a+(y%2?5:3),b+1,1,3);p(bg,a+(y%2?3:5),b+5,1,3);continue;}
  if((x*9+y*3)%11===0){p(mid,a+3,b+5);p(deep,a+4,b+6,2);}
  if(v===2){p(spark,a+3,b+2,2);p(ink,a+2,b+3,4,4);p(bg,a+3,b+4,2,2);p(twinkle?spark:mid,a+5,b+1);p(ink,a+1,b+5);p(ink,a+6,b+5);}
  if(v===3)s(patrol,a,b,1,(clock+x)%2===1);
 }
 const gx=4+f.gx*8,gy=f.gy*8;p(mid,gx+1,gy+2,6,6);p(ink,gx+2,gy+1,4);p(bg,gx+2,gy+3,4,4);
 if(f.key){p(spark,gx+3,gy+3,2,4);p(ink,gx+(twinkle?5:2),gy+5);}
 else{p(ink,gx+2,gy+4,4);p(ink,gx+2,gy+6,4);}
 if(!f.key){
  const kx=4+f.kx*8,ky=f.ky*8;edge(spark,kx+1,ky+1,4,4);p(ink,kx+4,ky+4,3);p(spark,kx+5,ky+5,1,2);p(ink,kx+6,ky+5);
 }
 if(f.phase!==IncherPhase.Death&&f.phase!==IncherPhase.Lost)s(worm,4+f.x*8,f.y*8+(f.phase===IncherPhase.Enemies?1:0),1,f.dir===1);
 else if(twinkle){p(spark,4+f.x*8+1,f.y*8+1,6);p(spark,4+f.x*8+2,f.y*8+5,4);}
 p(deep,0,56,128,8);
 text(jp?'かい':'FL',4,58,1,ink);text(String(f.floor+1).padStart(2,'0'),18,57);
 if(f.key)word(3,58,1,spark);
 text(jp?'いきのこり':'WORMS',86,57,1,mid);text(String(f.lives),119,57);
 const message=paused?7:f.phase===IncherPhase.Clear?5:f.phase===IncherPhase.Lost?6:-1;
 if(message>=0){p(bg,18,23,92,19);edge(spark,18,23,92,19);word(message,30,1,spark);}
}
