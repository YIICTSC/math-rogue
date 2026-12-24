import type {CurlyView} from './curlyCore';
export type Palette='original'|'pocket';
export type Scene='title'|'setup'|'field';
type Ink={night:string;board:string;grid:string;star:string;moon:string;light:string;select:string;shade:string};
const mono:Ink={night:'#171b18',board:'#252e28',grid:'#899b83',star:'#f0f6de',moon:'#c7d6b7',light:'#edf3d9',select:'#ffffff',shade:'#3e4b39'};
const pocket:Ink={night:'#1c2947',board:'#2a3c58',grid:'#6b97a0',star:'#ffd079',moon:'#8ce1e9',light:'#fff0cb',select:'#fff8df',shade:'#415873'};
const strings=[
 {title:'放課後の星ならべ',start:'A で開始',choose:'対局を選ぶ',easy:'やさしい',normal:'ふつう',hard:'むずかしい',local:'ふたり対戦',back:'B 戻る',mark:'自分の印',star:'星の番',moon:'月の番',thinking:'相手の番',win:'星の勝ち',lose:'月の勝ち',draw:'引き分け',time:'時間切れ',pause:'一時停止',place:'A を置く',next:'A 次の対局',first:'先手',again:'A 再開',wins:'勝',losses:'敗',ties:'分'},
 {title:'AFTER-SCHOOL STAR LINES',start:'A TO START',choose:'MATCH MODE',easy:'EASY',normal:'NORMAL',hard:'HARD',local:'2 PLAYERS',back:'B BACK',mark:'YOUR MARK',star:'STAR TURN',moon:'MOON TURN',thinking:'CPU TURN',win:'STAR WINS',lose:'MOON WINS',draw:'DRAW',time:'TIME OVER',pause:'PAUSED',place:'A PLACE',next:'A NEXT',first:'FIRST',again:'A RESUME',wins:'W',losses:'L',ties:'D'},
 {title:'ほうかごの ほしならべ',start:'A で はじめる',choose:'たいきょくを えらぶ',easy:'やさしい',normal:'ふつう',hard:'むずかしい',local:'ふたり たいせん',back:'B もどる',mark:'じぶんの しるし',star:'ほしの ばん',moon:'つきの ばん',thinking:'あいての ばん',win:'ほしの かち',lose:'つきの かち',draw:'ひきわけ',time:'じかんぎれ',pause:'おやすみ',place:'A で おく',next:'A つぎへ',first:'せんて',again:'A さいかい',wins:'かち',losses:'まけ',ties:'わけ'},
] as const;
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,font=8,align:CanvasTextAlign='left'){
 ctx.fillStyle=c;ctx.font=`bold ${font}px "Noto Sans CJK JP",sans-serif`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y);
}
function rect(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function star(ctx:CanvasRenderingContext2D,x:number,y:number,c:string){
 const rows=['0001000','0011100','1111111','0111110','0011100','0110110','0100010'];
 for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(rows[j][i]==='1')rect(ctx,c,x+(i-3)*2,y+(j-3)*2,2,2);
}
function moon(ctx:CanvasRenderingContext2D,x:number,y:number,c:string){
 const rows=['0011100','0110100','1100000','1100000','1100011','0111110','0011100'];
 for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(rows[j][i]==='1')rect(ctx,c,x+(i-3)*2,y+(j-3)*2,2,2);
}
function mark(ctx:CanvasRenderingContext2D,value:number,x:number,y:number,c:Ink){
 if(value===1)star(ctx,x,y,c.star);else if(value===2)moon(ctx,x,y,c.moon);
}
function drawBoard(ctx:CanvasRenderingContext2D,c:Ink,board:number[],cursor:number,mask:number,last:number){
 const X=4,Y=7,S=18;rect(ctx,c.board,X,Y,54,54);
 for(let cell=0;cell<9;cell++){const x=X+cell%3*S,y=Y+Math.floor(cell/3)*S;
  if((mask>>cell)&1)rect(ctx,c.shade,x+1,y+1,S-1,S-1);
  if(last===cell)rect(ctx,c.grid,x+2,y+2,2,2);
  mark(ctx,board[cell],x+8,y+8,c);
  if(cursor===cell){const a=c.select;rect(ctx,a,x+1,y+1,4,1);rect(ctx,a,x+1,y+1,1,4);rect(ctx,a,x+13,y+1,4,1);rect(ctx,a,x+16,y+1,1,4);rect(ctx,a,x+1,y+16,4,1);rect(ctx,a,x+1,y+13,1,4);rect(ctx,a,x+13,y+16,4,1);rect(ctx,a,x+16,y+13,1,4);}
 }
 for(let i=0;i<=3;i++){rect(ctx,c.grid,X+i*S,Y,1,55);rect(ctx,c.grid,X,Y+i*S,55,1);}
}
export function drawCurly(ctx:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;pause:boolean;trial:boolean;mode:number;counts:readonly number[];view?:CurlyView}){
 const c=o.palette==='pocket'?pocket:mono,w=strings[o.locale]??strings[0];
 ctx.imageSmoothingEnabled=false;rect(ctx,c.night,0,0,128,64);
 for(const [x,y] of [[61,4],[119,5],[125,22],[77,61],[2,3],[103,61]])rect(ctx,c.grid,x,y,1,1);
 if(o.scene==='title'){
  text(ctx,w.title,64,2,c.light,o.locale===1?6:8,'center');
  // An original decorative astronomy badge layout. Gameplay grid below is independently drawn.
  star(ctx,30,26,c.star);moon(ctx,95,26,c.moon);rect(ctx,c.grid,48,19,32,1);rect(ctx,c.grid,48,31,32,1);
  for(let x=52;x<78;x+=8)rect(ctx,c.star,x,25,2,2);
  text(ctx,w.start,64,47,c.light,9,'center');return;
 }
 if(o.scene==='setup'){
  text(ctx,w.choose,64,2,c.light,8,'center');const modes=[w.easy,w.normal,w.hard,w.local];
  modes.forEach((name,i)=>{const y=13+i*10;if(i===o.mode){rect(ctx,c.shade,6,y,116,10);rect(ctx,c.select,8,y+3,3,3);}text(ctx,name,17,y+1,c.light,7);});
  text(ctx,w.back,4,55,c.grid,7);text(ctx,w.start,124,55,c.light,7,'right');return;
 }
 const v=o.view;if(!v)return;
 drawBoard(ctx,c,v.board,v.status||v.turn===2&&v.mode!==3?-1:v.cursor,v.winMask,v.last);
 const names=[w.easy,w.normal,w.hard,w.local];
 text(ctx,names[o.mode],92,4,c.light,7,'center');
 const head=v.status===1?w.win:v.status===2?w.lose:v.status===3?w.draw:v.status===4?w.time:v.turn===1?w.star:v.mode===3?w.moon:w.thinking;
 text(ctx,head,93,15,v.status===2?c.moon:c.star,8,'center');
 if(!v.status){mark(ctx,v.turn,93,32,c);text(ctx,w.first,62,52,c.light,6);mark(ctx,v.starter,87,52,c);text(ctx,w.place,126,54,c.light,6,'right');}
 else {const msg=o.trial?head:w.next;text(ctx,msg,93,31,c.light,7,'center');if(!o.trial){const q=o.counts;text(ctx,`${w.wins}${q[0]} ${w.losses}${q[1]} ${w.ties}${q[2]}`,93,50,c.light,6,'center');}}
 if(o.pause){rect(ctx,c.shade,6,19,116,30);text(ctx,w.pause,64,24,c.light,10,'center');text(ctx,w.again,64,36,c.light,7,'center');}
}
