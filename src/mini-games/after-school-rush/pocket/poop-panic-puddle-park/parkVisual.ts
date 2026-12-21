import type {ParkFrame} from './parkCore';
export type ParkPalette='original'|'pocket';
export type ParkScene='cover'|'select'|'yard';
type Hue=string;
type Scheme=readonly [Hue,Hue,Hue,Hue,Hue,Hue,Hue,Hue];
const mono:Scheme=['#1a272b','#31464b','#456565','#586b64','#a0aeb0','#dbe7e7','#f0fcf4','#dce1c3'];
const seasons:readonly Scheme[]=[
 ['#192c33','#244448','#396852','#6b764c','#b5ae63','#e1e9a2','#fff6d8','#ffc382'],
 ['#1a3039','#2c5455','#397875','#51887d','#97bbb7','#bce7d8','#edfff1','#ffe09e'],
 ['#2d272d','#61443d','#8a5c44','#956950','#ce9a76','#ffd0a3','#fff4d8','#fbd26d'],
 ['#1c2e3d','#324857','#42656c','#58787e','#929fa6','#d5e5e5','#f5fff6','#fdcd9b'],
 ['#273043','#434963','#5e6077','#85718a','#c095a4','#e8bbcf','#fff3d8','#ffd48b'],
 ['#212b2a','#3b4c3d','#5d704d','#746e3e','#b0ad72','#e5e0a3','#fff4d3','#ffcf8f']
];
const swatches:readonly (readonly [Hue,Hue])[]=[['#9b4266','#fff2ec'],['#397b87','#e5fff5'],['#987345','#ffeaba']];
const words=[
 ['おそうじとうばん','PUDDLE PARK CREW'],['どうぶつひろば','ANIMAL PARK'],['えらぶ','SELECT'],
 ['きれい','CLEAN'],['のこり','LEFT'],['ちらかり','MESS'],['やすみ','PAUSE'],['おそうじ','SWEEP'],
 ['クリア','CLEAR'],['またこんど','TRY AGAIN'],['あとすこし','SO CLOSE'],['そばへ','GO NEAR'],['ミニ','MINI'],['つぎ','NEXT']
] as const;
const glyphs:Readonly<Record<string,string>>={
 'お':'01001/11100/01010/11101/01010','そ':'01110/00100/11111/00100/00111','う':'00110/00000/01110/10001/00110',
 'じ':'10011/10001/10000/10001/01110','と':'01100/01000/00110/01000/00111','ば':'10011/10000/10111/10100/01111',
 'ん':'01000/01000/11100/10101/10010','ど':'01011/01000/00110/01000/00111','ぶ':'01101/00010/10101/00100/10001',
 'つ':'00000/11110/00001/00010/00100','ひ':'10001/11011/01001/10001/01110','ろ':'01110/00010/00100/01110/00001',
 'え':'01110/00000/11110/00100/11011','ら':'01110/10000/11110/00001/01110','き':'01110/11111/00100/10000/01110',
 'れ':'01000/11010/01101/01001/10010','い':'10001/10001/10001/10100/01000','の':'01110/10101/10101/11001/00010',
 'こ':'11110/00010/00000/10000/01111','り':'10010/10010/01010/00010/01100','ち':'00100/11111/01100/00010/01100',
 'か':'01001/11101/01010/10010/10100','や':'01010/11111/01001/01000/00100','す':'00100/11111/01100/00100/01100',
 'み':'01110/00010/11111/10101/10010','ク':'00100/01111/10001/00010/01100','リ':'10010/10010/00010/00100/11000',
 'ア':'11111/00001/00110/00100/01000','ま':'01110/00100/11111/00100/11011','た':'01000/11110/01011/01000/10011',
 'あ':'00100/11111/00100/11111/10101','し':'10000/10000/10000/10001/01110','へ':'00000/00100/01010/10001/00000',
 'ミ':'11100/00010/11000/00110/00001','ニ':'00000/01110/00000/00000/11111','ぎ':'01101/00110/11111/00100/01110'
};
export const parkHasAllKana=()=>words.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(glyphs,c)));
const beasts=[
 [ '...2.2...', '...2.2...', '..22222..', '..21212..', '..23232..', '..22222..', '...333...', '..3...3..' ],
 [ '....22...', '...2123..', '...22222.', '..222222.', '..222222.', '..33333..', '...3.3...' ],
 [ '..2...2..', '..22.22..', '...333...', '..31213..', '..33333..', '.2222222.', '.2222222.', '..2...2..' ],
 [ '..2.2....', '..2323...', '.232323..', '.222222..', '.212123..', '..33332..', '...222...' ],
 [ '..22..22.', '.2223322.', '..31113..', '..33233..', '...333...', '..222222.', '..22222..', '...2.2...' ],
 [ '...22....', '..2112...', '.222223..', '.2222333.', '..222333.', '...333..3', '...3.3...' ]
] as const;
const keeper=[
 '..333..','.33333','.22222','.21212','..222..','.31313','3131313','.13331.','..131..','.11.11.'
] as const;
const debris=[
 ['..22...','.2112..','211112.','2111112','.211112','..2222.'],
 ['....22.','...212.','..2112.','.2112..','2112...','.22....'],
 ['.1...1.','.11.11.','..232..','.22322.','..232..','.11.11.']
] as const;
export function drawPark(ctx:CanvasRenderingContext2D,scene:ParkScene,f:ParkFrame,level:number,unlocked:number,localPause:boolean,help:boolean,ink:ParkPalette,kana:boolean,reduce:boolean){
 const [back,grass,elev,trail,fence,mist,ivory,gold]=ink==='original'?mono:seasons[level%6];
 const color=ink==='pocket';
 const rect=(h:Hue,x:number,y:number,w=1,k=1)=>{ctx.fillStyle=h;ctx.fillRect(Math.round(x),Math.round(y),w,k);};
 const frame=(h:Hue,x:number,y:number,w:number,k:number)=>{rect(h,x,y,w);rect(h,x,y+k-1,w);rect(h,x,y,1,k);rect(h,x+w-1,y,1,k);};
 const type=(s:string,x:number,y:number,h:Hue=ivory,px=6)=>{ctx.font='bold '+px+'px monospace';ctx.fillStyle=h;ctx.textBaseline='top';ctx.fillText(s,x,y);};
 const label=(id:number,x:number,y:number,h:Hue=ivory)=>{if(!kana){type(words[id][1],x,y,h);return;}
  [...words[id][0]].forEach((q,j)=>glyphs[q]?.split('/').forEach((line,yy)=>[...line].forEach((v,xx)=>{if(v==='1')rect(h,x+j*6+xx,y+yy);})));};
 const sprite=(grid:readonly string[],x:number,y:number,tones:readonly Hue[],m=1,mirror=false)=>{
  grid.forEach((line,j)=>[...line].forEach((v,i)=>{if(v!=='.')rect(tones[Number(v)],x+(mirror?line.length-1-i:i)*m,y+j*m,m,m);}));
 };
 const animal=(id:number,x:number,y:number,large=false)=>sprite(beasts[id%6],x,y,[back,back,mist,ivory],large?2:1);
 function trunk(x:number,y:number){rect(trail,x+2,y+4,3,7);rect(elev,x,y+1,7,6);rect(fence,x+1,y,5,5);rect(mist,x+2,y+1);}
 function hedge(x:number,y:number,d:number){
  for(let i=0;i<d;i+=6){rect(elev,x+i,y,4,3);rect(fence,x+i+2,y+1,3,2);}
 }
 rect(grass,0,0,128,64);
 for(let y=15;y<64;y+=5)for(let x=4+(y%2)*3;x<126;x+=8){rect(elev,x,y,3);rect(back,x+1,y+1);}
 if(scene!=='yard'){
  rect(back,6,4,116,55);frame(fence,6,4,116,55);
  if(scene==='cover'){
   rect(trail,10,27,108,24);hedge(12,25,103);hedge(12,51,103);
   animal(0,19,31,true);animal(1,53,33,true);animal(4,88,31,true);
   label(0,16,10,gold);label(1,21,18,ivory);type('A     >',85,53,mist);return;
  }
  label(2,14,13,gold);type(String(level+1)+' / 6',91,13,ivory);
  for(let i=0;i<6;i++){const x=12+i*18;
   frame(i===level?gold:mist,x,25,15,19);rect(i<unlocked?elev:back,x+1,26,13,17);
   animal(i,x+3,30);if(i>=unlocked){rect(back,x+1,26,13,6);type('-',x+7,27,mist);}
  }
  type('A   >     B   <',29,49,gold);return;
 }
 rect(trail,5,34,118,13);rect(trail,47,18,18,40);rect(fence,5,34,116);rect(elev,8,46,113);
 hedge(9,16,106);hedge(9,57,106);
 for(const [i,x] of [9,18,108,116].entries())trunk(x,18+(i%2)*22);
 for(let i=0;i<3;i++){
  const x=23+i*37, base= i%2?45:19;
  const offset=reduce?0:Math.floor(f.tick/39)%9;
  animal(level+i,x+(i%2?8-offset:offset),base);
 }
 frame(mist,3,14,122,46);
 for(const q of f.items)if(q.live){
  const [dark,bright]=color?swatches[q.kind]:[back,ivory];
  const x=q.x-3,y=q.y-3;
  rect(back,x+1,y+6,5);sprite(debris[q.kind],x,y,[back,dark,bright,gold]);
  rect(ivory,x+3,y-1,1,1);
 }
 const gathered=f.lastPick>=0?f.tick-f.lastPick:60;
 if(gathered<18&&!reduce){
  for(const [dx,dy] of [[0,-7],[-6,0],[5,1],[0,6]]){
   const scale=1+(gathered>8?1:0);
   rect(gold,f.lastX+dx*scale,f.lastY+dy*scale,2);rect(ivory,f.lastX+dx*scale+1,f.lastY+dy*scale-1);
  }
 }
 rect(back,f.x-4,f.y+3,9,2);sprite(keeper,f.x-3,f.y-6,[back,grass,mist,gold],1,f.face===0);
 // HUD: main target and floor timer, plus count/ticks even without color.
 rect(back,0,0,128,13);rect(mist,3,11,122);
 label(3,4,3,ivory);type(String(f.clean)+'/'+f.goal,27,3,gold,7);
 if(f.limit){label(4,52,3,ivory);type(String(Math.max(0,Math.ceil((f.limit-f.tick)/60))).padStart(2,'0'),73,3,gold,7);}
 for(let i=0;i<f.cap;i++){const x=94+i*4;frame(mist,x,3,3,5);if(i<f.pending)rect(ivory,x+1,4,1,3);}
 if(f.brief)label(12,110,53,gold);
 if(f.chain>=2&&gathered<92){rect(back,6,49,17,7);type('×'+f.chain,7,50,gold);}
 if(help||localPause||f.phase!==0){
  rect(back,22,23,84,26);frame(gold,22,23,84,26);
  label(localPause?6:help?11:f.phase===1?8:f.phase===2?9:10,30,29,gold);
  const foot=localPause?'MENU  >':help?'B  <':String(f.clean)+' / '+f.goal+'    A >';
  type(foot,33,40,ivory);
 }
}
