import type {GlimmerView as View} from './glimmerCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
const copy={
 title:['光紋の観測便','GLIMMER SURVEY','こうもん かんそく'],
 start:['A  工作室へ','A  WORKSHOP','A  こうぼうへ'],
 courses:['観測室 1–8','SURVEY ROOMS','かんそくしつ'],
 open:['開放','OPEN','ひらく'],best:['最高','BEST','さいこう'],score:['得点','SCORE','とくてん'],accuracy:['正答率','ACCURACY','せいかく'],
 clue:['合図','CLUE','あいず'],card:['記録カード','RECORD CARD','きろくふだ'],
 row:['段','ROW','だん'],mark:['印','MARK','しるし'],
 blank:['合図を待とう','WAIT FOR CLUE','あいずを まつ'],
 rowHint:['段の合図','ROW CLUE','だんの あいず'],
 markHint:['印の合図','MARK CLUE','しるしの あいず'],
 pending:['照合中…','CHECKING…','かくにんちゅう'],
 ready:['A 記録 / B 待つ','A RECORD / B WAIT','A きろく / B まつ'],
 record:['記録した！','RECORDED!','きろくした！'],
 changed:['光紋が入れ替わった','PATTERNS MOVED','しるしが かわった'],
 duplicate:['その印は記録済み','ALREADY RECORDED','その しるしは きろくずみ'],
 win:['観測完了！','SURVEY CLEAR!','かんそく クリア！'],
 loss:['封印なし…観測終了','NO SEALS LEFT','しるし なし…おわり'],
 time:['時間切れ','TIME OVER','じかんぎれ'],
 pause:['一時停止','PAUSED','おやすみ'],
 resume:['A 続ける / B 一覧','A RESUME / B LIST','A つづける / B えらぶ'],
 all:['8室 観測完了！','ALL 8 ROOMS!','はちしつ クリア！'],
 choose:['十字 選択 / A 開く','D-PAD SELECT / A OPEN','じゅうじ / A ひらく'],
 retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ'],
 marks:[['丸','CIRCLE','まる'],['菱','DIAMOND','ひし'],['三角','TRIANGLE','さんかく'],['十字','CROSS','じゅうじ'],['縞','STRIPES','しま']]
} as const;
export function drawGlimmer(ctx:CanvasRenderingContext2D,scene:Scene,v:View|undefined,selected:number,open:number,scores:number[],best:number,accuracy:number[],draft:number,lang:0|1|2,palette:Palette,paused:boolean,cut:boolean){
 const pocket=palette==='pocket';
 const C=pocket?{paper:'#132c38',panel:'#214a4d',ink:'#d5f9d5',soft:'#8bbba9',accent:'#ffd670',dark:'#142f32',edge:'#789f99',bad:'#ffa984'}:{paper:'#102014',panel:'#203323',ink:'#e5f3cc',soft:'#a2b598',accent:'#f2ffcf',dark:'#101914',edge:'#859879',bad:'#e5f3cc'};
 ctx.imageSmoothingEnabled=false;ctx.fillStyle=C.paper;ctx.fillRect(0,0,128,64);
 function box(x:number,y:number,w:number,h:number,fill:string,stroke?:string){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}}
 function t(s:string,x:number,y:number,size=7,color=C.ink,align:CanvasTextAlign='left'){ctx.font='bold '+size+'px "Noto Sans CJK JP", "Arial", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function shape(i:number,x:number,y:number,r:number,color:string){
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1;
  if(i===0){ctx.beginPath();ctx.arc(x+.5,y+.5,r-.5,0,Math.PI*2);ctx.stroke();ctx.fillRect(x,y,1,1);}
  else if(i===1){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.stroke();}
  else if(i===2){ctx.beginPath();ctx.moveTo(x+.5,y-r);ctx.lineTo(x+r,y+r);ctx.lineTo(x-r,y+r);ctx.closePath();ctx.stroke();}
  else if(i===3){ctx.fillRect(x-1,y-r,3,r*2+1);ctx.fillRect(x-r,y-1,r*2+1,3);}
  else if(i===4){for(let j=-r+1;j<r;j+=2)ctx.fillRect(x-r,y+j,r*2+1,1);}
 }
 function icon(i:number,x:number,y:number,r:number,active=false){box(x-r-3,y-r-3,2*r+7,2*r+7,active?C.accent:C.panel,C.edge);shape(i,x,y,r,active?C.dark:C.ink);}
 function over(title:string,line:string){box(5,15,118,35,C.paper,C.ink);t(title,64,27,10,C.accent,'center');t(line,64,42,7,C.ink,'center');}
 if(scene==='title'){
  t(copy.title[lang],64,10,10,C.accent,'center');
  for(let i=0;i<5;i++)icon(i,20+i*22,31,6,i===2);
  t(copy.start[lang],64,52,8,C.ink,'center');return;
 }
 if(scene==='levels'){
  t(copy.courses[lang],64,7,8,C.ink,'center');
  for(let i=0;i<8;i++){const x=4+(i%4)*30,y=15+Math.floor(i/4)*16;box(x,y,27,14,i===selected?C.accent:C.panel,C.edge);t(i<open?String(i+1)+(scores[i]?'✓':''):String(i+1)+'–',x+13,y+7,8,i===selected?C.dark:i<open?C.ink:C.soft,'center');if(draft===i)box(x+1,y+1,2,2,C.ink);}
  t(copy.best[lang]+' '+best,4,52,7,C.soft);t(copy.accuracy[lang]+' '+(scores[selected]&&accuracy[selected]?accuracy[selected]+'%':'–'),124,52,7,C.ink,'right');t(copy.choose[lang],64,61,6,C.ink,'center');return;
 }
 if(scene==='complete'){over(copy.all[lang],copy.best[lang]+' '+best);return;}
 if(!v)return;
 const rows=[v.row0,v.row1,v.row2,v.row3],symbols=[v.mark0,v.mark1,v.mark2,v.mark3];
 // Only recorded marks and the currently exposed half-clue are drawn.
 t(v.records+'/'+v.goal,3,5,8,C.accent);
 let n=0;for(let i=0;i<v.count;i++)if(v.mask&(1<<i))shape(symbols[i],28+n++*9,5,3,C.ink);
 for(let i=0;i<4;i++){const x=97+i*7;if(i<v.seals){box(x,2,5,6,C.accent);box(x+1,3,3,4,C.dark);}else box(x,2,5,6,C.paper,C.edge);}
 ctx.fillStyle=C.edge;ctx.fillRect(0,10,128,1);
 box(1,12,57,40,C.panel,C.edge);box(60,12,67,40,C.panel,C.edge);
 t(copy.clue[lang],29,17,7,C.ink,'center');t(copy.card[lang],93,17,7,C.ink,'center');
 if(v.kind===1&&v.clue>=0){
  t(copy.rowHint[lang],29,25,7,C.accent,'center');
  const row=rows[v.clue];for(let i=0;i<4;i++){const x=4+i*13;box(x,33,12,13,i===row?C.accent:C.paper,C.edge);t(String(i+1),x+6,39,8,i===row?C.dark:C.ink,'center')}
 }else if(v.kind===2&&v.clue>=0){
  const mark=symbols[v.clue];t(copy.markHint[lang],29,25,7,C.accent,'center');shape(mark,29,38,7,C.accent);t(copy.marks[mark][lang],29,48,6,C.ink,'center');
 }else{
  t(copy.blank[lang],29,31,7,C.ink,'center');for(let i=0;i<3;i++)box(21+i*7,40,3,3,(Math.floor(v.age/18)+i)%3===0?C.accent:C.soft);
 }
 for(let i=0;i<4;i++){const x=63+i*15;box(x,21,13,11,i===v.row?C.accent:C.paper,C.edge);t(String(i+1),x+6,26,7,i===v.row?C.dark:C.ink,'center');}
 for(let i=0;i<5;i++){const x=67+i*12;icon(i,x,40,3,i===v.symbol);}
 if(v.pending) {box(63,47,61,4,C.dark);box(63,47,Math.max(1,Math.round((30-v.pending)*61/30)),4,C.accent);}
 else t(copy.marks[v.symbol][lang],93,49,6,C.ink,'center');
 const status=v.pending?copy.pending[lang]:v.notice&&v.outcome===1?copy.record[lang]:v.notice&&v.outcome===2?copy.changed[lang]:v.notice&&v.outcome===3?copy.duplicate[lang]:copy.ready[lang];
 t(status,64,58,7,v.notice&&v.outcome===2?C.bad:C.accent,'center');
 if(paused)over(copy.pause[lang],copy.resume[lang]);
 else if(cut||v.phase===3)over(copy.time[lang],copy.retry[lang]);
 else if(v.phase===1)over(copy.win[lang],copy.score[lang]+' '+v.score+' / '+Math.round(100*v.records/Math.max(1,v.resolved))+'%');
 else if(v.phase===2)over(copy.loss[lang],copy.retry[lang]);
}
