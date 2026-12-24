import type {RelayView} from './relayCore';
export type Palette='original'|'pocket';
export type Locale=0|1|2;
type Ink={night:string;grid:string;line:string;bright:string;seed:string;goal:string;quiet:string};
const mono:Ink={night:'#19261c',grid:'#2a3c2e',line:'#7a9979',bright:'#eaf0d5',seed:'#f2f6d9',goal:'#b6d6a8',quiet:'#56755b'};
const pocket:Ink={night:'#192d42',grid:'#294a5d',line:'#80beb4',bright:'#eff1d1',seed:'#ffdb80',goal:'#fbac90',quiet:'#6592a2'};
export const words=[
 {name:'浮力パルス',sub:'往復リレー',route:'コース',locked:'未解放',best:'記録',start:'A で開始',launch:'A で発進',jump:'A で浮上',hit:'往復',left:'左',right:'右',pause:'一時停止',clear:'リレー成功！',miss:'受け台を外した',floor:'落下…',ceil:'天井に接触',time:'時間切れ',next:'A 次へ',retry:'A 再挑戦',all:'全リレー成功！'},
 {name:'LIFT PULSE',sub:'RELAY',route:'COURSE',locked:'LOCKED',best:'BEST',start:'A START',launch:'A LAUNCH',jump:'A LIFT',hit:'HIT',left:'L',right:'R',pause:'PAUSED',clear:'RELAY CLEAR!',miss:'MISSED RAIL',floor:'FALLEN',ceil:'CEILING',time:'TIME OUT',next:'A NEXT',retry:'A RETRY',all:'ALL CLEAR!'},
 {name:'ふりょくパルス',sub:'おうふくリレー',route:'コース',locked:'みかいほう',best:'きろく',start:'A はじめる',launch:'A しゅっぱつ',jump:'A うかぶ',hit:'おうふく',left:'ひだり',right:'みぎ',pause:'おやすみ',clear:'クリア！',miss:'だいを はずした',floor:'おちた…',ceil:'てんじょう',time:'じかんぎれ',next:'A つぎへ',retry:'A もういちど',all:'ぜんぶ クリア！'},
] as const;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,ink:string){c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h)}
function outline(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,ink:string){c.strokeStyle=ink;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
function text(c:CanvasRenderingContext2D,t:string,x:number,y:number,ink:string,s=8,a:CanvasTextAlign='left'){
 c.font=`bold ${s}px "Noto Sans CJK JP",sans-serif`;c.fillStyle=ink;c.textAlign=a;c.textBaseline='top';c.fillText(t,x,y);
}
function seed(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,dir:number){
 const px=Math.round(x),py=Math.round(y);
 rect(c,px-dir*5,py,2,1,i.quiet);rect(c,px-dir*3,py-1,1,3,i.line);
 rect(c,px-1,py-2,3,5,i.seed);rect(c,px-2,py-1,5,3,i.seed);rect(c,px-1,py-1,1,1,i.bright);
 rect(c,px+1,py+1,1,1,i.night);
}
function rail(c:CanvasRenderingContext2D,i:Ink,side:number,cy:number,half:number,dest:number,active:boolean){
 const x=side?121:3,y=Math.round(cy-half),h=Math.round(2*half)+1,ink=active?i.goal:i.line;
 // Rail frame and separate bright contact edge; height/shape (not color alone)
 // make the currently receiving rail and its center readable.
 rect(c,x,y,4,h,ink);rect(c,side?x-2:x+4,y,2,h,i.bright);
 rect(c,x+1,Math.round(cy)-2,2,5,i.night);
 for(let yy=y+3;yy<y+h-1;yy+=5)rect(c,x+1,yy,1,1,i.night);
 if(active){rect(c,side?x-5:x+6,Math.round(cy)-1,3,3,i.bright);}
 if(Math.abs(cy-dest)>1){const gy=Math.round(dest);rect(c,side?125:1,gy-2,2,5,i.quiet);rect(c,side?124:2,gy,3,1,i.line);}
}
function field(c:CanvasRenderingContext2D,i:Ink,v:RelayView,l:Locale){
 const w=words[l];rect(c,0,0,128,64,i.night);
 rect(c,0,10,128,1,i.line);rect(c,0,61,128,1,i.line);
 for(let x=13;x<117;x+=13)for(let y=17;y<58;y+=9)rect(c,x,y,1,1,i.grid);
 for(let y=14;y<59;y+=6)rect(c,63,y,1,3,i.quiet);
 // Separate caution floor and ceiling marks, with no external art.
 for(let x=11;x<119;x+=9){rect(c,x,11,2,1,i.quiet);rect(c,x+2,60,2,1,i.quiet);}
 text(c,w.hit+' '+v.contacts+'/'+v.goal,2,0,i.bright,7);text(c,w.jump,63,0,i.seed,7,'center');
 text(c,String(v.score),125,0,i.bright,7,'right');
 rail(c,i,0,v.left/256,v.half/256,v.leftGoal/256,v.side===0);
 rail(c,i,1,v.right/256,v.half/256,v.rightGoal/256,v.side===1);
 seed(c,i,v.x/256,v.y/256,v.vx>0?1:-1);
 if(v.event===2||v.event===3){const py=Math.round(v.y/256),px=v.x/256;rect(c,px>64?px-9:px+7,py-2,2,5,i.seed);}
 if(!v.started){
  rect(c,28,23,72,10,i.night);outline(c,28,23,72,10,i.line);text(c,w.launch,64,24,i.seed,7,'center');
  const dx=v.side?1:-1;rect(c,64+dx*6,37,5,1,i.seed);rect(c,64+dx*10,36,1,3,i.seed);
 }
}
export function drawRelay(c:CanvasRenderingContext2D,o:{scene:'menu'|'field';palette:Palette;locale:Locale;selected:number;open:number;best:number;pause:boolean;view?:RelayView}){
 const i=o.palette==='pocket'?pocket:mono,w=words[o.locale];c.imageSmoothingEnabled=false;
 if(o.scene==='field'&&o.view){
  const v=o.view;field(c,i,v,o.locale);
  if(o.pause||v.status){
   rect(c,13,20,102,30,i.night);outline(c,13,20,102,30,i.bright);
   const copy=o.pause?w.pause:v.status===1?(v.stage===7&&!v.trial?w.all:w.clear):v.reason===1?w.miss:v.reason===2?w.ceil:v.reason===3?w.floor:w.time;
   text(c,copy,64,23,i.seed,9,'center');text(c,o.pause?'MENU':v.status===1?w.next:w.retry,64,36,i.bright,7,'center');
   if(!o.pause)text(c,String(v.score),110,43,i.goal,7,'right');
  }return;
 }
 rect(c,0,0,128,64,i.night);outline(c,1,1,126,62,i.line);
 text(c,w.name,64,5,i.bright,10,'center');text(c,w.sub,64,16,i.seed,9,'center');
 rail(c,i,0,36,9,27,false);rail(c,i,1,42,9,31,true);seed(c,i,27,39,1);seed(c,i,100,31,1);
 text(c,w.route+' '+(o.selected+1)+'/8',64,29,i.bright,8,'center');
 text(c,o.selected>=o.open?w.locked:w.start,64,41,i.seed,8,'center');text(c,'<    '+w.best+' '+o.best+'    >',64,53,i.goal,7,'center');
}
