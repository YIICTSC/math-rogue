import {P,type DiceFrame} from './diceCore';
export type DicePalette='original'|'pocket';
export type DiceScene='cover'|'select'|'board';
type Scheme=readonly [string,string,string,string,string,string,string];
const mono:Scheme=['#182528','#274044','#506668','#879999','#b6c9c7','#eefcf2','#d0e1bf'];
const schemes:readonly Scheme[]=[
 ['#192b38','#2d4d5a','#426c75','#7faaa2','#b9d8cb','#fff4d9','#ffd479'],
 ['#282a45','#494468','#635582','#a38cc4','#d6c4e9','#fff2dc','#f5c09e'],
 ['#252c36','#384857','#536b7b','#89aaa1','#c3d0ba','#f4f7db','#ffc779'],
 ['#342b39','#5b434d','#7a5360','#b48681','#e0bdac','#fff0d5','#ffc486'],
 ['#192c37','#315062','#437489','#6ba7b7','#acdbd6','#eff9dd','#f4c06e'],
 ['#202843','#343f63','#535c80','#9295b6','#d0d0dc','#fff4df','#faca72']
];
const labels={
  cover:['サイコロノート','DICE NOTEBOOK'],school:['ファークル','FARKLE'],choose:['えらぶ','CHOOSE'],goal:['めあて','GOAL'],total:['ごうけい','TOTAL'],
  roll:['ふる','ROLL'],bank:['きろく','NOTE'],hand:['えらぶ','PICK'],ready:['ころころ','ROLLING'],
  hot:['ぜんぶ','ALL SIX'],banked:['きろくした','RECORDED'],blank:['やくなし','NO SET'],
  won:['クリア','CLEAR'],miss:['あとすこし','TRY AGAIN'],rules:['やくのひょう','SCORE TABLE'],paused:['やすみ','PAUSE'],
  one:['めが１','FACE 1'],five:['めが５','FACE 5'],triples:['おなじ３つ','3 ALIKE'],straight:['１から６','1 TO 6'],pairs:['ペア３つ','3 PAIRS']
} as const;
const patterns:Readonly<Record<string,readonly number[]>>={
 'サ':[10,31,10,2,4],'イ':[1,2,6,10,2],'コ':[31,1,1,1,31],'ロ':[31,17,17,17,31],'ノ':[1,1,2,4,8],
 'ー':[0,0,31,0,0],'ト':[16,16,28,18,16],'フ':[31,1,2,4,8],'ァ':[0,15,1,6,4],'ク':[4,15,9,2,12],'ル':[8,8,9,10,20],
 'え':[14,0,30,8,27],'ら':[14,0,30,1,14],'ぶ':[13,2,21,4,17],'め':[2,23,26,18,13],'あ':[4,31,4,31,21],'て':[31,2,4,4,3],
 'ご':[27,9,0,16,31],'う':[14,0,14,17,14],'け':[18,31,18,18,20],'い':[17,17,17,20,8],'ふ':[14,4,18,5,18],'る':[14,4,14,21,14],
 'き':[14,31,4,16,14],'ろ':[14,2,4,14,1],'く':[2,4,8,4,2],'こ':[30,2,0,16,15],'ぜ':[10,31,10,8,7],'ん':[16,16,28,21,18],
 'し':[16,16,16,17,14],'た':[8,30,11,8,19],'や':[10,31,9,8,4],'な':[10,31,10,10,13],
 'リ':[18,18,2,4,24],'ア':[31,1,6,4,8],'と':[12,8,6,8,7],'す':[4,31,12,4,12],'の':[14,21,21,25,2],
 'ひ':[17,27,9,17,14],'ょ':[0,4,7,4,14],'み':[14,2,31,21,18],'が':[21,28,21,20,8],'１':[4,12,4,4,14],'５':[31,16,30,1,30],
 'お':[9,28,10,29,10],'じ':[19,17,16,17,14],'３':[30,1,14,1,30],'つ':[0,30,1,2,12],'か':[9,29,10,18,4],'６':[14,16,30,17,14],
 'ペ':[3,7,4,10,17]
};
const pip:readonly (readonly number[])[]=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
export const hasDiceKana=()=>Object.values(labels).every(([kana])=>[...kana].every(c=>Object.hasOwn(patterns,c)));
export function drawDice(ctx:CanvasRenderingContext2D,scene:DiceScene,f:DiceFrame,level:number,unlocked:number,best:number,help:boolean,pause:boolean,palette:DicePalette,ja:boolean,reduced:boolean){
 const [low,deep,mid,dull,wash,paper,gold]=palette==='original'?mono:schemes[level%6];
 const r=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const border=(c:string,x:number,y:number,w:number,h:number)=>{r(c,x,y,w);r(c,x,y+h-1,w);r(c,x,y,1,h);r(c,x+w-1,y,1,h);};
 const en=(s:string,x:number,y:number,c=paper,p=7)=>{ctx.font='bold '+p+'px monospace';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);};
 const label=(id:keyof typeof labels,x:number,y:number,c=paper)=>{
  if(!ja){en(labels[id][1],x,y,c);return;}
  [...labels[id][0]].forEach((q,j)=>patterns[q]?.forEach((bits,v)=>{for(let u=0;u<5;++u)if(bits&(16>>u))r(c,x+6*j+u,y+v);}));
 };
 const die=(x:number,y:number,d:number,keep:boolean,focus:boolean,spent=false,n=16)=>{
   if(focus){r(gold,x-2,y-2,n+4,n+4);r(low,x-1,y-1,n+2,n+2);}
   r(spent?deep:paper,x,y,n,n);r(spent?mid:wash,x,y+n-3,n,3);r(low,x,y);r(low,x+n-1,y);r(low,x,y+n-1);r(low,x+n-1,y+n-1);
   if(spent){for(let a=3;a<n-2;++a)r(dull,x+a,y+a);return;}
   for(const i of pip[d]??[]){const px=x+3+i%3*((n-6)>>1),py=y+3+((i/3)|0)*((n-6)>>1);r(low,px,py,2,2);}
   if(keep){r(low,x+n-6,y+1,5,5);r(gold,x+n-5,y+3,2);r(gold,x+n-4,y+4);r(gold,x+n-3,y+2,1,2);}
 };
 const star=(x:number,y:number,c:string)=>{r(c,x+2,y,1,5);r(c,x,y+2,5);};
 const stamps=[1,3,6,4,5,2];
 r(deep,0,0,128,64);for(let y=0;y<64;y+=4)r(mid,0,y,128);
 r(low,0,0,128,10);r(dull,0,9,128);
 if(scene==='cover'){
   label('school',6,2,gold);
   r(mid,6,17,116,37);border(dull,6,17,116,37);r(deep,7,47,114,6);
   die(14,26,1,false,false,false,18);die(31,34,5,false,false,false,16);die(48,24,3,true,false,false,18);
   star(67,24,gold);star(114,42,wash);label('cover',70,31,paper);en('A  >',99,55,gold);
   en('BEST '+best,4,55,wash);return;
 }
 if(scene==='select'){
   label('choose',5,2,gold);en((level+1)+' / 6',100,1,wash);
   for(let i=0;i<6;++i){die(5+20*i,23,stamps[i],i<unlocked-1,level===i,i>=unlocked);}
   en('A  >          B  <',8,50,paper);return;
 }
 label('total',5,2,wash);en(String(f.score),34,1,paper);label('goal',65,2,wash);en(String(f.goal),88,1,paper);
 if(f.limit){r(mid,0,11,128,1);r(gold,0,11,Math.max(0,Math.ceil(128*(f.limit-f.age)/f.limit)),1);}
 r(low,82,13,46,37);r(dull,82,13,1,37);
 label('hand',87,17,wash);en('+'+f.preview,87,24,paper,8);
 label('total',87,34,wash);en('+'+f.carry,87,41,paper,8);
 en((Math.min(f.turns,f.round+1))+'/'+f.turns,114,16,gold,6);
 for(let i=0;i<6;++i){
   const val=(f.bits>>(i*4))&15,playing=f.phase===P.Roll,x=6+(i%3)*25,y=15+(i>=3?19:0);
   if(playing||val||f.used&(1<<i))die(x,y,playing?(reduced?0:((f.beat>>2)+i*2)%6+1):val,Boolean(f.held&(1<<i)),f.phase===P.Pick&&f.cursor===i,!playing&&!val);
 }
 r(low,0,52,128,12);
 const option=(x:number,id:'roll'|'bank',valid:boolean,selected:boolean)=>{
  r(selected?gold:mid,x,54,57,8);if(!valid){r(deep,x,54,57,8);border(mid,x,54,57,8);}
  label(id,x+3,55,selected?low:valid?paper:dull);
  if(selected)en('A',x+48,54,low,6);
 };
 option(4,'roll',f.preview>0,f.cursor===6);option(67,'bank',f.canBank===1,f.cursor===7);
 const modal=(labelID:keyof typeof labels,value:string)=>{
   r(low,16,18,96,32);border(gold,16,18,96,32);label(labelID,23,24,gold);en(value,23,36,paper,9);
 };
 if(pause){modal('paused','MENU');return;}
 if(help){
  r(low,6,13,116,48);border(wash,6,13,116,48);label('rules',12,16,gold);en('B  <',99,16,wash);
  label('one',12,26);en('100',57,25);label('five',78,26);en('50',105,25);
  label('triples',12,34);en('x100',62,33);en('↑x2',103,33);
  label('straight',12,42);en('1500',61,41);label('pairs',12,50);en('750',62,49);
  return;
 }
 if(f.phase===P.Roll&&f.hot)modal('hot','6 / 6');
 else if(f.phase===P.Banked)modal('banked','+'+f.last);
 else if(f.phase===P.Blank)modal('blank','+0');
 else if(f.phase===P.Clear)modal('won',f.score+' / '+f.goal);
 else if(f.phase===P.Miss)modal('miss',f.score+' / '+f.goal);
}
