import type {CaravanPalette,CaravanScene,CaravanState} from './caravanCore';
const labels={
 title:['跳び駒の通学路','KNIGHT CARAVAN','とびごまの つうがくろ'],
 objective:['旅駒を向こう端へ','REACH THE FAR GATES','むこうへ たびごま'],
 level:['通学路','CARAVAN ROUTE','つうがくろ'],
 clear:['全員到着！','ALL ARRIVED!','ぜんいん ついた！'],
 fail:['道・手数なし','NO MOVES LEFT','てすう おわり'],
 arrived:['到着','ARRIVED','ついた'],
 remain:['残り手数','MOVES LEFT','のこり'],
 score:['得点','SCORE','てん'],
 time:['時間切れ','TIME OVER','じかんぎれ'],
 pause:['一時停止','PAUSED','おやすみ'],
 next:['A 次へ  B 一覧','A NEXT  B LIST','A つぎへ  B えらぶ'],
 retry:['A 再挑戦  B 一覧','A RETRY  B LIST','A もういちど  B えらぶ'],
 all:['全８路到着！','ALL 8 COMPLETE!','8みち ぜんぶ できた！'],
 start:['A はじめる','A START','A はじめる'],
 choose:['A 開始  B 戻る','A PLAY  B BACK','A はじめる  B もどる'],
 select:['A 選ぶ','A PICK','A えらぶ'],
 move:['A 移動','A MOVE','A うごく'],
 cancel:['B 取消','B CANCEL','B とりけし'],
} as const;
const colors=(pal:CaravanPalette)=>pal==='pocket'?{bg:'#192535',tile:'#293e52',line:'#5b7689',ink:'#f5ecd4',dim:'#a6b7bf',courier:'#ffd36c',block:'#85d9d7',hill:'#8a99b3',gate:'#9fdf99',cursor:'#ffb17a',bad:'#ff8899',panel:'#203448'}:{bg:'#18251d',tile:'#2b3d30',line:'#68806a',ink:'#eaf2d7',dim:'#aebba4',courier:'#e3f1cf',block:'#9eafa0',hill:'#728776',gate:'#c1d4ac',cursor:'#ffffff',bad:'#c5c5b2',panel:'#24382b'};
export function drawCaravan(g:CanvasRenderingContext2D,scene:CaravanScene,q:CaravanState|undefined,stage:number,open:number,best:number,lang:number,palette:CaravanPalette,pause:boolean,cut:boolean){
 const c=colors(palette),t=(k:keyof typeof labels)=>labels[k][lang]??labels[k][0];
 g.imageSmoothingEnabled=false;g.fillStyle=c.bg;g.fillRect(0,0,128,64);g.textBaseline='top';g.textAlign='left';g.font='8px "Noto Sans CJK JP", sans-serif';
 const text=(s:string,x:number,y:number,ink=c.ink)=>{g.fillStyle=ink;g.fillText(s,x,y);};
 const fill=(x:number,y:number,w:number,h:number,ink:string)=>{g.fillStyle=ink;g.fillRect(x,y,w,h);};
 const outline=(x:number,y:number,w:number,h:number,ink:string)=>{fill(x,y,w,1,ink);fill(x,y+h-1,w,1,ink);fill(x,y,1,h,ink);fill(x+w-1,y,1,h,ink);};
 const courier=(x:number,y:number,ink=c.courier)=>{fill(x+1,y-4,3,2,ink);fill(x-1,y-3,4,4,ink);fill(x-3,y-1,5,3,ink);fill(x-3,y+2,7,1,ink);fill(x+2,y-3,1,1,c.bg);};
 const block=(x:number,y:number)=>{outline(x-3,y-3,7,7,c.block);fill(x-2,y-1,5,3,c.block);fill(x,y-3,1,7,c.block);};
 const hill=(x:number,y:number)=>{fill(x-1,y-3,3,1,c.hill);fill(x-2,y-2,5,2,c.hill);fill(x-3,y,7,3,c.hill);fill(x-2,y+1,2,1,c.bg);fill(x+1,y+1,2,1,c.bg);};
 const gate=(x:number,y:number,s:number)=>{outline(x+1,y+1,s-2,s-2,c.gate);fill(x+3,y+2,s-6,1,c.gate);fill(x+3,y+s-3,s-6,1,c.gate);};
 if(scene==='title'){
  text(t('title'),4,3);fill(3,13,122,1,c.line);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=7+i*14,y=17+j*11;outline(x,y,13,10,c.line);if(j===0&&(i===1||i===2))gate(x,y,10);}
  courier(13,49);courier(55,49);block(27,33);hill(41,33);text(t('start'),78,19);text('BEST',80,33,c.dim);text(String(best),80,43);text(t('objective'),4,55);return;
 }
 if(scene==='levels'){
  text(t('level'),4,2);for(let i=0;i<8;i++){const x=5+(i%4)*30,y=17+Math.floor(i/4)*16;outline(x,y,26,13,i===stage?c.cursor:c.line);text(String(i+1),x+3,y+2,i<open?c.ink:c.dim);if(i<open)courier(x+19,y+7,c.gate);else fill(x+17,y+6,5,2,c.dim);}
  text(t('choose'),4,53);return;
 }
 if(scene==='complete'){text(t('all'),7,13);text(t('score')+' '+best,7,30);text(t('next'),7,47);return;}
 if(!q)return;
 const size=q.width===4?14:11,ox=5,oy=q.width===4?4:5;
 for(let i=0;i<q.width*q.height;i++){
  const x=ox+i%q.width*size,y=oy+Math.floor(i/q.width)*size,m=1<<i,cx=x+Math.floor(size/2),cy=y+Math.floor(size/2);
  fill(x,y,size,size,(i%q.width+Math.floor(i/q.width))%2===0?c.tile:c.bg);outline(x,y,size,size,c.line);
  if(q.target&m)gate(x,y,size);
  if(q.hills&m)hill(cx,cy);else if(q.blocks&m)block(cx,cy);else if(q.couriers&m)courier(cx,cy);
  else if(q.legal&m){fill(cx-1,cy,3,1,c.gate);fill(cx,cy-1,1,3,c.gate);}
  if(q.selected===i)outline(x+1,y+1,size-2,size-2,c.courier);
  if(q.cursor===i){outline(x,y,size,size,c.cursor);fill(x+1,y+1,2,1,c.cursor);fill(x+size-3,y+size-2,2,1,c.cursor);}
 }
 fill(68,0,60,64,c.panel);fill(68,0,1,64,c.line);
 text(t('arrived'),73,3,c.dim);text(q.arrived+'/'+q.goal,73,12);
 for(let i=0;i<q.goal;i++){outline(96+i*9,12,7,7,c.gate);if(i<q.arrived)fill(98+i*9,14,3,3,c.gate);}
 text(t('remain'),73,26,c.dim);text(String(q.remaining)+' / '+q.budget,73,35);
 text(q.selected<0?t('select'):t('move'),73,47);text(t('cancel'),73,55);
 if(q.feedback===1){fill(120,26,6,2,c.bad);fill(122,24,2,6,c.bad);}
 if(q.phase||pause||cut){fill(4,17,120,31,c.panel);outline(4,17,120,31,c.cursor);
  text(cut?t('time'):pause?t('pause'):q.phase===1?t('clear'):t('fail'),9,21);
  if(q.phase===1)text(t('score')+' '+q.score,9,31);
  if(!q.trial&&!cut)text(pause?'A / B':q.phase===1?t('next'):t('retry'),9,40);
 }
}
