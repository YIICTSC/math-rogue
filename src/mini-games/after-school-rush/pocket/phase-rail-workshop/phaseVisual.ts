import {ROOMS,type PhaseInk,type getPhase} from './phaseCore';
export type PhaseScene='cover'|'select'|'rails'|'end';
const glyph:Record<string,string>={"の":"01110/10101/10101/11001/00010","し":"10000/10000/10000/10001/01110","こ":"01111/00000/00000/10000/01111","は":"10010/10111/10010/10111/11011","い":"10001/10001/10001/10100/01000","る":"01110/00010/11110/10101/01110","え":"01110/00000/11110/00100/11011","ら":"01110/10000/11110/00001/01110","ぶ":"01101/00010/10101/00100/10001","か":"01001/11101/01010/10010/10100","き":"01111/00100/11111/00100/01011","ク":"00100/01111/10001/00010/01100","リ":"10010/10010/00010/00100/01000","ア":"11111/00001/00110/00100/01000","お":"01001/11100/01110/01001/10110","ま":"01110/00100/11111/00100/11011","や":"01010/11111/01001/01000/00100","す":"00100/11111/00100/01100/00100","み":"01110/00010/11111/10101/10010","ぜ":"10011/10100/11110/10100/01110","ん":"01000/01000/11100/10101/10010","ち":"00100/11111/01000/01111/00110","つ":"01110/10001/00001/00010/01100","よ":"00100/00111/00100/11100/11011","く":"00010/00100/01000/00100/00010","じ":"10011/10000/10000/10001/01110","び":"10011/01000/10100/10101/01010","め":"01010/11110/10101/11001/01010","も":"01000/11110/01000/11110/01110","ど":"01011/01000/01110/10000/01111","ゆ":"00100/10111/11001/10111/00100","ゅ":"00000/00100/10111/10101/01110","う":"01110/00000/11111/00010/00100","り":"10010/10010/01010/00010/01100","ぼ":"01011/10111/10101/11101/11110","て":"11111/00010/00100/00100/00011","ろ":"01110/00100/01110/00001/01110","ぎ":"01011/11100/01000/11100/01110","れ":"01000/11010/01101/01001/01001","ひ":"11001/01010/01010/01010/00100"};
const more:Record<string,string>={'と':'01000/01010/00100/01000/01110','け':'10100/10111/10100/10010/01001','が':'01011/11100/01010/10010/10100','さ':'01000/11111/00100/01000/00110','め':'01010/11110/10101/11001/01010','へ':'00000/00100/01010/10001/00000','ぞ':'01101/00101/11110/01000/00110','ご':'01101/00001/00000/10000/01111','た':'01000/11100/01011/10000/10011','あ':'00100/11111/00100/01110/10101','ば':'10011/10111/10101/11101/11110','ふ':'01100/00010/00100/10101/10001'};

Object.assign(glyph,more,{'ほ':'10111/10111/10100/10111/10110','な':'01001/11100/01010/10010/00111','っ':'00000/00100/01110/00010/01100','ぢ':'00111/11100/01000/01111/00110','ぃ':'00000/00000/01001/01001/00110','ス':'11110/00010/00100/01010/10001','イ':'00001/00010/00100/01100/10100','ッ':'00000/01001/01101/00010/01100','チ':'01110/00100/11111/00100/01000','ゴ':'11101/00011/00010/00010/11110','ー':'00000/00000/11111/00000/00000','ル':'01010/01010/01011/01010/10010'});
const phrases=[
 ['きりかえばし','PHASE RAIL'],['はじめる','START'],['くかんを えらぶ','CHOOSE ROUTE'],
 ['はし','BRIDGE'],['のこり','LEFT'],['スイッチ','SWITCH'],['おやすみ','PAUSED'],['クリア','CROSSED'],
 ['おちたよ','NO ATTEMPTS'],['じかんぎれ','TIME UP'],['ぜんぶ クリア','ALL ROUTES'],['ゴール','GOAL']
] as const;
Object.assign(glyph,{'を':'01110/00100/01111/01010/00111'});
export const allPhaseKana=()=>phrases.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
const inks=[
 ['#14201f','#2b3b3a','#4d5e5a','#768981','#adb9a9','#dce2c6','#f8efd7','#bfccc0','#e1d8b7'],
 ['#142a35','#233c48','#42606a','#647d86','#a0aea0','#d1dabc','#fff2cd','#8ddbd0','#f5bd7b'],
 ['#241b36','#44304c','#675475','#8f7b91','#bb9f9f','#decace','#fff0d1','#a7d5e7','#f1a5ad'],
 ['#162535','#243e64','#3f5d79','#65828a','#97ad9f','#d2e1cd','#fff7cf','#92cfea','#efca7f'],
 ['#2b242f','#50383c','#765147','#9c6f60','#b7a08a','#ebdbc4','#fff5d9','#b2e3c2','#efa381'],
] as const;
export function drawPhase(c:CanvasRenderingContext2D,scene:PhaseScene,s:ReturnType<typeof getPhase>|undefined,stage:number,unlocked:number,pause:boolean,ink:PhaseInk,jp:boolean,clock:number){
 const [deep,sky,shade,mid,gray,cream,ivory,blue,gold]=inks[ink==='original'?0:1+(stage%4)];
 const px=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(col:string,x:number,y:number,w:number,h:number)=>{px(col,x,y,w);px(col,x,y+h-1,w);px(col,x,y,1,h);px(col,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,col:string=ivory)=>{c.font='bold 7px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 function label(i:number,x:number,y:number,col:string=ivory){
  const [ja,en]=phrases[i];if(!jp){txt(en,x,y,col);return;}
  let xx=x;for(const k of ja){if(k===' '){xx+=3;continue;}glyph[k]?.split('/').forEach((row,dy)=>[...row].forEach((v,dx)=>{if(v==='1')px(col,xx+dx,y+dy);}));xx+=6;}
 }
 function mark(which:number,x:number,y:number,color:string,scale=1){
  const shape=which===0?['010','111','010']:['111','101','111'];
  shape.forEach((r,dy)=>[...r].forEach((v,dx)=>{if(v==='1')px(color,x+dx*scale,y+dy*scale,scale,scale);}));
 }
 const glow=(x:number,y:number,col:string)=>{px(col,x,y,1,5);px(col,x-2,y+2,5);};
 function floor(a:number,b:number,y:number){
  px(shade,a,y,b-a,64-y);px(cream,a,y,b-a);px(mid,a,y+2,b-a,2);
  for(let x=a+2;x<b-1;x+=6){px(gray,x,y+5,3);px(sky,x+1,y+8,2,2);}
 }
 function bridge(a:number,b:number,y:number,k:number,on:boolean){
  const color=k?gold:blue;
  if(on){px(shade,a,y,b-a,6);px(color,a,y,b-a);}
  for(let x=a+3;x<b-2;x+=6){px(on?color:mid,x,y+2,2,1);if(on)px(gray,x+1,y+4,2,1);}
  if(!on)for(let x=a;x<b;x+=4)px(mid,x,y);
 }
 c.imageSmoothingEnabled=false;px(sky,0,0,128,64);
 for(let j=0;j<16;++j){const x=(j*47+(stage*11))%127,y=10+(j*23)%32;px(j%5?shade:gray,x,y,j%3?1:3);}
 for(let j=0;j<19;++j){const xx=j*7;px(deep,xx,61-(j*19%7),5,8);px(shade,xx+1,60-(j*19%7),3);}
 if(scene!=='rails'||!s){
  px(deep,14,8,101,34);edge(mid,14,8,101,34);px(shade,17,11,95,28);
  if(scene==='cover'){label(0,24,15);label(1,24,28,gold);for(let k=0;k<7;k++)px(k%2?blue:mid,18+k*14,51,11,2);mark(0,100,24,blue,2);mark(1,98,48,gold,2);glow(74,30-(clock%4),cream);}
  else if(scene==='select'){label(2,21,14);for(let k=0;k<ROOMS;k++){const x=22+11*k,col=k===stage?gold:k<unlocked?ivory:mid;edge(col,x,27,9,10);txt(String(k+1),x+2,29,col);}}
  else {label(10,25,18,gold);glow(99,24,blue);}
  return;
 }
 const z=s.a;
 px(deep,0,0,128,10);label(3,3,2);
 for(let k=0;k<2;k++)mark(k,29+k*9,3,z[5]&(1<<k)?(k?gold:blue):mid);
 label(4,55,2);txt(String(z[6]),77,0,ivory);
 if(z[16]>0){px(shade,97,3,26,3);px(z[1]>535?gold:blue,97,3,Math.max(0,Math.ceil(26*(z[16]-z[1])/z[16])),3);}
 floor(0,z[17],z[21]);bridge(z[17],z[18],z[21],0,(z[4]&1)!==0);
 floor(z[18],z[19],z[22]);bridge(z[19],z[20],z[22],1,(z[4]&2)!==0);floor(z[20],128,z[23]);
 for(let k=0;k<2;k++){
  const x=z[24+k],y=z[21+k],col=k?gold:blue;
  px(deep,x-3,y-6,7,6);edge((z[4]&(1<<k))?col:gray,x-3,y-6,7,6);mark(k,x-1,y-5,col);
 }
 const y=z[23]-12;px(gray,122,y,1,12);px(gold,118,y,5,4);px(cream,119,y+1,2);
 const x=z[2]/8,foot=z[3]/8;
 px(deep,x-3,foot-8,7,8);px(ivory,x-2,foot-7,4,3);
 px(z[26]?blue:gold,x-2,foot-4,4,3);px(ivory,x+1,foot-6,1,1);px(gray,x-3,foot-4,2,2);
 if(z[28]>=0&&!pause&&!z[0]){px(deep,43,12,46,9);label(5,45,14,gold);txt('B',77,12,ivory);}
 if(pause||z[0]){
  px(deep,17,18,94,26);edge(z[0]===1?gold:gray,17,18,94,26);
  label(pause?6:z[0]===1?7:z[0]===2?8:9,24,25,z[0]===1?gold:ivory);
  if(z[0]===1)txt(String(z[12]),82,34,blue);
 }
}
