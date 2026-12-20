import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {WaterwayPhase as P,type WaterwayPalette,type WaterwayScreen,type Island} from './waterwayCore';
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
const localKana:Readonly<Record<string,readonly string[]>>={"は":["0100100","0100100","0111110","0100100","0100100","0101110","0110101"],"え":["0011000","0000000","0111110","0000100","0011000","0100101","1000010"],"ら":["0011000","0000000","0010000","0101110","0110001","0000001","0011110"],"ぶ":["0010101","0001000","0010000","0000100","0100001","1001010","0000100"],"べ":["0000101","0000000","0010000","0101000","1000100","0000010","0000001"],"か":["0010010","0010001","1111001","0010100","0100100","0100100","1001000"],"れ":["0100000","1110100","0101010","0110010","1100010","0100010","0100001"],"へ":["0000000","0010000","0101000","1000100","0000010","0000001","0000000"]};
const lex={"title":["はしの しま","STAR WATERWAY"],"start":["はじめる","START"],"choose":["えらぶ","SELECT"],"island":["しま","ISLANDS"],"bridge":["はし","LINKS"],"clear":["クリア","CLEAR"],"all":["すべて クリア","ALL CLEAR"],"pause":["いちじていし","PAUSED"],"cross":["こうさ","CROSSING"],"limit":["おおい","TOO MANY"],"empty":["なし","NO BRIDGE"],"timeout":["じかんぎれ","TIME UP"],"next":["つぎへ","NEXT"]} as const;
export const waterwayKanaComplete=()=>Object.values(lex).every(([ja])=>[...ja].every(ch=>ch===' '||ch in glyph||ch in localKana||hasLcdKana(ch)));
const pap={original:['#112c30','#23464b','#41676b','#87a7a0','#e9edcd','#facf84'],pocket:['#2c1e3c','#4c334f','#6c4b6b','#b3829b','#f7e1c9','#ffd18c']} as const;
const xy=([x,y]:Island):[number,number]=>[12+13*x,17+10*y];

export function drawWaterway(ctx:CanvasRenderingContext2D,s:WaterwayScreen,palette:WaterwayPalette,kana:boolean) {
 const [bg,ripple,mid,soft,ink,light]=pap[palette];
 const f=(x:number,y:number,w:number,h:number,c:string=ink)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h);};
 const rect=(x:number,y:number,w:number,h:number,c:string=ink)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 const dot=(x:number,y:number)=>{f(x-1,y,3,1,light);f(x,y-1,1,3,light);};
 const latin=(t:string,x:number,y:number,c:string=ink)=>{
  [...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{for(let i=0;i<3;i++)if(row&(4>>i))f(x+4*n+i,y+j,1,1,c);}));
 };
 const word=([ja,en]:readonly[string,string],x:number,y:number,c:string=ink)=>{
  if(!kana){latin(en,x,y+1,c);return;}
  [...ja].forEach((ch,j)=>{
   if(ch===' ')return;
   const own=localKana[ch];
   if(own){own.forEach((row,b)=>[...row].forEach((u,a)=>{if(u==='1')f(x+j*8+a,y+b,1,1,c);}));return;}
   if(hasLcdKana(ch)){drawLcdKana(ctx,ch,x+j*8,y,c);return;}
   latin(ch,x+j*8+2,y+1,c);
  });
 };
 const center=(pair:readonly[string,string],y:number,c:string=ink)=>word(pair,(128-(kana?pair[0].length*8:pair[1].length*4))/2,y,c);
 f(0,0,128,64,bg);
 for(let y=12;y<64;y+=6)for(let z=0;z<6;z++){
  const x=(z*29+y*7+s.stage*11)%128;f(x,y,2+(z%3),1,ripple);if(z%2===0)f(x+4,y+2,2,1,ripple);
 }
 if(s.phase===P.Cover||s.phase===P.Shelf||s.phase===P.Finish){
  // Original star bridge artwork built from pixel spans, reeds and lanterns.
  f(4,2,120,59,ripple);rect(4,2,120,59,soft);rect(8,6,112,51,mid);
  for(const [x,y] of [[15,14],[27,30],[104,12],[113,35],[23,49],[100,48]])dot(x,y);
  f(19,33,90,2,mid);f(25,36,78,1,soft);f(24,31,10,3,soft);f(93,30,11,4,soft);
  for(const x of [25,38,52,66,80,94]){f(x,37,1,8,mid);f(x-1,31,3,2,light);}
  f(38,37,52,14,bg);
  center(s.phase===P.Cover?lex.title:s.phase===P.Shelf?lex.choose:lex.all,13,ink);
  if(s.phase===P.Shelf){
   latin(String(s.selected+1).padStart(2,'0')+'/'+String(s.open).padStart(2,'0'),54,42,light);
   f(43,43,5,1,soft);f(42,42,1,3,soft);f(80,43,5,1,soft);f(85,42,1,3,soft);
  }else center(s.phase===P.Finish?lex.clear:lex.start,42,light);
  return;
 }
 f(0,0,128,11,ripple);
 word(lex.island,4,2);latin(String(s.filled)+'/'+s.islands.length,kana?24:34,3,light);
 if(s.last>=3)word(s.last===3?lex.limit:s.last===4?lex.cross:lex.empty,kana?62:70,2,light);
 else{
  word(lex.bridge,kana?76:84,2,ink);latin(String(s.marks).padStart(2,'0'),114,3,light);
 }
 for(const [idx,[a,b,n]] of s.bridges.entries()){
  const [x,y]=xy(s.islands[a]),[ex,ey]=xy(s.islands[b]);
  if(idx===s.cursor){
   if(y===ey)f(x,y-3,ex-x+1,7,mid);
   else f(x-3,y,7,ey-y+1,mid);
  }
  if(n){
   const c=idx===s.cursor?light:ink;
   if(y===ey){if(n===1)f(x,y,ex-x+1,1,c);else{f(x,y-1,ex-x+1,1,c);f(x,y+1,ex-x+1,1,c);}}
   else if(n===1)f(x,y,1,ey-y+1,c);
   else{f(x-1,y,1,ey-y+1,c);f(x+1,y,1,ey-y+1,c);}
  }else if(idx===s.cursor){
   if(y===ey){for(let u=x+6;u<ex-4;u+=3)f(u,y,1,1,light);}
   else for(let u=y+6;u<ey-4;u+=3)f(x,u,1,1,light);
  }
 }
 const selected=s.bridges[s.cursor]??[-1,-1,0];
 s.islands.forEach((n,i)=>{
  const [x,y]=xy(n),ok=n[2]===n[3],marked=selected.includes(i)&&(selected[0]===i||selected[1]===i);
  f(x-4,y-4,9,9,bg);rect(x-4,y-4,9,9,marked?light:ok?ink:soft);
  if(ok){f(x+4,y-4,2,2,light);f(x-4,y+3,8,1,mid);}
  latin(String(n[2]-n[3]),x-1,y-2,ok?ink:light);
 });
 if(s.phase===P.Clear||s.phase===P.Pause||s.phase===P.Time){
  f(19,22,90,26,bg);rect(19,22,90,26,light);
  center(s.phase===P.Clear?lex.clear:s.phase===P.Pause?lex.pause:lex.timeout,28,ink);
  if(s.phase===P.Clear&&!s.trial)center(lex.next,38,light);
 }
}
