import type {TwinView as View} from './twinCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
const copy={
 title:['双片の連鎖実験','TWIN CLUSTER LAB','そうへん れんさ'],
 start:['A  実験室へ','A  WORKSHOP','A  じっけんへ'],
 rooms:['実験室 1–8','EIGHT TRAYS','じっけんしつ'],
 best:['最高','BEST','さいこう'],score:['得点','SCORE','とくてん'],chain:['連鎖','CHAIN','れんさ'],
 target:['目標印','TARGET','めあて'],pairs:['残り','LEFT','のこり'],
 current:['実験','BATCH','じっけん'],prev:['前回','LAST','まえの'],
 ready:['左右/A B・下 落下','D-PAD / A B / DOWN','さゆう / A B / した'],
 falling:['双片を回そう','ROTATE TWINS','そうへん まわす'],
 settle:['片が別々に落下','TILES SETTLING','ひとつずつ おちる'],
 linked:['連鎖のまとまり','CLUSTER FOUND','れんさ つながる'],
 win:['実験完了！','LAB CLEAR!','じっけん クリア！'],
 exhausted:['双片が足りない','NO TWINS LEFT','そうへんが たりない'],
 overflow:['トレイから溢れた','TRAY OVERFLOW','トレイが あふれた'],
 time:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSED','おやすみ'],
 resume:['A 続ける / B 一覧','A RESUME / B LIST','A つづける / B えらぶ'],
 all:['8室 完了！','ALL 8 LABS!','はっつ クリア！'],
 choose:['十字 選択 / A 開く','D-PAD / A OPEN','じゅうじ / A ひらく'],
 retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ']
} as const;
export function drawTwin(ctx:CanvasRenderingContext2D,scene:Scene,v:View|undefined,selected:number,open:number,scores:number[],best:number,chains:number[],draft:number,lang:0|1|2,palette:Palette,paused:boolean,cut:boolean){
 const pocket=palette==='pocket';
 const C=pocket?{bg:'#142d38',well:'#1b4049',line:'#709b98',ink:'#e1f2d0',bright:'#ffdb84',shade:'#1c3640',tiles:['#e3c181','#82c9b9','#abd0e5','#e5a4a2']}:{
 bg:'#17251c',well:'#273b2a',line:'#788e73',ink:'#e4efce',bright:'#f0ffd6',shade:'#18291e',tiles:['#b5c8a5','#b5c8a5','#b5c8a5','#b5c8a5']};
 ctx.imageSmoothingEnabled=false;ctx.fillStyle=C.bg;ctx.fillRect(0,0,128,64);
 function box(x:number,y:number,w:number,h:number,c:string,stroke?:string){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);}}
 function t(s:string,x:number,y:number,size=7,color=C.ink,align:CanvasTextAlign='left'){ctx.font='bold '+size+'px "Noto Sans CJK JP", "Arial", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function glyph(type:number,x:number,y:number,c:string){
  ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=1;
  if(type===1){ctx.beginPath();ctx.arc(x+.5,y+.5,1.6,0,Math.PI*2);ctx.stroke();}
  else if(type===2){ctx.beginPath();ctx.moveTo(x+.5,y-2);ctx.lineTo(x+2.5,y+2);ctx.lineTo(x-1.5,y+2);ctx.closePath();ctx.stroke();}
  else if(type===3){box(x-2,y,5,1,c);box(x,y-2,1,5,c);}
  else if(type===4){ctx.strokeRect(x-1.5,y-1.5,4,4);box(x,y,1,1,c);}
 }
 function tile(type:number,x:number,y:number,active=false,glow=false){
  const c=glow?C.bright:C.tiles[type-1]??C.ink;
  box(x,y,8,6,c,active?C.bright:C.line);glyph(type,x+3,y+2,C.shade);
  if(active)box(x,y,8,1,C.bright);
 }
 function token(type:number,x:number,y:number){box(x-4,y-4,8,8,C.tiles[type-1]??C.ink,C.line);glyph(type,x-1,y-1,C.shade);}
 function mark(x:number,y:number,show:boolean){box(x,y,8,7,show?C.bright:C.well,C.line);if(show){box(x+2,y+3,2,2,C.shade);box(x+4,y+1,1,3,C.shade);}}
 function overlay(a:string,b:string){box(4,16,120,35,C.bg,C.ink);t(a,64,27,10,C.bright,'center');t(b,64,42,7,C.ink,'center');}
 if(scene==='title'){
  t(copy.title[lang],64,8,10,C.bright,'center');
  for(let i=0;i<4;i++)tile(i+1,28+i*9,35);tile(2,57,27,true);tile(4,66,27,true);
  box(65,29,2,1,C.bright);tile(1,57,41);tile(3,75,41);tile(1,75,35);
  t(copy.start[lang],64,56,8,C.ink,'center');return;
 }
 if(scene==='levels'){
  t(copy.rooms[lang],64,7,8,C.ink,'center');for(let i=0;i<8;i++){const x=4+i%4*30,y=15+Math.floor(i/4)*16;box(x,y,27,14,i===selected?C.bright:C.well,C.line);t(i<open?String(i+1)+(scores[i]?'✓':''):String(i+1)+'–',x+13,y+7,8,i===selected?C.shade:i<open?C.ink:C.line,'center');if(draft===i)box(x+2,y+2,2,2,C.shade);}
  t(copy.best[lang]+' '+best,4,52,7,C.line);t(copy.chain[lang]+' '+(scores[selected]?chains[selected]:'–'),124,52,7,C.ink,'right');t(copy.choose[lang],64,61,6,C.ink,'center');return;
 }
 if(scene==='complete'){overlay(copy.all[lang],copy.best[lang]+' '+best);return;}
 if(!v)return;
 // Six columns, eight actual cells; linked air pair and all board IDs render at the exact cells.
 const tx=40,ty=5;
 box(tx-2,ty-1,52,50,C.well,C.line);
 for(let x=0;x<6;x++)for(let y=0;y<8;y++){
  const i=y*6+x,k=('c'+i) as keyof View,cell=v[k],xx=tx+x*8,yy=ty+(7-y)*6;
  if(cell){const glow=!!(v[i<24?'clear0':'clear1']&(1<<(i%24)));tile(cell&7,xx,yy,false,glow);}
  else box(xx,yy,8,6,C.well,C.line);
 }
 if(v.pairlive){
  const ox=[0,1,0,-1],oy=[1,0,-1,0],x0=tx+v.px*8,y0=ty+(7-v.py)*6,x1=tx+(v.px+ox[v.orient])*8,y1=ty+(7-v.py-oy[v.orient])*6;
  tile(v.pa&7,x0,y0,true);tile(v.pb&7,x1,y1,true);
  if(v.orient%2===1)box(Math.min(x0,x1)+7,y0+2,2,2,C.bright);else box(x0+3,Math.min(y0,y1)+5,2,2,C.bright);
 }
 // Count and target panels communicate even in monochrome via geometric shapes.
 t(copy.current[lang],19,5,7,C.ink,'center');t((v.batch+1)+'/2',19,13,8,C.bright,'center');mark(10,19,!!(v.marks&1));mark(22,19,!!(v.marks&2));
 t(copy.target[lang],19,32,6,C.ink,'center');
 const ts=[1,2,3,4].filter(i=>v.target&(1<<(i-1)));ts.forEach((type,i)=>token(type,13+i*12,42));t(copy.pairs[lang],19,51,6,C.ink,'center');
 for(let i=0;i<3;i++)box(7+i*9,55,6,3,i<3-v.pairsused?C.bright:C.well,C.line);
 t(copy.chain[lang],109,5,7,C.ink,'center');
 const current=v.mode===3?v.chain+1:v.chain;
 t(String(current||v.lastchain),109,16,14,current>=2?C.bright:C.ink,'center');
 if(!current&&v.lastchain)t(copy.prev[lang],109,25,6,C.line,'center');
 t(copy.score[lang],109,34,7,C.ink,'center');t(String(v.score),109,43,10,C.bright,'center');
 if(v.mode===3){t('×'+v.clearcount,109,52,7,C.bright,'center');}
 const status=v.mode===0?copy.ready[lang]:v.mode===1?copy.falling[lang]:v.mode===2?copy.settle[lang]:copy.linked[lang];
 box(0,59,128,5,C.bg);t(status,64,61,6,C.bright,'center');
 if(paused)overlay(copy.pause[lang],copy.resume[lang]);else if(cut||v.phase===3)overlay(copy.time[lang],copy.retry[lang]);
 else if(v.phase===1)overlay(copy.win[lang],copy.score[lang]+' '+v.score+' / '+copy.chain[lang]+' '+v.bestchain);
 else if(v.phase===2)overlay(v.reason===1?copy.exhausted[lang]:copy.overflow[lang],copy.retry[lang]);
}
