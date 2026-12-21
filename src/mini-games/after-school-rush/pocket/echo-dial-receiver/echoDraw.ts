import type {EchoFrame,Palette,Scene} from './echoCore';
const names=[["ひだまりのアンテナ","Sunbeam Aerial"],["あさつゆきょく","Morning Dew"],["みなとのこだま","Harbor Echo"],["まちのラジオ","City Radio"],["せきやののはら","Valley Tower"],["こおりのやま","Frost Peak"],["つきのうら","Moon Valley"],["ほしあかりきょく","Starlight Relay"],["おためし","Practice"]];
export function drawEcho(c:CanvasRenderingContext2D,scene:Scene,m:EchoFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',i=m?.stage??stage,ink=mono?'#eef8d3':'#fff3d9',bg=mono?'#15291e':'#192439';
 const panel=mono?'#3b593e':['#355065','#415368','#303f5c','#454463','#524059','#3a5c70','#384668','#42375e','#305564'][i];
 const dim=mono?'#83a26e':'#91a4ae',source=mono?'#afc693':['#92e3df','#f8c585','#81dfda','#ebadd1','#f6af94','#aadffe','#c6cfff','#b9a7f5','#9ee3cc'][i],pulse=mono?'#d9eba1':'#f6d277';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const t=(s:string,x:number,y:number,size=7,col=ink)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=col;c.textBaseline='top';c.fillText(s,x,y);};
 function amplitude(phase:number,shape:number){
  const p=(phase+960)%96;
  if(shape===1)return p<24?p/4:p<72?(48-p)/4:(p-96)/4;
  if(shape===2)return p<44?4:p<47?1:p<92?-4:-1;
  return Math.sin(p*Math.PI/48)*5;
 }
 function wave(x1:number,x2:number,y:number,position:number,hz:number,shape:number,hue:string){
  let before=y;
  for(let x=x1;x<x2;x++){
   const yy=Math.round(y-amplitude(position+Math.floor((x-x1)*hz/3),shape));
   if(x!==x1)box(x,Math.min(before,yy),1,1+Math.abs(yy-before),hue);else box(x,yy,1,1,hue);
   before=yy;
  }
 }
 function body(){
  box(2,8,124,47,panel);box(2,8,124,1,dim);box(2,54,124,1,dim);
  for(let x=10;x<123;x+=12)for(let y=12;y<51;y+=5)box(x,y,1,1,dim);
  box(9,24,110,1,bg);box(9,42,110,1,bg);
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  body();box(3,11,76,40,bg);
  wave(82,121,23,44,9,1,source);wave(82,121,37,30,7,2,pulse);
  for(let j=0;j<3;j++)box(84+j*10,47,6,2,j===1?source:dim);
  t(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ うけた！':'ALL SIGNALS'):names[stage][+!ja],5,13,8);
  t(scene==='title'?(ja?'こだま じゅしんきょく':'ECHO DIAL'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,26,8,pulse);
  if(best&&scene==='routes')t((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,42);
  t(scene==='routes'?(ja?'A で はじめる':'A: BEGIN'):(ja?'A で えらぶ':'A: CHOOSE AERIAL'),4,57,7,pulse);return;
 }
 body();
 wave(11,117,24,m.carrier,m.goal,m.wave,source);wave(11,117,42,m.receiver,m.freq,m.wave,m.coherent?pulse:ink);
 box(10,14,1,37,dim);box(118,14,1,37,dim);box(11,32,106,1,bg);
 t((ja?'くる  ':'IN ')+m.goal,13,11,6,source);
 t((ja?'こちら ':'NOW ')+m.freq,13,33,6,m.coherent?pulse:ink);
 if(m.freq===m.goal)t((ja?'ずれ ':'SHIFT ')+(m.drift>0?'+':'')+m.drift,83,33,6,m.coherent?pulse:ink);
 t(names[i][+!ja],4,0,7,pulse);t(m.taken+'/'+m.total,78,0);t((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',105,0,7,pulse);
 const message=m.waiting?(ja?'うけとった！':'RECEIVED!'):m.freq!==m.goal?(ja?'さゆうで はやさ':'ADJUST RATE'):
  !m.coherent?(ja?'じょうげで ずれ':'ADJUST PHASE'):(ja?'B で じゅしん':'HOLD B: RECEIVE');
 t(message,4,56,7,m.coherent?pulse:ink);
 for(let q=0;q<2;q++){box(88+7*q,57,5,5,q<m.cycles?pulse:dim);box(89+7*q,58,3,3,q<m.cycles?source:bg);}
 for(let q=0;q<2;q++){box(110+8*q,57,5,5,q<m.stock?ink:dim);box(111+8*q,58,3,3,bg);}
 if(cut||pause||m.phase){
  box(17,23,94,17,bg);box(17,23,94,1,pulse);box(17,39,94,1,pulse);
  t(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'じゅしん できた！':'SIGNALS RECEIVED!'):(ja?'でんちぎれ':'OUT OF POWER'),21,27,8,pulse);
 }
}