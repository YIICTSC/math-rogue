import type {LensFrame,LensPalette} from './lensCore';
export type LensScene='title'|'select'|'bench'|'complete';
const inKana=['ゆうぐれの おか','つきなみの くも','あさきりの とう','こおりの そら','みなみの せいざ','ほたるの たに','みかづき こみち','にじの てんもんだい'];
const inEnglish=['Sunset Hill','Cloud Moon','Dawn Tower','Winter Sky','South Stars','Firefly Hollow','Crescent Lane','Rainbow Lab'];
const hues=['#f0e6a6','#a1f2ef','#ffcbac','#d6e3fd','#ffd5f0','#c8e9ac','#cbd1ff','#9df1cc'];
const sky=['#25344c','#463951','#3f3d51','#2d405c','#413657','#263d45','#35375d','#214449'];
export function drawLens(ctx:CanvasRenderingContext2D,scene:LensScene,m:LensFrame|undefined,stage:number,unlocked:number,best:number,paused:boolean,hostCut:boolean,palette:LensPalette,ja:boolean,short:boolean,untimed=false){
 const bg=palette==='original'?'#172102':'#14263b',grid=palette==='original'?'#465533':sky[stage],
  bright=palette==='original'?'#eff6c8':hues[stage],dim=palette==='original'?'#a8b58c':'#a6b9cd',
  shade=palette==='original'?'#d1dba8':'#92efe3';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(s:string,x:number,y:number,n:number,c:string)=>{
  ctx.font='bold '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);
 };
 const ray=(x:number,y:number,u:number,v:number,c:string)=>{ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+.5,y+.5);ctx.lineTo(u+.5,v+.5);ctx.stroke();};
 const star=(x:number,y:number,c:string)=>{box(x-1,y-3,3,7,c);box(x-3,y-1,7,3,c);box(x,y,1,1,bg);};
 const instrument=(x:number,y:number)=>{
  box(x-7,y-5,14,10,bright);box(x-5,y-3,10,6,bg);
  box(x+6,y-2,5,5,bright);box(x-9,y-2,3,5,shade);
  ray(x-4,y+5,x-6,y+12,dim);ray(x+3,y+5,x+5,y+12,dim);
 };
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(stopScreen()){
  box(84,4,42,47,grid);star(105,18,bright);star(116,31,dim);
  ray(88,43,113,16,shade);ray(88,43,124,31,dim);instrument(89,44);
  label(scene==='title'?(ja?'てんもんだい':'Observatory'):scene==='complete'?(ja?'ぜんぶ かんそく':'All observed'):(ja?inKana[stage]:inEnglish[stage]),5,8,8,bright);
  label(scene==='title'?(ja?'レンズあわせ':'Lens Match'):scene==='complete'?String(best):(stage+1)+' / '+unlocked,5,21,8,dim);
  label(scene==='select'?(ja?'A で かんそく':'A: observe'):(ja?'A で つぎへ':'A: continue'),5,54,8,bright);
  return;
 }
 function stopScreen(){return scene!=='bench'||!m;}
 if(!m)return;
 const x=15,yy=(h:number)=>46-h*7;
 box(0,13,128,39,grid);
 for(let i=0;i<5;i++){
  const t=yy(i);for(let k=18;k<126;k+=5)box(k,t,2,1,dim);
  label(String(i+1),1,t-3,7,dim);
 }
 const markX=x+2*m['mark-reach'],markY=yy(m['mark-height']),markW=2*m.margin;
 box(markX-markW,markY-3,markW*2+1,7,bg);
 ray(markX-markW,markY-5,markX-markW,markY+5,bright);
 ray(markX+markW,markY-5,markX+markW,markY+5,bright);
 ray(markX-markW,markY-5,markX+markW,markY-5,bright);
 star(markX,markY,bright);
 const levelY=yy(m.height),tipX=x+m.reach*2;
 if(m.armed){ray(x,levelY,tipX,levelY,bright);box(tipX-1,levelY-2,3,5,shade);box(tipX,levelY,1,1,bg);}
 else if((m.reason===1||m.reason===2)&&m.latched){const end=x+m.latched*2;
  ray(end-2,levelY-2,end+2,levelY+2,bright);ray(end+2,levelY-2,end-2,levelY+2,bright);}
 instrument(x-1,levelY);
 if(m.reason===3&&m.wait)star(x+m.latched*2,levelY,shade);
 box(0,53,128,11,bg);
 label((ja?'かんそく ':'SEEN ')+m.done+'/'+m.goal+(untimed?'   ':'   '+Math.ceil(m.ticks/30)+'s   ')+(m.gear?(ja?'はやい':'FAST'):(ja?'ゆっくり':'FINE')),4,1,8,bright);
 const cap=hostCut||m.phase===3?(ja?'じかんぎれ':'Time over'):m.phase===2?(ja?'しっぱい 3かい':'Three misses'):
  m.phase===1?(short?(ja?'みつけた！':'Found!'):(ja?'かんそく せいこう':'Observation complete')):
  paused?(ja?'いちじ ていし':'Paused'):m.armed?(ja?'はなすと けってい '+m.reach:'Release to lock '+m.reach):
  m.reason===1?(ja?'ながさが ちがう':'Check the range'):m.reason===2?(ja?'たかさが ちがう':'Check the height'):
  m.reason===3&&m.wait?(ja?'かんそく できた！':'Observed!'):
  (ja?'A を おして のばす':'Hold A to extend');
 label(cap,4,54,8,bright);
}
