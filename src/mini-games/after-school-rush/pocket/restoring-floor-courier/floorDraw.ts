import {W,H,type FloorView} from './floorCore';
export type Palette='original'|'pocket';export type Scene='title'|'levels'|'field'|'complete';type Locale=0|1|2;
type Ink={base:string;air:string;wall:string;edge:string;floor:string;ladder:string;opening:string;marker:string;cargo:string;pilot:string;bot:string;text:string;sub:string;bad:string};
const colors:Record<Palette,Ink>={
 original:{base:'#141918',air:'#28322f',wall:'#64726b',edge:'#aabbac',floor:'#c8d0c0',ladder:'#a5b6a1',opening:'#f0f3e6',marker:'#f4f5d9',cargo:'#ffffff',pilot:'#f4f9ed',bot:'#c5d2c3',text:'#f2f6e8',sub:'#b5c9ba',bad:'#f5e3cd'},
 pocket:{base:'#142935',air:'#22454c',wall:'#426876',edge:'#82b7ad',floor:'#a2b38b',ladder:'#93c8b8',opening:'#ffc278',marker:'#e5f7a0',cargo:'#ffe7a0',pilot:'#b9f5f2',bot:'#bdc9f2',text:'#eaf5e3',sub:'#b5d9d0',bad:'#ef977b'}
};
const copy={
 title:[['戻り床の','回収便'],['RESTORING','FLOOR COURIER'],['もどりゆかの','かいしゅうびん']],
 choose:['倉庫をえらぶ','SELECT DEPOT','そうこを えらぶ'],best:['記録','BEST','きろく'],
 start:['A: はじめる','A: START','A: はじめる'],select:['A: 開始 B: 戻る','A: START B: BACK','A: はじめる B: もどる'],
 all:['8倉庫完了！','ALL 8 CLEAR','8つ クリア！'],clear:['回収完了','DEPOT CLEAR','かいしゅう クリア'],
 fail:['回収失敗','TRY AGAIN','もういちど'],over:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSED','おやすみ'],
 items:['荷物','ITEM','にもつ'],cargo:['ロボ荷','BOT','ロボ'],holes:['穴','GAP','あな'],restored:['戻り','BACK','もどり'],
 contact:['接触','CONTACT','ふれた'],blocked:['床が戻った','RESTORED','ゆかが もどった'],
 list:['A: 一覧へ','A: LIST','A: えらぶ']
}as const;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){c.fillStyle=k;c.fillRect(x,y,w,h);}
function frame(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){rect(c,x,y,w,1,k);rect(c,x,y+h-1,w,1,k);rect(c,x,y,1,h,k);rect(c,x+w-1,y,1,h,k);}
function txt(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,k:string,align:CanvasTextAlign='left'){c.fillStyle=k;c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Sans",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y);}
const CELL=6,X=1,Y=2;
function marker(c:CanvasRenderingContext2D,x:number,y:number,i:number,k:Ink){
 const col=i===2?k.cargo:k.marker;
 if(i===2){rect(c,x+2,y,2,6,col);rect(c,x,y+2,6,2,col);rect(c,x+2,y+2,2,2,k.base);}
 else if(i===0){rect(c,x+1,y+1,4,4,col);rect(c,x+2,y+2,2,2,k.air);}
 else if(i===1){rect(c,x+2,y,2,6,col);rect(c,x+1,y+1,4,4,col);rect(c,x,y+2,6,2,col);}
 else if(i===3){rect(c,x+1,y,4,1,col);rect(c,x,y+1,6,1,col);rect(c,x+1,y+2,4,1,col);rect(c,x+2,y+3,2,3,col);}
 else{frame(c,x+1,y+1,4,4,col);rect(c,x+2,y+2,2,2,col);}
}
function robot(c:CanvasRenderingContext2D,x:number,y:number,k:Ink,held:boolean,parked=false){
 rect(c,x+1,y+1,4,4,parked?k.edge:k.bot);rect(c,x,y+2,6,2,parked?k.edge:k.bot);
 rect(c,x+2,y+2,1,1,k.air);rect(c,x+4,y+2,1,1,k.air);
 if(held){rect(c,x+2,y,2,1,k.cargo);rect(c,x+1,y+5,4,1,k.cargo);}
}
function player(c:CanvasRenderingContext2D,x:number,y:number,k:Ink){rect(c,x+2,y,2,2,k.pilot);rect(c,x+1,y+2,4,2,k.pilot);rect(c,x,y+4,2,2,k.pilot);rect(c,x+4,y+4,2,2,k.pilot);rect(c,x+2,y+3,2,1,k.air);}
function badge(c:CanvasRenderingContext2D,a:string,b:string,k:Ink,err=false){rect(c,12,22,104,27,k.base);frame(c,12,22,104,27,err?k.bad:k.edge);txt(c,a,64,25,10,err?k.bad:k.text,'center');txt(c,b,64,39,7,k.sub,'center');}
export function drawFloor(c:CanvasRenderingContext2D,scene:Scene,v:FloorView|undefined,selected:number,open:number,scores:number[],best:number,resume:number,l:Locale,palette:Palette,pause:boolean,cut:boolean){
 const k=colors[palette];c.imageSmoothingEnabled=false;rect(c,0,0,128,64,k.base);
 if(scene==='title'){
  frame(c,2,2,124,60,k.edge);txt(c,copy.title[l][0],64,6,10,k.text,'center');txt(c,copy.title[l][1],64,19,10,k.text,'center');
  for(let x=12;x<116;x+=6){if(x===60||x===66){rect(c,x,37,1,5,k.opening);rect(c,x+5,37,1,5,k.opening);}else{rect(c,x,37,6,5,k.floor);rect(c,x+2,39,3,1,k.base);}}
  player(c,50,31,k);robot(c,76,31,k,true);marker(c,63,43,2,k);txt(c,copy.start[l],64,52,8,k.text,'center');return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(c,scene==='complete'?copy.all[l]:copy.choose[l],64,2,10,k.text,'center');
  for(let i=0;i<8;i++){const x=4+i%4*30,y=16+Math.floor(i/4)*17;rect(c,x,y,28,14,i===selected?k.wall:k.air);frame(c,x,y,28,14,i===selected?k.opening:k.edge);
   if(i<open){txt(c,String(i+1),x+5,y+3,8,k.text);if(scores[i])marker(c,x+17,y+4,i%5,k);}else{frame(c,x+12,y+3,7,8,k.sub);rect(c,x+10,y+6,11,5,k.sub);}
   if(i===resume)rect(c,x+2,y+11,24,2,k.opening);
  }
  txt(c,copy.best[l]+':'+best,5,50,7,k.sub);txt(c,scene==='complete'?copy.list[l]:copy.select[l],124,56,6,k.text,'right');return;
 }
 if(!v)return;
 rect(c,0,0,98,64,k.air);frame(c,0,1,98,62,k.edge);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,a=X+x*CELL,b=Y+y*CELL,t=v.grid[i],n=v.holes[i];
  if(t===1){rect(c,a,b,CELL,CELL,k.wall);rect(c,a,b,6,1,k.edge);rect(c,a+1,b+3,3,1,k.air);}
  else if(t===2&&n===0){rect(c,a,b,6,6,k.floor);rect(c,a+1,b+1,4,4,k.air);rect(c,a+2,b+2,2,2,k.floor);}
  else if(t===2&&n>0){rect(c,a,b,6,6,k.base);rect(c,a,b,1,5,k.opening);rect(c,a+5,b,1,5,k.opening);rect(c,a,b+5,Math.max(1,Math.ceil(n*6/v.life)),1,k.opening);}
  else if(t===3||t===4){rect(c,a+1,b,1,6,k.ladder);rect(c,a+4,b,1,6,k.ladder);rect(c,a+1,b+1,4,1,k.ladder);rect(c,a+1,b+4,4,1,k.ladder);
   if(t===4){frame(c,a,b,6,6,k.cargo);rect(c,a+2,b+2,2,2,v.collected===v.goal&&v.carry?k.cargo:k.wall);}}
  else if((x+y)%3===0)rect(c,a+4,b+4,1,1,k.wall);
 }
 for(let i=0;i<v.markers.length;i++){const [x,y,s]=v.markers[i];if(s===0)marker(c,X+x*CELL,Y+y*CELL,i,k);}
 robot(c,X+v.bx*CELL,Y+v.by*CELL,k,v.bot===1,v.bot===2);player(c,X+v.x*CELL,Y+v.y*CELL,k);
 const fields:[string,string][]=[[copy.items[l],v.collected+'/'+v.goal],[copy.cargo[l],v.carry?'1/1':'0/1'],[copy.holes[l],String(v.holes.filter(Boolean).length)],[copy.restored[l],String(v.restored)]];
 for(let i=0;i<fields.length;i++){const y=3+i*11;txt(c,fields[i][0],99,y,6,k.sub);txt(c,fields[i][1],126,y-1,7,k.text,'right');rect(c,99,y+8,28,1,k.wall);}
 txt(c,'A◀ B▶',113,48,7,k.opening,'center');txt(c,v.trial?'TR':String(selected+1),113,57,6,k.sub,'center');
 if(v.phase===1)badge(c,copy.clear[l],String(v.score)+' P',k);
 else if(v.phase===2)badge(c,v.reason===4?copy.over[l]:copy.fail[l],v.reason===1?copy.contact[l]:v.reason===4?'':copy.blocked[l],k,true);
 else if(cut||v.phase===3)badge(c,copy.over[l],'',k,true);else if(pause)badge(c,copy.pause[l],'A · MENU',k);
}
