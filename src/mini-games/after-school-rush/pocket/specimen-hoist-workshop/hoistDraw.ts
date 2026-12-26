import type {HoistView} from './hoistCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
type Locale=0|1|2;
type Ink={base:string;field:string;grid:string;edge:string;light:string;heavy:string;mid:string;junk:string;ray:string;paper:string;sub:string;bad:string};
const palettes:Record<Palette,Ink>={
 original:{base:'#121719',field:'#202b2b',grid:'#475253',edge:'#a0aca9',light:'#f5f9ee',heavy:'#c5d2bd',mid:'#e7f0e2',junk:'#aeb9ae',ray:'#eff7dc',paper:'#f4f7f2',sub:'#b4c7bd',bad:'#d6dcd7'},
 pocket:{base:'#142a38',field:'#23434a',grid:'#466269',edge:'#84c0ac',light:'#c8f6a3',heavy:'#f6c777',mid:'#9bebed',junk:'#ceaca0',ray:'#fff0b1',paper:'#f1f8e3',sub:'#b2dfd5',bad:'#ed8e7a'}
};
const lines={
 title:[['吊り標本の','回収工房'],['SPECIMEN','HOIST LAB'],['つりひょうほんの','かいしゅうこうぼう']],
 choose:['標本棚をえらぶ','SELECT TRAY','たなを えらぶ'],record:['記録','BEST','きろく'],
 titlePrompt:['A: はじめる','A: START','A: はじめる'],selectPrompt:['A: 開始 B: 戻る','A: START B: BACK','A: はじめる B: もどる'],
 all:['8棚の回収完了！','ALL 8 CLEAR','8つ クリア！'],clear:['回収完了','TRAY CLEAR','かいしゅう クリア'],
 fail:['回収終了','TRY AGAIN','もういちど'],time:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSED','おやすみ'],
 credit:['点','PT','てん'],count:['数','N','かず'],heavy:['重','HV','おも'],light:['軽中','LT','かる'],tries:['回','TRY','かい'],effort:['力','ENG','ちから'],
 aim:['ねらう','AIM','ねらう'],cast:['のばす','CAST','のばす'],reel:['回収','REEL','もどす'],loaded:['標本','LOAD','ひょうほん'],
 completePrompt:['A: 一覧へ','A: LIST','A: えらぶ']
}as const;
function box(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){c.fillStyle=k;c.fillRect(x,y,w,h);}
function frame(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){box(c,x,y,w,1,k);box(c,x,y+h-1,w,1,k);box(c,x,y,1,h,k);box(c,x+w-1,y,1,h,k);}
function txt(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,ink:string,align:CanvasTextAlign='left'){c.fillStyle=ink;c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Sans",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y);}
function pixels(c:CanvasRenderingContext2D,ax:number,ay:number,bx:number,by:number,color:string,dash=false){
 let x=Math.round(ax),y=Math.round(ay),ex=Math.round(bx),ey=Math.round(by),dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1,err=dx+dy,i=0;
 for(;;){if(!dash||i%3!==1)box(c,x,y,1,1,color);if(x===ex&&y===ey)break;const e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}i++;}
}
function specimen(c:CanvasRenderingContext2D,x:number,y:number,kind:number,k:Ink){
 x=Math.round(x);y=Math.round(y);
 if(kind===0){box(c,x-1,y-2,3,5,k.light);box(c,x-2,y-1,5,3,k.light);box(c,x,y,1,1,k.field);}
 else if(kind===1){box(c,x-3,y-3,7,7,k.heavy);box(c,x-2,y-2,5,5,k.field);box(c,x-1,y-1,3,3,k.heavy);}
 else if(kind===2){box(c,x,y-3,1,7,k.mid);box(c,x-2,y-1,5,3,k.mid);box(c,x-1,y-2,3,5,k.mid);box(c,x,y,1,1,k.field);}
 else{pixels(c,x-3,y-3,x+3,y+3,k.junk);pixels(c,x+3,y-3,x-3,y+3,k.junk);box(c,x-1,y,3,1,k.junk);}
}
function badge(c:CanvasRenderingContext2D,w:string,sub:string,k:Ink,bad=false){
 box(c,11,22,106,28,k.base);frame(c,11,22,106,28,bad?k.bad:k.edge);
 txt(c,w,64,25,10,bad?k.bad:k.paper,'center');txt(c,sub,64,39,7,k.sub,'center');
}
export function drawHoist(c:CanvasRenderingContext2D,scene:Scene,v:HoistView|undefined,selected:number,open:number,scores:number[],best:number,resume:number,l:Locale,palette:Palette,pause:boolean,cut:boolean){
 const k=palettes[palette];c.imageSmoothingEnabled=false;box(c,0,0,128,64,k.base);
 if(scene==='title'){
  frame(c,2,2,124,60,k.edge);txt(c,lines.title[l][0],64,6,10,k.paper,'center');txt(c,lines.title[l][1],64,19,10,k.paper,'center');
  box(c,9,32,110,1,k.edge);box(c,59,33,10,3,k.edge);pixels(c,64,35,76,45,k.ray);
  specimen(c,40,45,0,k);specimen(c,76,45,1,k);specimen(c,101,45,2,k);txt(c,lines.titlePrompt[l],64,52,8,k.paper,'center');return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(c,scene==='complete'?lines.all[l]:lines.choose[l],64,2,10,k.paper,'center');
  for(let i=0;i<8;i++){
   const x=5+i%4*30,y=16+Math.floor(i/4)*17;box(c,x,y,27,14,i===selected?k.grid:k.field);frame(c,x,y,27,14,i===selected?k.ray:k.edge);
   if(i<open){txt(c,String(i+1),x+4,y+3,8,k.paper);if(scores[i])specimen(c,x+19,y+7,i%3,k);}else{frame(c,x+12,y+3,7,7,k.sub);box(c,x+10,y+6,11,5,k.sub);}
   if(i===resume)box(c,x+2,y+11,23,2,k.ray);
  }
  txt(c,lines.record[l]+':'+best,5,50,7,k.sub);txt(c,scene==='complete'?lines.completePrompt[l]:lines.selectPrompt[l],123,56,6,k.paper,'right');return;
 }
 if(!v)return;
 box(c,1,1,93,62,k.field);frame(c,0,0,95,64,k.edge);box(c,1,1,93,9,k.base);box(c,1,10,93,1,k.edge);
 for(let y=16;y<62;y+=7)for(let x=5+(y%2)*2;x<92;x+=8)box(c,x,y,1,1,k.grid);
 box(c,41,1,13,4,k.edge);box(c,43,5,9,2,k.grid);box(c,45,7,5,3,k.paper);
 txt(c,v.trial?'TR':String(selected+1),4,2,6,k.sub);
 txt(c,lines[(v.motion===0?'aim':v.motion===1?'cast':'reel')][l],91,2,6,k.paper,'right');
 for(const [x,y,kind,state] of v.samples)if(state===0)specimen(c,x,y,kind,k);
 if(v.motion){
  pixels(c,47,8,v.px/16,v.py/16,k.ray);box(c,Math.round(v.px/16)-1,Math.round(v.py/16)-1,3,3,k.paper);
  if(v.load>=0)specimen(c,v.px/16,v.py/16,v.samples[v.load][2],k);
 }else if(!v.phase&&!cut){
  const dx=v.angle,dy=16-Math.floor(dx*dx/30);pixels(c,47,8,47+dx*18/16,8+dy*18/16,k.ray,true);
  const x=Math.round(47+dx*18/16),y=Math.round(8+dy*18/16);box(c,x-1,y-1,3,3,k.ray);box(c,x,y,1,1,k.base);
 }
 const fields:[string,string][]=[
  [lines.credit[l],v.credit+'/'+v.goal],[lines.count[l],v.returned+'/'+v.need],[lines.heavy[l],v.heavy+'/'+v.heavyneed],
  [lines.light[l],String(v.returned-v.heavy)+'/1'],[lines.tries[l],String(v.tries)],[lines.effort[l],String(v.energy)]
 ];
 for(let i=0;i<fields.length;i++){
  const y=2+i*10;txt(c,fields[i][0],97,y,6,k.sub);txt(c,fields[i][1],125,y-1,7,i>=4&&Number(fields[i][1])===0?k.bad:k.paper,'right');if(i<5)box(c,96,y+8,31,1,k.grid);
 }
 if(v.phase===1)badge(c,lines.clear[l],String(v.score)+' P',k);
 else if(v.phase===2)badge(c,v.reason===4?lines.time[l]:lines.fail[l],v.reason===1?'0 '+lines.tries[l]:v.reason===2?'0 '+lines.effort[l]:'',k,true);
 else if(cut||v.phase===3)badge(c,lines.time[l],'',k,true);
 else if(pause)badge(c,lines.pause[l],'A · MENU',k);
}
