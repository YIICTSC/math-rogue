import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {KlonPhase as P,type KlonPalette,type KlonView} from './klonCore';
const latin:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
 I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],
};
const extra:Readonly<Record<string,readonly string[]>>={
 'ソ':['1000001','0100001','0100010','0000010','0000100','0001000','0110000'],
 'テ':['0111110','0000000','1111111','0001000','0001000','0010000','1100000'],
 'ィ':['0000000','0000001','0000010','0001100','0110100','0000100','0000100'],
 'を':['0010000','1111100','0010000','0111010','0010100','0100100','0011110'],
 'ぜ':['0100101','0101000','1111110','0101000','0101000','0100000','0011110'],
 'そ':['0111100','0001000','0010000','1111110','0010000','0100000','0011110'],
 'ろ':['0111100','0001000','0010000','0111100','0000010','0000010','0111100'],
 'っ':['0000000','0000000','0000000','0011100','0100010','0000010','0011100'],
 'か':['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 'ね':['0100000','1110000','0101110','0110001','1100001','0100111','0100101'],
 'け':['1000100','1000100','1001111','1000100','1000100','0100100','0001000'],
 'は':['1000100','1000100','1001111','1000100','1000100','1001110','0101011'],
 'と':['0100000','0100000','0100111','0111000','1000000','1000000','0111111'],
 'え':['0011000','0000000','0111110','0000100','0011000','0100101','1000010'],
 'ら':['0011000','0000000','0010000','0101110','0110001','0000001','0011110'],
 'ぶ':['0010101','0001000','0010000','0000100','0100001','1001010','0000100'],
 'き':['0010000','1111110','0010000','0111111','0001000','1000000','0111100'],
 'ふ':['0011000','0000110','0011000','0001000','1010101','1010101','0101000'],
 'だ':['0010101','1110000','0010111','0100000','0101000','1001001','1000110'],
 'し':['1000000','1000000','1000000','1000000','1000001','1000001','0111110'],
 'れ':['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
};
const W={title:['ソリティア','SOLITAIRE'],practice:['れんしゅう','PRACTICE'],play:['A はじめる','A START'],pick:['くみを えらぶ','SELECT DEAL'],
  pause:['いちじていし','PAUSED'],retry:['A もういちど','A RETRY'],resume:['B もどる','B RESUME'],win:['クリア','CLEAR'],
  all:['ぜんぶ そろった','ALL 52 FILED'],next:['A つぎ','A NEXT'],time:['じかんぎれ','TIME UP'],
  stack:['ふだを かさねる','STACK'],expose:['ふだを だす','UNVEIL'],foundation:['B まとめる','B FILE'],
  cancel:['B とりけし','B CANCEL'],blocked:['おけない','NOT HERE'],left:['のこり','LEFT'],count:['あつめた','FILED']} as const;
export const klonKanaOk=()=>Object.values(W).every(([ja,en])=>[...ja].every(ch=>!!latin[ch]||!!extra[ch]||hasLcdKana(ch))&&[...en].every(ch=>ch===' '||!!latin[ch]));
export const rankChar=(c:number)=>['A','2','3','4','5','6','7','8','9','10','J','Q','K'][c%13]??'';
const suitPixels=[['00100','01110','11111','11011','00100'],['01010','11111','11111','01110','00100'],['00100','01110','10101','11011','00100'],['00100','01110','11111','01110','00100']] as const;
const tones={original:['#172b30','#25454b','#4e6c65','#799082','#e5ecce','#f4de95','#88383d','#edf3ce','#243337'],
 pocket:['#25192d','#3c2c47','#625372','#a08aaa','#e4cfd8','#e9ad68','#97444d','#fff0d3','#332642']} as const;
export function drawKlon(ctx:CanvasRenderingContext2D,s:KlonView,p:KlonPalette,kana:boolean,reduced:boolean){
 const [wall,table,trim,shade,paper,accent,red,bright,ink]=tones[p];
 const f=(x:number,y:number,w:number,h:number,color:string=bright)=>{ctx.fillStyle=color;ctx.fillRect(x|0,y|0,w,h);};
 const box=(x:number,y:number,w:number,h:number,c:string)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 const corners=(x:number,y:number,w:number,h:number,c:string)=>{
  for(const dx of [0,w-3])for(const dy of [0,h-3]){
   f(x+dx,y+dy+(dy?2:0),3,1,c);f(x+dx+(dx?2:0),y+dy,1,3,c);
  }
 };
 const digits=(str:string,x:number,y:number,c:string)=>{
  [...str].forEach((ch,i)=>(latin[ch]??[]).forEach((n,j)=>{for(let k=0;k<3;k++)if(n&(4>>k))f(x+i*4+k,y+j,1,1,c);}));
 };
 const words=(word:readonly[string,string],x:number,y:number,c:string=bright)=>{
  if(!kana){digits(word[1],x,y+1,c);return;}
  [...word[0]].forEach((ch,i)=>{
   const d=extra[ch],x1=x+i*8;if(ch===' ')return;
   if(d){d.forEach((r,j)=>{for(let k=0;k<7;k++)if(r[k]==='1')f(x1+k,y+j,1,1,c);});}
   else if(latin[ch])digits(ch,x1+1,y+1,c);else drawLcdKana(ctx,ch,x1,y,c);
  });
 };
 const centre=(w:readonly[string,string],y:number,c:string=bright)=>words(w,Math.floor((128-(kana?w[0].length*8:w[1].length*4))/2),y,c);
 const dot=(n:number,x:number,y:number,color:string,scale=1)=>{
  suitPixels[n]?.forEach((r,j)=>{for(let k=0;k<5;k++)if(r[k]==='1')f(x+k*scale,y+j*scale,scale,scale,color);});
 };
 function card(x:number,y:number,c:number,back=false,selected=false){
  f(x,y,15,15,selected?accent:back?trim:paper);box(x,y,15,15,back?shade:wall);
  if(back){
   for(let a=2;a<13;a+=2)for(let b=2;b<13;b+=2)if((a+b)%4===0)f(x+a,y+b,1,1,bright);
   return;
  }
  const su=c/13|0,co=su&1?red:ink;
  digits(rankChar(c),x+2,y+2,co);dot(su,x+8,y+8,co);
  if(su&1)f(x+2,y+12,3,1,co);else {f(x+2,y+11,1,2,co);f(x+4,y+11,1,2,co);}
 }
 f(0,0,128,64,wall);
 if(s.phase===P.Cover||s.phase===P.Deal||s.phase===P.Won||s.phase===P.Time||s.phase===P.Pause){
  f(3,3,122,58,table);box(4,4,120,56,trim);corners(8,8,112,48,accent);
  const top=s.phase===P.Cover?W.title:s.phase===P.Deal?W.pick:s.phase===P.Won?W.win:s.phase===P.Time?W.time:W.pause;
  centre(top,10);
  if(s.phase===P.Deal){
   digits(String(s.deal+1).padStart(2,'0')+'/'+s.count,54,31,accent);
   f(42,32,4,1,bright);f(42,31,1,3,bright);f(84,32,4,1,bright);f(87,31,1,3,bright);
  }else if(s.phase===P.Cover||s.phase===P.Won){
   for(let i=0;i<4;i++){const x=31+i*17,y=22+(i===0||i===3?2:0);
    card(x,y,i*13+(s.phase===P.Won?12:0),false,(s.phase===P.Won&&!reduced)&&i%2===0);
   }
   if(s.trial&&s.phase===P.Cover)centre(W.practice,42,accent);
   else if(s.phase===P.Won)centre(W.all,40,accent);
  }
  if(s.phase===P.Pause){centre(W.resume,28,bright);centre(W.retry,44,accent);}
  else if(s.phase===P.Won&&!s.trial)centre(W.next,51,accent);
  else if(s.phase!==P.Time&&s.phase!==P.Won)centre(W.play,51,accent);
  return;
 }
 f(0,0,128,8,ink);words(W.count,4,0,bright);digits(String(s.home).padStart(2,'0')+'/52',61,1,accent);
 const hint=s.src>=0?W.cancel:s.event===6?W.blocked:s.trial&&s.moves===0?W.stack:s.trial&&s.seen<2?W.expose:W.foundation;
 words(hint,3,56,bright);digits(String(s.turns%1000).padStart(3,'0'),112,57,accent);
 const top=[0,1,3,4,5,6];
 for(let p=0;p<6;p++){
  const x=2+18*top[p],y=9,a=s.piles[p],c=a.at(-1);
  if(c!==undefined){card(x,y,c,p===0,s.src===p);
   if(p===0){f(x+2,y+1,11,7,trim);digits(String(a.length),x+3,y+2,bright);}
  }else{
   box(x,y,15,15,trim);
   if(p===0){box(x+4,y+4,7,7,shade);f(x+9,y+4,3,1,shade);}
   if(p>=2&&s.trial)dot(p-2,x+5,y+5,shade);
  }
  if(s.targets.includes(p))corners(x-1,y-1,17,17,accent);
  if(s.cursor===p)box(x-1,y-1,17,17,bright);
 }
 f(2,25,123,1,trim);
 for(let i=0;i<7;i++){
  const p=i+6,a=s.piles[p],n=a.length,x=2+i*18;
  if(!n)box(x,30,15,15,trim);
  for(let j=0;j<n;j++){
   const y=29+Math.floor(Math.min(j*5,j*14/Math.max(1,n-1)));
   card(x,y,a[j],j<s.hidden[i],p===s.src&&j>=s.start);
  }
  const bottom=29+Math.min((n-1)*5,14),y=n?bottom:30;
  if(s.targets.includes(p))corners(x-1,y-1,17,17,accent);
  if(s.cursor===p){
   box(x-1,y-1,17,17,bright);
   if(s.depth>0&&n){const c=a[n-1-s.depth];f(x,52,14,5,ink);digits(rankChar(c),x,52,accent);dot(c/13|0,x+7,52,accent);}
  }
  if(s.src===p&&s.start>=0&&s.start<n-1){
   const c=a[s.start];const yy=29+Math.floor(Math.min(s.start*5,s.start*14/Math.max(1,n-1)));
   f(x-1,yy-2,13,7,accent);digits(rankChar(c),x+1,yy-1,ink);dot(c/13|0,x+6,yy-1,ink);
  }
 }
}
