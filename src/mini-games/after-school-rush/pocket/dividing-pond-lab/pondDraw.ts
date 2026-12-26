import {W,H,type PondView} from './pondCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
type Locale=0|1|2;
type Colors={bg:string;water:string;edge:string;wall:string;pool:string;dot:string;grow:string;cursor:string;bead:string;white:string;bad:string;sub:string};
const colors:Record<Palette,Colors>={
 original:{bg:'#151818',water:'#343b39',edge:'#aeb7ae',wall:'#d7ddd2',pool:'#79857c',dot:'#a6b2a6',grow:'#ffffff',cursor:'#f8f8f2',bead:'#f1f1e7',white:'#f1f1e7',bad:'#ccccbf',sub:'#bac6bc'},
 pocket:{bg:'#102b2e',water:'#20414c',edge:'#79b7a9',wall:'#a9c294',pool:'#567e70',dot:'#8bb7a3',grow:'#f5bd68',cursor:'#b5f3f3',bead:'#ffe4a5',white:'#f3f5d2',bad:'#ed8b78',sub:'#afd9bf'},
};
const words={
 title:[['区画しるし','の観察池'],['DIVIDING','POND LAB'],['くかくしるし','の かんさついけ']],
 choose:['池をえらぶ','SELECT POND','いけを えらぶ'], observation:['観察池','POND LAB','かんさついけ'],
 field:['観察中','OBSERVE','かんさつちゅう'],
 best:['きろく','BEST','きろく'],clear:['区画完了','POND CLEAR','くかく クリア'],
 failed:['観察失敗','TRY AGAIN','もういちど'],over:['時間切れ','TIME OVER','じかんぎれ'],
 mark:['しるし','MARK','しるし'],area:['面積','AREA','ひろさ'],cuts:['区画','CUTS','くかく'],
 pause:['一時停止','PAUSED','おやすみ'],all:['8池完了！','ALL 8 CLEAR!','8つ クリア！'],resume:['続き','RESUME','つづき'],
 titlePrompt:['A: はじめる','A: START','A: はじめる'],selectPrompt:['A: 開始 B: 戻る','A: START B: BACK','A: はじめる B: もどる'],completePrompt:['A: 一覧へ','A: LIST','A: いちらんへ']
} as const;
const XF=3,YF=15,S=4;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){c.fillStyle=k;c.fillRect(x,y,w,h)}
function line(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){c.strokeStyle=k;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,k:string,align:CanvasTextAlign='left'){
 c.fillStyle=k;c.font='bold '+size+'px "Noto Sans CJK JP", "Hiragino Sans", sans-serif';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y);
}
function player(c:CanvasRenderingContext2D,x:number,y:number,k:Colors,kind=0){
 rect(c,x+1,y,2,4,k.bead);rect(c,x,y+1,4,2,k.bead);rect(c,x+1,y+1,1,1,k.bg);if(kind%2)rect(c,x+2,y+2,1,1,k.bg);
}
function badge(c:CanvasRenderingContext2D,s:string,sub:string,k:Colors,bad=false){
 rect(c,13,22,102,25,k.bg);line(c,13,22,102,25,bad?k.bad:k.edge);text(c,s,64,25,10,bad?k.bad:k.white,'center');text(c,sub,64,37,7,k.sub,'center');
}
export function drawPond(c:CanvasRenderingContext2D,scene:Scene,view:PondView|undefined,selected:number,open:number,scores:number[],best:number,resume:number,locale:Locale,palette:Palette,pause:boolean,cut:boolean){
 const k=colors[palette];c.imageSmoothingEnabled=false;rect(c,0,0,128,64,k.bg);
 if(scene==='title'){
  for(let j=0;j<3;j++)rect(c,5+j*4,10+j*5,27-j*4,1,k.edge);
  line(c,3,3,122,58,k.edge);line(c,8,7,112,29,k.sub);
  text(c,words.title[locale][0],64,10,11,k.white,'center');text(c,words.title[locale][1],64,23,10,k.white,'center');
  rect(c,13,40,102,1,k.edge);rect(c,52,41,2,15,k.wall);
  player(c,24,45,k);player(c,89,45,k,1);for(let x=58;x<83;x+=5)rect(c,x,43,1,1,k.dot);
  text(c,words.titlePrompt[locale],64,53,8,k.white,'center');return;
 }
 if(scene==='levels'||scene==='complete'){
  text(c,scene==='complete'?words.all[locale]:words.choose[locale],64,2,10,k.white,'center');
  for(let i=0;i<8;i++){
   const x=5+(i%4)*30,y=16+Math.floor(i/4)*17,available=i<open;
   rect(c,x,y,27,14,i===selected?k.pool:k.water);line(c,x,y,27,14,i===selected?k.cursor:k.edge);
   if(available){text(c,String(i+1),x+5,y+3,8,k.white);if(scores[i]){rect(c,x+16,y+4,6,6,k.bead);rect(c,x+18,y+2,2,10,k.bead);}}
   else{line(c,x+12,y+3,7,8,k.sub);rect(c,x+11,y+6,9,6,k.sub);}
   if(i===resume)rect(c,x+2,y+11,23,2,k.grow);
  }
  text(c,words.best[locale]+':'+best,5,51,7,k.sub);text(c,scene==='complete'?words.completePrompt[locale]:words.selectPrompt[locale],124,56,6,k.white,'right');return;
 }
 if(!view)return;
 const v=view,percent=Math.floor(v.filled*100/(W*H)),target=Math.ceil(v.goal*100/(W*H));
 text(c,words.observation[locale],3,3,8,k.white);text(c,v.trial?'TR':String(selected+1),50,3,7,k.sub);
 text(c,String(percent)+'% / '+String(target)+'%',125,3,8,k.white,'right');
 line(c,XF-1,YF-1,W*S+2,H*S+2,k.edge);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p=v.grid[y*W+x],xx=XF+x*S,yy=YF+y*S;
  rect(c,xx,yy,S,S,p===1?k.wall:p===2?k.pool:p===3?k.grow:k.water);
  if(p===2){rect(c,xx+1+(y&1),yy+1,1,1,k.dot);if((x+y)%2===0)rect(c,xx+3,yy+3,1,1,k.dot)}
  else if(p===1)rect(c,xx+1,yy+1,1,2,k.bg);
  else if(p===3)rect(c,xx+(x%2),yy+(y%2),1,1,k.bg);
  else if((x+y)%7===0)rect(c,xx,yy,1,1,k.edge);
 }
 for(let i=0;i<v.beads.length;i++){const [x,y]=v.beads[i];player(c,XF+x*S,YF+y*S,k,i)}
 const x=XF+v.cx*S,y=YF+v.cy*S;
 if(!v.active&&!v.phase&&!cut){line(c,x-1,y-1,6,6,k.cursor);
  if(v.orient){rect(c,x-2,y+1,8,1,k.cursor)}else{rect(c,x+1,y-2,1,8,k.cursor)}
 }
 const sx=95;line(c,93,14,33,46,k.edge);
 text(c,words.mark[locale],sx,16,6,k.sub);text(c,String(v.markers),124,15,9,k.white,'right');
 text(c,words.cuts[locale],sx,26,6,k.sub);text(c,String(v.closed)+' / 2',124,25,7,k.white,'right');
 text(c,'× '+String(v.miss)+'/3',sx,36,7,v.miss?k.bad:k.sub);
 text(c,'B:',sx,47,7,k.white);
 if(v.orient){rect(c,108,49,14,2,k.grow);rect(c,108,48,1,4,k.grow);rect(c,121,48,1,4,k.grow)}
 else{rect(c,115,45,2,10,k.grow);rect(c,113,45,6,1,k.grow);rect(c,113,54,6,1,k.grow);}
 if(v.phase===1)badge(c,words.clear[locale],String(v.score)+' P',k);
 else if(v.phase===2)badge(c,v.reason===4?words.over[locale]:words.failed[locale],v.reason===1?'× 3':v.reason===2?'0 '+words.mark[locale]:'',k,true);
 else if(cut||v.phase===3)badge(c,words.over[locale],'',k,true);
 else if(pause)badge(c,words.pause[locale],'A · MENU',k);
}
