import type {PipeView} from './pipeCore';
export type Palette='original'|'pocket';
export type Scene='title'|'select'|'field';
type Ink={bg:string;tile:string;grid:string;color:string[];text:string;select:string;dim:string;fault:string};
const pocket:Ink={bg:'#172d45',tile:'#243d52',grid:'#4f7783',color:['#ffc66d','#90e1e8','#ffa8bc','#b4efad','#cbb6f7','#ff9d82'],text:'#e7f4e7',select:'#fff7d2',dim:'#526879',fault:'#ff9380'};
const mono:Ink={bg:'#18221c',tile:'#28382c',grid:'#718b71',color:['#e3f1d1','#c0d3b8','#f1f6e4','#b4c8a4','#e6edca','#d1e0ca'],text:'#edf4de',select:'#fff8e2',dim:'#778873',fault:'#fff2c9'};
const masks=['01110/10001/10001/10001/01110','00100/00100/11111/00100/00100','00100/01010/01010/10001/11111','11111/10001/10001/10001/11111','00100/01010/10001/01010/00100','10101/01110/11111/01110/10101'].map(x=>x.split('/'));
const words=[
 {title:'星あかり水路',start:'Aで開始',select:'水路を選ぶ',locked:'未開放',saved:'続きあり',done:'接続',pick:'A 端点',draw:'十字で描く',erase:'B 消す',fault:'ミス',win:'完成！',loss:'漏水…',time:'時間切れ',next:'A 次 / B 戻る',retry:'A 再挑戦',size:'盤面',best:'記録'},
 {title:'STARLIGHT CONDUIT',start:'A TO START',select:'SELECT ROUTE',locked:'LOCKED',saved:'RESUME',done:'PAIRS',pick:'A SELECT',draw:'D-PAD DRAW',erase:'B ERASE',fault:'FAULT',win:'COMPLETE!',loss:'LEAK!',time:'TIME OVER',next:'A NEXT / B BACK',retry:'A RETRY',size:'GRID',best:'BEST'},
 {title:'ほしあかり すいろ',start:'Aで はじめる',select:'すいろを えらぶ',locked:'みかいほう',saved:'つづき あり',done:'つないだ',pick:'Aで えらぶ',draw:'じゅうじで かく',erase:'Bで けす',fault:'ミス',win:'できた！',loss:'みずもれ…',time:'じかんぎれ',next:'A つぎ / B もどる',retry:'A もういちど',size:'ばんめん',best:'きろく'},
] as const;
const sizes=[5,5,6,6,7,7,8,9];
function rect(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,sz=8,align:CanvasTextAlign='left'){ctx.fillStyle=c;ctx.font=`bold ${sz}px "Noto Sans CJK JP",sans-serif`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y);}
function symbol(ctx:CanvasRenderingContext2D,id:number,c:Ink,x:number,y:number,k=1){
 const glyph=masks[id-1];if(!glyph)return;for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(glyph[j][i]==='1')rect(ctx,c.color[id-1],x+(i-2)*k,y+(j-2)*k,k,k);
}
function board(ctx:CanvasRenderingContext2D,c:Ink,v:PipeView){
 const s=Math.floor(54/v.n),x0=3+Math.floor((54-s*v.n)/2),y0=5+Math.floor((54-s*v.n)/2),half=Math.floor(s/2),w=s>=9?3:2;
 rect(ctx,c.tile,x0,y0,s*v.n,s*v.n);
 for(let i=0;i<=v.n;i++){rect(ctx,c.grid,x0+i*s,y0,1,s*v.n+1);rect(ctx,c.grid,x0,y0+i*s,s*v.n+1,1);}
 for(let id=0;id<v.n*v.n;id++){
  const p=v.owner[id],m=v.links[id],x=x0+id%v.n*s,y=y0+Math.floor(id/v.n)*s,cx=x+half,cy=y+half;
  if(m&&p){const ink=c.color[p-1],a=Math.floor(w/2);rect(ctx,ink,cx-a,cy-a,w,w);if(m&1)rect(ctx,ink,x,cy-a,half+1,w);if(m&2)rect(ctx,ink,cx,cy-a,s-half+1,w);if(m&4)rect(ctx,ink,cx-a,y,w,half+1);if(m&8)rect(ctx,ink,cx-a,cy,w,s-half+1);}
  if(v.endpoint[id]){const k=s>=11?2:1;rect(ctx,c.tile,cx-2*k,cy-2*k,k*5,k*5);symbol(ctx,v.endpoint[id],c,cx,cy,k);}
  if(id===v.cursor&&!v.status){
   const z=c.select;rect(ctx,z,x,y,2,1);rect(ctx,z,x,y,1,2);rect(ctx,z,x+s-1,y,2,1);rect(ctx,z,x+s,y,1,2);rect(ctx,z,x,y+s,2,1);rect(ctx,z,x,y+s-1,1,2);rect(ctx,z,x+s-1,y+s,2,1);rect(ctx,z,x+s,y+s-1,1,2);
  }
 }
}
export function drawPipe(ctx:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;selected:number;open:number;solved:boolean[];best:number;resume:number;view?:PipeView}){
 const c=o.palette==='pocket'?pocket:mono,w=words[o.locale]??words[0];ctx.imageSmoothingEnabled=false;rect(ctx,c.bg,0,0,128,64);
 if(o.scene==='title'){
  text(ctx,w.title,64,3,c.text,9,'center');
  symbol(ctx,1,c,19,28,2);symbol(ctx,1,c,49,45,2);rect(ctx,c.color[0],24,28,26,2);rect(ctx,c.color[0],48,28,2,13);
  symbol(ctx,2,c,80,25,2);symbol(ctx,2,c,106,42,2);rect(ctx,c.color[1],80,30,2,13);rect(ctx,c.color[1],80,42,21,2);
  text(ctx,w.start,64,54,c.text,8,'center');return;
 }
 if(o.scene==='select'){
  text(ctx,w.select,64,2,c.text,8,'center');
  for(let i=0;i<8;i++){
   const x=5+(i%2)*61,y=13+Math.floor(i/2)*10;if(i===o.selected)rect(ctx,c.dim,x-2,y,58,10);
   text(ctx,String(i+1)+' · '+sizes[i]+'×'+sizes[i],x+1,y+1,i<o.open?c.text:c.dim,7);
   if(o.solved[i])symbol(ctx,2,c,x+50,y+5,1);else if(i>=o.open)rect(ctx,c.dim,x+48,y+3,5,4);
  }
  text(ctx,o.resume===o.selected?w.saved:w.best+' '+o.best,64,55,c.text,7,'center');return;
 }
 const v=o.view;if(!v)return;
 board(ctx,c,v);text(ctx,w.size+' '+v.n+'×'+v.n,93,3,c.text,7,'center');
 text(ctx,w.done+' '+v.connected+'/'+v.pairs,93,13,c.text,8,'center');
 if(v.status){text(ctx,v.status===1?w.win:v.status===2?w.loss:w.time,93,28,v.status===1?c.color[0]:c.fault,9,'center');
   text(ctx,v.status===1?String(v.score):w.retry,93,42,c.text,8,'center');}
 else{
   text(ctx,v.active?w.draw:w.pick,93,27,c.text,7,'center');if(v.active)symbol(ctx,v.active,c,93,41,2);else for(let p=1;p<=v.pairs;p++)symbol(ctx,p,c,64+(p-1)*10,40,1);
   text(ctx,w.erase,93,48,c.text,6,'center');
 }
 text(ctx,w.fault+' '+v.faults+'/'+v.limit,93,56,v.faults?c.fault:c.text,7,'center');
}
