import type {FoldPalette,FoldScene,FoldState} from './foldCore';
const glyph:Record<string,string>={'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110111111111101','O':'111101101101111','P':'110101110100100','Q':'111101101111001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','?':'111001011000010','!':'010010010000010','-':'000000111000000','+':'000010111010000','/':'001001010100100',':':'000010000010000','.':'000000000000010',',':'000000000010100',"'":'010010000000000','(':'010100100100010',')':'010001001001010',' ':'000000000000000'};
const words={
 title:['ひらく壁の回廊調査','REOPENING CORRIDOR SURVEY','ひらく かべの かいろうちょうさ'],
 sub:['二つの印を測ろう','SURVEY TWO WALL MARKS','ふたつの しるしを はかる'],
 start:['A 開始 B 説明','A START  B GUIDE','A はじめる B せつめい'],
 g1:['十字で歩く ひし形で開く','D-PAD WALK; DIAMOND OPENS','じゅうじで あるく。ひしがたで ひらく'],
 g2:['折り畳み壁が一斉に開く','ALL FOLDING PANELS OPEN','おりたたみかべが ぜんぶ ひらく'],
 g3:['数字の印の上でA','A ON NUMBERED WALL MARKS','かずの しるしの うえで A'],
 g4:['閉じる前に入口側へ','RETURN BEFORE CLOSURE','しまるまえに いりぐちがわへ'],
 g5:['閉鎖で札と最後の印を失う','TRAPPED: LOSE SEAL AND MARK','しまると ふだと しるしが へる'],
 g6:['二つ測って入口まで歩く','BOTH MARKS: WALK HOME','ふたつ はかり いりぐちへ あるく'],
 choose:['回廊を選択','CHOOSE CORRIDOR','かいろうを えらぶ'],
 resume:['続きから','RESUME','つづきから'],record:['記録','BEST','きろく'],none:['未記録','NO RECORD','きろくなし'],
 shut:['合図を取る','REACH A SWITCH','あいずを とる'],
 open:['印にA','A MARK','しるしで A'],
 soon:['まもなく閉鎖！','CLOSING SOON!','もうすぐ しまる！'],
 home:['入口へ戻る','WALK HOME','いりぐちへ もどる'],
 got:['印を記録！','MARK RECORDED','しるし きろく！'],
 duplicate:['記録済み','ALREADY MARKED','きろくずみ'],
 blocked:['通れない壁','WALL BLOCKED','とおれない かべ'],
 forced:['安全通路に戻った','RETURNED TO SAFETY','あんぜんみちに もどった'],
 inspect:['斜線壁が開く','STRIPED WALLS FOLD','ななめじまの かべが ひらく'],
 win:['調査完了！','SURVEY CLEAR!','ちょうさ クリア！'],
 seals:['安全札なし','NO SAFETY SEALS','あんぜんふだ なし'],
 switches:['合図なし','NO REACHABLE SWITCH','あいずなし'],
 budget:['歩数切れ','NO WALK ATTEMPTS','あるける かず なし'],
 next:['A 次へ B 一覧','A NEXT  B LIST','A つぎ B えらぶ'],retry:['A 再挑戦 B 一覧','A RETRY  B LIST','A もういちど B えらぶ'],
 pause:['一時停止','PAUSED','おやすみ'],again:['A 再開 B 一覧','A RESUME B LIST','A つづき B えらぶ'],
 cutoff:['時間切れ','TIME OVER','じかんぎれ'],complete:['8回廊クリア！','ALL 8 CORRIDORS CLEAR!','やっつ クリア！']
} as const;
const names=[['正面展示','FRONT EXHIBIT','しょうめんてんじ'],['窓辺','WINDOW SHOW','まどべ'],['標本室','SPECIMEN ROOM','ひょうほんしつ'],['模型室','MODEL ROOM','もけいしつ'],['資料室','ARCHIVE ROOM','しりょうしつ'],['工作室','WORKSHOP','こうさくしつ'],['星図室','STAR CHARTS','せいずしつ'],['特別展示','SPECIAL EXHIBIT','とくべつてんじ']];
const color={bg:'#182a34',floor:'#253e46',fixed:'#485963',fixedInk:'#72848a',wall:'#155d68',stripe:'#9cd8c4',opened:'#347279',ink:'#e8eed3',mark:'#ffdb70',switch:'#c3e698',home:'#a4dce8',person:'#f5e6b8',warn:'#f09a77',dark:'#0c1a25'};
const mono={bg:'#1a2721',floor:'#304336',fixed:'#89937d',fixedInk:'#384c3c',wall:'#49654e',stripe:'#dbe6c7',opened:'#536954',ink:'#e1ead5',mark:'#f5f6df',switch:'#c7d7a8',home:'#d8e9cf',person:'#f6f8e2',warn:'#afc2a2',dark:'#101a15'};
export function drawFold(c:CanvasRenderingContext2D,scene:FoldScene,s:FoldState|undefined,stage:number,open:number,best:number,records:number[],resume:number,lang:number,palette:FoldPalette,freeze:boolean,cut:boolean){
 const p=palette==='pocket'?mono:color,l=lang===1?1:lang===2?2:0,w=(k:keyof typeof words)=>words[k][l];c.imageSmoothingEnabled=false;
 function f(x:number,y:number,ww:number,h:number,ink:string){c.fillStyle=ink;c.fillRect(x,y,ww,h);}
 function pix(str:string,x:number,y:number,col=p.ink){for(const ch of str.toUpperCase()){const g=glyph[ch]??glyph['?'];for(let i=0;i<15;i++)if(g[i]==='1')f(x+i%3,y+Math.floor(i/3),1,1,col);x+=4;}}
 function text(str:string,x:number,y:number,col=p.ink,wide=126,center=false){if(l===1){const v=str.slice(0,Math.floor(wide/4));pix(v,center?Math.round(x-v.length*2):x,y+1,col);}else{c.font='8px sans-serif';c.textBaseline='top';c.textAlign=center?'center':'left';c.fillStyle=col;c.fillText(str,x,y,wide);}}
 const mid=(str:string,y:number,col=p.ink)=>text(str,64,y,col,126,true);
 function diamond(x:number,y:number,ink:string){f(x+2,y,1,1,ink);f(x+1,y+1,3,1,ink);f(x,y+2,5,1,ink);f(x+1,y+3,3,1,ink);f(x+2,y+4,1,1,ink);}
 f(0,0,128,64,p.bg);
 if(scene==='title'){mid(w('title'),2,p.mark);mid(w('sub'),14);for(let i=0;i<7;i++){const x=32+i*9;f(x,28,7,14,i%2?p.opened:p.wall);if(i%2){diamond(x+1,32,p.mark);}else for(let j=0;j<7;j++)f(x+(j%5)+1,28+j*2,2,1,p.stripe);}mid(w('start'),54,p.mark);return;}
 if(scene==='guide'){[w('g1'),w('g2'),w('g3'),w('g4'),w('g5'),w('g6')].forEach((t,i)=>mid(t,1+i*9,i===1||i===4?p.mark:p.ink));mid(w('start'),55,p.mark);return;}
 if(scene==='levels'){mid(w('choose'),1,p.mark);for(let i=0;i<8;i++){const x=5+i%4*30,y=12+Math.floor(i/4)*15;f(x,y,27,13,i===stage?p.mark:i<open?p.floor:p.dark);pix(i<open?String(i+1):'-',x+12,y+4,i===stage?p.dark:p.ink);if(resume===i)f(x+21,y+2,3,3,p.home);}mid(names[stage][l],43);mid(resume===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('none'),54,p.mark);return;}
 if(scene==='complete'){mid(w('complete'),8,p.mark);mid(w('record')+' '+best,27);mid(w('next'),49,p.home);return;}
 if(!s)return;
 f(0,0,128,8,p.dark);pix('S'+(s.level+1),2,1);pix('MARK '+s.count+'/2',20,1,p.mark);pix('SAFE '+s.seals,94,1,p.home);
 const q=s as Record<string,number>,warning=s.timer>0&&s.timer<=20,flash=warning&&s.ticks%4<2;
 // 13x7 actual collision cells, all drawn directly from native fixed/fold/pass masks.
 for(let y=0;y<7;y++)for(let x=0;x<13;x++){
  const xx=1+x*7,yy=8+y*7,bit=1<<x;
  const fixed=!!(q['fixed'+y]&bit),fold=!!(q['fold'+y]&bit),walk=!!(q['pass'+y]&bit);
  f(xx,yy,7,7,p.floor);
  if(fixed){f(xx,yy,7,7,p.fixed);f(xx,yy+3,7,1,p.fixedInk);f(xx+3,yy,1,7,p.fixedInk);}
  else if(fold){
   if(!walk){f(xx,yy,7,7,p.wall);for(let i=0;i<7;i++)f(xx+i,yy+(6-i),1,1,p.stripe);for(let i=0;i<4;i++)f(xx+i,yy+3-i,1,1,p.stripe);}
   else{f(xx,yy,7,7,p.opened);const line=flash?p.warn:p.stripe;f(xx,yy,2,1,line);f(xx+5,yy,2,1,line);f(xx,yy+6,2,1,line);f(xx+5,yy+6,2,1,line);if(s.hint)f(xx+3,yy+3,1,1,line);}
   const mark=x===4&&y===s.sampley1?1:x===8&&y===s.sampley2?2:0;
   if(mark){const ink=s.found&mark?p.home:p.mark;if(walk){pix(String(mark),xx+2,yy+1,ink);if(s.found&mark)f(xx,yy+5,6,1,p.home);}else{f(xx+2,yy+2,3,3,ink);f(xx+3,yy+3,1,1,p.dark);}}
  }else if(s.hint&&walk)f(xx+3,yy+3,1,1,p.fixedInk);
 }
 for(let i=0;i<3;i++){const xx=1+q['sx'+i]*7,yy=8+q['sy'+i]*7;if(!(s.used&(1<<i)))diamond(xx+1,yy+1,p.switch);}
 const hx=1+7,hy=8+3*7;f(hx+1,hy+1,5,5,p.home);f(hx+2,hy+2,3,4,p.dark);f(hx+4,hy+4,1,1,p.home);
 const px=1+s.x*7,py=8+s.y*7;f(px+1,py+1,5,5,p.person);f(px+2,py+2,3,3,p.dark);f(px+3,py+1,1,4,p.person);f(px+1,py+3,4,1,p.person);
 f(94,8,34,49,p.dark);pix('TIME',95,10,p.ink);pix(s.timer?String(Math.ceil(s.timer/10))+'S':'--',95,17,warning?p.warn:p.mark);
 f(95,24,30,3,p.fixedInk);f(95,24,Math.floor(30*s.timer/s.duration),3,warning?p.warn:p.stripe);
 pix('KEY '+s.switches,95,30,p.switch);pix('STEP',95,38,p.ink);pix(String(s.budget-s.spent),95,45,p.home);
 f(0,57,128,7,p.dark);
 const status=s.event===4?w('forced'):s.event===7?w('duplicate'):s.event===5?w('blocked'):s.found===3?w('home'):warning?w('soon'):s.event===3?w('got'):s.hint?w('inspect'):s.timer?w('open'):w('shut');
 mid(status,57,warning?p.warn:p.mark);
 if(s.phase||freeze||cut){f(5,14,118,34,p.dark);f(5,14,118,1,p.home);f(5,47,118,1,p.home);mid(cut||s.phase===3?w('cutoff'):freeze?w('pause'):s.phase===1?w('win'):s.reason===1?w('seals'):s.reason===2?w('switches'):w('budget'),18,p.mark);pix('MARK '+s.count+'/2 SAFE '+s.seals,32,29,p.ink);mid(stage===8?'':freeze?w('again'):s.phase===1?w('next'):w('retry'),39,p.home);}
}
