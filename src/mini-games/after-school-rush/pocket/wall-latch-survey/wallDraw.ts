import type {WallView as View} from './wallCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
const copy={
 title:['壁つなぎの観測便','WALL-LATCH SURVEY','かべつなぎ かんそく'],
 start:['A  観測室へ','A  WORKSHOP','A  かんそくへ'],
 rooms:['観測室 1–8','SURVEY ROOMS','かんそくしつ'],
 best:['最高','BEST','さいこう'],fuel:['残量','LIFT','のこり'],score:['得点','SCORE','とくてん'],
 ground:['B 跳ぶ','B HOP','B とぶ'],air:['B 飛ぶ','B GLIDE','B ひこう'],flight:['飛行中・観測壁へ','GLIDE TO WALL','かべへ とぼう'],
 latch:['A 観測・B 離れる','A READ / B LEAVE','A きろく・B はなす'],
 read:['観測印を記録！','READING SAVED','しるし きろく！'],again:['記録済み','ALREADY SAVED','きろくずみ'],
 home:['帰還マットへ','RETURN TO MAT','マットへ もどろう'],
 win:['観測完了！','SURVEY CLEAR!','かんそく クリア！'],
 drop:['安全マットの外','MISSED SAFE MAT','マットの そと'],
 empty:['飛行残量なし','NO LIFT LEFT','のこり なし'],
 time:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSED','おやすみ'],
 resume:['A 続ける / B 一覧','A RESUME / B LIST','A つづける / B えらぶ'],
 all:['8室 観測完了！','ALL 8 ROOMS!','はちしつ クリア！'],
 choose:['十字 選択 / A 開く','D-PAD / A OPEN','じゅうじ / A ひらく'],
 retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ']
} as const;
export function drawWall(ctx:CanvasRenderingContext2D,scene:Scene,v:View|undefined,selected:number,open:number,scores:number[],best:number,fuels:number[],draft:number,lang:0|1|2,palette:Palette,paused:boolean,cut:boolean){
 const pocket=palette==='pocket';
 const C=pocket?{bg:'#102730',wall:'#345757',stroke:'#8eb7b2',ink:'#e7f9d9',accent:'#ffda78',mat:'#7fcaac',dark:'#19383b',bad:'#ffae92',sky:'#193946'}:{bg:'#14221a',wall:'#314430',stroke:'#9aa68a',ink:'#e7efd3',accent:'#f2ffcf',mat:'#aab99b',dark:'#15231b',bad:'#f2ffcf',sky:'#203223'};
 ctx.imageSmoothingEnabled=false;ctx.fillStyle=C.bg;ctx.fillRect(0,0,128,64);
 function box(x:number,y:number,w:number,h:number,fill:string,stroke?:string){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}}
 function t(s:string,x:number,y:number,size=7,color=C.ink,align:CanvasTextAlign='left'){ctx.font='bold '+size+'px "Noto Sans CJK JP", "Arial", sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);}
 function token(x:number,y:number,right:boolean,done:boolean,r=2){
  box(x-r-2,y-r-2,r*2+5,r*2+5,done?C.accent:C.dark,C.stroke);
  ctx.strokeStyle=done?C.dark:C.ink;ctx.fillStyle=done?C.dark:C.ink;
  if(right)ctx.strokeRect(x-r+.5,y-r+.5,r*2,r*2);else{ctx.beginPath();ctx.arc(x+.5,y+.5,r,0,Math.PI*2);ctx.stroke();}
  if(done)box(x,y,1,1,C.dark);
 }
 function bot(x:number,y:number,mode:number,wall:number){
  x=Math.round(x);y=Math.round(y);
  ctx.fillStyle=C.accent;
  if(mode===2){ctx.beginPath();ctx.moveTo(x-6,y-1);ctx.lineTo(x,y-4);ctx.lineTo(x+6,y-1);ctx.lineTo(x,y+3);ctx.closePath();ctx.fill();}
  else {box(x-2,y-2,5,5,C.accent);box(x-3,y,7,1,C.accent);}
  box(x-1,y-1,3,2,C.dark);box(x,y+1,1,2,C.ink);
  if(mode===3){box(x+wall*3,y-2,1,5,C.ink);box(x+wall*2,y-3,2,1,C.ink);box(x+wall*2,y+3,2,1,C.ink);}
 }
 function overlay(a:string,b:string){box(4,16,120,35,C.bg,C.ink);t(a,64,27,10,C.accent,'center');t(b,64,42,7,C.ink,'center')}
 if(scene==='title'){
  t(copy.title[lang],64,8,9,C.accent,'center');box(20,19,3,29,C.wall,C.stroke);box(105,19,3,29,C.wall,C.stroke);
  token(28,32,false,true,4);token(99,32,true,false,4);bot(65,30,2,0);for(let i=39;i<60;i+=4)box(i,31,2,1,C.stroke);
  box(51,46,26,3,C.mat);t(copy.start[lang],64,57,8,C.ink,'center');return;
 }
 if(scene==='levels'){
  t(copy.rooms[lang],64,7,8,C.ink,'center');for(let i=0;i<8;i++){const x=4+i%4*30,y=15+Math.floor(i/4)*16;box(x,y,27,14,i===selected?C.accent:C.wall,C.stroke);t(i<open?String(i+1)+(scores[i]?'✓':''):String(i+1)+'–',x+13,y+7,8,i===selected?C.dark:i<open?C.ink:C.stroke,'center');if(draft===i)box(x+2,y+2,2,2,C.dark)}
  t(copy.best[lang]+' '+best,4,52,7,C.stroke);t(copy.fuel[lang]+' '+(scores[selected]?fuels[selected]:'–'),124,52,7,C.ink,'right');t(copy.choose[lang],64,61,6,C.ink,'center');return;
 }
 if(scene==='complete'){overlay(copy.all[lang],copy.best[lang]+' '+best);return;}
 if(!v)return;
 // Upper HUD: two independently acquired geometric marks and remaining flight supply.
 t(v.readings+'/2',4,5,8,C.accent);token(30,5,false,!!(v.readmask&1));token(42,5,true,!!(v.readmask&2));
 t(copy.fuel[lang],56,5,6,C.ink);box(81,2,44,6,C.dark,C.stroke);box(82,3,Math.round(42*v.fuel/v.maxfuel),4,C.accent);
 box(0,10,128,1,C.stroke);
 // Original school observation walls and hanging cloth divider, using actual collision geometry.
 box(v.lw+1,12,v.rw-v.lw-1,42,C.sky);
 for(let y=14;y<53;y+=6)for(let x=v.lw+5;x<v.rw-2;x+=10)box(x,y,1,1,C.stroke);
 for(const [x,top,bottom,right,done] of [[v.lw,v.ltop,v.lbottom,0,v.readmask&1],[v.rw,v.rtop,v.rbottom,1,v.readmask&2]]){
  box(x-1,11,3,44,C.wall,C.stroke);
  box(right?x-3:x+1,top,2,bottom-top+1,done?C.accent:C.mat);
  for(let y=top;y<=bottom;y+=3)box(right?x+1:x-1,y,1,1,C.ink);
  token(right?x-8:x+8,top+1,!!right,!!done,2);
 }
 box(v.bafflex-2,11,5,v.baffley-10,C.wall,C.stroke);for(let y=13;y<v.baffley;y+=3)box(v.bafflex-1,y,3,1,C.stroke);
 box(v.lw-1,55,v.rw-v.lw+3,2,C.wall);box(v.padl,53,v.padr-v.padl+1,3,C.mat,C.ink);
 for(let x=v.padl+2;x<v.padr;x+=4)box(x,54,2,1,C.dark);
 bot(v.x/8,v.y/8,v.mode,v.wall);
 const caption=v.readings===2&&v.mode!==3?copy.home[lang]:v.mode===3?copy.latch[lang]:v.mode===2?copy.flight[lang]:v.mode===1?copy.air[lang]:copy.ground[lang];
 box(0,57,128,7,C.bg);t(caption,64,60,6,C.accent,'center');
 if(paused)overlay(copy.pause[lang],copy.resume[lang]);else if(cut||v.phase===3)overlay(copy.time[lang],copy.retry[lang]);
 else if(v.phase===1)overlay(copy.win[lang],copy.score[lang]+' '+v.score+' / '+copy.fuel[lang]+' '+v.fuel);
 else if(v.phase===2)overlay(v.reason===1?copy.empty[lang]:copy.drop[lang],copy.retry[lang]);
}
