import {WATERS,type SaltwindFrame,type Palette,type Scene} from './saltCore';
export function drawSaltwind(c:CanvasRenderingContext2D,scene:Scene,m:SaltwindFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const sea=mono?'#18252a':'#112934',deep=mono?'#102025':'#11232e',wood=mono?'#5b6b65':'#846b60',wave=mono?'#8aa99f':'#59a1a6';
 const ink=mono?'#f9f6cf':'#fff2cb',sand=mono?'#cfddbd':'#ffc384',mint=mono?'#c4ddca':'#88e5cb',bad=mono?'#ede9c4':'#ffb4a9';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,hue=ink)=>{c.fillStyle=hue;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 function token(x:number,y:number,n:number,col:string){
  if(n===0){rect(x+2,y,1,5,col);rect(x,y+2,5,1,col);rect(x+1,y+1,3,3,col);}
  else if(n===1){rect(x+1,y,3,1,col);rect(x,y+1,5,3,col);rect(x+1,y+4,3,1,col);rect(x+2,y+1,1,3,deep);}
  else if(n===2){rect(x+1,y,3,1,col);rect(x+1,y+4,3,1,col);rect(x,y+1,1,3,col);rect(x+4,y+1,1,3,col);rect(x+2,y+2,1,1,col);}
  else{rect(x+1,y,3,1,col);rect(x+1,y+1,1,2,col);rect(x+3,y+1,1,2,col);rect(x,y+3,5,1,col);rect(x+2,y+4,1,1,col);}
 }
 function light(x:number,y:number,on:boolean){
  rect(x+5,y+1,4,7,wood);rect(x+4,y+2,6,1,ink);rect(x+6,y+4,2,2,ink);rect(x+4,y+8,6,1,wood);
  if(on){rect(x+1,y+1,2,1,mint);rect(x+11,y+1,2,1,mint);}
 }
 function boat(x:number,y:number){
  rect(x+3,y+5,10,3,deep);rect(x+4,y+5,7,2,ink);rect(x+6,y+7,3,1,ink);rect(x+7,y,1,5,sand);
  rect(x+8,y+2,2,2,sand);rect(x+8,y+4,3,1,sand);
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,sea);
 const h=WATERS[area];
 if(scene!=='field'||!m){
  rect(85,8,41,41,deep);
  light(101,14,true);rect(93,27,25,2,wood);boat(92,33);
  for(let i=0;i<4;i++){rect(86+i*9,30+i%2*12,5,1,wave);token(88+i*9,45,i,i%2?mint:sand);}
  if(scene==='title'){txt(ja?'しおかぜの':'SALTWIND',4,11,10);txt(ja?'こうかんみなと':'BARTER PORTS',4,29,8,mint);}
  else if(scene==='complete'){txt(ja?'ぜんぶ とどいた！':'All ports visited',4,15,8);txt((ja?'ベスト ':'BEST ')+best,4,30,8,mint);}
  else{txt(ja?h.ka:h.en,4,11,8);txt((area+1)+' / '+open,4,30,9,mint);}
  txt(scene==='harbors'?(ja?'Aで しゅっぱつ':'A: Sail'):(ja?'Aで みなとを えらぶ':'A: Pick a harbor'),4,55);return;
 }
 txt(ja?'にもつ':'CARGO',4,3);
 rect(ja?28:31,2,22,7,deep);token(33,3,m.cargo0,m.active===0?ink:wave);token(43,3,m.cargo1,m.active===1?ink:wave);
 rect(m.active===0?32:42,8,7,1,mint);txt(ja?'とうだい':'ORDER',60,3,7,m.pair?mint:sand);
 token(90,3,m.need0,sand);token(100,3,m.need1,sand);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',110,3,6);
 const map=h.map.join('');
 for(let i=0;i<map.length;i++){
  const x=4+i%8*15,y=13+(i>>3)*10,k=map[i];rect(x,y,14,9,deep);
  if(k==='#'){rect(x,y,13,9,wood);for(let z=1;z<12;z+=3)rect(x+z,y+z%6,2,1,sea);}
  else if(k==='L')light(x,y,m.pair===1);
  else if(k==='>'||k==='<'){const n=k==='>'?1:-1;rect(x+4,y+4,7,1,wave);rect(x+7+n*2,y+3,2,1,wave);rect(x+7+n*2,y+5,2,1,wave);}
  else if(k>='0'&&k<='3'){rect(x+2,y+1,10,7,wood);rect(x+4,y+2,6,1,ink);rect(x+6,y+4,2,3,wave);}
  else rect(x+2+i%3,y+6,4,1,i%2?sea:wave);
 }
 boat(4+m.pos%8*15,13+(m.pos>>3)*10);
 if(m.dock>=0&&m.ask>=0){
  txt(m.evt===4?(ja?'ちがう にもつ':'Wrong cargo'):(ja?'A こうかん':'A: BARTER'),4,55,7,m.evt===4?bad:ink);token(70,56,m.ask,sand);txt('>',79,55,7,mint);token(89,56,m.give,mint);txt('B',103,55,7,wave);
 }else{
  const msg=m.light?(m.pair?(ja?'Aで おとどけ':'A: Deliver both'):(ja?'ふたつ そろえてね':'Bring both requested items')):
  m.dock>=0?(ja?'おみせは しなぎれ':'Dock is out of stock'):m.evt===10?(ja?'そこは あさい':'Too shallow'):(ja?'じゅうじで すすむ Bで にもつ':'D-pad: Sail  B: Cargo');
  txt(msg,4,55,7,m.evt===5||m.evt===6||m.evt===10?bad:ink);
 }
 txt(String(m.limit-m.steps),111,55,6,wave);
 if(pause||cut||m.phase){
  rect(11,22,106,16,deep);rect(11,22,106,1,mint);
  const msg=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'ふたつ とどいた！':'Both items delivered!'):(ja?'こうかい おしまい':'Out of moves');
  txt(msg,15,26,8);
 }
}
