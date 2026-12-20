import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {RookPhase as P,type RookPalette,type RookView} from './rookCore';
const latin:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
 I:[7,2,2,2,7],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],
};
const extra:Readonly<Record<string,readonly string[]>>={
 'は':['1000100','1000100','1001111','1000100','1000100','1001110','0101011'],
 'と':['0100000','0100000','0100111','0111000','1000000','1000000','0111111'],
 'え':['0011000','0000000','0111110','0000100','0011000','0100101','1000010'],
 'ら':['0011000','0000000','0010000','0101110','0110001','0000001','0011110'],
 'ぶ':['0010101','0001000','0010000','0000100','0100001','1001010','0000100'],
 'け':['1000100','1000100','1001111','1000100','1000100','0100100','0001000'],
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'ひ':['0000000','1110010','0100001','1000001','1000001','1000010','0111100'],
 'ご':['0111100','0000101','0000000','0000000','0000000','0100000','0011110'],
 'が':['0010101','0010000','1111001','0010100','0100100','0100100','1001000'],
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
};
const phrases={title:['リトル ルーク','LITTLE ROOK'],start:['A はじめる','A START'],choose:['えらぶ','SELECT'],moves:['のこり','LEFT'],
 take:['とる','TAKE'],cover:['まもる','GUARD'],ring:['おうて','CHECK'],mate:['つめ','MATE'],
 unsafe:['うごけない','ILLEGAL'],wrong:['ちがう','TRY'],good:['せいかい','SOLVED'],clear:['クリア','CLEAR'],
 all:['すべて クリア','ALL CLEAR'],resume:['いちじていし','PAUSED'],time:['じかんぎれ','TIME UP'],
 next:['A つぎ','A NEXT'],redo:['A もういちど','A RETRY']} as const;
export const rookKanaComplete=()=>Object.values(phrases).every(([ja,en])=>[...ja].every(ch=>!!latin[ch]||!!extra[ch]||hasLcdKana(ch))&&[...en].every(ch=>ch===' '||!!latin[ch]));
const schemes={original:['#142536','#24384e','#526476','#819497','#d7e7dc','#fff0af','#edb587','#f7f4df'],
 pocket:['#211930','#352b4b','#695b77','#9b839d','#dec6c3','#ffdd9b','#f4a395','#fff0dd']} as const;
const figs:Readonly<Record<string,readonly string[]>>={
 R:['10101','11111','01110','01110','11111'],B:['00100','01110','01010','01110','11111'],N:['01100','11110','10011','00111','11111'],
 K:['00100','01110','10101','01110','11111'],Q:['10101','01110','11011','01110','11111'],P:['00100','01110','00100','01110','11111'],
};
export function drawRook(ctx:CanvasRenderingContext2D,s:RookView,p:RookPalette,kana:boolean){
 const [wall,slate,trim,dark,lite,gold,rose,white]=schemes[p];
 const f=(x:number,y:number,w:number,h:number,color:string=white)=>{ctx.fillStyle=color;ctx.fillRect(x|0,y|0,w,h);};
 const box=(x:number,y:number,w:number,h:number,c:string)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 const corners=(x:number,y:number,n:number,c:string)=>{for(const dx of [0,n-2])for(const dy of [0,n-2]){
  f(x+dx,y+dy,2,1,c);f(x+dx+(dx?1:0),y+dy,1,2,c);
 }};
 const digit=(s:string,x:number,y:number,c:string=white)=>{[...s].forEach((ch,i)=>(latin[ch]??[]).forEach((n,j)=>{for(let k=0;k<3;k++)if(n&(4>>k))f(x+i*4+k,y+j,1,1,c);}));};
 const word=(pair:readonly[string,string],x:number,y:number,c:string=white)=>{
  if(!kana){digit(pair[1],x,y+1,c);return;}
  [...pair[0]].forEach((ch,i)=>{
   if(ch===' ')return;const x2=x+i*8,lines=extra[ch];
   if(lines)lines.forEach((r,j)=>{for(let k=0;k<7;k++)if(r[k]==='1')f(x2+k,y+j,1,1,c);});
   else if(latin[ch])digit(ch,x2+2,y+1,c);else drawLcdKana(ctx,ch,x2,y,c);
  });
 };
 const mid=(pair:readonly[string,string],y:number,c?:string)=>word(pair,Math.floor((128-(kana?8*pair[0].length:4*pair[1].length))/2),y,c);
 function man(x:number,y:number,ch:string,color:string,alt:string,scale=1){
  const a=figs[ch.toUpperCase()];if(!a)return;
  a.forEach((r,j)=>{for(let k=0;k<5;k++)if(r[k]==='1'){
   const hollow=j===2&&k===2&&ch===ch.toLowerCase();f(x+k*scale,y+j*scale,scale,scale,hollow?alt:color);
  }});
 }
 f(0,0,128,64,wall);
 if(s.phase===P.Cover||s.phase===P.Shelf||s.phase===P.Finish){
  f(4,3,120,58,slate);box(4,3,120,58,trim);box(8,7,112,50,dark);
  for(let i=0;i<7;i++)f(14+i*16,44,6,2,i%2?lite:dark);
  man(21,24,'R',gold,slate,3);man(91,24,'k',lite,slate,3);
  f(45,35,38,2,trim);f(48,38,33,1,dark);f(62,30,4,8,gold);
  mid(s.phase===P.Cover?phrases.title:s.phase===P.Shelf?phrases.choose:phrases.all,11);
  if(s.phase===P.Shelf)digit(String(s.choice+1)+'/'+String(s.open),54,49,gold);
  else mid(s.phase===P.Finish?phrases.clear:phrases.start,47,gold);
  return;
 }
 box(35,2,58,58,trim);
 for(let n=0;n<64;n++){
  const x=36+(n%8)*7,y=3+Math.floor(n/8)*7,c=(n+(n>>3))%2?dark:lite,piece=s.cells[n];
  const other=piece!=='.'&&piece===piece.toLowerCase(),check=n===s.king&&s.checked||n===s.foe&&s.foeChecked;
  f(x,y,7,7,c);
  const ink=other?wall:slate;
  if(piece!=='.')man(x+1,y+1,piece,ink,c);
  if(other)f(x+1,y+6,5,1,wall);
  else if(piece!=='.')f(x+2,y+6,3,1,white);
  if(s.legal.includes(n)){if(piece==='.')f(x+3,y+3,1,1,wall);else corners(x,y,7,wall);}
  if(n===s.target){f(x,y,2,1,rose);f(x,y,1,2,rose);}
  if(check){f(x,y,7,1,rose);f(x,y+6,7,1,rose);}
  if(n===s.selected)box(x,y,7,7,gold);
  if(n===s.cursor)corners(x,y,7,piece==='.'?wall:gold);
 }
 const fileIcon='ABCDEFGH'[s.cursor%8], rank='87654321'[(s.cursor/8)|0];
 const goal=[phrases.take,phrases.cover,phrases.ring,phrases.mate][s.goal]??phrases.mate;
 word(goal,3,5,gold);
 for(let x=3;x<29;x+=5)f(x,15,3,1,trim);
 digit(fileIcon+rank,11,43,lite);
 digit(String(s.stage+1)+'/'+String(s.trial?2:s.total),6,54,lite);
 word(phrases.moves,97,5,lite);
 digit(String(s.tries),108,16,gold);
 if(s.selected>=0)man(108,38,s.cells[s.selected],lite,wall,2);
 if(s.checked){f(103,26,18,1,rose);f(105,28,14,1,rose);}
 if(s.event===3&&s.gap>0){
  f(43,26,42,14,wall);box(43,26,42,14,rose);mid(phrases.wrong,29,rose);
 }else if(s.event===4&&s.gap>0){
  f(44,26,40,14,wall);box(44,26,40,14,gold);mid(phrases.good,29,gold);
 }else if(s.event===2&&s.phase===P.Play){
  const tag=phrases.unsafe;f(94,48,34,16,wall);
  const cut=kana?['なし','ILLEGAL'] as const:tag;
  word(cut,99,52,rose);
 }
 if(s.phase===P.Clear||s.phase===P.Pause||s.phase===P.Time||s.phase===P.Out){
  f(11,18,106,32,wall);box(11,18,106,32,gold);
  mid(s.phase===P.Clear?phrases.clear:s.phase===P.Time?phrases.time:s.phase===P.Pause?phrases.resume:phrases.wrong,24);
  if(!s.trial&&s.phase===P.Clear)mid(phrases.next,36,gold);
  if(!s.trial&&s.phase===P.Out)mid(phrases.redo,36,gold);
 }
}
