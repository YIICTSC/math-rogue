import {targets,tagOf,type NotchPalette,type NotchScene,type NotchState} from './notchCore';
const glyph:Record<string,string>={'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110111111111101','O':'111101101101111','P':'110101110100100','Q':'111101101111001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','?':'111001011000010','!':'010010010000010','-':'000000111000000','+':'000010111010000','/':'001001010100100',':':'000010000010000','.':'000000000000010',',':'000000000010100',"'":'010010000000000','(':'010100100100010',')':'010001001001010',' ':'000000000000000'};
const words={
 title:['継ぎ印カードの研究競争','LINKED-NOTCH RECORD RACE','つぎじるしカードの けんきゅうきょうそう'],
 sub:['二つの記録を先にそろえよう','FINISH BOTH RECORDS FIRST','ふたつの きろくを さきに'],
 start:['A 開始 B 説明','A START  B GUIDE','A はじめる B せつめい'],
 g1:['十字で移動 A選択 B実行','MOVE; A SELECT B USE','じゅうじで いどう Aえらぶ Bつかう'],
 g2:['ゲージ12で補充 手札4枚','GAUGE 12 DRAWS; 4 IN HAND','ゲージ12で ほじゅう 4まい'],
 g3:['同じ印の有効札で+6','SAME VALID TAG: +6','おなじ しるしの ふだで +6'],
 g4:['台2個まで 3個目で古い台を除く','2 STANDS; 3RD CLEARS OLDEST','だい2こ 3こめで ふるいだいを のぞく'],
 g5:['G・1・2を準備 X・Yで記録','SET G/1/2; RECORD X/Y','G・1・2を じゅんび X・Yで きろく'],
 g6:['F整理机は未使用札を永久に片づける','F FILES CARD; NO LINK BONUS','Fは ふだを かたづける ボーナスなし'],
 choose:['研究室を選択','CHOOSE LAB','へやを えらぶ'],resume:['続きから','RESUME','つづきから'],record:['記録','BEST','きろく'],none:['未記録','NO RECORD','きろくなし'],
 wait:['補充を待つ','WAIT FOR CARDS','ほじゅうを まつ'],play:['A 選択 B 実行','A SELECT   B USE','A えらぶ B つかう'],
 blocked:['台か壁で止まった','WALL OR STAND BLOCKED','だいか かべで とおれない'],
 fifo:['最古の台が片づいた！','OLDEST STAND REMOVED!','ふるい だいが かたづいた！'],
 placed:['台を置いた','STAND PLACED','だいを おいた'],
 recorded:['記録をそろえた！','RECORD COMPLETED!','きろく かんせい！'],
 reject:['ここでは使えない','CANNOT USE HERE','ここでは つかえない'],
 file:['札を片づけた','CARD FILED','ふだを かたづけた'],
 win:['先に記録完了！','YOU FINISH FIRST!','さきに きろく かんせい！'],lose:['相手が先着','RIVAL FINISHED FIRST','あいてが さきに かんせい'],resource:['札・歩行資源不足','RESOURCES EXHAUSTED','ふだ・あるける かず なし'],draw:['同時 引き分け','SIMULTANEOUS DRAW','どうじ ひきわけ'],
 next:['A 次へ B 一覧','A NEXT  B LIST','A つぎ B えらぶ'],retry:['A 再挑戦 B 一覧','A RETRY  B LIST','A もういちど B えらぶ'],
 pause:['一時停止','PAUSED','おやすみ'],again:['A 再開 B 一覧','A RESUME B LIST','A つづき B えらぶ'],cutoff:['時間切れ','TIME OVER','じかんぎれ'],complete:['8研究室クリア！','ALL 8 LABS CLEAR!','やっつ クリア！']
} as const;
const names=[['基礎研究','BASIC LAB','きそけんきゅう'],['早い相手','QUICK RIVAL','はやい あいて'],['標本室','SPECIMEN LAB','ひょうほんしつ'],['工作室','WORKSHOP','こうさくしつ'],['競技室','SPEED LAB','きょうぎしつ'],['資料室','ARCHIVE LAB','しりょうしつ'],['天文室','STAR LAB','てんもんしつ'],['総合','FINAL LAB','そうごう']];
const color={bg:'#182b38',floor:'#294853',grid:'#345866',dark:'#0c1d2b',wall:'#65747b',wallInk:'#394955',human:'#9ce3d2',rival:'#edb18e',text:'#e9ecd0',gold:'#fbd078',muted:'#8daa9b',stand:'#84b2bb'};
const mono={bg:'#1b2820',floor:'#35483b',grid:'#415845',dark:'#111a14',wall:'#8a9783',wallInk:'#495b4b',human:'#e3efcc',rival:'#acbea3',text:'#f0f1d7',gold:'#f5f6e4',muted:'#a7b49d',stand:'#a4ba9b'};
const letters=['G','1','2','X','Y'];
export function drawNotch(c:CanvasRenderingContext2D,scene:NotchScene,s:NotchState|undefined,stage:number,open:number,best:number,records:number[],resume:number,lang:number,palette:NotchPalette,freeze:boolean,cut:boolean){
 const p=palette==='pocket'?mono:color,l=lang===1?1:lang===2?2:0,w=(k:keyof typeof words)=>words[k][l];c.imageSmoothingEnabled=false;
 function f(x:number,y:number,ww:number,h:number,ink:string){c.fillStyle=ink;c.fillRect(x,y,ww,h);}
 function pix(str:string,x:number,y:number,col=p.text){for(const ch of str.toUpperCase()){const g=glyph[ch]??glyph['?'];for(let i=0;i<15;i++)if(g[i]==='1')f(x+i%3,y+Math.floor(i/3),1,1,col);x+=4;}}
 function text(str:string,x:number,y:number,col=p.text,wide=126,center=false){if(l===1){const v=str.slice(0,Math.floor(wide/4));pix(v,center?Math.round(x-v.length*2):x,y+1,col);}else{c.font='8px sans-serif';c.textBaseline='top';c.textAlign=center?'center':'left';c.fillStyle=col;c.fillText(str,x,y,wide);}}
 const mid=(str:string,y:number,col=p.text)=>text(str,64,y,col,126,true);
 function notch(x:number,y:number,t:number,ink:string){
  if(t===0){f(x+2,y,1,1,ink);f(x+1,y+1,3,1,ink);f(x,y+2,5,1,ink);f(x,y+3,1,1,ink);f(x+4,y+3,1,1,ink);}
  else if(t===1){f(x+1,y,3,1,ink);f(x,y+1,1,3,ink);f(x+4,y+1,1,3,ink);f(x+1,y+4,3,1,ink);}
  else if(t===2){f(x,y,5,1,ink);f(x,y+1,1,4,ink);f(x+4,y+1,1,4,ink);f(x,y+4,5,1,ink);}
 }
 f(0,0,128,64,p.bg);
 if(scene==='title'){mid(w('title'),2,p.gold);mid(w('sub'),14);for(let i=0;i<3;i++){const x=30+i*25;f(x,26,19,18,p.floor);f(x+1,27,17,1,p.gold);notch(x+7,30,i,p.gold);pix(letters[i],x+8,37,p.human);}mid(w('start'),54,p.gold);return;}
 if(scene==='guide'){[w('g1'),w('g2'),w('g3'),w('g4'),w('g5'),w('g6')].forEach((t,i)=>mid(t,1+i*9,i===2||i===3?p.gold:p.text));mid(w('start'),55,p.gold);return;}
 if(scene==='levels'){mid(w('choose'),1,p.gold);for(let i=0;i<8;i++){const x=5+i%4*30,y=12+Math.floor(i/4)*15;f(x,y,27,13,i===stage?p.gold:i<open?p.floor:p.dark);pix(i<open?String(i+1):'-',x+12,y+4,i===stage?p.dark:p.text);if(resume===i)f(x+21,y+2,3,3,p.human);}mid(names[stage][l],43);mid(resume===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('none'),54,p.gold);return;}
 if(scene==='complete'){mid(w('complete'),8,p.gold);mid(w('record')+' '+best,27);mid(w('next'),49,p.human);return;}
 if(!s)return;
 const q=s as Record<string,number>;
 f(0,0,128,8,p.dark);pix('P '+s.hcount+'/2',1,1,p.human);pix('S'+(s.level+1),54,1,p.gold);pix('C '+s.ccount+'/2',101,1,p.rival);
 function room(prefix:string,x0:number,ink:string){
  const x=q[prefix+'x'],y=q[prefix+'y'],occ=q[prefix+'occupancy'],set=q[prefix+'prepared'],recs=q[prefix+'records'];
  const stations=[[2,q.gate],[1,1],[1,3],[q.r1x,q.r1y],[q.r2x,q.r2y]];
  for(let yy=0;yy<5;yy++)for(let xx=0;xx<7;xx++){
   const x1=x0+xx*6,y1=9+yy*6;f(x1,y1,6,6,p.floor);f(x1,y1+5,6,1,p.grid);f(x1+5,y1,1,6,p.grid);
   if(xx===3&&yy!==q.gate||xx===q.wx&&yy===q.wy){f(x1,y1,6,6,p.wall);f(x1,y1+2,6,1,p.wallInk);f(x1+2,y1,1,6,p.wallInk);continue;}
   const spot=xx===3&&yy===q.gate?0:xx===1&&yy===0?1:xx===1&&yy===4?2:-1;
   if(spot>=0){f(x1,y1,6,1,p.stand);f(x1,y1+5,6,1,p.stand);if(occ&(1<<spot)){f(x1+1,y1+1,4,4,p.stand);f(x1+2,y1+2,2,2,p.dark);}else f(x1+2,y1+2,2,2,p.muted);}
   if(xx===0&&yy===q.gate)pix('F',x1+1,y1,p.muted);
   const t=stations.findIndex(([a,b])=>a===xx&&b===yy);if(t>=0){pix(letters[t],x1+1,y1,t<3&&set&(1<<t)||t>=3&&recs&(1<<(t-3))?ink:p.gold);}
   if(x===xx&&y===yy){f(x1+1,y1+1,4,4,ink);f(x1+2,y1+2,2,2,p.dark);f(x1+2,y1,2,1,ink);}
  }
 }
 room('h',1,p.human);room('c',85,p.rival);
 // Both actual independent gauges, three prepared sites and visible FIFO stack.
 pix('SET',46,9,p.gold);for(let i=0;i<3;i++){f(58+i*8,9,6,5,s.hprepared&(1<<i)?p.human:p.dark);if(s.cprepared&(1<<i))f(59+i*8,13,4,1,p.rival);}
 pix('P',46,16,p.human);f(51,17,29,3,p.dark);f(51,17,Math.floor(29*s.hgauge/12),3,p.human);
 pix('C',46,22,p.rival);f(51,23,29,3,p.dark);f(51,23,Math.floor(29*s.cgauge/12),3,p.rival);
 pix('FIFO',46,29,p.text);for(let i=0;i<2;i++){const id=q['hfifo'+i];f(64+i*8,29,7,8,p.dark);if(id>=0)pix(letters[targets[id]],66+i*8,30,p.gold);}
 // Four actual physical hand identities; chosen border, target glyph and notch.
 f(0,40,128,17,p.dark);
 for(let j=0;j<4;j++){
  const x=1+j*23,id=q['hhand'+j],selected=j===s.hsel&&id>=0;
  f(x,41,22,15,selected?p.gold:p.grid);f(x+1,42,20,13,p.floor);
  if(id>=0){const t=tagOf(s.level,id);pix(letters[targets[id]],x+3,43,p.text);notch(x+10,43,t,t===s.hprev?p.gold:p.human);pix(String(id),x+3,50,p.text);if(t===s.hprev)pix('+',x+15,50,p.gold);}
  else pix('-',x+9,46,p.muted);
 }
 pix('STK '+s.hstock,94,42,p.gold);pix('W '+(s.budget-s.hspent),94,49,p.text);
 f(0,57,128,7,p.dark);
 const status=s.hevent===3?w('blocked'):s.hevent===4?s.hremoved>=0?w('fifo'):w('placed'):s.hevent===5?w('recorded'):s.hevent===6?w('file'):s.hevent===7?w('reject'):s.hlen?w('play'):w('wait');mid(status,57,p.gold);
 if(s.phase||freeze||cut){f(5,14,118,34,p.dark);f(5,14,118,1,p.human);f(5,47,118,1,p.human);mid(cut||s.phase===3?w('cutoff'):freeze?w('pause'):s.phase===1?w('win'):s.reason===1?w('lose'):s.reason===3?w('draw'):w('resource'),18,p.gold);pix('P '+s.hcount+'/2 C '+s.ccount+'/2',32,29);mid(stage===8?'':freeze?w('again'):s.phase===1?w('next'):w('retry'),39,p.human);}
}
