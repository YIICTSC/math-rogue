import {LIGHTS_LEVELS,type LightsFrame,type LightsInk} from './lightsCore';
export type LightsScene='cover'|'select'|'board'|'end';
type Colors=readonly [string,string,string,string,string,string];
const mono:Colors=['#202535','#303849','#8b97a6','#e6edf1','#fefff4','#b5c8cd'];
const pocket:Colors=['#234457','#385f72','#78a3ab','#d6eeec','#fff8e7','#f2b582'];
const sparks=[['#4c785d','#b9ec88'],['#99674a','#ffd986'],['#427c96','#b6edf6'],['#7a5d8d','#eed1f7']] as const;
const words=[["ファンタジーランページ","FANTASY RAMPAGE"],["しせいの リレー","FOUR LIGHTS"],["えらぶ","SELECT"],["あなた","YOU"],["あいて","RIVAL"],["ひきわけ","TIE"],["かち","WIN"],["まけ","LOSE"],["クリア","CLEAR"],["やすみ","PAUSE"],["つぎ","NEXT"],["しるし","RUNE"],["ゆうり","LEAD"],["ぜんぶ クリア","ALL CLEAR"]] as const;
const glyphs:Record<string,string>={
 "フ": "11111/00001/00010/00100/11000",
 "ァ": "00000/11111/00101/00110/01000",
 "ン": "10001/01001/00010/00100/11000",
 "タ": "00100/01111/10101/00010/01100",
 "ジ": "10011/01001/10001/00010/11100",
 "ー": "00000/00000/11111/00000/00000",
 "ラ": "11111/00000/11111/00010/01100",
 "ペ": "00011/01001/10111/00010/00001",
 "し": "10000/10000/10000/10001/01110",
 "せ": "01010/11111/01010/01000/00111",
 "い": "10001/10001/10001/10100/01000",
 "の": "01110/10101/10101/11001/00010",
 "リ": "10010/10010/00010/00100/01000",
 "レ": "10000/10000/10001/10010/11100",
 "え": "01110/00000/11110/00100/11011",
 "ら": "01110/10000/11110/00001/01110",
 "ぶ": "01101/00010/10101/00100/10001",
 "あ": "00100/11111/00100/11111/10101",
 "な": "01001/11100/01010/10111/11010",
 "た": "01000/11110/01011/01000/10011",
 "て": "11111/00010/00100/01000/00110",
 "ひ": "10001/11011/01001/10001/01110",
 "き": "01110/11111/00100/10000/01110",
 "わ": "01000/01010/11101/01001/01010",
 "け": "10010/10111/10010/10010/10100",
 "か": "01001/11101/01010/10010/10100",
 "ち": "00100/11111/01100/00010/01100",
 "ま": "01110/00100/11111/00100/11011",
 "ク": "00100/01111/10001/00010/01100",
 "ア": "11111/00001/00110/00100/01000",
 "や": "01010/11111/01001/01000/00100",
 "す": "00100/11111/00100/01100/00100",
 "み": "01110/00010/11111/10101/10010",
 "つ": "00000/11110/00001/00010/00100",
 "ぎ": "01101/00110/11111/00100/01110",
 "る": "01110/00010/11110/10101/01110",
 "ゆ": "00100/10101/11111/10101/00110",
 "う": "00110/00000/01110/10001/00110",
 "り": "10010/10010/01010/00010/00100",
 "ぜ": "10011/10100/11110/10100/01110",
 "ん": "01000/01000/11100/10101/10010"
};
export const allLightsKana=()=>words.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(glyphs,c)));
const emblems=[
 ['..1..','..11.','11111','.111.','..1..'],
 ['1.1.1','.111.','11111','.111.','1.1.1'],
 ['.111.','11...','..111','11...','.111.'],
 ['..1..','.101.','10101','.101.','..1..'],
];
const mask=[
 ['..111..','.22322.','.23232.','..222..','.33333.','3.333.3','..3.3..'],
 ['...1...','..111..','.22222.','.23232.','..222..','3.333.3','..333..'],
 ['.1...1.','.11111.','1222221','.23232.','..222..','.33333.','.3...3.'],
 ['..111..','.11211.','1222221','.23232.','..222..','.33333.','..3.3..'],
];
export function drawLights(c:CanvasRenderingContext2D,scene:LightsScene,f:LightsFrame|undefined,stage:number,unlocked:number,stop:boolean,ink:LightsInk,kana:boolean,clock:number){
 const [bg,base,mid,pale,white,accent]=ink==='pocket'?pocket:mono;
 const sw=(i:number):readonly [string,string]=>ink==='pocket'?sparks[i]:[base,white];
 const p=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(col:string,x:number,y:number,w:number,h:number)=>{p(col,x,y,w);p(col,x,y+h-1,w);p(col,x,y,1,h);p(col,x+w-1,y,1,h);};
 const text=(s:string,x:number,y:number,col=white,sz=7)=>{c.font='bold '+sz+'px monospace';c.fillStyle=col;c.textBaseline='top';c.fillText(s,x,y);};
 const word=(i:number,x:number,y:number,col=white,m=1)=>{
  if(!kana){text(words[i][1],x,y,col,m*6);return;}
  [...words[i][0]].forEach((q,j)=>glyphs[q]?.split('/').forEach((r,d)=>[...r].forEach((b,k)=>{if(b==='1')p(col,x+(j*6+k)*m,y+d*m,m,m);})));
 };
 const icon=(i:number,x:number,y:number,ink:string,m=1)=>emblems[i]?.forEach((r,j)=>[...r].forEach((b,k)=>{if(b==='1')p(ink,x+k*m,y+j*m,m,m);}));
 const sprite=(s:number,v:number,x:number,y:number)=>{
  const tone=[bg,mid,sw(s)[0],sw(s)[1]];
  mask[s].forEach((r,j)=>[...r].forEach((a,k)=>{if(a!=='.')p(tone[Number(a)],x+k*2,y+j*2,2,2);}));
  if(v>=4){p(white,x+12,y-1,2,2);p(white,x+10,y,6,1);}
 };
 p(bg,0,0,128,64);
 for(let y=0;y<64;y+=8)for(let x=((y/8)%2)*5;x<128;x+=10)p(base,x,y,4,1);
 if(scene!=='board'||!f){
  p(base,4,4,120,46);edge(mid,4,4,120,46);p(mid,4,49,120);
  if(scene==='cover'){
   word(0,10,9);word(1,10,21,accent);
   for(let i=0;i<4;i++){const x=12+i*28;edge(sw(i)[1],x,32,21,22);p(sw(i)[0],x+2,34,17,18);icon(i,x+6,38,sw(i)[1],2);}
   text('A   >',10,57,pale);
  }else if(scene==='select'){
   word(2,10,10,white,2);text(String(stage+1).padStart(2,'0')+' / '+LIGHTS_LEVELS,10,24,accent);
   for(let i=0;i<LIGHTS_LEVELS;i++){const x=8+i*12;edge(i===stage?white:mid,x,36,9,7);if(i<unlocked)p(sw(i%4)[1],x+3,38,3,3);}
  }else{
   word(13,10,10,white,2);for(let i=0;i<LIGHTS_LEVELS;i++)icon(i%4,11+i*12,36,sw(i%4)[1]);
  }
  return;
 }
 const a=f.a,show=a[0]!==0,r=Math.min(a[1],a[2]-1),slot=a[4],values=f.preview[slot];
 const mine=show?a[14]:f.hand[slot][0],rival=show?a[15]:f.hand[r][1],field=show?a[16]:f.hand[r][2],lead=show?a[21]:a[6];
 const ownPower=show?a[17]:values[0],oppPower=show?a[18]:values[1],tie=show?a[20]:values[3];
 const left=f.cards[mine],right=f.cards[rival];
 const card=(id:number,value:number,x:number,hot:boolean)=>{
  const [s,raw,ability]=f.cards[id], [deep,glow]=sw(s);
  p(base,x,14,36,34);p(deep,x+2,16,32,30);edge(hot?white:glow,x,14,36,34);p(bg,x+2,39,32,7);
  icon(s,x+4,18,glow);sprite(s,id%6,x+13,22);text(String(value),x+26,17,white,9);
  text(String(raw)+(ability>1?' !!':ability>0?' !':' -'),x+4,40,glow,6);
 };
 p(base,0,0,128,11);
 word(3,2,3,pale);text(a[7]+'/'+a[3],23,2);word(4,91,3,pale);text(String(a[8]),115,2);
 icon(field,54,3,sw(field)[1]);text((a[1]+1>a[2]?a[2]:a[1]+1)+'/'+a[2],64,2,pale);
 if(mine>=0&&rival>=0){card(mine,ownPower,9,show?!!a[19]:!!values[2]);card(rival,oppPower,83,show?!a[19]:!values[2]);}
 if(tie)word(5,52,17,accent);
 else if(show)word(a[19]?6:7,57,17,a[19]?white:accent);
 if(a[26]||tie){
  text((left[0]===field?'+1':' 0')+' '+(right[0]===field?'+1':' 0'),45,25,pale,6);
  const lose=(a:number[],b:number[])=>a[0]!==b[0]&&b[2]>0?(b[2]===1?'-1':'-2'):' 0';
  text(lose(left,right)+' '+lose(right,left),45,33,accent,6);
 }
 word(12,53,39,pale);p(lead?white:accent,lead?44:81,42,3,3);
 p(base,0,51,128,13);
 for(let k=0;k<a[2];k++){const x=7+k*14,used=!!(a[5]&(1<<k)),code=f.cards[f.hand[k][0]];
  if(used){edge(mid,x,54,10,8);p(mid,x+4,57,2,2);}
  else{edge(k===slot?white:sw(code[0])[1],x,54,10,8);icon(code[0],x+2,55,sw(code[0])[1]);}
 }
 if(a[0]>=2||stop){
  p(bg,22,15,84,28);edge(accent,22,15,84,28);word(stop?9:a[0]===2?8:7,30,20,white,2);
  if(!stop){word(10,30,33,accent);text('A '+a[7]+'/'+a[2],59,33);}
 }
}
