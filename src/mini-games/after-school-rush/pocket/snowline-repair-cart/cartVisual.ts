import {ROUTES,type SnowFrame,type SnowInk} from './cartCore';
export type SnowScene='cover'|'select'|'yard'|'end';
const words=[["ゆきの しゅうりびん","SNOWLINE CART"],["こうぼう","WORKSHOPS"],["はじめる","START"],["しゅうり","FIX"],["こうかん","REFIT"],["おやすみ","PAUSED"],["クリア","RESTORED"],["てぶくろ","GLOVES"],["じかんぎれ","TIME UP"],["ぜんぶ クリア","ALL RESTORED"],["もちもの","TOOLS"],["ひつよう","NEED"],["もどる","BACK"],["えらぶ","SELECT"],["おしまい","FINISH"]] as const;
const glyph:Record<string,string>={"の":"01110/10101/10101/11001/00010","し":"10000/10000/10000/10001/01110","こ":"01111/00000/00000/10000/01111","は":"10010/10111/10010/10111/11011","い":"10001/10001/10001/10100/01000","る":"01110/00010/11110/10101/01110","え":"01110/00000/11110/00100/11011","ら":"01110/10000/11110/00001/01110","ぶ":"01101/00010/10101/00100/10001","か":"01001/11101/01010/10010/10100","き":"01111/00100/11111/00100/01011","ク":"00100/01111/10001/00010/01100","リ":"10010/10010/00010/00100/01000","ア":"11111/00001/00110/00100/01000","お":"01001/11100/01110/01001/10110","ま":"01110/00100/11111/00100/11011","や":"01010/11111/01001/01000/00100","す":"00100/11111/00100/01100/00100","み":"01110/00010/11111/10101/10010","ぜ":"10011/10100/11110/10100/01110","ん":"01000/01000/11100/10101/10010","ち":"00100/11111/01000/01111/00110","つ":"01110/10001/00001/00010/01100","よ":"00100/00111/00100/11100/11011","く":"00010/00100/01000/00100/00010","じ":"10011/10000/10000/10001/01110","び":"10011/01000/10100/10101/01010","め":"01010/11110/10101/11001/01010","も":"01000/11110/01000/11110/01110","ど":"01011/01000/01110/10000/01111","ゆ":"00100/10111/11001/10111/00100","ゅ":"00000/00100/10111/10101/01110","う":"01110/00000/11111/00010/00100","り":"10010/10010/01010/00010/01100","ぼ":"01011/10111/10101/11101/11110","て":"11111/00010/00100/00100/00011","ろ":"01110/00100/01110/00001/01110","ぎ":"01011/11100/01000/11100/01110","れ":"01000/11010/01101/01001/01001","ひ":"11001/01010/01010/01010/00100"};

export const allSnowKana=()=>words.every(([j])=>[...j].every(k=>k===' '||Object.hasOwn(glyph,k)));
const palette=[
 ['#172025','#2f3c40','#4b5b60','#7f9090','#bac8c2','#eaf0dd','#fff8dd','#ecd18f','#b9e2df'],
 ['#101d32','#213753','#315574','#536b89','#94aabb','#d7edf0','#f0faf0','#f4be69','#7de6ef'],
 ['#22213a','#3f3152','#69547a','#816d8f','#ae9bb3','#e7d5df','#fff0ed','#ffc482','#c3a9ff'],
 ['#172a31','#2b4849','#476768','#698a81','#a1b7a3','#dde8cf','#fcf6d8','#ffc87e','#80dadd'],
 ['#1b2938','#2f465e','#455d7a','#7188a1','#99a8bb','#d3e0e7','#f4f8f7','#f7ab8d','#7fdcf3'],
] as const;
export function drawSnow(c:CanvasRenderingContext2D,scene:SnowScene,view:SnowFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:SnowInk,jp:boolean,clock:number,untimed=false){
 const [night,stone,deep,mid,soft,snow,white,heat,ice]=palette[ink==='original'?0:1+stage%4];
 const px=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(col:string,x:number,y:number,w:number,h:number)=>{px(col,x,y,w);px(col,x,y+h-1,w);px(col,x,y,1,h);px(col,x+w-1,y,1,h);};
 const text=(s:string,x:number,y:number,col:string=white,n=6)=>{c.font='bold '+n+'px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 const label=(i:number,x:number,y:number,col:string=white)=>{
  const [ja,en]=words[i];if(!jp){text(en,x,y,col);return;}
  let off=x;for(const char of ja){
   if(char===' '){off+=3;continue;}
   const rows=glyph[char]?.split('/')??[];
   rows.forEach((row,Y)=>[...row].forEach((k,X)=>{if(k==='1')px(col,off+X,y+Y);}));
   off+=6;
  }
 };
 const tool=(part:number,x:number,y:number,col:string)=>{
  if(part===0){px(col,x+2,y,2,6);px(col,x,y+2,6,2);px(col,x+1,y+1,1,1);px(col,x+4,y+4,1,1);}
  else if(part===1){edge(col,x,y,6,5);px(col,x+1,y+2,4,1);px(col,x+2,y+5,2,1);}
  else if(part===2){px(col,x+1,y,4,2);px(col,x+2,y+2,2);px(col,x+1,y+3,3);px(col,x+1,y+4,4,2);}
 };
 const cart=(x:number,y:number,S=1,drift=false)=>{
  px(night,x,y+5*S,7*S,2*S);px(night,x,y+2*S,7*S,4*S);
  px(soft,x+1*S,y+2*S,5*S,4*S);px(heat,x+2*S,y+2*S,4*S,2*S);
  px(white,x+2*S,y,3*S,3*S);px(deep,x+3*S,y+1*S,2*S);
  px(night,x+1*S,y+6*S,S,S);px(night,x+5*S,y+6*S,S,S);
  if(drift){px(white,x-1,y+4*S);px(white,x-2,y+5*S);}
 };
 c.imageSmoothingEnabled=false;
 px(night,0,0,128,64);
 if(scene!=='yard'||!view){
  for(let i=0;i<36;i++)px(soft,(i*47+(clock>>2))%128,(i*11+(clock>>3))%61);
  for(let i=0;i<11;i++){const x=5+i*12,y=51-(i%3)*4;px(deep,x-5,y-3,11,10);px(mid,x-2,y-8,5,12);px(snow,x-2,y-8,5);}
  px(stone,0,55,128,9);px(snow,0,55,128);px(mid,0,62,128);
  px(deep,8,7,111,29);edge(soft,8,7,111,29);px(stone,12,10,103,23);
  if(scene==='cover'){
   label(0,19,13,white);label(2,20,24,heat);cart(83,40,2);
   tool(0,56,46,ice);tool(1,67,45,heat);
  }else if(scene==='select'){
   label(1,16,13,white);text(String(stage+1)+' / '+ROUTES,88,12,heat);
   for(let i=0;i<ROUTES;i++){
    const x=13+i*13,col=i===stage?heat:i<unlocked?white:mid;
    edge(col,x,24,11,9);text(String(i+1),x+3,25,col,6);
   }
   cart(69,40,2);
  }else {label(9,20,14,heat);cart(58,43,2);}
  return;
 }
 const a=view.a;
 label(3,3,2,white);text(a[17]+'/'+a[18],30,1,heat);
 for(let k=0;k<3;k++)tool(k,60+k*8,2,a[13]&(1<<k)?heat:mid);
 for(let q=0;q<a[8];q++){const x=101+q*6;px(snow,x,4,4,3);px(snow,x+2,2,2,3);}
 const unit=8,ox=8,oy=10;
 px(stone,7,9,114,50);edge(mid,7,9,114,50);
 for(let i=0;i<view.tiles.length;i++){
  const id=view.tiles[i],x=ox+(i%14)*unit,y=oy+Math.floor(i/14)*unit;
  if(id==='#'){
   px(deep,x,y,8,8);px(mid,x,y,8);px(stone,x+1,y+6,6,2);px(soft,x+1,y+2,2,1);continue;
  }
  px(snow,x,y,8,8);
  if(id==='~'||id==='w'){
   px(a[34]<31?deep:soft,x,y,8,8);
   px(ice,x+1,y+2,3);px(ice,x+4,y+4,3);px(ice,x+1,y+6,2);
   if(a[34]<31){px(white,x+3,y+1,1,6);px(white,x+2,y+3,3);}
  }else{px(soft,x+(i*5)%6,y+1+(i*7)%6);px(soft,x+3,y+7,2);}
  const ti='grf'.indexOf(id.toLowerCase());
  if(ti>=0){
   if(id===id.toUpperCase()){
    edge(night,x,y,8,8);px(a[16]&(1<<ti)?ice:deep,x+1,y+1,6,6);
    tool(ti,x+1,y+1,a[16]&(1<<ti)?night:heat);
   }else{px(night,x+1,y+1,6,6);tool(ti,x+1,y+1,heat);}
  }else if(id==='w'){px(heat,x+3,y+1,2,6);px(heat,x+1,y+3,6,2);}
 }
 cart(ox+a[3]*8,oy+a[4]*8,1,a[7]>0);
 if(a[9])px(heat,ox+a[3]*8+6,oy+a[4]*8+1,2,2);
 const time=a[32]?Math.max(0,Math.floor(111*(a[32]-a[1])/a[32])):111;
 if(!untimed){px(deep,8,61,112,2);px(time<23?heat:ice,8,61,time,2);}
 if(a[10]&&!a[0]){
  px(night,21,14,87,40);edge(ice,21,14,87,40);
  label(4,26,19,white);label(11,63,19,heat);tool(Math.log2(a[12]),95,19,heat);
  for(let k=0;k<3;k++){
   const xx=31+k*25;edge(k===a[11]?white:mid,xx,30,16,15);
   tool(k,xx+5,34,a[13]&(1<<k)?heat:mid);
   if(a[11]===k)px(heat,xx+6,46,4);
  }
 }
 if(paused||a[0]){
  px(night,19,23,91,20);edge(a[0]===1?heat:soft,19,23,91,20);
  label(paused?5:a[0]===1?6:a[0]===2?7:8,28,30,a[0]===1?heat:white);
 }
}
