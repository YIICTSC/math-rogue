import {RHYTHM_LANES,type RhythmFrame,type RhythmNote} from './beatCore';
export type BeatScene='cover'|'select'|'stage';
export type BeatPalette='pocket'|'original';
type Palette=readonly [string,string,string,string,string,string,readonly string[]];
const mono:Palette=['#132524','#244039','#456557','#839f86','#d3e8c9','#eff8d3',['#e1edce','#b8d5b7','#d7eaba','#f4f9d8','#b6d9bf','#d1e0aa']];
const palettes:readonly Palette[]=[
 ['#1c2140','#2b3660','#4e6480','#a6b0d3','#f3efd2','#ffcf80',['#ffd789','#99e6dd','#bdbee8','#f4a7be','#a6d5ff','#d4e697']],
 ['#222443','#403455','#745374','#ae8fac','#fff3ea','#ffe895',['#ffe590','#efd0f8','#c7e5d2','#ffbda6','#aed9ff','#d0dfb9']],
 ['#163638','#25545c','#477b76','#93bbb5','#eef0ca','#ffd995',['#fabdb3','#b9e5af','#f7df99','#addcfa','#c4d3f3','#e0e8c3']],
 ['#2d2342','#483766','#735a85','#c1abcf','#f4eeef','#fed483',['#f8d39a','#d7c0f5','#adcfea','#fca7b5','#b7e7d1','#d0e5ad']],
 ['#292746','#443d69','#725b81','#ba9fc0','#f9eed2','#ffd789',['#ffe78b','#c4d7f7','#b7f1d9','#ffd0c1','#bbbefa','#e3dca6']],
 ['#192635','#304c61','#4d7182','#8facb3','#eff5dc','#fdd791',['#f9c0b9','#b8edf1','#c9d5ea','#facc9c','#e3e8a1','#d7cfef']]
];
const words={cover:['スターランプ','STARLAMP'],sub:['ビートこうぼう','BEAT LAB'],start:['はじめる','START'],select:['きょくをえらぶ','CHOOSE A TRACK'],
 play:['てん','PTS'],hits:['あたり','HIT'],goal:['めあて','GOAL'],ready:['よーい','READY'],hint:['したでおす','PRESS AT LINE'],
 miss:['おしい','TRY AGAIN'],clear:['クリア','CLEAR'],good:['いいね','GOOD'],great:['ぴったり','GREAT'],
 pause:['やすみ','PAUSE'],practice:['れんしゅう','PRACTICE'],wide:['ゆっくり','WIDE'],closed:['まだ','LOCK'],
} as const;
const font:Readonly<Record<string,readonly number[]>>={
 'ス':[30,2,4,10,17],'タ':[4,15,9,2,12],'ー':[0,0,31,0,0],'ラ':[14,0,31,2,12],'ン':[16,8,1,2,28],
 'プ':[27,3,18,2,12],'ビ':[19,17,30,16,15],'ト':[16,16,28,18,16],
 'こ':[30,2,0,16,15],'う':[14,0,14,17,14],'ぼ':[21,7,23,5,15],
 'は':[19,23,19,23,11],'じ':[19,17,16,17,14],'め':[2,23,26,18,13],'る':[14,4,14,21,14],
 'き':[14,31,4,16,14],'ょ':[0,4,7,4,14],'く':[2,4,8,4,2],'を':[8,31,10,20,7],
 'え':[14,0,30,8,27],'ら':[14,0,30,1,14],'ぶ':[13,2,21,4,17],
 'て':[31,2,4,4,3],'ん':[16,16,28,21,18],'あ':[4,31,4,31,21],'た':[8,30,11,8,19],'り':[18,18,2,4,24],
 'よ':[4,7,4,14,5],'い':[17,17,17,20,8],'し':[16,16,16,17,14],'で':[27,19,6,4,3],
 'お':[9,28,10,29,10],'す':[4,31,12,4,12],'ク':[4,15,9,2,12],'リ':[18,18,2,4,24],
 'ア':[31,1,6,4,8],'ね':[18,28,26,22,11],'ぴ':[3,21,27,9,14],'っ':[0,0,14,1,6],
 'や':[10,31,9,8,4],'み':[14,2,31,21,18],'れ':[16,29,22,19,18],'ゅ':[0,10,15,11,6],
 'ゆ':[18,31,21,19,4],'ま':[4,31,4,31,21],'だ':[21,30,11,8,19]
};
const lamps=[['.11.','1221','1221','.11.'],['..2..','.212.','21112','.212.','..2..'],['11111','.121.','..1..','.121.','11111'],
 ['.22.','2112','2112','.22.'],['..1..','.121.','12221','11111','..1..'],['.222.','21112','21112','21112','.222.']] as const;
const icons=[
 ['..1..','.11..','11111','.11..','..1..'],['..1..','.111.','11111','..1..','..1..'],['..1..','..1..','11111','.111.','..1..'],
 ['..1..','..11.','11111','..11.','..1..'],['.111.','1...1','11111','1...1','1...1'],['1111.','1...1','1111.','1...1','1111.']
] as const;
export const allBeatKana=()=>Object.values(words).every(([s])=>[...s].every(c=>Object.hasOwn(font,c)));
export function paintBeat(ctx:CanvasRenderingContext2D,s:BeatScene,f:RhythmFrame,notes:readonly RhythmNote[],selected:number,unlocked:number,best:number,
 palette:BeatPalette,ja:boolean,paused:boolean,wide:boolean,reduce:boolean){
 const [ink,well,band,muted,ivory,gold,tones]=palette==='original'?mono:palettes[(s==='stage'?f.level:selected)%6];
 const r=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 const border=(c:string,x:number,y:number,w:number,h:number)=>{r(c,x,y,w);r(c,x,y+h-1,w);r(c,x,y,1,h);r(c,x+w-1,y,1,h);};
 const plain=(text:string,x:number,y:number,c=ivory,px=7)=>{ctx.font='bold '+px+'px monospace';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(text,x,y);};
 const type=(k:keyof typeof words,x:number,y:number,c=ivory)=>{
  if(!ja){plain(words[k][1],x,y,c);return;}
  [...words[k][0]].forEach((q,j)=>font[q]?.forEach((bits,b)=>{for(let a=0;a<5;++a)if(bits&(16>>a))r(c,x+6*j+a,y+b);}));
 };
 const sprite=(a:readonly string[],x:number,y:number,col:string,inner:string,z=1)=>a.forEach((l,j)=>[...l].forEach((c,i)=>{if(c!=='.')r(c==='1'?col:inner,x+i*z,y+j*z,z,z);}));
 const star=(x:number,y:number,c:string)=>{r(c,x+2,y,1,5);r(c,x,y+2,5);};
 const laneX=(i:number)=>6+i*20;
 r(ink,0,0,128,64);
 if(s==='cover'){
  for(let i=0;i<25;++i){const x=(i*71+4)%125,y=(i*63+12)%61;r(i%3?band:muted,x,y);}
  r(well,6,11,116,43);border(muted,6,11,116,43);r(band,8,42,112,11);
  for(let i=0;i<6;++i){sprite(lamps[i],14+i*17,32-(i%2)*2,tones[i],ivory,2);r(ink,13+i*17,44,12);}
  type('cover',18,16,gold);type('sub',18,23,ivory);star(106,20,gold);star(112,28,ivory);
  plain('BEST '+best,5,55,muted);plain('A  >',104,55,gold);return;
 }
 if(s==='select'){
  r(well,0,0,128,13);type('select',5,4,gold);plain((selected+1)+' / 6',99,4,ivory);
  for(let i=0;i<6;++i){const x=laneX(i);
   r(i<unlocked?band:well,x,19,16,22);border(i===selected?gold:muted,x,19,16,22);
   if(i<unlocked)sprite(lamps[i],x+3,23,tones[i],ivory,2);else plain('-',x+6,25,muted);
   plain(String(i+1),x+6,45,ivory,6);
  }
  type('practice',4,56,muted);plain('B',41,55,ivory);plain('A  >',104,55,gold);if(wide)type('wide',66,56,gold);
  return;
 }
 r(well,0,0,128,9);type('play',4,2,muted);plain(String(f.score),21,1,ivory);
 type('hits',49,2,muted);plain(f.hit+'/'+f.goal,69,1,ivory);plain('x'+f.combo,107,1,gold);
 if(f.limit){r(well,0,9,128);r(muted,0,9,Math.floor(128*Math.min(1,f.tick/f.limit)));}
 for(let i=0;i<6;++i){
  const x=laneX(i);r(i%2?well:ink,x,11,16,40);r(band,x,11,1,40);r(band,x+15,11,1,40);
  // The circle/plus direction glyphs and lane dividers still carry the information in mono.
  border(muted,x+1,44,14,7);sprite(icons[i],x+5,54,ivory,gold,1);
  if(f.lastMask===RHYTHM_LANES[i]&&f.tick-f.judgedAt<10){
   border(f.judge>0?tones[i]:muted,x+1,44,14,7);
   plain(f.judge===2?'+':f.judge===1?'·':'x',x+6,44,ivory,6);
  }
 }
 for(const n of notes){
  if(n.state||n.time<f.tick-f.wide||n.time>f.tick+105)continue;
  const i=RHYTHM_LANES.findIndex(key=>key===n.key);if(i<0)continue;
  const delta=n.time-f.tick,y=Math.max(11,Math.min(45,45-(reduce?Math.floor(delta/18)*6:delta/3)));
  sprite(lamps[i],laneX(i)+5,y,tones[i],ivory,1);
 }
 if(f.tick<f.lead){
  if(f.tick<f.lead-30){r(ink,31,15,65,14);border(muted,31,15,65,14);type('ready',40,19,gold);
   plain(String(Math.max(1,Math.ceil((f.lead-f.tick)/(f.step*4)))),87,19,ivory);}
  if(f.tick<30){type('hint',5,34,muted);}
 }else if(f.event&&f.tick-f.judgedAt<13){type(f.judge===2?'great':f.judge===1?'good':'miss',46,12,f.judge>0?gold:muted);}
 if(paused||f.phase){
  r(ink,18,16,92,34);border(gold,18,16,92,34);
  type(paused?'pause':f.phase===1?'clear':'miss',25,22,gold);
  plain(paused?'MENU':f.hit+' / '+f.count+'   '+f.score,25,34,ivory,8);
  if(!paused&&f.mode!==1)plain('A  >   B  <',35,41,muted,6);
 }
}
