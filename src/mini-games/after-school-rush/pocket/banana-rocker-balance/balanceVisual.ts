import {BALANCE_STAGES,type BalanceInk} from './balanceCore';
export type BalanceScene='cover'|'select'|'work'|'end';
type Theme=readonly [string,string,string,string,string,string,string];
const mono:Theme=['#161b25','#293140','#485466','#848f9e','#e2e8e0','#f8f5d7','#c4c2ac'];
const theme:readonly Theme[]=[
 ['#162831','#21434b','#3b6580','#82a1a0','#e9f2d7','#fbdb83','#e88a79'],
 ['#283332','#354d50','#41666c','#8fb5a7','#eef4d7','#f7dc92','#e99276'],
 ['#2c263a','#423d58','#666081','#ada1a5','#f6e8ec','#fee29a','#e892a6'],
];
const copy=[["バナナロッカー","BANANA ROCKER"],["バランス こうぼう","BALANCE LAB"],["えらぶ","SELECT"],["ひだり","LEFT"],["みぎ","RIGHT"],["ブレーキ","BRAKE"],["てん","PTS"],["クリア","CLEAR"],["おしまい","GAME OVER"],["やすみ","PAUSE"],["ぜんぶ クリア","ALL CLEAR"],["つぎ","NEXT"],["あぶない","CAUTION"],["かたむけ","LEAN"]] as const;
const glyphs:Record<string,string>={
 "バ": "10011/10010/01001/01001/10000",
 "ナ": "00100/11111/00100/00100/01000",
 "ロ": "11111/10001/10001/10001/11111",
 "ッ": "00000/10101/00001/00010/01100",
 "カ": "00100/11111/00101/01001/10010",
 "ー": "00000/00000/11111/00000/00000",
 "ラ": "11111/00000/11111/00010/01100",
 "ン": "10001/01001/00010/00100/11000",
 "ス": "11110/00010/00100/01010/10001",
 "こ": "11110/00000/00000/10000/01111",
 "う": "00110/00000/01110/10001/00110",
 "ぼ": "10011/11110/10010/10111/10110",
 "え": "01110/00000/11110/00100/11011",
 "ら": "01110/10000/11110/00001/01110",
 "ぶ": "01101/00010/10101/00100/10001",
 "ひ": "10001/11011/01001/10001/01110",
 "だ": "01011/11100/01011/10000/10011",
 "り": "10010/10010/01010/00010/00100",
 "み": "01110/00010/11111/10101/10010",
 "ぎ": "01101/00110/11111/00100/01110",
 "ブ": "00011/11110/00001/00010/01100",
 "レ": "10000/10000/10001/10010/11100",
 "キ": "00100/11111/00100/11111/00100",
 "て": "11111/00010/00100/00100/00011",
 "ん": "01000/01000/11100/10101/10010",
 "ク": "00100/01111/10001/00010/01100",
 "リ": "10001/10001/01010/00010/00100",
 "ア": "11111/00001/00110/00100/01000",
 "お": "00100/11110/00101/01110/10101",
 "し": "10000/10000/10000/10001/01110",
 "ま": "01110/00100/11111/00100/11011",
 "い": "10001/10001/10001/10100/01000",
 "や": "01010/11111/01001/01000/00100",
 "す": "00100/11111/00100/01100/00100",
 "ぜ": "10011/10100/11110/10100/01110",
 "つ": "00000/11110/00001/00010/00100",
 "あ": "00100/11111/00100/11111/10101",
 "な": "01001/11100/01010/10111/11010",
 "か": "01001/11101/01010/10010/10100",
 "け": "10010/10111/10010/10010/10100",
 "た": "01000/11110/01011/01000/10011",
 "む": "01010/11101/01000/11101/11011"
};
export const allBalanceKana=()=>copy.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(glyphs,c)));
const fruit=[
 '................aa......','...eee.........aeea.....','..eefee........addea....','..eefffa......afdda.....',
 '...efffda....affdaa.....','....effdda..affeea......','.....effddaaaffda.......','......efffdfffda........',
 '.......afffffdaa........','.........aaaaa..........',
];
export function drawBalance(c:CanvasRenderingContext2D,scene:BalanceScene,a:number[]|undefined,stage:number,unlocked:number,paused:boolean,ink:BalanceInk,kana:boolean,clock:number){
 const [bg,panel,beam,line,white,gold,red]=ink==='pocket'?theme[Math.floor(stage/3)%3]:mono;
 const p=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const box=(col:string,x:number,y:number,w:number,h:number)=>{p(col,x,y,w);p(col,x,y+h-1,w);p(col,x,y,1,h);p(col,x+w-1,y,1,h);};
 const roman=(q:string,x:number,y:number,col=white,s=6)=>{c.font=s+'px monospace';c.fillStyle=col;c.textBaseline='top';c.fillText(q,x,y);};
 const label=(i:number,x:number,y:number,col=white,m=1)=>{
  if(!kana){roman(copy[i][1],x,y,col,m*6);return;}
  [...copy[i][0]].forEach((k,j)=>glyphs[k]?.split('/').forEach((row,dy)=>[...row].forEach((b,dx)=>{if(b==='1')p(col,x+(j*6+dx)*m,y+dy*m,m,m);})));
 };
 const star=(x:number,y:number,col=gold)=>{p(col,x-2,y,5);p(col,x,y-2,1,5);};
 const arrow=(x:number,y:number,dir:number,col=gold)=>{
  p(col,x-6,y,13,2);for(let i=0;i<5;i++)p(col,x+dir*(6-i),y-i,1,i*2+2);
 };
 const banana=(deg:number,x:number,y:number,m=1)=>{
  c.save();c.translate(x,y);c.scale(m,m);c.rotate(deg*Math.PI/180);
  p(beam,-14,0,28,2);p(white,-1,-1,3,3);
  const colors:Record<string,string>={a:beam,d:line,e:gold,f:white};
  fruit.forEach((row,j)=>[...row].forEach((k,i)=>{if(k!=='.')p(colors[k],i-12,j-11);}));
  c.restore();
 };
 p(bg,0,0,128,64);
 for(let y=1;y<55;y+=7)for(let x=3;x<126;x+=9)p(panel,x,y);
 if(scene!=='work'||!a){
  for(let i=0;i<7;i++){p(beam,5+i*18,48,5,16);p(line,1+i*18,48,11);}
  box(line,3,4,122,43);
  if(scene==='cover'){
   label(0,9,9,white,2);label(1,9,25,gold);
   star(119,10);star(108,28);banana((clock%8<4?-1:1)*7,91,40,1.4);
   roman('A  >',9,37);
  }else if(scene==='select'){
   label(2,9,9);roman(String(stage+1).padStart(2,'0')+' / '+BALANCE_STAGES,9,19,gold);
   for(let i=0;i<BALANCE_STAGES;i++){box(i===stage?gold:beam,8+i*12,30,9,7);if(i<unlocked)p(i===stage?white:line,11+i*12,32,3,3);}
  }else{
   label(10,9,9,white,2);for(let i=0;i<BALANCE_STAGES;i++)star(10+i*13,32);banana(0,65,49);
  }
  return;
 }
 const phase=a[0],energy=a[5],angle=a[6],threshold=a[15],danger=Math.abs(angle)*100/threshold>=65||energy>=8200;
 p(panel,0,0,128,13);p(beam,0,12,128);label(6,3,3);roman(a[7]+'/'+a[9],22,2,white,8);
 roman(a[26]+'/'+a[10],105,3,white);
 if(phase===0){label(13,46,20);arrow(28,29,-1);arrow(99,29,1);}
 else if(phase<3){
  arrow(a[4]===-1?20:108,26,a[4]||1,a[24]?white:gold);
  label(danger||a[25]?5:a[4]===-1?3:4,49,16,danger?red:white);
  if(a[24])star(a[4]===-1?31:97,20,white);
 }
 p(line,54,48,20,2);p(beam,56,45,16,3);p(beam,61,37,5,9);p(white,63,35,1,12);
 banana(angle,64,36,1.5);
 box(line,16,53,96,9);p(beam,18,55,92,5);
 const n=Math.min(92,energy*92/15000);
 if(n>0)p(danger?red:gold,18,55,n,5);
 // Etched warning bars remain distinguishable in greyscale.
 for(const x of [69,83,99]){p(bg,x,53,1,9);p(white,x+1,54,1,1);}
 if(danger){p(red,117,52,2,8);p(white,117,60,2,2);p(red,9,52,2,8);p(white,9,60,2,2);}
 if(phase>=3||paused){
  p(bg,18,16,92,33);box(gold,18,16,92,33);label(paused?9:phase===3?7:8,27,21,white,2);
  if(!paused){if(phase===3)label(11,28,36,gold);roman(phase===3?'A '+a[7]:'A / B',51,36,gold,7);}
 }
}
