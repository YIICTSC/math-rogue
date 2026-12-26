import type {BuzzPalette,BuzzScene,BuzzState} from './buzzCore';
import questionData from './questions.json';
export const questions=questionData;
const words={
 title:['早押しひらめき大会','QUICK-BUZZ QUIZ MEET','はやおし ひらめきたいかい'],
 sub:['知っていることを思い出そう','CHALLENGE YOUR RIVAL','しっている ことを おもいだそう'],
 start:['A 開始　B 説明','A START  B GUIDE','A はじめる B せつめい'],
 g1:['問題を読む時間がある','READ THE QUESTION FIRST','もんだいを よむ'],
 g2:['合図の後にAで早押し','A BUZZ AFTER THE SIGNAL','あいずで A はやおし'],
 g3:['十字で答え Bで決定','D-PAD CHOOSE B CONFIRM','じゅうじで えらぶ Bで きめる'],
 g4:['正解 +2　誤り -1','RIGHT +2 WRONG -1','せいかい +2 まちがい -1'],
 g5:['先に押した人だけ答える','FIRST BUZZ OWNS THE ANSWER','はやおしした ほうが こたえる'],
 g6:['両方無回答 各-1','NO BUZZ: BOTH LOSE 1','どちらも おさず -1 ずつ'],
 select:['大会を選ぶ','CHOOSE ROUND','たいかいを えらぶ'],
 resume:['続きから','RESUME','つづきから'],
 record:['記録','BEST','きろく'],
 none:['未記録','NO RECORD','まだ きろくなし'],
 read:['読む','READ','よむ'], race:['A 早押し！','A BUZZ NOW!','A はやおし！'],
 human:['B 決定','B CONFIRM','B きめる'], cpu:['相手の番','RIVAL ANSWERING','あいての ばん'],
 right:['あなた正解','YOU RIGHT','せいかい！'],wrong:['あなた不正解','YOU WRONG','まちがい'],
 timeout:['回答時間切れ','ANSWER TIME OVER','こたえ じかんぎれ'],
 cright:['相手正解','RIVAL RIGHT','あいて せいかい'],cwrong:['相手不正解','RIVAL WRONG','あいて まちがい'],
 nobody:['双方無回答 各-1','NO BUZZ: BOTH -1','ふたり おさず -1'],
 win:['勝利！','YOU WIN!','かち！'],lose:['相手の勝ち','RIVAL WINS','あいての かち'],tie:['同点','TIED - NO CLEAR','どうてん'],insufficient:['得点不足','SCORE TOO LOW','てんが たりない'],
 next:['A 次の大会　B 一覧','A NEXT  B LIST','A つぎ B えらぶ'],
 retry:['A 再挑戦　B 一覧','A RETRY  B LIST','A もういちど B えらぶ'],
 pause:['一時停止','PAUSED','おやすみ'],resume2:['A 再開 B 一覧','A RESUME B LIST','A つづき B えらぶ'],
 cutoff:['時間切れ','TIME OVER','じかんぎれ'],complete:['8大会クリア！','ALL 8 ROUNDS COMPLETE!','やっつ ぜんぶ クリア！']
} as const;
const regions=[['いきもの','NATURE','いきもの'],['時間','TIME','じかん'],['道具','TOOLS','どうぐ'],['地球','EARTH','ちきゅう'],['形','SHAPES','かたち'],['数','NUMBERS','かず'],['生活','DAILY LIFE','せいかつ'],['科学','SCIENCE','かがく']];
const colours={bg:'#18283b',panel:'#243e4f',dark:'#101c2b',line:'#608a92',text:'#e9eccf',yellow:'#ffcf73',human:'#8bd7db',rival:'#eaa17f',good:'#c6ea9a',bad:'#ed937d'};
const mono={bg:'#1b2720',panel:'#36463b',dark:'#121c16',line:'#90a28c',text:'#e5edda',yellow:'#f4f8e4',human:'#c7e1be',rival:'#b6c4a9',good:'#e9f5d7',bad:'#9cab93'};
/* Original 3x5 Latin pixels used for deterministic, crisp LCD in English. */
const glyph:Record<string,string>={'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110111111111101','O':'111101101101111','P':'110101110100100','Q':'111101101111001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','?':'111001011000010','!':'010010010000010','-':'000000111000000','+':'000010111010000','/':'001001010100100',':':'000010000010000','.':'000000000000010',',':'000000000010100',"'":'010010000000000','(':'010100100100010',')':'010001001001010',' ':'000000000000000'};
const tip=(s:BuzzState)=>s.step===READ?'read':s.step===RACE?'race':s.step===ANSWER?s.owner===1?'human':'cpu':s.result===3?'right':s.result===4?'wrong':s.result===5?'timeout':s.result===6?'cright':s.result===7?'cwrong':'nobody';
const READ=0,RACE=1,ANSWER=2,RESULT=3;
export function drawBuzz(c:CanvasRenderingContext2D,scene:BuzzScene,s:BuzzState|undefined,stage:number,open:number,best:number,records:number[],resume:number,lang:number,palette:BuzzPalette,freeze:boolean,cut:boolean){
 const p=palette==='pocket'?mono:colours,l=lang===1?1:lang===2?2:0,w=(k:keyof typeof words)=>words[k][l];
 c.imageSmoothingEnabled=false;
 function fill(x:number,y:number,width:number,height:number,col:string){c.fillStyle=col;c.fillRect(x,y,width,height);}
 function pixel(str:string,x:number,y:number,col=p.text){for(const ch of str.toUpperCase()){
  const g=glyph[ch]??glyph['?'];for(let j=0;j<15;j++)if(g[j]==='1')fill(x+j%3,y+Math.floor(j/3),1,1,col);x+=4;
 }}
 function label(str:string,x:number,y:number,col=p.text,wide=126,center=false){
  if(l===1){const max=Math.floor(wide/4);const val=str.length>max?str.slice(0,max):str;pixel(val,center?Math.round(x-val.length*2):x,y+1,col);}
  else{c.font='8px sans-serif';c.textBaseline='top';c.textAlign=center?'center':'left';c.fillStyle=col;c.fillText(str,x,y,wide);}
 }
 function questionLines(text:string){
  /* Two rows. Prefer spaces in English/kana; Japanese can wrap by glyph.
   * If a locale needs more pixels, Canvas maxWidth compresses modestly. */
  const max=l===1?30:15;
  if(text.length<=max)return [text];
  let at=text.lastIndexOf(' ',max);if(at<5)at=max;
  return [text.slice(0,at).trim(),text.slice(at).trim()];
 }
 function centered(text:string,y:number,col=p.text){label(text,64,y,col,126,true);}
 function signed(n:number){return n>=0?'+'+n:String(n);}
 function diamond(x:number,y:number,col:string){fill(x+1,y,3,1,col);fill(x,y+1,5,3,col);fill(x+1,y+4,3,1,col);}
 function resultIcon(x:number,y:number,ok:boolean,col:string){
  if(ok){fill(x+1,y+3,2,1,col);fill(x+3,y+4,1,1,col);fill(x+4,y+2,1,2,col);fill(x+5,y+1,1,1,col);}
  else for(let i=0;i<5;i++){fill(x+i,y+i,1,1,col);fill(x+4-i,y+i,1,1,col);}
 }
 fill(0,0,128,64,p.bg);
 if(scene==='title'){
  centered(w('title'),3,p.yellow);centered(w('sub'),14);
  for(let i=0;i<2;i++){const x=i?78:28;fill(x,26,22,18,p.panel);fill(x+2,28,18,2,i?p.rival:p.human);fill(x+4,33,14,7,p.dark);diamond(x+9,34,p.yellow);}
  pixel('VS',60,34,p.text);centered(w('start'),54,p.yellow);return;
 }
 if(scene==='guide'){
  [w('g1'),w('g2'),w('g3'),w('g4'),w('g5'),w('g6')].forEach((s,i)=>centered(s,1+i*9,i===1||i===3?p.yellow:p.text));centered(w('start'),55,p.yellow);return;
 }
 if(scene==='levels'){
  centered(w('select'),1,p.yellow);
  for(let i=0;i<8;i++){const x=5+i%4*30,y=12+Math.floor(i/4)*15;fill(x,y,27,13,i===stage?p.yellow:i<open?p.panel:p.dark);pixel(i<open?String(i+1):'-',x+12,y+4,i===stage?p.dark:p.text);if(resume===i)fill(x+21,y+2,3,3,p.human);}
  centered(regions[stage][l],43,p.text);
  centered(resume===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('none'),54,p.yellow);return;
 }
 if(scene==='complete'){centered(w('complete'),8,p.yellow);centered(w('record')+' '+best,27);centered(w('next'),49,p.human);return;}
 if(!s)return;
 // Native scores and possession are drawn on every real gameplay frame.
 fill(0,0,128,8,p.dark);
 pixel('Q'+(s.question+1)+'/'+s.length,1,1,p.text);
 pixel('P'+signed(s.player),43,1,p.human);
 pixel('C'+signed(s.cpu),83,1,p.rival);
 const item=questions[15*s.level+s.question];
 const q=questionLines(item.q[l]);q.forEach((line,i)=>centered(line,9+8*i,p.text));
 fill(0,25,128,8,p.panel);
 const status=s.step===READ?w('read')+' '+Math.max(1,Math.ceil((40-s.age)/10)):s.step===ANSWER&&s.owner===1?w('human')+' '+Math.max(1,Math.ceil((80-s.age)/10)):w(tip(s));
 if(s.step===RACE){diamond(3,26,p.yellow);label(status,13,25,p.yellow,112);}
 else if(s.step===ANSWER){fill(2,26,3,5,s.owner===1?p.human:p.rival);label(status,9,25,s.owner===1?p.human:p.rival,118);}
 else centered(status,25,s.step===RESULT?p.yellow:p.text);
 for(let i=0;i<3;i++){
  const y=34+i*10;const select=s.step===ANSWER&&s.owner===1&&s.selection===i;
  const revealed=s.step===RESULT&&i===item.correct;
  fill(1,y,126,9,select?p.panel:revealed?p.panel:p.bg);
  if(select){fill(1,y,2,9,p.yellow);diamond(5,y+2,p.yellow);}
  if(s.step===RESULT&&(s.selection===i&&s.owner!==0&&s.result!==5)){resultIcon(4,y+2,i===item.correct,i===item.correct?p.good:p.bad);}
  if(revealed){fill(1,y,2,9,p.good);if(s.owner===0||s.selection!==i||s.result===5)resultIcon(3,y+2,true,p.good);}
  pixel(String(i+1),13,y+2,select||revealed?p.yellow:p.text);
  label(item.options[i][l],22,y,select||revealed?p.yellow:p.text,103);
 }
 if(s.phase||freeze||cut){
  fill(4,16,120,33,p.dark);fill(4,16,120,1,p.line);fill(4,48,120,1,p.line);
  centered(cut||s.phase===3?w('cutoff'):freeze?w('pause'):s.phase===1?w('win'):s.player===s.cpu?w('tie'):s.player>s.cpu?w('insufficient'):w('lose'),20,p.yellow);
  pixel('P'+signed(s.player)+' C'+signed(s.cpu),38,31,p.text);
  centered(stage===8?'':freeze?w('resume2'):s.phase===1?w('next'):w('retry'),40,p.human);
 }
}
