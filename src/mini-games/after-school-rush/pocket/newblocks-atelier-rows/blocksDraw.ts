import type {BlockView} from './blocksCore';
export type Palette='original'|'pocket';
export type Scene='title'|'field';
type Ink={bg:string;well:string;grid:string;tiles:string[];gloss:string;ink:string;danger:string;ghost:string};
const pocket:Ink={bg:'#21384a',well:'#263243',grid:'#617b83',tiles:['#f0b87b','#9de0d5','#f3adbd','#cce6a3','#c6b7e5','#86c7ec'],gloss:'#fff0cd',ink:'#e9f1e6',danger:'#e09c8b',ghost:'#afc4cc'};
const mono:Ink={bg:'#1d2820',well:'#28362b',grid:'#748d72',tiles:['#d1e4c6','#e5efd4','#b9cfae','#f2f4dd','#c8d9b9','#d5e1c3'],gloss:'#fff8dc',ink:'#e7f2da',danger:'#dbba98',ghost:'#a8bea0'};
const w={
 ja:{title:'工房の一列',start:'Aで開始',resume:'Aで続きから',score:'得点',lines:'消した列',level:'段階',drop:'A B 落とす',move:'十字で移動',clear:'一列完成！',top:'天井到達',time:'時間切れ',retry:'A再挑戦',best:'最高記録',pieces:'置いた数'},
 en:{title:'ATELIER ROWS',start:'A TO START',resume:'A RESUME',score:'SCORE',lines:'ROWS',level:'LEVEL',drop:'A B DROP',move:'L/R MOVE',clear:'ROW CLEAR!',top:'STACK TOP!',time:'TIME OVER',retry:'A RETRY',best:'BEST',pieces:'PLACED'},
 kana:{title:'こうぼうの いちれつ',start:'Aで はじめる',resume:'Aで つづき',score:'とくてん',lines:'けした れつ',level:'レベル',drop:'A B おとす',move:'じゅうじで いどう',clear:'いちれつ！',top:'てんじょう',time:'じかんぎれ',retry:'A もういちど',best:'きろく',pieces:'おいた かず'},
} as const;
function rect(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,ww:number,h:number){ctx.fillStyle=c;ctx.fillRect(x,y,ww,h);}
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,sz=8,align:CanvasTextAlign='left'){ctx.fillStyle=c;ctx.font=`bold ${sz}px "Noto Sans CJK JP",sans-serif`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y);}
function tile(ctx:CanvasRenderingContext2D,c:Ink,id:number,x:number,y:number,s:number,active=false){
 if(id<1||id>6)return;rect(ctx,c.tiles[id-1],x+1,y+1,s-1,s-1);rect(ctx,c.gloss,x+1,y+1,s-1,1);
 if(id%3===1)rect(ctx,c.well,x+s-2,y+2,1,1);else if(id%3===2)rect(ctx,c.well,x+2,y+s-2,1,1);else rect(ctx,c.well,x+s-2,y+s-2,1,1);
 if(active){rect(ctx,c.gloss,x,y,s,1);rect(ctx,c.gloss,x,y,1,s);rect(ctx,c.gloss,x+s-1,y,1,s);rect(ctx,c.gloss,x,y+s-1,s,1);}
}
function board(ctx:CanvasRenderingContext2D,c:Ink,v:BlockView){
 const X=7,Y=2,S=6;rect(ctx,c.well,X,Y,5*S,10*S);
 for(let i=0;i<=5;i++)rect(ctx,c.grid,X+i*S,Y,1,61);
 for(let j=0;j<=10;j++)rect(ctx,j===1?c.danger:c.grid,X,Y+j*S,31,1);
 for(let i=0;i<50;i++)tile(ctx,c,v.grid[i],X+i%5*S,Y+Math.floor(i/5)*S,S);
 if(!v.status){const x=X+v.x*S,y=Y+v.y*S,gy=Y+v.ghost*S;
  if(v.ghost!==v.y){rect(ctx,c.ghost,x+1,gy+1,S-2,1);rect(ctx,c.ghost,x+1,gy+S-2,S-2,1);rect(ctx,c.ghost,x+1,gy+1,1,S-2);rect(ctx,c.ghost,x+S-2,gy+1,1,S-2);}
  tile(ctx,c,v.tile,x,y,S,true);
 }
}
export function drawBlocks(ctx:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:'ja'|'en'|'kana';best:number;hasRun:boolean;view?:BlockView}){
 const c=o.palette==='pocket'?pocket:mono,s=w[o.locale];ctx.imageSmoothingEnabled=false;rect(ctx,c.bg,0,0,128,64);
 if(o.scene==='title'){
  text(ctx,s.title,64,2,c.ink,9,'center');
  // A small original workshop tile display rather than an upstream logo.
  for(let i=0;i<5;i++)tile(ctx,c,i+1,31+i*12,18,11);
  for(let i=0;i<4;i++)tile(ctx,c,6-i,37+i*12,30,11);
  text(ctx,s.best+' '+o.best,64,43,c.ink,7,'center');text(ctx,o.hasRun?s.resume:s.start,64,54,c.gloss,7,'center');return;
 }
 const v=o.view;if(!v)return;
 board(ctx,c,v);
 text(ctx,s.score+' '+v.score,85,3,c.ink,9,'center');
 text(ctx,s.lines+' '+v.lines+' '+s.level+' '+v.level,84,15,c.ink,7,'center');
 text(ctx,s.pieces+' '+v.placed,85,26,c.ink,7,'center');
 if(v.status){const title=v.status===1?s.clear:v.status===2?s.top:s.time;text(ctx,title,84,40,v.status===1?c.gloss:c.danger,9,'center');if(v.status===2)text(ctx,s.retry,84,53,c.ink,7,'center');}
 else{if(v.lastClear)text(ctx,'+'+(v.lastClear*20),85,37,c.gloss,8,'center');else text(ctx,s.move,85,38,c.ink,7,'center');text(ctx,s.drop,85,53,c.gloss,8,'center');}
}
