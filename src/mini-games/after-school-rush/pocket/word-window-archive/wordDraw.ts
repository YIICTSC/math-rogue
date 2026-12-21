import type {WordFrame,WordPalette} from './wordCore';
export type WordScene='title'|'select'|'field'|'complete';
const cards=[{"word":["し","り","と","り"],"tray":["た","こ","と","き","す","は","び","ち","の","し","う","り"],"info":["ことばの あそび","Word game"],"second":["おわりの おとから つなぐ","Next word starts with the last sound"]},{"word":["す","い","と","う"],"tray":["せ","や","ほ","ん","あ","ま","き","す","と","に","う","い"],"info":["のむ ものを いれる","For a drink"],"second":["ふたを して もちあるく","A capped bottle you carry"]},{"word":["つ","み","き"],"tray":["み","た","か","き","ま","し","ね","ら","く","や","の","つ"],"info":["つんで あそぶ","Things you stack"],"second":["きの かたちを かさねる","Playing by piling up wooden shapes"]},{"word":["ま","つ","ぼ","っ","く","り"],"tray":["き","ん","く","の","は","ま","ぼ","ち","り","つ","こ","っ"],"info":["はやしで ひろう","Found in a grove"],"second":["まつの きに つく","Grows on a pine tree"]},{"word":["こ","い","の","ぼ","り"],"tray":["け","ぼ","の","ふ","り","は","る","め","ひ","な","こ","い"],"info":["そらを およぐ","Swims in the sky"],"second":["こどもの ひに かざる","A Children's Day decoration"]},{"word":["あ","ま","の","が","わ"],"tray":["さ","が","む","は","わ","お","ほ","し","あ","み","の","ま"],"info":["よぞらの かわ","A river in the sky"],"second":["ほしが たくさん ならぶ","A band made of countless stars"]},{"word":["し","ろ","つ","め","く","さ"],"tray":["り","う","さ","の","は","な","し","め","み","つ","ろ","く"],"info":["はらっぱの はな","A flower in the grass"],"second":["よつばを さがす","Look for four leaflets"]},{"word":["お","り","が","み"],"tray":["は","な","と","ち","お","り","か","が","う","み","や","す"],"info":["かみで つくる","Made from paper"],"second":["おって つるに する","Fold it to make a crane"]},{"word":["た","な","ば","た"],"tray":["き","ば","み","さ","つ","ね","は","よ","る","た","ほ","な"],"info":["ほしの おまつり","Star festival"],"second":["ささに ねがいを かざる","Hang wishes on bamboo"]}];
const accent=['#e8ab90','#eaddaf','#a8d5ab','#d5b8ec','#b8c7ef','#aee1df','#f6b98b','#ece095','#e3aeca'];
const tags=[['あそび','Play'],['くらし','Home'],['おもちゃ','Toy'],['もり','Forest'],['きせつ','Season'],['そら','Sky'],['はらっぱ','Field'],['こうさく','Craft']];
export function drawWord(ctx:CanvasRenderingContext2D,scene:WordScene,m:WordFrame|undefined,stage:number,unlocked:number,best:number,pause:boolean,cut:boolean,palette:WordPalette,ja:boolean,short:boolean,untimed=false){
 const room=cards[short?8:stage],color=palette==='pocket',back=color?'#201b33':'#1d2822',panel=color?'#493850':'#394d40',
  line=color?'#68526e':'#5d7865',light=color?'#fcf0d5':'#ecf4d4',ink=color?accent[short?8:stage]:'#b5d3ac',pale=color?'#d0bdca':'#a1b5a0',mark=color?'#ffd389':'#edf3a6';
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(s:string,x:number,y:number,n:number,c:string,w=128-x)=>{
  ctx.font='bold '+n+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y,w);
 };
 const ticket=(x:number,y:number,c:string)=>{rect(x,y,5,6,c);rect(x+1,y+2,3,1,back);rect(x+1,y+4,2,1,back);};
 ctx.imageSmoothingEnabled=false;rect(0,0,128,64,back);
 if(scene!=='field'||!m){
  rect(89,4,35,43,panel);rect(92,7,29,35,line);rect(94,9,25,31,back);
  rect(105,8,2,31,ink);rect(93,22,26,2,ink);
  label('あ',95,12,8,mark);label('ゆ',108,26,8,light);
  const n=ja?0:1;
  label(scene==='title'?(ja?'ことばの':'Word Window'):scene==='complete'?(ja?'ぜんぶ ひらいた！':'All words opened!'):tags[stage][n],5,8,8,light);
  label(scene==='title'?(ja?'ひょうほんまど':'Archive'):scene==='complete'?(ja?'ベスト ':'BEST ')+best:(stage+1)+' / '+unlocked,5,22,8,ink);
  label(scene==='select'?(ja?'A で しらべる':'A: inspect'):(ja?'A で えらぶ':'A: choose'),5,54,8,light);
  return;
 }
 rect(3,1,121,28,panel);
 const ended=cut||m.phase>0;
 const clue=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===2?(ja?'インク が なくなった':'No ink left'):
  m.phase===1?(ja?'ことばが そろった！':'Word complete!'):pause?(ja?'いちじていし':'Paused'):
  (m.hint?room.second:room.info)[ja?0:1];
 label(clue,6,3,8,light,short?96:115);
 if(short&&!ended&&!untimed)label(Math.ceil(m.left/30)+'s',105,4,7,ink,17);
 for(let i=0;i<room.word.length;i++){
  const x=6+i*13,revealed=Boolean(m.revealed&(1<<i));
  rect(x,15,11,12,back);rect(x,26,11,1,revealed?light:line);
  if(revealed||ended)label(room.word[i],x+1,16,8,revealed?light:pale,9);
  else rect(x+4,20,3,1,ink);
 }
 for(let i=0;i<12;i++){
  const x=4+(i%4)*22,y=31+Math.floor(i/4)*10,done=Boolean(m.chosen&(1<<i));
  rect(x,y,19,9,done?back:panel);
  if(done){rect(x+2,y+6,3,1,line);rect(x+1,y+5,1,1,line);}
  else rect(x+2,y+6,3,1,ink);
  label(room.tray[i],x+7,y+1,7,done?pale:light,10);
  if(!ended&&m.focus===i){rect(x,y,19,1,mark);rect(x,y+8,19,1,mark);rect(x,y,1,9,mark);rect(x+18,y,1,9,mark);}
 }
 for(let i=0;i<m.cap;i++)ticket(92+i%4*8,33+Math.floor(i/4)*8,i<m.tickets?mark:line);
 if(!ended){label(ja?'A えらぶ':'A PICK',92,49,7,light,32);label(m.hint?(ja?'B みた':'B USED'):m.tickets<=1?(ja?'B なし':'B OFF'):(ja?'B ヒント':'B CLUE'),92,56,6,ink,33);}
}
