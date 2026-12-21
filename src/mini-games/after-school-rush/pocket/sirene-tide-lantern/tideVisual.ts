import {TIDE_LEVELS,type TideFrame,type TideInk} from './tideCore';
export type TideScene='cover'|'select'|'dive'|'end';
const copy=[['シレーヌ','SIRENE'],['しおびの うみ','TIDE LANTERN'],['もぐる','DIVE'],['えらぶ','SELECT'],['ためる','CHARGE'],['クリア','CLEAR'],['おしまい','TRY AGAIN'],['おやすみ','PAUSED'],['ぜんぶ クリア','ALL CLEAR'],['かね','BELL']] as const;
const kana:Record<string,string>={
 'シ':'10001/01001/10010/00100/11000','レ':'10000/10000/10001/10010/11100',
 'ー':'00000/00000/11111/00000/00000','ヌ':'11111/00001/01110/00100/11011',
 'し':'10000/10000/10000/10001/01110','お':'01001/11100/01110/01001/10110',
 'び':'10011/11011/01000/10001/01110','の':'01110/10101/10101/11001/00010',
 'う':'00110/00000/01110/10001/00110','み':'01110/00010/11111/10101/10010',
 'も':'01000/11100/11100/01001/00110','ぐ':'01110/00101/01010/00100/00010',
 'る':'01110/00010/11110/10101/01110','え':'01110/00000/11110/00100/11011','ら':'01110/10000/11110/00001/01110','ぶ':'01101/00010/10101/00100/10001',
 'た':'01000/11110/01011/01000/10011','め':'01010/01111/10101/11001/10010',
 'ク':'00100/01111/10001/00010/01100','リ':'10010/10010/00010/00100/01000','ア':'11111/00001/00110/00100/01000',
 'ま':'01110/00100/11111/00100/11011','い':'10001/10001/10001/10100/01000',
 'や':'01010/11111/01001/01000/00100','す':'00100/11111/00100/01100/00100',
 'ぜ':'10011/10100/11110/10100/01110','ん':'01000/01000/11100/10101/10010',
 'か':'01001/11101/01010/10010/10100','ね':'01000/01110/11001/01011/01101'
};
export const allTideKana=()=>copy.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(kana,c)));
const spr={
 suit:['..2222...','.211122..','2111112..','221112222','.2222200.','..2022...','.220020..','22000022.'],
 urchin:['..3.3..','3.333.3','.30003.','3302033','.30003.','3.333.3','..3.3..'],
 fish:['22...','22332','33313','22332','22...'],
 bell:['..333..','.31113.','.31113.','3111113','3333333','...3...','..323..'],
} as const;
const shines=[['#142536','#24394a','#567889','#a2bebf','#eaf8eb','#f9dc9b'],['#122b42','#164761','#408d93','#9ce0cd','#efffe4','#f8ca7e'],
 ['#272b4a','#40355f','#6765a0','#a8bcf0','#f6f0ff','#f1b4be'],['#142e36','#205253','#4f8f79','#aadbb2','#f5ffe4','#ffc472'],
 ['#282742','#41375c','#805e94','#d9a7cf','#fff5e4','#eecc85']] as const;
export function drawTide(c:CanvasRenderingContext2D,scene:TideScene,st:TideFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:TideInk,jp:boolean,anim:number,trial=false,untimedTrial=false){
 const [deep,sea,rock,mist,light,sun]=shines[ink==='original'?0:1+stage%4];
 const r=(col:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const block=(col:string,x:number,y:number,w:number,h:number)=>{r(col,x,y,w);r(col,x,y+h-1,w);r(col,x,y,1,h);r(col,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,col:string=light)=>{c.font='bold 6px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 const word=(n:number,x:number,y:number,col:string=light,mag=1)=>{
  if(!jp){txt(copy[n][1],x,y,col);return;}
  for(const ch of copy[n][0]){
   if(ch!==' ')kana[ch]?.split('/').forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='1')r(col,x+i*mag,y+j*mag,mag,mag);}));
   x+=ch===' '?3*mag:6*mag;
  }
 };
 const draw=(s:readonly string[],x:number,y:number,m=1)=>{
  s.forEach((row,j)=>[...row].forEach((a,i)=>{if(a!=='.')r([deep,mist,light,sun][Number(a)],x+i*m,y+j*m,m,m);}));
 };
 r(deep,0,0,128,64);
 for(let j=0;j<7;j++){r(sea,0,12+j*7,128,j>2?2:1);}
 for(let i=0;i<25;i++){const x=(i*37-Math.floor(anim/(2+i%3))+51200)%128,y=16+(i*11+Math.floor(anim/19))%44;r(i%5===0?mist:rock,x,y,i%7===0?2:1);}
 for(let i=0;i<16;i++){const x=i*8;r(rock,x,61-(i*3+stage)%4,8,4+(i*3+stage)%4);if(i%3===0){r(sea,x+2,51-i%3*2,1,10);r(sea,x+2,52,4);r(sea,x+2,55,3);}}
 if(scene==='cover'||scene==='end'){
  for(let i=0;i<8;i++)r(rock,94+i*3,19+i*4,2,1);
  draw(spr.suit,93,34,2);draw(spr.bell,103,10,2);
  for(let i=0;i<3;i++){block(mist,88+i*5,37-i*5,3,3);}
  block(rock,4,6,82,50);r(deep,5,7,80,48);
  word(scene==='end'?8:0,10,15,sun,2);word(1,10,31,light);txt('A',11,45,sun);word(2,23,45);
  return;
 }
 if(scene==='select'){
  r(deep,5,6,118,49);block(rock,5,6,118,49);word(3,15,13,sun);
  for(let i=0;i<TIDE_LEVELS;i++){const x=15+i*11,y=29;r(i===stage?sun:deep,x,y,8,9);block(i===stage?light:rock,x,y,8,9);txt(''+(i+1),x+2,y+1,i===stage?deep:i<unlocked?light:rock);}
  txt('<  A    B  >',32,44,mist);return;
 }
 if(!st)return;
 const [phase,t,x,y,hp,open,charge,charging,,,,,score,,,sonar,waveX,waveY,waveTier,waveAge,,pearls,,,invuln,,finish]=st.a;
 for(const [i,[gx,gy,need]] of st.gates.entries())if(need){
  const passed=!!(open&(1<<i));
  if(!passed){r(rock,gx-2,13,3,48);for(let k=15;k<56;k+=7)r(sea,gx-1,k,2,4);}
  else {r(mist,gx-3,15,4,4);r(mist,gx-3,57,4,4);}
  if(passed){r(light,gx-3,gy+1,2,1);r(light,gx-1,gy-2,1,3);}else{
   r(deep,gx-5,gy-6,10,13);block(sun,gx-5,gy-6,10,13);
   for(let j=0;j<need;j++)r(light,gx-3,gy-4+j*3,5,1);
   if(sonar)r(rock,0,gy,Math.max(0,gx-6),1);
  }
 }
 for(let i=0;i<3;i++)if(!(pearls&(1<<i))){
  const py=i===1?20:(i===0?26:52)-st.a[25]%3*2,px=21+i*34;
  r(light,px,py-2,1,5);r(mist,px-2,py,5,1);r(sun,px,py);
 }
 st.hazards.forEach(([hx,hy,visible],i)=>{if(visible)draw(i===0?spr.urchin:spr.fish,hx-3,hy-3);});
 draw(spr.bell,112,finish-4);
 if(waveAge){
  const raid=3+waveTier;
  block(sun,waveX-raid,waveY-raid,raid*2,raid*2);r(light,waveX-1,waveY-1,3,3);r(mist,waveX-raid-5,waveY-1,3,1);
 }
 if(!invuln||t%5<3)draw(spr.suit,x-4,y-4);
 if(charging&&charge){for(let i=0;i<charge;i++)block(light,x+6+i*2,y-5-(i%2)*3,3,3);}
 r(deep,0,0,128,12);r(rock,0,11,128);
 for(let i=0;i<4;i++){block(i<hp?light:rock,3+i*5,3,4,5);if(i<hp)r(mist,4+i*5,4,2,3);}
 word(4,28,3);for(let i=0;i<4;i++){block(rock,62+i*6,3,5,5);if(i<charge)r(sun,63+i*6,4,3,3);}
 const left=Math.max(0,Math.ceil(((st.a[27]?540:1500)-t)/30));
 if(!untimedTrial)txt(String(left).padStart(2,'0')+'s',112,3,left<=5?sun:light);
 txt(('00'+score).slice(-3),89,3,mist);
 if(paused||phase){r(deep,26,22,76,23);block(phase===1?sun:mist,26,22,76,23);
  word(paused?7:phase===1?5:6,44,28,phase===1?sun:light);
  if(!paused&&!trial){txt('A',45,37);txt('B',75,37);}
 }
}
