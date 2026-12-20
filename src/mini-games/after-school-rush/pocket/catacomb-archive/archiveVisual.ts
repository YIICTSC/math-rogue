import {ARCHIVE_LEVELS,type ArchiveFrame,type ArchiveInk} from './archiveCore';
export type ArchiveScene='cover'|'select'|'gallery'|'end';

const words=[['カタコンベ','CATACOMBS'],['ほねの しょこ','ARCHIVE TRACE'],['はいる','ENTER'],['えらぶ','GALLERIES'],['かせき','FINDS'],['クリア','CLEAR'],['おしまい','TIME UP'],['おやすみ','PAUSED'],['ぜんぶ クリア','ALL CLEAR'],['ほる','DIG'],['ちず','MAP'],['でぐち','EXIT'],['みつけた','FOUND'],['まだだよ','KEEP LOOKING'],['ここには ない','NO SPECIMEN']] as const;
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
};
export const allArchiveKana=()=>words.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
const themes=[
 ['#0f1420','#263244','#435367','#76889a','#c4ced5','#e9f1ee','#f6e9b9','#a8b6bc'],
 ['#211a30','#3a2d49','#554366','#8d7094','#d9bfd0','#fff1d8','#f5ba78','#91d4c5'],
 ['#17271f','#2b4339','#40604f','#749678','#c0d7ad','#f5f6d7','#fbd78b','#a6d2d6'],
 ['#152830','#253f4e','#3e5b6a','#688a9b','#a8c6d2','#e3f5e8','#ffc88b','#b8d2ae'],
 ['#33282c','#4b3b45','#6f5260','#9e797d','#e8c3ae','#fff2db','#fbc475','#b7d2d8'],
] as const;

export function drawArchive(c:CanvasRenderingContext2D,scene:ArchiveScene,f:ArchiveFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:ArchiveInk,jp:boolean,clock:number){
 const [base,low,mid,rim,pale,light,ochre,jade]=themes[ink==='original'?0:1+stage%4];
 const rect=(co:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=co;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(co:string,x:number,y:number,w:number,h:number)=>{rect(co,x,y,w);rect(co,x,y+h-1,w);rect(co,x,y,1,h);rect(co,x+w-1,y,1,h);};
 const ascii=(s:string,x:number,y:number,col:string=light,sz=6)=>{c.font='bold '+sz+'px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 function word(i:number,x:number,y:number,col:string=light,scale=1){
  if(!jp){ascii(words[i][1],x,y,col,scale===2?11:6);return;}
  for(const ch of words[i][0]){
   glyph[ch]?.split('/').forEach((row,j)=>[...row].forEach((n,k)=>{if(n==='1')rect(col,x+k*scale,y+j*scale,scale,scale);}));
   x+=(ch===' '?3:6)*scale;
  }
 }
 function spiral(cx:number,cy:number,r:number,co:string){
  for(let i=0;i<=r*23;++i){const a=i*.21;const d=2+i*(r-2)/(r*23);rect(co,cx+Math.cos(a)*d,cy+Math.sin(a)*d);}
 }
 function shard(cx:number,cy:number,col:string,outline:string){
  rect(outline,cx-1,cy-3,3,7);rect(outline,cx-2,cy-1,5,3);rect(col,cx-1,cy-2,3,5);rect(base,cx,cy-1);rect(light,cx,cy+1);
 }
 rect(base,0,0,128,64);
 if(scene==='cover'||scene==='end'){
  for(let y=2;y<64;y+=4)for(let x=(y%8?3:0);x<126;x+=7)if((x*13+y*19)%7<4)rect(mid,x,y);
  edge(rim,3,3,122,58);edge(mid,6,6,116,52);rect(low,8,8,112,48);
  for(let x=14;x<116;x+=10){rect(rim,x,11,4);rect(mid,x+4,53,3);}
  spiral(94,32,19,jade);spiral(94,32,14,ochre);spiral(94,32,8,pale);
  rect(base,9,15,67,33);edge(rim,9,15,67,33);
  word(scene==='end'?8:0,13,20,ochre,scene==='end'?1:2);
  word(1,13,34);ascii('A',13,41,ochre);word(2,21,41,jade);return;
 }
 if(scene==='select'){
  edge(rim,5,7,118,51);word(3,12,13,ochre);
  for(let i=0;i<ARCHIVE_LEVELS;i++){const x=13+i*13, y=30;
   rect(i===stage?ochre:low,x,y,10,13);edge(i===stage?light:rim,x,y,10,13);ascii(''+(i+1),x+3,y+3,i===stage?base:i<unlocked?light:rim);}
  ascii('<  A    B  >',36,48,jade);return;
 }
 if(!f)return;
 const a=f.a, px=a[2],py=a[3],survey=a[17]===1,active=a[0]===0;
 const loc=(x:number,y:number)=>[x*7+3,y*6+9] as const;
 const at=(x:number,y:number)=>Number(f.grid[y]?.[x]??1);
 const seen=(x:number,y:number)=>!!(at(x,y)&2);
 const pass=(x:number,y:number)=>!(at(x,y)&1);
 const hash=(x:number,y:number)=>(x*53+y*31+stage*79)%13;
 rect(low,0,0,128,8);rect(rim,0,8,128);
 word(survey?10:4,5,1,jade);
 ascii(a[6]+'/'+a[13],28,1,light);ascii(a[16]?'T':'F'+a[15],54,1,ochre);
 if(a[16]){
  const w=Math.max(0,Math.ceil((a[22]-a[1])*34/a[22]));
  edge(rim,84,1,37,6);rect(a[1]*4>=a[22]*3?ochre:jade,85,2,w,4);
 }else ascii('B',116,1,pale);
 for(let y=0;y<9;y++)for(let x=0;x<15;x++){
  const [left,top]=loc(x,y),on=seen(x,y),way=pass(x,y);
  if(!on){if(hash(x,y)%3===0)rect(mid,left+3,top+3);continue;}
  if(!way){
   rect(low,left,top,7,6);rect(mid,left,top,7);rect(rim,left+hash(x,y)%6,top+1);
   if(pass(x,y+1)&&seen(x,y+1))rect(base,left,top+4,7,2);
   if(hash(x,y)>7){rect(mid,left+1,top+3,3);rect(mid,left+5,top+2);}
  }else{
   rect(survey?mid:low,left,top,7,6);
   const near=Math.abs(px-x)+Math.abs(py-y);
   if(near<3&&!survey)rect(mid,left+1,top+1,5,4);
   if(hash(x,y)%2===0&&!survey)rect(rim,left+4,top+3);
  }
 }
 if(seen(1,1)){const [x,y]=loc(1,1);rect(pale,x+1,y,5);rect(pale,x+1,y+1,1,3);rect(pale,x+5,y+1,1,3);}
 if(seen(13,7)){const [x,y]=loc(13,7);edge(a[6]>=a[13]?jade:rim,x+1,y,5,6);rect(a[6]>=a[13]?light:ochre,x+3,y+2);}
 for(const [x,y,kind,found]of f.finds){
  if(!seen(x,y))continue;const [left,top]=loc(x,y);
  if(found){rect(jade,left+2,top+2,3);rect(jade,left+3,top+3);continue;}
  if(kind===1){rect(ochre,left+3,top+1);rect(ochre,left+2,top+2,3);rect(pale,left+3,top+3);}
  else {rect(jade,left+2,top+1,3);rect(jade,left+2,top+2);rect(light,left+4,top+3);}
 }
 const [x,y]=loc(px,py),gx=x+3,gy=y+2;
 rect(base,gx-2,gy+3,5);rect(pale,gx-1,gy-1,3);rect(ochre,gx-2,gy,5,2);
 rect(light,gx-1,gy+2,3);rect(base,gx+(a[21]===1?-1:a[21]===2?1:0),gy+2);
 if(px===1&&py===1&&a[4]===0&&clock%4===1){rect(jade,gx+3,gy);rect(jade,gx+4,gy-1);}
 rect(low,109,10,18,53);edge(rim,109,10,18,53);
 spiral(117,21,6,a[6]?ochre:rim);
 if(a[8]&&active&&!survey){ascii('A',114,30,ochre,9);shard(117,46,ochre,pale);}
 else {ascii('B',114,30,jade,9);edge(pale,113,42,10,8);rect(jade,116,44,4);}
 ascii(''+a[6],116,54,light);
 if(active&&a[10]&&a[11]!==5){
  const win=a[11]===1;
  if(win){for(let i=0;i<9;i++)rect(i%2?ochre:light,gx-7+(i*4+a[10])%15,gy-8+(i*5)%17);}
  rect(base,4,54,65,8);edge(win?ochre:rim,4,54,65,8);word(win?12:a[11]===4?13:14,7,56,win?ochre:pale);
 }
 if(paused||!active){rect(base,22,20,84,26);edge(ochre,22,20,84,26);word(paused?7:a[0]===1?5:6,30,25,pale,2);if(!paused&&a[0]===1)ascii(''+a[12],31,39,ochre);}
}
