import type {ChimeFrame} from './chimeCore';
import {SPARK_TOPICS,sparkChoiceText,sparkChoices,sparkRow} from './questions';
export type ChimeScene='cover'|'select'|'play';
export type ChimePalette='original'|'pocket';
type Ink=readonly [string,string,string,string,string,string,string,string];
const mono:Ink=['#172923','#2a4339','#3e5f4d','#64886d','#e3f3d1','#b8dcb1','#f0f8dc','#9fc398'];
const colors:readonly Ink[]=[
 ['#182436','#273d52','#3c5968','#668992','#f3f5dc','#a5e4d5','#ffd67e','#b3aee9'],
 ['#261f31','#3a2c45','#513c5e','#7e6788','#fff2e1','#a6e0ea','#ffd091','#eaa7bd'],
 ['#10292b','#234549','#315c5e','#559290','#f8fbe4','#a5dfff','#f4d88a','#c3cfad'],
 ['#1a2841','#253c58','#3f5171','#768c9f','#fff9e5','#b3e4e5','#f9c483','#bdb8e8'],
 ['#27253e','#413950','#554761','#93809c','#fbf4e3','#a5e2d0','#ffd395','#e5aadd'],
 ['#142c2a','#2e464a','#435d5b','#769289','#f1f9df','#abe7dd','#ffd99c','#d3bd95']
];
const words={title:['ひらめきチャイム','SPARK CHIME'],start:['はじめる','START'],select:['めあてをえらぶ','CHOOSE A TOPIC'],
 solo:['ひとり','SOLO'],local:['ふたり','LOCAL DUEL'],sum:['たしざん','ADD'],subtract:['ひきざん','SUBTRACT'],group:['かけわり','GROUPS'],
 clock:['とけい','CLOCK'],shape:['かどのかず','CORNERS'],pattern:['つぎのかず','NEXT NUMBER'],ready:['よーい','READY'],
 open:['はやおし','BUZZ NOW'],tie:['おなじ','SAME TIME'],answer:['こたえる','ANSWER'],right:['あたり','CORRECT'],
 wrong:['おしい','TRY AGAIN'],time:['じかん','TIME UP'],clear:['クリア','CLEAR'],draw:['ひきわけ','DRAW'],pause:['やすみ','PAUSE'],wide:['ゆっくり','WIDE TIME']} as const;
const font:Readonly<Record<string,readonly number[]>>={'な':[10,31,10,10,13],'ス':[30,2,4,10,17],'タ':[4,15,9,2,12],'ー':[0,0,31,0,0],'ラ':[14,0,31,2,12],'ン':[16,8,1,2,28],'プ':[27,3,18,2,12],'ビ':[19,17,30,16,15],'ト':[16,16,28,18,16],'こ':[30,2,0,16,15],'う':[14,0,14,17,14],'ぼ':[21,7,23,5,15],'は':[19,23,19,23,11],'じ':[19,17,16,17,14],'め':[2,23,26,18,13],'る':[14,4,14,21,14],'き':[14,31,4,16,14],'ょ':[0,4,7,4,14],'く':[2,4,8,4,2],'を':[8,31,10,20,7],'え':[14,0,30,8,27],'ら':[14,0,30,1,14],'ぶ':[13,2,21,4,17],'て':[31,2,4,4,3],'ん':[16,16,28,21,18],'あ':[4,31,4,31,21],'た':[8,30,11,8,19],'り':[18,18,2,4,24],'よ':[4,7,4,14,5],'い':[17,17,17,20,8],'し':[16,16,16,17,14],'で':[27,19,6,4,3],'お':[9,28,10,29,10],'す':[4,31,12,4,12],'ク':[4,15,9,2,12],'リ':[18,18,2,4,24],'ア':[31,1,6,4,8],'ね':[18,28,26,22,11],'ぴ':[3,21,27,9,14],'っ':[0,0,14,1,6],'や':[10,31,9,8,4],'み':[14,2,31,21,18],'れ':[16,29,22,19,18],'ゅ':[0,10,15,11,6],'ゆ':[18,31,21,19,4],'ま':[4,31,4,31,21],'だ':[21,30,11,8,19],'ひ':[17,27,9,17,14],'チ':[14,4,31,4,12],'ャ':[0,10,31,10,4],'イ':[1,2,6,10,2],'ム':[4,8,9,17,31],'ざ':[10,31,10,8,15],'け':[18,31,18,18,20],'か':[9,29,10,18,4],'わ':[16,22,25,25,18],'と':[12,8,6,8,7],'ち':[8,31,8,14,2],'ふ':[14,4,18,5,18],'ど':[10,9,6,8,7],'つ':[0,30,1,2,12],'ず':[4,31,4,12,4],'ぎ':[10,31,4,30,15],'の':[14,21,21,25,2],'ば':[19,23,19,23,13]};
export const checkChimeKana=()=>[...Object.values(words).map(w=>w[0]),...SPARK_TOPICS.map(w=>w[0])].every(s=>[...s].every(c=>Object.hasOwn(font,c)));
export function paintChime(g:CanvasRenderingContext2D,scene:ChimeScene,f:ChimeFrame,topic:number,local:boolean,wide:boolean,best:number,ja:boolean,palette:ChimePalette,paused:boolean){
 const [base,card,panel,line,paper,sea,sun,lilac]=palette==='original'?mono:colors[topic%colors.length];
 const r=(c:string,x:number,y:number,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
 const box=(c:string,x:number,y:number,w:number,h:number)=>{r(c,x,y,w);r(c,x,y+h-1,w);r(c,x,y,1,h);r(c,x+w-1,y,1,h);};
 const text=(s:string,x:number,y:number,c=paper,px=7)=>{g.font='bold '+px+'px monospace';g.textBaseline='top';g.fillStyle=c;g.fillText(s,x,y);};
 const kana=(s:string,x:number,y:number,c=paper)=>[...s].forEach((a,i)=>font[a]?.forEach((b,j)=>{for(let l=0;l<5;l++)if(b&(16>>l))r(c,x+6*i+l,y+j);}));
 const word=(k:keyof typeof words,x:number,y:number,c=paper)=>ja?kana(words[k][0],x,y,c):text(words[k][1],x,y,c);
 const diamond=(x:number,y:number,c:string)=>{r(c,x+2,y,1,5);r(c,x+1,y+1,3,3);r(c,x,y+2,5);};
 const roundel=(x:number,y:number,c:string)=>{r(c,x+1,y,3);r(c,x,y+1,1,3);r(c,x+4,y+1,1,3);r(c,x+1,y+4,3);};
 const bell=(x:number,y:number,c:string,z=1)=>['...1...','..111..','.11111.','.11111.','.11111.','1111111','...1...'].forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='1')r(c,x+i*z,y+j*z,z,z);}));
 r(base,0,0,128,64);
 if(scene==='cover'){
  for(let i=0;i<18;i++)r(i%3===1?lilac:line,(i*19+7)%127,(i*37+3)%62);
  r(card,5,10,118,45);box(line,5,10,118,45);r(panel,8,39,112,13);
  bell(86,17,sun,3);diamond(104,22,paper);diamond(77,19,sea);roundel(108,29,lilac);
  word('title',10,17,sun);word('start',10,32,paper);text('A  >',106,55,sun);text('BEST '+best,10,43,sea);return;
 }
 if(scene==='select'){
  r(card,0,0,128,12);word('select',4,4,sun);text((topic+1)+'/6',102,3,paper);
  for(let i=0;i<6;i++){const x=7+19*i;r(i===topic?panel:card,x,15,16,14);box(i===topic?sun:line,x,15,16,14);bell(x+4,18,i===topic?sun:sea);}
  const w=SPARK_TOPICS[topic];if(ja)kana(w[0],8,35,paper);else text(w[1],8,34,paper);
  word(local?'local':'solo',8,47,sea);if(wide)word('wide',76,47,sun);text('A >',107,55,sun);return;
 }
 const q=sparkRow(f.topic,f.q,f.mode),choices=sparkChoices(q,f.q,f.topic,f.mode);
 r(card,0,0,128,12);diamond(4,3,sea);text('1: '+f.p1,12,2,sea);roundel(93,3,sun);text('2: '+f.p2,102,2,sun);text((f.q+1)+'/'+f.length,55,2,paper);
 if(f.limit){r(panel,0,11,128,1);r(sea,0,11,Math.floor(128*Math.max(0,1-f.age/f.limit)),1);}
 if(paused){box(line,26,19,76,27);r(card,27,20,74,25);word('pause',47,30,sun);return;}
 if(f.phase===0){bell(55,21,sun,2);word('ready',52,42,paper);return;}
 if(f.phase>=5){bell(55,19,f.phase===5?sun:lilac,2);word(f.phase===5?'clear':f.phase===7?'draw':'wrong',47,40,paper);text(f.p1+' : '+f.p2,53,51,sun);return;}
 word(q.caption,4,14,sea);
 if(q.polygon===undefined)text(q.prompt,17,24,paper,10);
 else {
  const d=10,x=62,y=28;g.beginPath();
  if(q.polygon===0)g.arc(x,y,d,0,Math.PI*2);
  else for(let i=0;i<q.polygon;i++){const a=-Math.PI/2+i*2*Math.PI/q.polygon,dx=x+d*Math.cos(a),dy=y+d*Math.sin(a);if(i===0)g.moveTo(dx,dy);else g.lineTo(dx,dy);}
  g.closePath();g.strokeStyle=paper;g.lineWidth=1;g.stroke();text('?',83,25,sun,9);
 }
 if(f.phase===1){
  word(f.event===4?'tie':'open',4,42,sun);
  if(f.mode===2){diamond(85,43,sea);text('<',93,42,sea);roundel(107,43,sun);text('B',116,42,sun);}
  else {diamond(96,43,sea);text('LEFT',105,42,sea,6);}
  for(let i=0;i<3;i++)r(panel,5+i*40,54,37,4);return;
 }
 if(f.phase===2||f.phase===3){const left=f.owner===1;if(left)diamond(96,15,sea);else roundel(96,15,sun);text(left?'P1':f.mode===2?'P2':'CPU',105,15,left?sea:sun,6);word('answer',4,40,left?sea:sun);}
 else word(f.right===f.picked?'right':f.picked<0?'time':'wrong',4,40,sun);
 const keys=f.owner===1?['↑','←','↓']:['A','→','B'];
 const arrows:Readonly<Record<string,readonly string[]>>={
  '↑':['..1..','.111.','11111','..1..','..1..'],'←':['..1..','.11..','11111','.11..','..1..'],
  '↓':['..1..','..1..','11111','.111.','..1..'],'→':['..1..','..11.','11111','..11.','..1..']
 };
 for(let i=0;i<3;i++){
  const x=4+i*41,good=f.right===i;r(good?panel:card,x,48,39,14);box(good?sun:line,x,48,39,14);
  const label=keys[i],icon=arrows[label],ink=f.owner===1?sea:sun;
  if(icon)icon.forEach((row,dy)=>[...row].forEach((bit,dx)=>{if(bit==='1')r(ink,x+3+dx,52+dy);}));
  else text(label,x+3,51,ink,6);
  text(sparkChoiceText(q,choices[i]),x+15,52,paper,7);
 }
}
