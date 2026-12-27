import type {BridgeView as View} from './bridgeCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
const copy={
 title:['流れ足場の渡り便','DRIFTING FOOTBRIDGE','ながれあしば わたり'],
 start:['A  水盤へ','A  WORKSHOP','A  すいばんへ'],
 rooms:['水盤 1–8','WATER TABLES','すいばん'],
 best:['最高','BEST','さいこう'],ticks:['最短','QUICK','さいたん'],score:['得点','SCORE','とくてん'],
 safe:['安全マット 十字で跳ぶ','SAFE PAD / D-PAD','マット / じゅうじ'],
 ride:['足場と流れる','RIDING FLOW','あしばと ながれる'],
 ready:['A 観測印','A RECORD MARK','A しるし'],
 wait:['流れを待とう','WAIT FOR DRIFT','ながれを まつ'],
 buffered:['B 次を取り消す','B CANCEL NEXT','B つぎを とりけす'],
 hop:['跳んでいる','HOPPING','とんでいる'],
 folded:['沈む足場','FOLDING FLOAT','しずむ あしば'],
 win:['観測便完了！','RELAY CLEAR!','わたり クリア！'],
 miss:['足場がない…','NO FOOTING','あしばが ない'],
 sink:['足場が沈んだ','FLOAT FOLDED','あしばが しずんだ'],
 front:['前線に追いつかれた','FRONT CAUGHT UP','せんに おいつかれた'],
 pad:['マットの外','MISSED SAFE MAT','マットの そと'],
 mark:['印が足りない','MARK MISSING','しるしが たりない'],
 time:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSED','おやすみ'],
 resume:['A 続ける / B 一覧','A RESUME / B LIST','A つづける / B えらぶ'],
 all:['8水盤 完了！','ALL 8 TABLES!','はっつ クリア！'],
 choose:['十字 選択 / A 開く','D-PAD / A OPEN','じゅうじ / A ひらく'],
 retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ']
} as const;
export function drawBridge(ctx:CanvasRenderingContext2D,scene:Scene,v:View|undefined,selected:number,open:number,scores:number[],best:number,ticks:number[],draft:number,lang:0|1|2,palette:Palette,paused:boolean,cut:boolean){
 const pocket=palette==='pocket',C=pocket?{bg:'#122a37',water:'#214b5c',wave:'#467c8d',foam:'#c5ebdb',float:'#89caaa',dark:'#1c4649',yellow:'#ffe38b',mat:'#b8d4aa',warning:'#ffad89',paper:'#d9f7de'}:{bg:'#14251d',water:'#253b2b',wave:'#64765d',foam:'#d8edcc',float:'#a6bf9c',dark:'#223429',yellow:'#ecf5ce',mat:'#aab99a',warning:'#d9f1ce',paper:'#e7f1d3'};
 ctx.imageSmoothingEnabled=false;ctx.fillStyle=C.bg;ctx.fillRect(0,0,128,64);
 function box(x:number,y:number,w:number,h:number,c:string,stroke?:string){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(Math.round(x)+.5,Math.round(y)+.5,Math.round(w)-1,Math.round(h)-1);}}
 function txt(s:string,x:number,y:number,size=7,color=C.paper,align:CanvasTextAlign='left'){ctx.font='bold '+size+'px "Noto Sans CJK JP", "Arial", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function mark(x:number,y:number,square:boolean,yes:boolean){box(x-3,y-3,7,7,yes?C.yellow:C.dark,C.foam);ctx.strokeStyle=yes?C.dark:C.foam;if(square)ctx.strokeRect(Math.round(x)-1.5,Math.round(y)-1.5,3,3);else{ctx.beginPath();ctx.arc(Math.round(x)+.5,Math.round(y)+.5,2,0,Math.PI*2);ctx.stroke();}}
 function arrow(x:number,y:number,dir:number,c:string){box(x-2,y,5,1,c);box(x+dir*2,y-1,1,3,c);}
 function platform(x:number,y:number,w:number,dir:number,fragile:boolean,square:boolean,read:boolean){
  box(x-w,y-3,w*2+1,7,fragile?C.yellow:C.float,C.foam);
  for(let k=x-w+2;k<x+w-2;k+=5)box(k,y+2,2,1,C.dark);
  arrow(x-w+5,y-1,dir,C.dark);arrow(x+w-5,y-1,dir,C.dark);
  if(fragile)mark(x,y,square,read);
 }
 function rover(x:number,y:number,air:number,attached:boolean){
  const lift=air?Math.round(4*(18-air)*air*3/(18*18)):0;box(x-2,y+2,5,1,C.dark);
  y-=lift;ctx.fillStyle=C.paper;ctx.beginPath();ctx.moveTo(Math.round(x),Math.round(y-4));ctx.lineTo(Math.round(x+4),Math.round(y));ctx.lineTo(Math.round(x),Math.round(y+2));ctx.lineTo(Math.round(x-4),Math.round(y));ctx.closePath();ctx.fill();
  box(x-1,y-1,3,2,C.dark);if(attached)box(x-1,y+2,3,1,C.yellow);
 }
 function overlay(a:string,b:string){box(4,16,120,35,C.bg,C.foam);txt(a,64,27,10,C.yellow,'center');txt(b,64,42,7,C.paper,'center');}
 if(scene==='title'){txt(copy.title[lang],64,8,9,C.yellow,'center');platform(42,24,21,1,false,false,false);platform(80,39,22,-1,true,false,false);rover(42,23,0,true);txt(copy.start[lang],64,57,8,C.paper,'center');return;}
 if(scene==='levels'){
  txt(copy.rooms[lang],64,7,8,C.paper,'center');
  for(let i=0;i<8;i++){const x=4+(i%4)*30,y=15+Math.floor(i/4)*16;box(x,y,27,14,i===selected?C.yellow:C.water,C.wave);txt(i<open?String(i+1)+(scores[i]?'✓':''):String(i+1)+'–',x+13,y+7,8,i===selected?C.dark:i<open?C.paper:C.wave,'center');if(draft===i)box(x+2,y+2,2,2,C.dark)}
  txt(copy.best[lang]+' '+best,4,52,7,C.wave);txt(copy.ticks[lang]+' '+(scores[selected]?(ticks[selected]/60).toFixed(1)+(lang===1?'s':lang===0?'秒':'びょう'):'–'),124,52,7,C.paper,'right');txt(copy.choose[lang],64,61,6,C.paper,'center');return;
 }
 if(scene==='complete'){overlay(copy.all[lang],copy.best[lang]+' '+best);return;}
 if(!v)return;
 txt((v.section+1)+'/2',3,5,8,C.yellow);mark(26,5,false,!!(v.marks&1));mark(36,5,true,!!(v.marks&2));
 if(v.armed){txt(copy.folded[lang],44,5,6,v.life<=20?C.warning:C.paper);box(92,2,33,6,C.dark,C.foam);if(!v.sunk)box(93,3,Math.round(31*v.life/v.maxlife),4,v.life<=20?C.warning:C.yellow);}
 else{txt(copy.folded[lang],47,5,6,C.foam);box(92,2,33,6,C.dark,C.foam);box(93,3,31,4,C.yellow);}
 box(0,10,128,1,C.wave);
 ctx.save();ctx.beginPath();ctx.rect(0,11,128,45);ctx.clip();
 const base=1024*v.section,cam=Math.max(0,Math.min(16,(v.front-base+96)/256*5)),sy=(yy:number)=>52-(yy-base)/256*10+cam;
 box(0,11,128,45,C.water);
 for(let lane=1;lane<=3;lane++){const y=sy(base+lane*256);for(let x=3;x<126;x+=12)box(x+(lane%2?4:0),y+4,5,1,C.wave);}
 // Independent actual support trajectories and two dry pads.
 const bottom=sy(base),top=sy(base+1024);for(const y of [bottom,top]){box(0,y-3,128,7,C.dark,C.wave);box(v.padl/8,y-3,(v.padr-v.padl)/8,7,C.mat,C.foam);for(let x=v.padl/8+2;x<v.padr/8-1;x+=6)box(x,y+1,2,1,C.dark);}
 for(let j=0;j<3;j++){const x=v['p'+j]/8,y=sy(base+256*(j+1));if(j===1&&v.sunk){for(let k=x-5;k<=x+5;k+=5)box(k,y,2,1,C.wave);continue;}platform(x,y,v['w'+j]/8,Math.sign(v['v'+j]),j===1,!!v.section,!!(v.marks&(1<<v.section)));if(j===1&&v.armed&&v.life<=20){box(x-v.w1/8,y-4,3,1,C.warning);box(x+v.w1/8-2,y-4,3,1,C.warning);}}
 // The real inspection front follows the absolute lane coordinate; no fake timer overlay.
 if(v.active){const fy=sy(v.front);if(fy<=56&&fy>=11){box(0,fy+1,128,56-fy,C.dark);for(let x=0;x<128;x+=5)box(x,fy,3,1,C.warning);}}
 rover(v.x/8,sy(v.y),v.hop,v.attach>=0);ctx.restore();
 const status=v.buffer?copy.buffered[lang]:v.hop?copy.hop[lang]:v.attach===1&&!(v.marks&(1<<v.section))?(v.sectionopp&&v.travel>=24?copy.ready[lang]:copy.wait[lang]):v.attach>=0?copy.ride[lang]:copy.safe[lang];
 box(0,56,128,8,C.bg);txt(status,64,60,7,C.yellow,'center');
 if(paused)overlay(copy.pause[lang],copy.resume[lang]);else if(cut||v.phase===3)overlay(copy.time[lang],copy.retry[lang]);
 else if(v.phase===1)overlay(copy.win[lang],copy.score[lang]+' '+v.score);
 else if(v.phase===2)overlay(v.reason===1?copy.miss[lang]:v.reason===2?copy.sink[lang]:v.reason===3?copy.front[lang]:v.reason===4?copy.pad[lang]:copy.mark[lang],copy.retry[lang]);
}
