import {MosaicPhase,type MosaicFrame,type MosaicInk} from './mosaicCore';
export type MosaicScene='cover'|'select'|'board'|'end';
type Theme=readonly [string,string,string,string,string,string];
const mono:Theme=['#15161d','#393843','#889299','#e6e5df','#c2c6ce','#fcf5e6'];
const color:Theme=['#132d33','#244951','#91c7a8','#e7b781','#87b7da','#fff1ba'];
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

const needed:Record<string,string>={'ス':'11110/00010/00100/01010/10001','ぼ':'10010/11011/10010/11010/10101',
 'ャ':'00000/01000/11111/01001/00100','て':'11111/00010/00100/00100/00011','こ':'01110/00000/00000/10000/01111',
 'エ':'11111/00100/00100/00100/11111','ド':'10011/10010/11100/10010/10000','レ':'10000/10000/10001/10010/11100'};
const letters={...glyph,...needed};

const front={...letters,'タ':'01000/11110/10010/01010/00100','ル':'01010/01010/01011/01001/10110','モ':'11111/00100/11111/00100/00111',
 'ザ':'01011/11110/01010/01010/00100','セ':'10000/11111/10001/10000/01111','レ':'10000/10000/10001/10010/11100',
 'ク':'00100/01111/10001/00010/01100','ダ':'01011/11110/10010/01010/00100','た':'01000/11110/01000/10111/10011',
 'て':'11111/00010/00100/00100/00011','よ':'00100/00111/00100/11110/11101','む':'01000/11110/01001/11000/11111',
 'せ':'01010/11111/01010/01000/00111','の':'01110/10101/10101/11001/00010','ヘ':'00000/00000/00100/01010/10001',
 'し':'10000/10000/10000/10001/01110','こ':'01110/00000/00000/10000/01111'};
const words=[['タイル モザイク','TILES MOSAIC'],['コースを えらぶ','SELECT COURSE'],['クリア','CLEAR'],['おしまい','GAME OVER'],['やすみ','PAUSE'],
 ['たて よこ','ROWS + COLS'],['おく','STAMP'],['とる','PICK'],['のこり','LEFT'],['エンドレス','ENDLESS'],
 ['ここは だめ','OVERLAP'],['ぜんぶ クリア','ALL CLEAR']] as const;
const dict={...front,'は':'10010/10111/10010/10111/10010','コ':'11111/00001/00001/00001/11111','だ':'01011/11110/01000/10111/10011','め':'01010/01010/11101/10101/01110','ぜ':'01011/11110/01010/01000/01111'};
export const mosaicKanaComplete=()=>words.every(([jp])=>[...jp].every(c=>c===' '||c in dict));
export function drawMosaic(c:CanvasRenderingContext2D,scene:MosaicScene,f:MosaicFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:MosaicInk,jp:boolean,t:number){
 const [bg,deep,sea,honey,sky,pale]=ink==='pocket'?color:mono,col=[pale,sea,honey,sky],blink=Math.floor(t/10)%2===0;
 const p=(k:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
 const outline=(k:string,x:number,y:number,w:number,h:number)=>{p(k,x,y,w);p(k,x,y+h-1,w);p(k,x,y,1,h);p(k,x+w-1,y,1,h);};
 const word=(s:string,x:number,y:number,k=pale,scale=1)=>{
  if([...s].every(a=>a===' '||a in dict)){
   [...s].forEach((a,i)=>dict[a as keyof typeof dict]?.split('/').forEach((r,j)=>[...r].forEach((n,v)=>{if(n==='1')p(k,x+(i*6+v)*scale,y+j*scale,scale,scale);})));
  }else{c.font=(scale===2?'bold 13px':'7px')+' monospace';c.fillStyle=k;c.textBaseline='top';c.fillText(s,x,y);}
 };
 const w=(i:number,x:number,y:number,k=pale,scale=1)=>word(words[i][jp?0:1],x,y,k,scale);
 const label=(i:number,y:number,scale=1)=>{const a=words[i][jp?0:1];w(i,Math.max(4,Math.round((128-a.length*(jp?6*scale:scale===2?8:4.2))/2)),y,pale,scale);};
 const tile=(x:number,y:number,v:number,k=6)=>{
  p(col[v],x,y,k,k);p(deep,x,y+k-1,k);p(pale,x,y,k-1);
  if(k>=5){if(v===1)p(bg,x+1,y+3,k-2);if(v===2)p(bg,x+2,y+2,2,2);
   if(v===3){p(bg,x+2,y+1);p(bg,x+3,y+2);p(bg,x+2,y+3);}}
 };
 p(bg,0,0,128,64);
 if(scene==='cover'||scene==='end'){
  outline(deep,2,2,124,60);outline(sea,4,4,120,56);
  label(scene==='end'?11:0,12,2);
  const mosaic=[[0,1,1,0,0,2,2,0,3,3],[0,1,0,0,2,0,2,0,0,3],[1,1,1,0,2,2,2,0,3,3]];
  mosaic.forEach((row,j)=>row.forEach((v,i)=>{if(v)tile(19+i*9,29+j*9,v,8);}));
  return;
 }
 if(scene==='select'){
  outline(sea,3,3,122,58);label(1,10);
  if(stage===8)label(9,29,2);
  else{word(String(stage+1).padStart(2,'0'),54,27,pale,2);
   for(let i=0;i<8;i++){outline(i<unlocked?sea:deep,19+i*12,48,9,7);if(i===stage)p(honey,21+i*12,50,5,3);}
  }
  return;
 }
 if(!f)return;
 const [phase,x,y,sel]=f.a;
 outline(sea,2,3,58,58);
 for(let j=0;j<8;++j)for(let i=0;i<8;i++){
  const bx=3+i*7,by=4+j*7,v=f.board[i+j*8];
  p(deep,bx,by);if(v)tile(bx+1,by+1,v);
  if(blink&&t<34&&f.a[13]===5&&((f.a[14]>>i&1)||(f.a[14]>>(j+8)&1)))p(pale,bx+2,by+2,3,3);
 }
 if(phase===MosaicPhase.Carry){
  f.pieces[sel]?.forEach((bit,i)=>{if(!bit)return;const bx=4+(x+i%3)*7,by=5+(y+Math.floor(i/3))*7;
   const legal=!f.board[x+i%3+(y+Math.floor(i/3))*8];outline(legal?pale:honey,bx,by,6,6);
   if(!legal){p(pale,bx+2,by+2);p(pale,bx+3,by+3);p(pale,bx+3,by+2);p(pale,bx+2,by+3);}
  });
 }
 const scored=f.a[8]+'/'+(f.a[15]||'∞');w(5,64,4,sea);word(scored,108,3);
 for(let k=0;k<3;++k){
  const bx=65+k*19,by=17;
  outline(sel===k?pale:deep,bx,by,17,17);
  f.pieces[k]?.forEach((bit,i)=>{if(bit)tile(bx+3+(i%3)*4,by+3+Math.floor(i/3)*4,k+1,4);});
 }
 w(8,64,38,sea);word(String(f.a[10]),115,37);word(String(f.a[7]).padStart(3,'0'),109,48);
 if(f.a[17])w(10,63,55,honey);else w(phase===MosaicPhase.Carry?6:7,65,52,honey);
 const message=paused?4:phase===MosaicPhase.Clear?2:phase===MosaicPhase.Lost?3:-1;
 if(message>=0){p(bg,13,23,102,18);outline(honey,13,23,102,18);label(message,29);}
}
