import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {ArchivePhase as P,type ArchivePalette,type ArchiveScreen} from './archiveCore';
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


const added:Readonly<Record<string,readonly string[]>>={
 'や':['0100000','0100010','1111110','0100010','0010100','0010000','0001000'],
 'を':['0010000','1111100','0100000','0111010','1001100','0010100','0001110'],
 'ろ':['0111100','0001000','0010000','0111110','1000010','0000010','0011100'],
 'と':['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 'び':['0110101','0010000','0100010','0100010','1000010','1000010','0111100'],
 'ら':['0011100','0000010','0100000','0111100','0010010','0000010','0011100'],
 'ふ':['0011100','0000000','0010000','0001000','1010101','1000101','0011000'],
 'メ':['0000001','0100001','0010010','0001100','0001000','0010100','1100010'],
 'モ':['0111110','0010000','1111111','0010000','0010000','0010001','0001110'],
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'が':['0010101','0010000','1111001','0010100','0100100','0100100','1001000'],
 'き':['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 'ま':['0010000','1111100','0010000','1111110','0010000','1111000','1100110'],
 'ひ':['0110001','0010010','0100010','0100010','1000010','1000010','0111100'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'ほ':['0100100','0111110','0100100','0111110','0100100','0101110','0110101'],
 'ク':['0010000','0011110','0100010','1000010','0000100','0001000','0110000'],
};
const words={title:['かがみの しょこ','MIRROR ARCHIVE'],start:['はじめる','START'],rooms:['へや','ROOM'],
 round:['まる','ROUND'],diamond:['ひし','DIAMOND'],help:['かぎを さがす','FIND BOTH KEYS'],
 found:['かぎを ひろう','KEY FOUND'],gate:['とびらが あく','DOOR OPEN'],
 roundNeed:['まるの かぎが いる','NEED ROUND KEY'],diamondNeed:['ひしの かぎが いる','NEED DIAMOND KEY'],
 both:['ふたつの とびら','OPEN BOTH DOORS'],note:['メモを ひろう','NOTE FOUND'],pause:['やすみ','PAUSED'],clear:['クリア','CLEAR'],
 next:['つぎへ','NEXT'],time:['じかんぎれ','TIME UP'],end:['すべて クリア','ALL CLEAR']} as const;
export const archiveKanaComplete=()=>Object.values(words).every(([ja])=>[...ja].every(ch=>hasLcdKana(ch)||ch in added||ch===' '));
const palettes={original:['#211c2e','#4c3c56','#735d72','#be9480','#f8e8ca','#eab76f'],pocket:['#151c2b','#323f60','#597a85','#9dbbc0','#e4efc7','#e4b779']} as const;
type Ink=(typeof palettes)[ArchivePalette][number];type C=CanvasRenderingContext2D;
export function renderArchive(c:C,s:ArchiveScreen,p:ArchivePalette,kana:boolean){
 const [floor,shadow,wall,edge,paper,gold]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=paper)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h);};
 const box=(x:number,y:number,w:number,h:number,col:Ink=wall)=>{
  f(x,y,w,1,col);f(x,y+h-1,w,1,col);f(x,y,1,h,col);f(x+w-1,y,1,h,col);
 };
 const latin=(t:string,x:number,y:number,col:Ink=paper)=>[...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{
  for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,col);
 }));
 const word=(t:readonly[string,string],x:number,y:number,col:Ink=paper)=>{
  if(!kana){latin(t[1],x,y+1,col);return;}
  [...t[0]].forEach((ch,i)=>{if(ch===' ')return;const xx=x+i*8,a=added[ch];
   if(a){a.forEach((line,j)=>[...line].forEach((bit,k)=>{if(bit==='1')f(xx+k,y+j,1,1,col);}));}
   else drawLcdKana(c,ch,xx,y,col);
  });
 };
 const mid=(t:readonly[string,string],y:number,col:Ink=paper)=>word(t,(128-(kana?t[0].length*8:t[1].length*4))>>1,y,col);
 function bot(x:number,y:number){
  f(x+1,y+1,7,5,edge);f(x+3,y,3,1,gold);f(x+2,y+2,5,2,shadow);
  f(x+3,y+2,1,1,paper);f(x+5,y+2,1,1,paper);f(x+2,y+5,1,2,paper);f(x+6,y+5,1,2,paper);
 }
 function round(x:number,y:number){
  f(x+1,y,3,1,paper);f(x,y+1,1,2,paper);f(x+4,y+1,1,2,paper);f(x+1,y+3,3,1,paper);
  f(x+2,y+4,1,2,gold);f(x+3,y+5,1,1,gold);
 }
 function diamond(x:number,y:number,col:Ink=gold){
  for(let n=0;n<3;n++){f(x+2-n,y+n,1,1,col);f(x+2+n,y+n,1,1,col);f(x+2-n,y+4-n,1,1,col);f(x+2+n,y+4-n,1,1,col);}
  f(x+2,y+2,1,1,col);
 }
 f(0,0,128,64,floor);
 if(s.phase===P.Title||s.phase===P.Shelf){
  box(4,4,120,56,edge);box(7,7,114,50,shadow);mid(words.title,12);
  for(let i=0;i<5;i++){const y=25+i*4;f(29,y,67,1,wall);f(31,y+1,64,1,shadow);}
  box(51,25,24,21,gold);box(54,28,18,15,edge);diamond(60,33,gold);round(86,32);bot(34,35);
  if(s.phase===P.Title){f(36,47,56,10,shadow);mid(words.start,48);}
  else{word(words.rooms,46,48);latin(String(s.selected+1)+'/'+s.open,77,50,gold);}
  return;
 }
 const ox=(128-s.width*9)>>1;
 for(let iy=0;iy<s.height;iy++)for(let ix=0;ix<s.width;ix++){
  const x=ox+ix*9,y=8+iy*7,cell=s.grid[iy][ix];
  f(x,y,8,6,(ix+iy+s.stage)%2?floor:shadow);
  if(cell==='#'){f(x,y,9,7,shadow);f(x,y,8,5,wall);f(x+1,y,7,1,edge);f(x+5,y+2,1,2,shadow);}
  else if(cell==='n'){box(x+1,y,7,7,edge);f(x+3,y+1,1,5,paper);f(x+5,y+1,1,5,paper);}
  else if(cell==='f'){f(x,y,9,7,shadow);box(x+1,y,7,7,gold);diamond(x+2,y+1);}
  else if(cell==='o')round(x+2,y);
  else if(cell==='p'){diamond(x+2,y);f(x+4,y+5,2,1,paper);}
  else if(cell==='*'){f(x+2,y+1,5,5,paper);f(x+3,y+2,3,1,shadow);f(x+3,y+4,2,1,shadow);}
  else if(cell==='E'){box(x+1,y,7,7,paper);f(x+3,y+3,4,1,gold);f(x+4,y+2,2,1,gold);f(x+4,y+4,2,1,gold);}
  else if((ix*3+iy+s.stage)%7===0)f(x+4,y+3,1,1,wall);
 }
 bot(ox+s.x*9,8+s.y*7);
 f(0,0,128,8,floor);word(words.round,8,0,paper);latin(String(s.ordinary),33,1);
 word(words.diamond,51,0,gold);latin(String(s.exitKey),77,1,gold);
 f(102,2,4,4,paper);latin(String(s.notes),110,1);f(0,56,128,8,floor);
 const msg=s.feedback===-1?words.roundNeed:s.feedback===-2?words.diamondNeed:s.feedback===-3?words.both:
  s.feedback===1||s.feedback===2?words.found:s.feedback===3||s.feedback===4?words.gate:s.feedback===5?words.note:words.help;
 mid(msg,57,s.feedback<0?gold:paper);
 if(s.phase!==P.Play){
  f(13,19,102,26,floor);box(13,19,102,26,gold);
  mid(s.phase===P.Clear?words.clear:s.phase===P.Time?words.time:s.phase===P.Finish?words.end:words.pause,24);
  if(s.phase===P.Clear&&!s.trial)mid(words.next,35,paper);
 }
}
