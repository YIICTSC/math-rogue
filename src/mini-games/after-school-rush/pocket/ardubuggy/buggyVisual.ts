import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {BuggyPhase as P,type BuggyPalette,type BuggyScreen} from './buggyCore';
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
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 'き':['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'そ':['0111100','0001000','0010000','0111111','0010000','0100000','0011100'],
 'ら':['0011100','0000010','0100000','0111100','0010010','0000010','0011100'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 'や':['0100000','0100010','1111110','0100010','0010100','0010000','0001000'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'ク':['0010000','0011110','0100010','1000010','0000100','0001000','0110000'],
};
const words={title:['つきの リレー','LUNAR RELAY'],start:['はじめる','START'],course:['コース','COURSE'],speed:['そくど','SPEED'],
 scan:['しらべる','SCAN'],pause:['やすみ','PAUSED'],clear:['クリア','CLEAR'],over:['おしまい','STOPPED'],retry:['もういちど','TRY AGAIN'],
 next:['つぎへ','NEXT'],time:['じかんぎれ','TIME UP'],end:['すべて クリア','ALL CLEAR']} as const;
export const buggyKanaComplete=()=>Object.values(words).every(([ja])=>[...ja].every(ch=>hasLcdKana(ch)||ch in added||ch===' '));
const palettes={
 original:['#141c2e','#405473','#738ba1','#abc9d0','#f4f0df','#dfaa71'],
 pocket:['#22182f','#4a3857','#726389','#b6c0c9','#fff1c2','#f0a083'],
} as const;
type Ink=(typeof palettes)[BuggyPalette][number];type C=CanvasRenderingContext2D;
export function renderBuggy(c:C,s:BuggyScreen,p:BuggyPalette,kana:boolean){
 const [night,shade,stone,white,star,signal]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=star)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h);};
 const outline=(x:number,y:number,w:number,h:number,col:Ink=stone)=>{
  f(x,y,w,1,col);f(x,y+h-1,w,1,col);f(x,y,1,h,col);f(x+w-1,y,1,h,col);
 };
 const latin=(t:string,x:number,y:number,col:Ink=star)=>[...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{
  for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,col);
 }));
 const word=(t:readonly[string,string],x:number,y:number,col:Ink=star)=>{
  if(!kana){latin(t[1],x,y+1,col);return;}
  [...t[0]].forEach((ch,i)=>{const xx=x+i*8,a=added[ch];if(ch===' ')return;
   if(a){a.forEach((line,j)=>[...line].forEach((bit,k)=>{if(bit==='1')f(xx+k,y+j,1,1,col);}));}
   else drawLcdKana(c,ch,xx,y,col);
  });
 };
 const mid=(t:readonly[string,string],y:number,col:Ink=star)=>word(t,(128-(kana?t[0].length*8:t[1].length*4))>>1,y,col);
 function rover(x:number,y:number,tick:number){
  f(x-8,y-4,15,5,white);f(x-3,y-7,7,3,star);f(x-2,y-6,4,2,shade);
  f(x-9,y-2,3,2,signal);f(x+6,y-3,3,2,star);f(x-6,y,12,2,stone);
  for(const a of [-5,3]){outline(x+a-1,y+1,5,5,night);f(x+a,y+2,3,3,white);f(x+a+(tick%2),y+3,1,1,night);}
 }
 function beacon(x:number,kind:number,observed:boolean){
  const col=observed?shade:star;
  if(kind===2){f(x-4,51,9,11,night);f(x-9,50,5,1,signal);f(x+5,50,5,1,signal);f(x-4,51,1,5,stone);f(x+4,51,1,7,stone);f(x-3,58,7,2,shade);}
  else if(kind===0){f(x-1,44,3,7,stone);outline(x-4,39,9,7,col);f(x-2,41,5,3,col);f(x,42,1,1,night);}
  else if(kind===1){
   for(let i=0;i<4;i++){f(x-i,28+i,1,1,col);f(x+i,28+i,1,1,col);f(x-i,34-i,1,1,col);f(x+i,34-i,1,1,col);}
   f(x,31,1,1,signal);for(let t=0;t<4;t++)f(x,37+t*3,1,1,stone);
  }else{f(x-7,37,1,14,stone);f(x+7,37,1,14,stone);outline(x-7,37,15,7,col);for(let i=-5;i<6;i+=3)f(x+i,39,1,3,col);}
 }
 f(0,0,128,64,night);
 const offset=s.progress/27|0;
 for(let i=0;i<26;i++){
  const x=((i*39-offset*(1+i%3))%128+128)%128,y=12+(i*29+s.stage*11)%30;
  f(x,y,1+(i%11===0?1:0),1,i%4?stone:star);
 }
 const moon=92-s.stage*7;for(let i=-7;i<=7;i++){const w=5+((7-Math.abs(i))/2|0);f(moon-w,24+i,2*w+1,1,i<4?shade:stone);}
 for(let i=0;i<130;i+=2){
  const t=i+offset;f(i,46-((t*7+s.stage*13)%19)/4|0,2,9,shade);
 }
 f(0,51,128,13,shade);f(0,51,128,1,white);
 for(let i=0;i<33;i++){const x=((i*19-s.progress/4)%128+128)%128;f(x,54+(i*13%9),i%5?1:3,1,i%5?stone:night);}
 if(s.phase===P.Title||s.phase===P.Shelf){
  outline(4,4,120,56,white);f(8,7,112,13,night);mid(words.title,9);
  rover(35,41,s.frame);beacon(59,0,false);beacon(78,1,false);beacon(104,3,false);
  if(s.phase===P.Title){f(37,51,54,10,night);mid(words.start,52);}
  else{f(25,51,78,10,night);word(words.course,37,52);latin(String(s.selected+1)+'/'+s.open,72,54);}
  return;
 }
 const screenX=(at:number)=>s.px+Math.round((at-s.progress)/7);
 for(const m of s.marks){const x=screenX(m.at);if(x>-12&&x<139)beacon(x,m.kind,m.status===1);}
 const finish=screenX(s.finish);
 if(finish>-10&&finish<130){f(finish,27,2,24,stone);for(let j=0;j<4;j++)for(let i=0;i<5;i++)f(finish+2+i*2,27+j*2,2,2,(i+j)%2?night:star);}
 f(0,0,128,10,night);f(0,9,128,1,stone);
 word(words.speed,2,1,white);latin(String(s.speed),28,2);
 word(words.scan,43,1,white);latin(String(s.samples)+'/'+s.goal,78,2);
 for(let i=0;i<3;i++){outline(109+i*6,2,5,5,stone);if(i<s.hull)f(110+i*6,3,3,3,star);}
 if(s.signal>0)outline(s.px-11,41-s.lift,22,11,Math.abs(s.signal)>8?signal:stone);
 if(s.signal>=0||s.frame%8<4)rover(s.px,45-s.lift,s.frame);
 if(!s.lift)for(let i=0;i<6;i++)f(s.px-9-i*3,50-(s.frame+i)%3,2,1,i%2?stone:white);
 f(1,61,126,2,night);f(2,61,Math.round(Math.min(1,s.progress/s.finish)*123),1,signal);
 if(s.phase!==P.Play){
  f(11,19,106,27,night);outline(11,19,106,27,white);
  mid(s.phase===P.Clear?words.clear:s.phase===P.Time?words.time:s.phase===P.Pause?words.pause:s.phase===P.Finish?words.end:words.over,24);
  if(!s.trial&&s.phase!==P.Pause)mid(s.phase===P.Clear?words.next:words.retry,36,white);
 }
}
