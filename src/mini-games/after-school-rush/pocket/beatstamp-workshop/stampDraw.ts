import {type Palette,type Scene,type StampFrame} from './stampCore';
const songs=[
 ['はるの チャイム','SPRING BELL'],['あめの ろうか','RAINY HALL'],['つきの リボン','MOON RIBBON'],
 ['ひかりの まど','SUN WINDOW'],['あさの えんそう','MORNING SONG'],['ほしぞらの そら','STARLIGHT'],['ゆうぐれの にわ','DUSK GARDEN'],
 ['よあけの ふめん','DAWN SCORE'],
] as const;
export function drawBeatstamp(c:CanvasRenderingContext2D,scene:Scene,f:StampFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const color=palette==='pocket',bg=color?'#16162e':'#17201d',sky=color?'#34284a':'#293832',
 panel=color?'#553c64':'#495850',ink=color?'#efd4ab':'#e3ebcd',cast=color?'#d37caf':'#95a48b',
 bright=color?'#fff0a0':'#fdfbdb',aqua=color?'#a6efdc':'#bbc9aa',danger=color?'#ff9d9a':'#d2d5ac';
 c.imageSmoothingEnabled=false;
 const r=(x:number,y:number,w:number,h:number,b:string)=>{c.fillStyle=b;c.fillRect(x|0,y|0,w,h);};
 const t=(s:string,x:number,y:number,size=7,tone=bright)=>{c.fillStyle=tone;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const frame=(x:number,y:number,w:number,h:number,line:string,inside:string)=>{r(x,y,w,h,line);r(x+1,y+1,w-2,h-2,inside);};
 const diamond=(x:number,y:number,s:number,tone:string)=>{for(let iy=-s;iy<=s;iy++)r(x-(s-Math.abs(iy)),y+iy,(s-Math.abs(iy))*2+1,1,tone);};
 const arrow=(x:number,y:number,val:number,tone:string)=>{
  const dir=val===1?[-1,0]:val===2?[1,0]:val===4?[0,-1]:[0,1];
  for(let j=-4;j<=3;j++){const wi=j>0?4-j:0;for(let no=-wi;no<=wi;no++)r(x+dir[0]*j-dir[1]*no,y+dir[1]*j+dir[0]*no,1,1,tone);}
 };
 const stamp=(x:number,y:number,active:boolean)=>{
  frame(x-5,y-5,11,10,active?bright:cast,active?bright:bg);
  r(x-2,y-8,5,6,active?bright:cast); diamond(x,y,2,active?bg:ink);
 };
 r(0,0,128,64,bg);r(0,9,128,44,sky);
 for(let i=0;i<7;i++){const x=(i*41+7)%127,y=12+(i*17%37);r(x,y,1,1,cast);if(i%3===0)diamond(x,y,2,panel);}
 r(0,52,128,1,cast); r(0,10,128,1,panel);
 if(scene!=='field'||!f){
  frame(4,7,120,49,cast,sky);stamp(20,29,true);diamond(20,44,3,aqua);
  if(scene==='title'){t(ja?'ふめんの よやく':'BEATSTAMP',35,14,9);t(ja?'スタンプ':'WORKSHOP',35,26,9,aqua);t(ja?'Aで はじめる':'A: START',35,43);return;}
  if(scene==='complete'){t(ja?'ぜんぶ クリア！':'ALL STAMPED!',36,18,9);t(ja?'Aで えらぶ':'A: SCORES',36,39);return;}
  t((stage+1)+'/'+open+'  '+songs[stage][ja?0:1],33,17,7);t((ja?'ベスト ':'BEST ')+best,33,30,7,aqua);t(ja?'Aで すすむ':'A: GO',33,42);return;
 }
 t(stage===8?(ja?'おためし':'TRIAL'):(ja?'ふめん ':'SCORE ')+(stage+1),4,1,7);
 for(let i=0;i<f.need;i++){diamond(52+i*7,5,2,i<f.marked?bright:cast);}
 for(let i=0;i<f.ink;i++){diamond(86+i*6,5,2,aqua);}
 for(let i=0;i<f.length;i++){
  const x=11+i*19,filled=i<f.queued;
  frame(x,15,16,17,filled?bright:i===f.queued?aqua:cast,filled?ink:bg);
  const code=[f.note0,f.note1,f.note2,f.note3,f.note4][i];arrow(x+7,23,code,filled?bg:bright);
  r(x,34,16,1,filled?bright:panel);
 }
 stamp(110,25,!!f.glow);
 r(9,43,110,5,panel);
 if(f.ready){
  const n=f.lead+f.width,s=(v:number)=>9+Math.max(0,Math.min(109,Math.floor(v/n*110)));
  r(s(f.lead),43,119-s(f.lead),5,f.glow?bright:cast);
  for(let i=1;i<4;i++)r(s(n*i/4),44,1,3,bg);
  r(s(f.beat),41,2,9,f.glow?aqua:ink);
 }else{for(let i=0;i<17;i++)r(9+i*6,45,2,1,cast);}
 t(f.glow?(ja?'A  いまだ！':'A: STAMP NOW!'):f.feedback?(ja?'まちがい':'TRY THE LINE'):
   f.ready?(ja?'ひかりを まつ':'WAIT FOR GLOW'):(ja?'じゅんに ふだを いれる':'QUEUE THE NOTES'),4,55,7,f.glow?bright:f.feedback?danger:aqua);
 if(f.left>=0)t(Math.max(0,Math.ceil(f.left/30))+'s',108,55,7,ink);
 if(paused||cut||f.phase){
  const title=paused?(ja?'いちじていし':'PAUSED'):cut||f.phase===3?(ja?'じかんぎれ':'TIME'):
   f.phase===1?(ja?'スタンプ クリア！':'SCORE STAMPED'):(ja?'インクぎれ':'NO INK');
  frame(11,21,106,25,f.phase===1?bright:cast,bg);t(title,19,29,9,f.phase===1?bright:danger);
 }
}
