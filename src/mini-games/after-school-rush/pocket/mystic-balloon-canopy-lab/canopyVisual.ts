import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {CanopyPhase as P,type CanopyPalette,type CanopyScreen} from './canopyCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const letters={"ふ":["0010000","0001000","0000000","0010000","0100100","1000101","0011010"],"え":["0011000","0000000","0111110","0000100","0011000","0100101","1000010"],"は":["0100100","0100100","0111110","0100100","0100100","0101110","0110101"],"ら":["0011000","0000000","0010000","0101110","0110001","0000001","0011110"],"ぶ":["0010101","0001000","0010000","0000100","0100001","1001010","0000100"],"へ":["0000000","0010000","0101000","1000100","0000010","0000001","0000000"],"か":["0010010","0010001","1111001","0010100","0100100","0100100","1001000"],"れ":["0100000","1110100","0101010","0110010","1100010","0100010","0100001"],"べ":["0000101","0000000","0010000","0101000","1000100","0000010","0000001"],"ジ":["0100101","0100101","0000001","0100010","0000100","0101000","1110000"],"ャ":["0000000","0010000","0010001","0111111","0001010","0001000","0000100"],"ン":["1000000","0100000","0000001","0000010","0000100","0101000","1010000"],"プ":["0000101","1111100","0000010","0000010","0000100","0001000","0110000"],"が":["0010101","0010101","1111000","0010100","0100100","0100100","1001000"],"わ":["0100000","1110110","0101001","0110001","1100001","0100010","0100100"]} as Readonly<Record<string,readonly string[]>>;
const wordset={"title":["ふうせんの ていえん","CANOPY LAB"],"start":["はじめる","START"],"select":["えらぶ","CHOOSE TERRACE"],"seeds":["しるし","SEEDS"],"pause":["いちじていし","PAUSED"],"clear":["クリア","CLEAR"],"next":["つぎへ","NEXT"],"retry":["もういちど","TRY AGAIN"],"drop":["おしまい","TRY AGAIN"],"time":["じかんぎれ","TIME UP"],"finish":["すべて クリア","ALL CLEAR"],"launch":["A ジャンプ","A JUMP"],"hold":["B ながおし","HOLD B"],"air":["ふわり","AIR"]} as const;
export const canopyKanaComplete=()=>Object.values(wordset).every(([ja])=>[...ja].every(c=>c===' '||c in glyph||c in letters||hasLcdKana(c)));
const palettes={original:['#102520','#334747','#4c7863','#84aa84','#edf2d4','#f4c084'],pocket:['#251d34','#46344f','#715e75','#ad858e','#faead3','#ffbd92']} as const;
export function renderCanopy(c:CanvasRenderingContext2D,s:CanopyScreen,p:CanopyPalette,kana:boolean,trial=false){
 const [dark,deck,leaf,soft,ink,gold]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,t:string=ink)=>{c.fillStyle=t;c.fillRect(x|0,y|0,w,h);};
 const box=(x:number,y:number,w:number,h:number,t:string=ink)=>{f(x,y,w,1,t);f(x,y+h-1,w,1,t);f(x,y,1,h,t);f(x+w-1,y,1,h,t);};
 function latin(str:string,x:number,y:number,t:string=ink){
  [...str].forEach((ch,n)=>(glyph[ch]??[]).forEach((r,j)=>{for(let i=0;i<3;i++)if(r&(4>>i))f(x+n*4+i,y+j,1,1,t);}));
 }
 function word(pair:readonly[string,string],x:number,y:number,t:string=ink){
  if(!kana){latin(pair[1],x,y+1,t);return;}
  [...pair[0]].forEach((ch,i)=>{
   const xx=x+i*8,a=letters[ch];
   if(ch===' ')return;
   if(ch in glyph)latin(ch,xx+2,y+1,t);
   else if(a)a.forEach((line,j)=>[...line].forEach((bit,k)=>{if(bit==='1')f(xx+k,y+j,1,1,t);}));
   else drawLcdKana(c,ch,xx,y,t);
  });
 }
 const mid=(t:readonly[string,string],y:number,v:string=ink)=>word(t,(128-(kana?t[0].length*8:t[1].length*4))>>1,y,v);
 const dot=(x:number,y:number,t:string)=>{f(x-1,y-2,3,1,t);f(x-2,y-1,5,3,t);f(x-1,y+2,3,1,t);f(x-1,y-1,1,1,ink);};
 const camera=Math.max(0,Math.min(s.x-40,s.exit-111)),screen=(h:number)=>53-Math.round(h*.84);
 f(0,0,128,64,dark);c.save();c.beginPath();c.rect(0,10,128,54);c.clip();
 f(0,32,128,32,deck);
 for(let i=0;i<7;i++){
  const x=(i*27-Math.floor(camera/3)+3300)%165-22,y=35-(i+s.stage)%4*3;
  f(x,y,19,19,leaf);f(x+2,y-3,15,3,leaf);f(x+4,y-6,11,3,leaf);
  f(x+5,y+3,2,6,soft);f(x+11,y+3,2,6,soft);f(x+1,y,17,1,soft);
 }
 for(let i=0;i<10;i++){
  const x=(i*46+s.stage*7+1200-camera%46)%143,y=13+(i*19)%18;
  f(x,y,3,1,i%3?leaf:soft);if(i%3===0)f(x+1,y-1,1,3,soft);
 }
 for(const [start,end,h] of s.soil){
  const x=start-camera,w=end-start+1,y=screen(h);
  f(x,y,w,3,soft);f(x,y+3,w,6,leaf);f(x,y+9,w,3,deck);
  for(let o=4;o<w;o+=7){f(x+o,y+3,1,4,deck);f(x+o+1,y+7,3,1,deck);}
  f(x+w-4,y-4,1,4,gold);f(x+w-6,y-5,5,2,gold);
 }
 s.beads.forEach(([at,lo,hi],i)=>{
  const x=at-camera,y1=screen(hi),y2=screen(lo);
  if(x< -5||x>133)return;
  if(s.bits&(1<<i)){f(x-2,y1+5,1,2,ink);f(x-1,y1+6,2,2,ink);f(x+1,y1+4,2,2,ink);}
  else {for(let y=y1;y<y2;y+=4){f(x-3,y,1,2,gold);f(x+3,y+1,1,2,gold);}dot(x,(y1+y2)>>1,gold);}
 });
 const px=s.exit-camera,py=screen(s.soil.at(-1)?.[2]??0);
 if(px>-10&&px<138){box(px-7,py-19,14,19,ink);f(px-5,py-17,10,17,s.caught===s.beads.length?leaf:deck);f(px+2,py-9,2,2,gold);}
 if(s.phase!==P.Shelf&&s.phase!==P.Title){
  const x=s.x-camera,y=screen(s.y);
  if(s.balloon){dot(x-6,y-16,gold);dot(x+5,y-16,soft);dot(x-1,y-21,ink);f(x-4,y-13,1,4,soft);f(x+3,y-12,1,4,soft);f(x,y-18,1,10,soft);}
  f(x-4,y-9,7,3,ink);f(x-3,y-6,6,3,gold);f(x-4,y-3,2,3,ink);f(x,y-3,2,3,ink);f(x+1,y-8,1,1,dark);f(x+4,y-4,2,1,ink);
 }
 c.restore();
 if(s.phase===P.Title||s.phase===P.Shelf){
  f(4,5,120,35,dark);box(4,5,120,35,soft);mid(wordset.title,10);
  if(s.phase===P.Title){mid(wordset.start,25,gold);dot(20,49,gold);dot(28,45,soft);dot(36,49,ink);}
  else{mid(wordset.select,21);latin((s.selected+1)+' / '+s.open,53,32,gold);for(let i=0;i<8;i++)box(12+i*14,47,8,5,i<s.open?ink:leaf);}
  return;
 }
 f(0,0,128,10,dark);word(wordset.seeds,3,1);latin(s.caught+'/'+s.beads.length,kana?31:29,2,gold);
 word(wordset.air,kana?65:75,1,soft);box(91,2,34,6,soft);f(93,4,Math.max(0,Math.round(30*s.air/s.capacity)),2,gold);
 if(s.phase===P.Play&&s.frame<70&&s.ground){f(30,28,68,11,dark);mid(wordset.launch,30,gold);}
 if(s.phase===P.Play&&s.balloon&&s.caught===0)word(wordset.hold,69,54,gold);
 if(s.phase!==P.Play){
  f(17,17,94,29,dark);box(17,17,94,29,soft);
  if(s.phase===P.Clear){mid(wordset.clear,22,gold);if(!trial)mid(wordset.next,34);}
  else if(s.phase===P.Pause)mid(wordset.pause,27);
  else if(s.phase===P.Finish)mid(wordset.finish,25,gold);
  else{mid(s.phase===P.Time?wordset.time:wordset.drop,22,gold);if(!trial)mid(wordset.retry,34);}
 }
}
