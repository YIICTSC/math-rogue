import {type BeaconFrame,type BeaconInk} from './beaconCore';
export type BeaconScene='cover'|'select'|'board'|'end';
type Tone=readonly [string,string,string,string,string,string];
const mono:Tone=['#191c23','#36404b','#819099','#e1e7dd','#eef3da','#b8c0c4'];
const colors:readonly Tone[]=[
 ['#14292c','#254650','#5b918b','#b0cc9c','#fff2bd','#e1a77f'],
 ['#152938','#244560','#80a5ba','#bdd5b1','#fff3d4','#6fe2c7'],
 ['#242137','#4b3d5c','#978c9d','#d0beb1','#fff3df','#e6a1be'],
 ['#152b35','#35525c','#709f9b','#b0c8af','#fff9d8','#e9bb79'],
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

const j={...glyph,
 'ア':'11111/00001/00110/00100/01000','ン':'10001/01001/00010/00100/11000','ダ':'01011/11110/10010/01010/00100','ー':'00000/00000/11111/00000/00000',
 'ト':'10000/10000/11100/10010/10000','ウ':'00100/11111/10001/00010/01100','ワ':'11111/10001/00001/00010/01100',
 'タ':'01000/11110/10010/01010/00100','つ':'00000/11110/00001/00010/00100','け':'10010/10111/10010/10010/10100',
 'て':'11111/00010/00100/00100/00011','き':'01110/11111/00100/10000/01110','は':'10010/10111/10010/10111/10010',
 'じ':'10001/10010/10000/10001/01110','く':'00010/00100/01000/00100/00010','わ':'01000/01010/11101/01001/01010',
 'か':'01001/11101/01010/10010/10100','ひ':'10001/11011/01001/10001/01110','え':'01110/00000/11110/00100/11011',
 'せ':'01010/11111/01010/01000/00111','ぜ':'01011/11110/01010/01000/01111','ぶ':'01101/00010/10101/00100/10001',
 'ち':'00100/11111/01100/00010/01100','ま':'01110/00100/11111/00100/11011','と':'00001/01010/10100/10000/01111',
 'お':'00100/11110/00101/01110/10101','ん':'01000/01000/11100/10101/10010',
};
const words=[['アンダートウ','UNDERTOW'],['みずの ともしび','CANAL LIGHT'],['ばしょを えらぶ','SELECT CANAL'],
 ['いどう','MOVE'],['ひを つける','LIGHT'],['はじく','RING'],['まつ','WAIT'],['おわる','END TURN'],
 ['もどる','BACK'],['てき','FOG TURN'],['クリア','CLEAR'],['おしまい','GAME OVER'],['やすみ','PAUSE'],
 ['ぜんぶ クリア','ALL CLEAR'],['つよさ','STATS'],['とおれない','BLOCKED'],
] as const;
const letters={...j,'ょ':'00000/00111/00100/01100/00111','さ':'00100/11111/00100/10000/01110','な':'01001/11100/01010/10111/11010','ず':'00101/11110/00100/01100/00100','び':'10011/11010/01001/10001/01110','ば':'10001/11010/10111/10010/11010'};
export const undertowKanaComplete=()=>words.every(([s])=>[...s].every(c=>c===' '||c in letters));
const sprites=[
 ['..##..','..#.#.','.####.','##+#..','.###..','..#.#.'],
 ['.++++.','..###.','.#+##.','.####.','.+##+.','..#.#.'],
 ['..##..','.####.','#@##@#','######','.####.','..++..'],
 ['+....+','.####.','#@##@#','######','.#..#.','..++..'],
];
export function drawBeacon(c:CanvasRenderingContext2D,scene:BeaconScene,f:BeaconFrame|undefined,stage:number,unlocked:number,paused:boolean,mode:BeaconInk,jp:boolean,t:number){
 const [bg,deep,water,reed,pale,gold]=mode==='pocket'?colors[Math.floor(stage/2)%colors.length]:mono;
 const p=(k:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=k;c.fillRect(x|0,y|0,w,h);};
 const edge=(k:string,x:number,y:number,w:number,h:number)=>{p(k,x,y,w);p(k,x,y+h-1,w);p(k,x,y,1,h);p(k,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,k=pale,scale=1)=>{
  if([...s].every(a=>a===' '||a in letters)){
   [...s].forEach((a,i)=>letters[a as keyof typeof letters]?.split('/').forEach((row,j)=>[...row].forEach((t,kx)=>{
    if(t==='1')p(k,x+(i*6+kx)*scale,y+j*scale,scale,scale);
   })));
  }else{c.font=(scale===2?'bold 13px':'7px')+' monospace';c.fillStyle=k;c.textBaseline='top';c.fillText(s,x,y);}
 };
 const w=(n:number,x:number,y:number,k=pale,scale=1)=>txt(words[n][jp?0:1],x,y,k,scale);
 const center=(n:number,y:number,k=1)=>{
  const a=words[n][jp?0:1];w(n,Math.floor((128-a.length*(jp?6*k:k===2?8:4.2))/2),y,pale,k);
 };
 const sprite=(n:number,x:number,y:number,scale=1,spent=false)=>sprites[n].forEach((row,j)=>[...row].forEach((a,i)=>{
  if(a!=='.')p(a==='@'?bg:spent?water:a==='+'?gold:pale,x+i*scale,y+j*scale,scale,scale);
 }));
 p(bg,0,0,128,64);
 if(scene==='cover'||scene==='end'){
  edge(reed,2,2,124,60);edge(deep,4,4,120,56);
  for(let i=0;i<15;i++){p(deep,7+i*8,34+((i*i)%4),7,2);p(water,8+i*8,45+((i*3)%4),6);}
  center(scene==='end'?13:0,11,2);sprite(0,19,36,2);sprite(1,94,36,2);center(1,52);return;
 }
 if(scene==='select'){
  edge(reed,4,4,120,56);center(2,11);
  txt(String(stage+1).padStart(2,'0'),55,27,gold,2);
  for(let i=0;i<8;i++){edge(i<unlocked?pale:deep,21+i*11,48,8,6);if(stage===i)p(gold,23+i*11,50,4,2);}
  return;
 }
 if(!f)return;
 const a=f.a, phase=a[0],sel=a[3],hover=a[24],enemy=phase===4,blink=Math.floor(t/4)%2===0;
 edge(water,2,5,65,51);p(deep,69,0,1,64);
 for(let i=0;i<63;i++){
  const x=3+i%9*7,y=6+Math.floor(i/9)*7,terrain=f.terrain[i],cost=f.cost[i];
  p(deep,x,y);
  if(terrain===1){p(water,x,y+2,7);p(water,x,y+5,7);p(reed,x+1,y+3,5,2);p(bg,x+(i%2?2:5),y+3,1,2);}
  if(terrain===2){p(reed,x+1,y+5,4);p(reed,x+2,y+2,1,3);p(water,x+4,y+1,1,4);}
  if(terrain===3){p(water,x+1,y+3,4);p(reed,x+2,y+1);p(reed,x+5,y+5);}
  if(terrain===4){p(deep,x+1,y+1,6,6);p(water,x+1+(i%2),y+2,4);p(water,x+2,y+5,3);}
  if(terrain===5){p(water,x+1,y+1,6,5);p(bg,x+3,y+1,1,2);p(bg,x+1,y+3,6);}
  if((hover>=2&&phase===0||phase===1)&&cost<127){
   p(hover>=2?gold:pale,x+1,y+1);p(hover>=2?gold:pale,x+5,y+5);
  }
 }
 for(let g=0;g<a[9];g++){
  const q=a[11+g],x=3+q%9*7,y=6+Math.floor(q/9)*7,on=!!(a[10]&(1<<g));
  borderLamp(x,y,on);
 }
 function borderLamp(x:number,y:number,on:boolean){
  edge(on?gold:reed,x+1,y+1,5,5);p(on?gold:reed,x+2,y+5,3);
  if(on){p(pale,x+3,y+2,1,3);p(pale,x+2,y+3,3);}
 }
 f.units.forEach(([x,y,h,,,spent],i)=>{
  if(h<=0)return;sprite(i,4+x*7,7+y*7,1,Boolean(spent));
  if(i===sel&&phase===1)p(gold,5+x*7,11+y*7,4);
  if(enemy&&a[23]===i&&blink)edge(gold,3+x*7,6+y*7,7,7);
 });
 edge(phase===1?gold:pale,3+a[1]*7,6+a[2]*7,7,7);
 txt(String(a[4]).padStart(2,'0')+'/'+String(a[5]).padStart(2,'0'),76,5,water);
 for(let i=0;i<a[9];i++){edge(a[10]&(1<<i)?gold:reed,107+i*6,5,5,5);}
 if(phase===1){
  w(3,74,19);txt(String(f.cost[a[2]*9+a[1]]===127?'--':f.cost[a[2]*9+a[1]]),111,18);
 }else if(phase===2){
  w(a[8]===-2?4:a[8]===-1?6:5,74,20,gold);txt((a[6]+1)+'/'+a[7],91,31);
 }else if(phase===3){w(7,74,20,a[6]===0?gold:reed);w(8,74,34,a[6]===1?gold:reed);}
 else if(phase===4)w(9,74,21,gold);
 else if(phase===7){w(14,74,18);txt('HP '+String(f.units[sel]?.[2]??0),75,29);txt('MOV '+String(f.units[sel]?.[3]??0),75,40);}
 else if(hover>=2){w(9,74,21);}
 const terrain=f.terrain[a[2]*9+a[1]]??0;
 txt('MOV '+(terrain===4||terrain===5?'--':terrain===2?'2':terrain===3?'3':'1'),76,54,water);
 const card=paused?12:phase===5?10:phase===6?11:a[18]===7&&blink?15:-1;
 if(card>=0){p(bg,15,23,98,18);edge(gold,15,23,98,18);center(card,29);}
}
