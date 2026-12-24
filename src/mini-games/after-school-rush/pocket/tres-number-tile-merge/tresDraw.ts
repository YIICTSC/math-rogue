import {tileValue,TRES_TARGETS,type TresView} from './tresCore';
export type TresScene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
type Draw={scene:TresScene;stage:number;open:number;best:number;endlessBest:number;cleared:number;view?:TresView;lang:number;palette:Palette;pause:boolean};
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
export function drawTres(ctx:CanvasRenderingContext2D,d:Draw){
 const {scene,stage,open,best,endlessBest,cleared,view,lang,palette,pause}=d,col=palette==='pocket',en=lang===1;
 const tone=col?{bg:'#0d2838',grid:'#244359',slot:'#18384a',ink:'#fff2c9',dim:'#88b5ba',hot:'#ffe383',good:'#86e6ba',bad:'#ff9d90',dark:'#173345'}:{bg:'#14271f',grid:'#355545',slot:'#243e30',ink:'#e9f7c8',dim:'#84a68b',hot:'#f3ffd2',good:'#c6f5b8',bad:'#f1cc9e',dark:'#182c22'};
 const sw=col?['','#99c7ed','#f2a1a9','#fcdf94','#b0e6bc','#f3bc79','#cabaef','#9bdfcf','#ecb8cc','#f0e7a2']:['','#b4c7a6','#d1d9b4','#d8ecbc','#c3d9a9','#ecf5cb','#b7c9ae','#cee8b3','#d7e7b3','#effacb'];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const box=(x:number,y:number,w:number,h:number,c:string)=>{rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
 const word=(jp:string,eng:string,kana:string)=>lang===1?eng:lang===2?kana:jp;
 const font=(p:number)=>{ctx.font=(en?'bold ':'')+p+'px '+(en?'monospace':'sans-serif');ctx.textBaseline='top';};
 const text=(s:string,x:number,y:number,c=tone.ink,p=7,max?:number)=>{font(p);ctx.fillStyle=c;if(max)ctx.fillText(s,x,y,max);else ctx.fillText(s,x,y);};
 const center=(s:string,y:number,c=tone.ink,p=8)=>{font(p);text(s,Math.round(Math.max(1,(128-ctx.measureText(s).width)/2)),y,c,p,126);};
 function num(v:number,x:number,y:number,w:number,h:number,c:string){
  const s=String(v),scale=s.length<=2&&w>=13&&h>=13?2:1;
  if(s.length>=5){font(5);ctx.fillStyle=c;ctx.fillText(s,x+1,y+Math.floor((h-5)/2),w-2);return;}
  const span=s.length*4*scale-scale,ox=x+Math.floor((w-span)/2),oy=y+Math.floor((h-5*scale)/2);
  [...s].forEach((k,i)=>{const shape=digits[Number(k)];for(let r=0;r<5;r++)for(let z=0;z<3;z++)if(shape[r*3+z]==='1')rect(ox+i*4*scale+z*scale,oy+r*scale,scale,scale,c);});
 }
 function tile(r:number,x:number,y:number,w=15,h=15,fresh=false,combined=false){
  if(!r){rect(x,y,w,h,tone.slot);box(x,y,w,h,tone.grid);return;}
  const color=sw[1+(r-1)%(sw.length-1)];rect(x,y,w,h,color);box(x,y,w,h,tone.dark);
  // The edge marks distinguish 1 from 2 and high ranks without relying on color.
  if(r===1)rect(x+1,y+2,1,h-4,tone.dark);
  else if(r===2)rect(x+2,y+1,w-4,1,tone.dark);
  else {for(let i=0;i<Math.min(4,r-2);i++)rect(x+2+i*2,y+h-3,1,1,tone.dark);}
  num(tileValue(r),x,y,w,h-1,tone.dark);
  if(fresh){box(x,y,w,h,tone.hot);rect(x+w-3,y+1,2,2,tone.dark);}
  if(combined){box(x,y,w,h,tone.good);rect(x+1,y+1,2,2,tone.dark);}
 }
 ctx.imageSmoothingEnabled=false;rect(0,0,128,64,tone.bg);
 if(scene==='title'){
  center(word('数札の合体工房','NUMBER TILE MERGE','すうふだの がったい'),3,tone.hot,9);
  center(word('トレス','TRES','トレス'),14,tone.ink,8);
  tile(1,18,25,16,16);tile(2,36,25,16,16);text('→',54,28,tone.dim,9);tile(3,67,25,16,16);tile(4,88,25,16,16);tile(5,106,25,16,16);
  center(word('A  はじめる','A  START','A  はじめる'),46,tone.good,8);
  center(word('記録 ','BEST ','きろく ')+best,57,tone.dim,6);return;
 }
 if(scene==='levels'){
  center(word('札の課題','SELECT CHALLENGE','ふだの かだい'),1,tone.hot,8);
  for(let i=0;i<8;i++){const x=5+i%4*30,y=11+Math.floor(i/4)*17,locked=i>=open;
   rect(x,y,28,15,tone.slot);box(x,y,28,15,i===stage?tone.hot:tone.grid);
   text(String(i+1),x+2,y+2,locked?tone.dim:tone.ink,6);text(locked?'--':String(tileValue(TRES_TARGETS[i])),x+10,y+2,locked?tone.dim:tone.ink,7);
   if(cleared&(1<<i))rect(x+23,y+10,3,3,tone.good);else if(locked)rect(x+3,y+11,22,1,tone.dim);}
  rect(6,46,116,10,tone.slot);box(6,46,116,10,stage===8?tone.hot:tone.dim);
  text(word('無限モード','ENDLESS','むげん'),9,47,tone.ink,7);text(word('最高 ','BEST ','きろく ')+endlessBest,72,47,tone.dim,6,46);
  center(word('A 開始 / B 戻る','A START / B BACK','A はじめる / B もどる'),57,tone.good,6);return;
 }
 if(scene==='complete'||!view){center(word('全課題クリア！','ALL CHALLENGES CLEAR!','ぜんぶ クリア！'),13,tone.hot,9);center(word('記録 ','BEST ','きろく ')+best,29,tone.ink,8);center(word('A 一覧へ','A SELECT','A いちらんへ'),48,tone.good,8);return;}
 const s=view.state;
 for(let i=0;i<16;i++){const x=1+(i%4)*16,y=1+Math.floor(i/4)*16;tile(view.board[i],x,y,15,15,i===s.spawn,!!(s.merged&(1<<i)));}
 rect(64,0,1,64,tone.grid);
 text(word('次の札','NEXT','つぎ'),67,1,tone.dim,7);tile(s.next,106,1,19,17);
 text(word('目標','GOAL','めざす'),67,12,tone.dim,7);
 text(s.target?String(tileValue(s.target)):word('無限','∞','むげん'),67,21,tone.hot,11,55);
 text(word('得点 ','PTS ','てん ')+s.score,67,35,tone.ink,7,60);
 text(word('手数 ','MOVES ','てかず ')+s.moves,67,44,tone.dim,7,60);
 text(s.left>=0?word('残り ','TIME ','のこり ')+Math.ceil(s.left/30):word('最高札 ','HIGH ','おおきい ')+tileValue(s.max),67,53,tone.dim,7,60);
 if(s.help&&!s.phase){rect(66,19,61,43,tone.bg);box(66,19,61,43,tone.hot);text('1 + 2 = 3',69,23,tone.ink,7);text('3 + 3 = 6',69,33,tone.ink,7);text(word('同じ札を重ねる','SAME ≥ 3','おなじ 3 から'),69,43,tone.dim,7,56);text(word('B 閉じる','B CLOSE','B とじる'),69,53,tone.good,7);}
 if(s.event===2&&!s.phase&&!s.help){rect(66,54,61,9,tone.bg);text(word('動かせない','NO MOVE','うごけない'),68,56,tone.bad,6);}
 if(pause||s.phase){
  const msg=pause?word('一時停止','PAUSE','いちじていし'):s.phase===1?word('達成！','CLEAR!','できた！'):s.phase===2?word('詰み','NO MOVES','てづまり'):word('時間切れ','TIME UP','じかんぎれ');
  rect(4,25,56,14,tone.bg);box(4,25,56,14,pause?tone.dim:s.phase===1?tone.good:tone.bad);text(msg,7,27,pause?tone.ink:s.phase===1?tone.good:tone.bad,9,49);
 }
}
