import type {LabPalette,LabScene,LabState} from './labCore';
const glyph:Record<string,string>={'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110111111111101','O':'111101101101111','P':'110101110100100','Q':'111101101111001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','?':'111001011000010','!':'010010010000010','-':'000000111000000','+':'000010111010000','/':'001001010100100',':':'000010000010000','.':'000000000000010',',':'000000000010100',"'":'010010000000000','(':'010100100100010',')':'010001001001010',' ':'000000000000000'};
const word={
 title:['二段測定の対抗実験','TWO-STAGE LAB CONTEST','にだんそくていの たいこうじっけん'],
 sub:['測って考えて勝負！','MEASURE AND DECIDE','はかって かんがえよう'],
 start:['A 開始　B 説明','A START  B GUIDE','A はじめる B せつめい'],
 g1:['最初の測定値を見る','SEE THE FIRST READING','さいしょの すうちを みる'],
 g2:['A 二回目を測る','A SECOND READING','A もういちど はかる'],
 g3:['B 守り エネルギー-1','B GUARD: ENERGY -1','B まもり エネルギー-1'],
 g4:['測定の合計＋残エネルギー','READINGS + ENERGY','はかった かず + エネルギー'],
 g5:['低い側の守りで印なし','LOWER GUARDS: NO SEAL','ひくいほうの まもりで しるしなし'],
 g6:['同点:双方-1 印が多いと勝利','TIE: BOTH -1. MOST SEALS WIN','どうてん ふたり-1。しるしで かち'],
 choose:['実験を選択','CHOOSE CONTEST','じっけんを えらぶ'],
 resume:['続きから','RESUME','つづきから'],record:['記録','BEST','きろく'],none:['未記録','NO RECORD','きろくなし'],
 human:['自分','YOU','じぶん'],rival:['相手','RIVAL','あいて'],
 choose2:['A 測る　B 守る -1','A READ  B GUARD -1','A はかる B まもる -1'],
 zero:['A 測る　B 不可','A READ  B UNAVAILABLE','A はかる B つかえない'],
 wait:['相手の測定待ち','RIVAL MEASURING','あいてを まつ'],
 own:['相手が選択中','RIVAL CHOOSING','あいてが えらぶ'],
 youSeal:['自分に印＋1','YOU EARN 1 SEAL','じぶんに しるし +1'],
 rivalSeal:['相手に印＋1','RIVAL EARNS 1 SEAL','あいてに しるし +1'],
 tie:['同点　双方-1','TIE: BOTH ENERGY -1','どうてん ふたり -1'],
 hGuard:['自分の守り 印なし','YOUR GUARD: NO SEAL','まもりで しるしなし'],
 cGuard:['相手の守り 印なし','RIVAL GUARD: NO SEAL','あいての まもり しるしなし'],
 win:['実験勝利！','YOU WIN!','かち！'],lose:['相手の勝ち','RIVAL WINS','あいての かち'],draw:['印が同数','TIED - NO CLEAR','しるしが おなじ'],
 next:['A 次へ B 一覧','A NEXT  B LIST','A つぎ B えらぶ'],retry:['A 再挑戦 B 一覧','A RETRY  B LIST','A もういちど B えらぶ'],
 pause:['一時停止','PAUSED','おやすみ'],again:['A 再開 B 一覧','A RESUME B LIST','A つづき B えらぶ'],
 cutoff:['時間切れ','TIME OVER','じかんぎれ'],complete:['8実験クリア！','ALL 8 CONTESTS CLEAR!','やっつ クリア！']
} as const;
const names=[['基礎計測','BASIC READINGS','きそそくてい'],['結晶','CRYSTALS','けっしょう'],['温度','TEMPERATURE','おんど'],['振動','VIBRATION','しんどう'],['光学','OPTICS','こうがく'],['節約','ENERGY SAVING','せつやく'],['精密','PRECISION','せいみつ'],['総合','FINAL CONTEST','そうごう']];
const color={bg:'#172838',panel:'#284a55',dark:'#0e1b29',line:'#60888b',text:'#e3eccc',yellow:'#f3ce79',human:'#8de1cb',rival:'#eca28b',faint:'#98b0a4'};
const mono={bg:'#1a2720',panel:'#35483b',dark:'#101a15',line:'#9aa58e',text:'#e1e9d5',yellow:'#f3f7e2',human:'#d2e0be',rival:'#a8b69b',faint:'#b3bda4'};
export function drawLab(c:CanvasRenderingContext2D,scene:LabScene,s:LabState|undefined,stage:number,open:number,best:number,records:number[],resume:number,lang:number,palette:LabPalette,freeze:boolean,cut:boolean){
 const p=palette==='pocket'?mono:color,l=lang===1?1:lang===2?2:0,w=(k:keyof typeof word)=>word[k][l];
 c.imageSmoothingEnabled=false;
 function fill(x:number,y:number,ww:number,h:number,col:string){c.fillStyle=col;c.fillRect(x,y,ww,h);}
 function pixel(str:string,x:number,y:number,col=p.text){for(const ch of str.toUpperCase()){const g=glyph[ch]??glyph['?'];for(let i=0;i<15;i++)if(g[i]==='1')fill(x+i%3,y+Math.floor(i/3),1,1,col);x+=4;}}
 function text(str:string,x:number,y:number,col=p.text,wide=126,center=false){
  if(l===1){const val=str.slice(0,Math.floor(wide/4));pixel(val,center?Math.round(x-val.length*2):x,y+1,col);}
  else{c.font='8px sans-serif';c.textBaseline='top';c.textAlign=center?'center':'left';c.fillStyle=col;c.fillText(str,x,y,wide);}
 }
 const mid=(str:string,y:number,col=p.text)=>text(str,64,y,col,126,true);
 function tile(x:number,y:number,n:number,g:boolean,ink:string,hidden=false){
  fill(x,y,13,13,p.dark);fill(x,y,13,1,ink);fill(x,y+12,13,1,ink);fill(x,y,1,13,ink);fill(x+12,y,1,13,ink);
  if(hidden){pixel('?',x+5,y+4,p.faint);return;}
  if(g){fill(x+3,y+2,7,1,ink);fill(x+2,y+3,1,5,ink);fill(x+10,y+3,1,5,ink);fill(x+3,y+8,2,1,ink);fill(x+8,y+8,2,1,ink);fill(x+5,y+9,3,1,ink);pixel('B',x+5,y+4,ink);return;}
  if(!n){pixel('-',x+5,y+4,p.faint);return;}
  const dots=[[3,3],[9,3],[3,6],[9,6],[3,9],[9,9],[6,6]],indices=n===1?[6]:n===2?[0,5]:n===3?[0,6,5]:n===4?[0,1,4,5]:n===5?[0,1,4,5,6]:[0,1,2,3,4,5];
  for(const i of indices){const [a,b]=dots[i];fill(x+a-1,y+b-1,2,2,ink);}
 }
 fill(0,0,128,64,p.bg);
 if(scene==='title'){mid(w('title'),2,p.yellow);mid(w('sub'),13);tile(25,25,4,false,p.human);tile(42,25,2,false,p.human);pixel('VS',60,30);tile(76,25,5,false,p.rival);tile(93,25,0,true,p.rival);mid(w('start'),54,p.yellow);return;}
 if(scene==='guide'){[w('g1'),w('g2'),w('g3'),w('g4'),w('g5'),w('g6')].forEach((t,i)=>mid(t,1+i*9,i===2||i===5?p.yellow:p.text));mid(w('start'),55,p.yellow);return;}
 if(scene==='levels'){mid(w('choose'),1,p.yellow);for(let i=0;i<8;i++){const x=5+i%4*30,y=12+Math.floor(i/4)*15;fill(x,y,27,13,i===stage?p.yellow:i<open?p.panel:p.dark);pixel(i<open?String(i+1):'-',x+12,y+4,i===stage?p.dark:p.text);if(resume===i)fill(x+21,y+2,3,3,p.human);}mid(names[stage][l],43);mid(resume===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('none'),54,p.yellow);return;}
 if(scene==='complete'){mid(w('complete'),8,p.yellow);mid(w('record')+' '+best,27);mid(w('next'),49,p.human);return;}
 if(!s)return;
 // Two actual instrument panels. Player and rival are visually separated.
 fill(0,0,128,8,p.dark);pixel('R'+(s.round+1)+'/'+s.length,2,1);pixel('P:'+s.hseals,42,1,p.human);pixel('C:'+s.cseals,88,1,p.rival);
 fill(1,10,61,42,p.panel);fill(66,10,61,42,p.panel);fill(63,10,2,42,p.line);
 text(w('human'),31,10,p.human,60,true);text(w('rival'),97,10,p.rival,60,true);
 tile(5,19,s.hfirst,false,p.human);pixel('+',20,23);tile(25,19,s.hsecond,!!s.hguard,p.human,s.step===0);pixel('E'+s.henergy,42,20,p.yellow);for(let i=0;i<6;i++)fill(42+i*3,28,2,3,i<s.henergy?p.yellow:p.dark);
 tile(70,19,s.cfirst,false,p.rival,s.step<2);pixel('+',85,23);tile(90,19,s.csecond,!!s.cguard,p.rival,s.step<3);pixel('E'+s.cenergy,107,20,p.yellow);for(let i=0;i<6;i++)fill(107+i*3,28,2,3,i<s.cenergy?p.yellow:p.dark);
 pixel(s.step>0?'TOTAL '+s.hvalue:'TOTAL ?',4,36,p.human);pixel(s.step===3?'TOTAL '+s.cvalue:'TOTAL ?',69,36,p.rival);
 // Seals use filled squares proportional to the actual score, not fabricated UI.
 for(let i=0;i<s.length;i++){fill(4+i*7,44,5,5,i<s.hseals?p.human:p.dark);fill(69+i*7,44,5,5,i<s.cseals?p.rival:p.dark);}
 fill(0,54,128,10,p.dark);
 const label=s.step===0?s.henergy?w('choose2'):w('zero'):s.step===1?w('wait'):s.step===2?w('own'):s.result===1?w('youSeal'):s.result===2?w('rivalSeal'):s.result===3?w('tie'):s.result===4?w('hGuard'):w('cGuard');
 mid(label,55,p.yellow);
 if(s.phase||freeze||cut){fill(6,15,116,34,p.dark);fill(6,15,116,1,p.line);fill(6,48,116,1,p.line);mid(cut||s.phase===3?w('cutoff'):freeze?w('pause'):s.phase===1?w('win'):s.hseals===s.cseals?w('draw'):w('lose'),20,p.yellow);pixel('P:'+s.hseals+'  C:'+s.cseals,42,31);mid(stage===8?'':freeze?w('again'):s.phase===1?w('next'):w('retry'),40,p.human);}
}
