import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {CircuitPhase as P,type CircuitPalette,type CircuitScreen,type Ring} from './circuitCore';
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
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 'オ':['0001000','1111111','0001000','0011000','0101000','1001000','0011000'],
 'ロ':['1111111','1000001','1000001','1000001','1000001','1111111','0000000'],
 'ラ':['0111110','0000000','1111111','0000001','0000010','0000100','0011000'],
 'ン':['1000000','0100000','0000001','0000010','0000100','0101000','1010000'],
 'グ':['0010101','0011101','0100010','1000010','0000100','0001000','0110000'],
 'チ':['0011110','0101000','1111111','0001000','0001000','0010000','0100000'],
 'ャ':['0000000','0010000','0010001','0111111','0001010','0001000','0000100'],
 'ジ':['0100101','0100101','0000001','0100010','0000100','0101000','1110000'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'や':['0100000','0100010','1111110','0100010','0010100','0010000','0001000'],
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'き':['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'ク':['0010000','0011110','0100010','1000010','0000100','0001000','0110000'],
};
const words={title:['オーロラ リング','AURORA CIRCUIT'],start:['はじめる','START'],course:['コース','COURSE'],gate:['ゲート','GATES'],
 power:['チャージ','CHARGE'],pause:['やすみ','PAUSED'],clear:['クリア','CLEAR'],next:['つぎへ','NEXT'],
 time:['じかんぎれ','TIME UP'],retry:['もういちど','TRY AGAIN'],over:['おしまい','RACE ENDED'],end:['すべて クリア','ALL CLEAR']} as const;
export const circuitKanaComplete=()=>Object.values(words).every(([ja])=>[...ja].every(ch=>hasLcdKana(ch)||ch in added||ch===' '));
const palettes={original:['#111b2a','#263850','#46697f','#8ab6bb','#e2ebdf','#ffbf7a'],pocket:['#18192a','#34314c','#65567b','#aca4b2','#f5ebd3','#ffab87']} as const;
type Ink=(typeof palettes)[CircuitPalette][number];type C=CanvasRenderingContext2D;
const Tau=Math.PI*2;
function delta(heading:number,center:number){return (heading-center+256)&255;}
function shape(kind:number,angle:number){
 if(kind===1)return angle<101||angle>251?2:0;
 if(kind===2)return angle<12||angle>244||(angle>116&&angle<140)?2:0;
 if(kind===3)return angle<15||angle>241?1:0;
 return 0;
}
export function renderCircuit(c:C,s:CircuitScreen,p:CircuitPalette,kana:boolean){
 const [sky,dust,wall,rail,ice,orange]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=ice)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h);};
 const box=(x:number,y:number,w:number,h:number,col:Ink=rail)=>{
  f(x,y,w,1,col);f(x,y+h-1,w,1,col);f(x,y,1,h,col);f(x+w-1,y,1,h,col);
 };
 const latin=(t:string,x:number,y:number,col:Ink=ice)=>[...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{
  for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,col);
 }));
 const word=(pair:readonly[string,string],x:number,y:number,col:Ink=ice)=>{
  if(!kana){latin(pair[1],x,y+1,col);return;}
  [...pair[0]].forEach((ch,i)=>{if(ch===' ')return;const xx=x+i*8,a=added[ch];
   if(a){a.forEach((line,j)=>[...line].forEach((bit,k)=>{if(bit==='1')f(xx+k,y+j,1,1,col);}));}
   else drawLcdKana(c,ch,xx,y,col);
  });
 };
 const mid=(t:readonly[string,string],y:number,col:Ink=ice)=>word(t,(128-(kana?t[0].length*8:t[1].length*4))>>1,y,col);
 function point(ang:number,r:number,x=64,y=34){
  const a=Tau*ang/256;return[Math.round(x+Math.sin(a)*r*1.50),Math.round(y-Math.cos(a)*r*.73)] as const;
 }
 function line(a:readonly[number,number],b:readonly[number,number],col:Ink,width=1){
  const steps=Math.max(1,Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
  for(let n=0;n<=steps;n++)f(Math.round(a[0]+(b[0]-a[0])*n/steps),Math.round(a[1]+(b[1]-a[1])*n/steps),width,width,col);
 }
 function loop(g:Ring,r:number,bright:boolean){
  for(let a=0;a<256;a+=8){
   const mark=shape(g.kind,delta(a+4,g.center));
   const ink=mark===2?(a&8?orange:ice):mark===1?ice:bright?rail:wall;
   const thick=mark===2&&r>15;
   line(point(a,r),point(a+8,r),ink,thick?2:1);
   if(mark===1){line(point(a,r+2),point(a+8,r+2),orange);if(a&8)line(point(a,r-1),point(a,r+3),ice);}
   if(thick&&a&8)line(point(a,r+1),point(a,r+5),ice);
  }
 }
 function ship(ang:number){
  const [x,y]=point(ang,25),[tailX,tailY]=point(ang,31),[noseX,noseY]=point(ang,21);
  const left=point(ang-9,28),right=point(ang+9,28);
  line([noseX,noseY],left,ice,2);line([noseX,noseY],right,ice,2);line(left,right,s.boost?orange:rail);
  f(x-1,y-1,3,3,sky);f(x,y,1,1,ice);f(tailX,tailY,2,s.boost?3:1,s.boost?orange:rail);
 }
 f(0,0,128,64,sky);
 for(let n=0;n<20;n++){
  const ang=(n*43+s.stage*7)&255,d=(n*133+s.distance)%540,r=3+(d*d/9000|0);
  const a=point(ang,r),b=point(ang,r+(s.boost?5:1));
  line(a,b,n%6?wall:rail);
 }
 for(let a=9;a<256;a+=32){line(point(a,4),point(a,36),dust);}
 const near=s.rings.filter(g=>!g.status&&g.at>=s.distance&&g.at-s.distance<570).toReversed();
 near.forEach((g,i)=>{
  const z=g.at-s.distance,r=4+((570-z)*(570-z)/9700|0);
  loop(g,r,i===near.length-1);
 });
 if(s.phase===P.Title||s.phase===P.Shelf){
  loop({at:0,center:104,kind:2,status:0},26,true);loop({at:0,center:42,kind:3,status:0},16,true);ship(64);
  box(4,4,120,55,rail);f(9,8,110,13,sky);mid(words.title,10);
  f(31,48,66,11,dust);
  if(s.phase===P.Title)mid(words.start,51,ice);
  else{word(words.course,39,50,ice);latin(String(s.selected+1)+'/'+s.open,70,52,orange);}
  return;
 }
 if(!s.signal||s.last>=0||s.frame%6<3)ship(s.heading);
 if(s.signal&&s.last>0){const b=point(s.heading,23);box(b[0]-3,b[1]-3,7,7,s.last===1?rail:orange);}
 f(0,0,128,9,sky);word(words.gate,2,1,rail);latin(String(s.passed)+'/'+s.goal,27,2);
 word(words.power,48,1,orange);latin(String(s.charged)+'/'+s.needCharge,85,2);
 for(let i=0;i<3;i++){box(110+5*i,2,4,5,rail);if(i<s.hull)f(111+i*5,3,2,3,ice);}
 f(0,56,128,8,sky);f(1,56,126,1,dust);
 latin('A',3,58,rail);for(let i=0;i<11;i++)f(11+3*i,59,2,2,i<s.speed?ice:dust);
 latin('B',55,58,orange);for(let i=0;i<10;i++)f(63+i*4,59,3,2,i*20<s.charge?orange:dust);
 f(0,63,Math.round(128*Math.min(1,s.distance/s.finish)),1,rail);
 if(s.phase!==P.Play){
  f(12,19,104,28,sky);box(12,19,104,28,rail);
  mid(s.phase===P.Clear?words.clear:s.phase===P.Time?words.time:s.phase===P.Pause?words.pause:s.phase===P.Finish?words.end:words.over,24);
  if(!s.trial&&s.phase!==P.Pause)mid(s.phase===P.Clear?words.next:words.retry,36);
 }
}
