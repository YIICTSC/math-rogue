export type Scene='title'|'routes'|'board'|'end';
export type SpanFrame={level:number;span:number;phase:number;remaining:number;gap:number;width:number;pace:number;band:number;length:number;pos:number;drop:number;outcome:number;marks:number;score:number;signal:number;sound:number;age:number;streak:number;trial:number};
export type SpanCore={span_begin:(route:number,shortMode:number)=>number;span_tick:(buttons:number)=>number;span_cancel:()=>void;span_get:(i:number)=>number};
export async function openSpan(url:string,signal:AbortSignal):Promise<SpanCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('Dusk Span core '+response.status);
 const bytes=await response.arrayBuffer();
 if(signal.aborted)throw new Error('aborted');
 const {instance}=await WebAssembly.instantiate(bytes);
 const core=instance.exports as unknown as SpanCore;
 if(typeof core.span_begin!=='function'||typeof core.span_tick!=='function'||typeof core.span_cancel!=='function'||typeof core.span_get!=='function')throw new Error('Dusk Span ABI');
 return core;
}
export function readSpan(core:SpanCore):SpanFrame{
 const g=core.span_get;
 return {level:g(0),span:g(1),phase:g(2),remaining:g(3),gap:g(4),width:g(5),pace:g(6),band:g(7),length:g(8),pos:g(9),drop:g(10),outcome:g(11),marks:g(12),score:g(13),signal:g(14),sound:g(15),age:g(16),streak:g(17),trial:g(18)};
}
// Hand-inked kana for the original 128x64 LCD. Hex values represent five columns, high bit left.
const glyph:Record<string,readonly number[]>={
 'は':[9,9,15,9,9,11,5],'し':[8,8,8,8,8,9,6],'を':[8,30,8,22,13,10,7],
 'の':[0,14,21,21,21,18,12],'ば':[10,15,10,15,10,14,5],'す':[4,31,4,14,10,4,8],
 'よ':[4,7,4,4,4,14,21],'そ':[10,4,31,10,4,4,3],'う':[12,2,0,14,1,1,14],
 'な':[8,29,8,10,10,15,6],'た':[8,28,8,11,8,16,15],'わ':[8,9,14,13,25,10,12],
 'る':[30,2,4,15,17,19,12],'つ':[0,14,17,1,1,2,12],'ぎ':[5,30,4,31,2,16,14],
 'ク':[8,15,9,9,2,4,8],'リ':[9,9,9,9,1,2,12],'ア':[31,1,18,20,4,4,8],
 'み':[12,4,5,31,21,11,2],'じ':[10,9,8,8,8,9,6],'か':[10,29,10,10,18,18,4],
 'い':[0,16,17,17,17,10,4],'が':[11,30,10,10,18,18,4],'お':[8,30,10,15,25,21,10],
 'ま':[4,31,4,31,4,14,21],'さ':[4,30,4,7,16,16,14],'ル':[8,9,9,9,9,11,20],
 'ー':[0,0,0,31,0,0,0],'ト':[8,8,8,14,9,8,8],'ゆ':[18,18,23,21,21,26,2],
 'け':[10,10,15,10,10,10,4],'ゃ':[0,8,13,11,9,4,2],'こ':[0,14,0,0,0,16,15],'め':[9,9,30,21,21,19,12],'や':[8,9,31,5,6,4,2],
};
export function drawSpan(g:CanvasRenderingContext2D,scene:Scene,frame:SpanFrame|undefined,route:number,open:number,best:number,pocket:boolean,kana:boolean,paused:boolean){
 const [ink,earth,far,pale,hot,water]=pocket?['#112e3d','#23544a','#3c6c65','#dce89c','#f7b754','#356f76']:['#111b1c','#303e42','#526468','#e1ebdc','#fff7db','#414d4f'];
 const p=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const text=(s:string,x:number,y:number,c=pale)=>{
  for(const ch of s){
   const rows=glyph[ch];
   if(rows)rows.forEach((r,i)=>{for(let j=0;j<5;j++)if(r&(16>>j))p(x+j,y+i,1,1,c);});
   else if(ch!==' '){g.fillStyle=c;g.font='bold 8px monospace';g.textBaseline='top';g.fillText(ch,x,y);}
   x+=6;
  }
 };
 const poly=(pts:readonly[number,number][],c:string)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
 const line=(x:number,y:number,a:number,b:number,c:string)=>{
  let xx=Math.round(x),yy=Math.round(y);const ax=Math.round(a),by=Math.round(b),dx=Math.abs(ax-xx),dy=-Math.abs(by-yy),sx=xx<ax?1:-1,sy=yy<by?1:-1;
  let err=dx+dy;
  for(;;){p(xx,yy,1,2,c);if(xx===ax&&yy===by)break;const d=2*err;if(d>=dy){err+=dy;xx+=sx;}if(d<=dx){err+=dx;yy+=sy;}}
 };
 p(0,0,128,64,ink);
 p(101-route*2,12+(route%3),11,2,hot);p(98-route*2,14+(route%3),17,5,hot);p(100-route*2,19+(route%3),13,3,hot);
 poly([[0,35],[17,24],[25,25],[37,18],[57,37],[75,23],[85,25],[97,33],[110,25],[128,33],[128,59],[0,59]],far);
 p(0,49,128,15,water);
 for(let i=0;i<10;i++)p((i*29+route*7)%122,52+(i*5)%12,2+(i*3)%7,1,i%3?pale:earth);
 const platform=(x:number,w:number)=>{
  p(x,43,w,21,earth);p(x,43,w,2,pale);p(x+2,46,w-4,1,far);
  for(let xx=x+5;xx<x+w-2;xx+=7){p(xx,48,2,4,ink);p(xx-3,55,2,1,far);}
 };
 const hero=(x:number,y:number,phase:number)=>{
  p(x-2,y-12,6,2,hot);p(x-4,y-10,10,2,hot);p(x-2,y-8,6,4,pale);p(x+1,y-8,1,2,ink);
  p(x-3,y-4,7,4,hot);p(x-4,y-3,2,4,earth);p(x-2,y,2,2,ink);p(x+2,y-(phase%2),2,2,ink);
 };
 if(scene!=='board'||!frame){
  platform(0,27);platform(95,33);hero(21,41,0);p(111,34,2,9,ink);p(113,34,9,4,hot);
  p(8,8,112,23,ink);
  text(kana?'ゆうなぎの はし':'DUSK SPAN RELAY',15,12);
  if(scene==='routes'){
   text((kana?'ルート ':'ROUTE ')+String(route+1)+'/'+String(open),36,22,hot);
   for(let i=0;i<8;i++){const x=28+i*10;p(x,35,6,3,i<open?hot:earth);if(i===route){p(x-1,34,8,1,pale);p(x-1,38,8,1,pale);}}
   text('A OK',53,53);
  }else if(scene==='end')text(kana?'8 ルート クリア':'ALL 8 ROUTES',26,22,hot);
  else{text(best?'BEST '+best:(kana?'A はじめる':'A START'),40,22,hot);}
  return;
 }
 const f=frame,anchor=22,farLeft=anchor+f.gap,farCenter=farLeft+Math.floor(f.width/2);
 platform(0,anchor+1);platform(farLeft,f.width);
 p(farCenter-f.band,42,2*f.band+1,1,ink);
 p(farCenter,37,1,4,hot);p(farCenter-1,38,3,1,hot);
 for(let x=anchor+4;x<farLeft+f.width;x+=4)p(x,47,1,(x%8===2)?2:1,far);
 if(f.length&&f.phase>0&&f.phase<=6){
  const rad=f.phase===1?0:f.phase===2?Math.PI/2*f.age/13:Math.PI/2;
  line(anchor,42,anchor+Math.sin(rad)*f.length,42-Math.cos(rad)*f.length,hot);
 }
 hero(f.pos,40+f.drop,f.pos);
 p(0,0,128,10,ink);
 const key=f.phase===0?(kana?'B のばそう':'HOLD B'):f.phase===1?(kana?'はなそう':'RELEASE'):f.phase<=4?(kana?'わたる':'CROSS'):
  f.phase===5?(kana?'クリア':'CLEAR'):f.phase===7?(kana?'おしまい':'TIME'):
   f.outcome<0?(kana?'みじかい':'TOO SHORT'):(kana?'ながい':'TOO LONG');
 text(key,3,2);
 text(String(f.span+1)+'/'+(f.trial?2:3),75,2,hot);
 text('*'+f.marks,111,2);
 if(f.phase===1){p(3,60,86,2,ink);p(3,60,f.length,2,pale);p(3+f.gap,59,1,4,hot);p(3+f.gap+f.width-1,59,1,4,hot);}
 if(paused){p(24,23,80,14,ink);text(kana?'やすみ':'PAUSED',48,26,hot);}
}
