import type {SeedView} from './seedCore';
export type Palette='original'|'pocket';
export type Locale=0|1|2;
type Ink={dark:string;grid:string;rail:string;bright:string;seed:string;head:string;pot:string;pulse:string};
const mono:Ink={dark:'#17271e',grid:'#2d4330',rail:'#6f946e',bright:'#ecf0d0',seed:'#c4dbab',head:'#f5f9db',pot:'#99b98a',pulse:'#f3f7de'};
const pocket:Ink={dark:'#192c41',grid:'#2b4a55',rail:'#82b4a0',bright:'#e7eed1',seed:'#bfe48d',head:'#fff09b',pot:'#dfa887',pulse:'#9fe3e7'};
export const words=[
 {name:'ミリピード',sub:'種子列の観測所',wave:'観測波',locked:'未解放',best:'記録',start:'A で開始',launch:'A 観測開始',remain:'種',split:'分列',pulse:'光',pause:'一時停止',clear:'全種回収！',loss:'耐久切れ',timeout:'時間切れ',next:'A 次へ',retry:'A 再挑戦',all:'全8波完了！'},
 {name:'MILLIPE',sub:'SEED-TRAIN LAB',wave:'WAVE',locked:'LOCKED',best:'BEST',start:'A START',launch:'A BEGIN',remain:'SEED',split:'SPLIT',pulse:'LIGHT',pause:'PAUSED',clear:'ALL SEEDS!',loss:'TRAY EMPTY',timeout:'TIME OUT',next:'A NEXT',retry:'A RETRY',all:'ALL 8 WAVES!'},
 {name:'ミリピード',sub:'しゅしれつの かんそくじょ',wave:'なみ',locked:'みかいほう',best:'きろく',start:'A はじめる',launch:'A かんそく',remain:'たね',split:'ぶんれつ',pulse:'ひかり',pause:'おやすみ',clear:'たね ぜんぶ！',loss:'たいきゅう 0',timeout:'じかんぎれ',next:'A つぎへ',retry:'A もういちど',all:'8なみ クリア！'},
] as const;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,i:string){c.fillStyle=i;c.fillRect(Math.round(x),Math.round(y),w,h)}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,i:string){c.strokeStyle=i;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
function text(c:CanvasRenderingContext2D,t:string,x:number,y:number,ink:string,size=8,a:CanvasTextAlign='left'){
 c.font=`bold ${size}px "Noto Sans CJK JP",sans-serif`;c.fillStyle=ink;c.textBaseline='top';c.textAlign=a;c.fillText(t,x,y);
}
const px=(col:number)=>6+col*8.5,py=(row:number)=>15+row*8.4;
function connector(c:CanvasRenderingContext2D,i:Ink,a:number,b:number,x:number,y:number){
 c.strokeStyle=i.rail;c.lineWidth=1;c.beginPath();c.moveTo(Math.round(a),Math.round(b));c.lineTo(Math.round(x),Math.round(y));c.stroke();
}
function leaf(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,head:boolean,dir:number){
 x=Math.round(x);y=Math.round(y);
 const ink=head?i.head:i.seed;
 rect(c,x-2,y-2,5,5,ink);rect(c,x-1,y-3,3,1,ink);rect(c,x,y-1,1,2,i.dark);
 if(head){rect(c,x-1,y+(dir>0?3:-4),3,1,i.bright);rect(c,x,y+(dir>0?4:-5),1,1,i.bright);rect(c,x-2,y+1,1,1,i.dark);}
 else {rect(c,x-1,y+1,3,1,i.rail);}
}
function bed(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,hard:boolean){
 x=Math.round(x);y=Math.round(y);
 if(hard){border(c,x-3,y-3,7,7,i.pot);rect(c,x-2,y-1,5,1,i.pot);rect(c,x,y-2,1,5,i.pot);}
 else {rect(c,x-3,y-2,7,2,i.pot);rect(c,x-2,y,5,3,i.pot);rect(c,x-1,y+1,3,1,i.dark);rect(c,x,y-3,1,1,i.bright);}
}
function collector(c:CanvasRenderingContext2D,i:Ink,row:number){
 const x=6,y=Math.round(py(row));rect(c,x-3,y-3,5,7,i.pulse);rect(c,x+2,y-1,3,3,i.bright);rect(c,x-2,y-1,2,3,i.dark);
}
function play(c:CanvasRenderingContext2D,i:Ink,v:SeedView,l:Locale){
 const n=(k:number)=>v.values[k],w=words[l];rect(c,0,0,128,64,i.dark);
 rect(c,0,9,128,1,i.rail);rect(c,0,61,128,1,i.rail);rect(c,11,11,1,48,i.rail);
 for(let row=0;row<6;row++){for(let x=15;x<125;x+=7)rect(c,x,py(row)+4,1,1,i.grid)}
 text(c,w.remain+' '+n(5)+'/'+n(4),2,0,i.bright,7);text(c,w.split+' '+n(12),56,0,i.seed,7);for(let k=0;k<3;k++){border(c,101+k*8,2,6,5,i.rail);if(k<n(8))rect(c,102+k*8,3,4,3,i.pulse);}
 for(let r=0;r<6;r++)for(let col=1;col<14;col++)if(v.beds[r][col])bed(c,i,px(col),py(r),v.beds[r][col]===2);
 v.seeds.forEach((s)=>{const p=v.seeds[s.parent];if(s.active&&p?.active)connector(c,i,px(p.col),py(p.row),px(s.col),py(s.row))});
 for(const s of v.seeds)if(s.active)leaf(c,i,px(s.col),py(s.row),s.parent<0,s.dir);
 for(const p of v.pulses)if(p.active){rect(c,px(p.col)-2,py(p.row),5,1,i.pulse);rect(c,px(p.col)-1,py(p.row)-1,3,3,i.bright);}
 collector(c,i,n(7));
 if(n(21)===3&&n(28)>=0){const x=px(n(28)),y=py(n(29));rect(c,x-5,y-3,1,1,i.bright);rect(c,x+5,y+3,1,1,i.bright);}
 if(!n(3)){rect(c,29,25,70,11,i.dark);border(c,29,25,70,11,i.rail);text(c,w.launch,64,27,i.pulse,7,'center');}
}
export function drawSeed(c:CanvasRenderingContext2D,o:{scene:'menu'|'field';palette:Palette;locale:Locale;selected:number;open:number;best:number;pause:boolean;view?:SeedView}){
 const i=o.palette==='pocket'?pocket:mono,w=words[o.locale];c.imageSmoothingEnabled=false;
 if(o.scene==='field'&&o.view){const v=o.view,n=(k:number)=>v.values[k];play(c,i,v,o.locale);
  if(o.pause||n(0)){rect(c,14,19,100,32,i.dark);border(c,14,19,100,32,i.bright);
   const copy=o.pause?w.pause:n(0)===1?(n(1)===7&&!n(2)?w.all:w.clear):n(19)===2?w.timeout:w.loss;
   text(c,copy,64,23,i.head,9,'center');text(c,o.pause?'MENU':n(0)===1?w.next:w.retry,64,36,i.pulse,7,'center');if(!o.pause)text(c,String(n(9)),109,43,i.seed,7,'right');
  }return;
 }
 rect(c,0,0,128,64,i.dark);border(c,1,1,126,62,i.rail);text(c,w.name,64,5,i.head,11,'center');text(c,w.sub,64,18,i.seed,8,'center');
 collector(c,i,3);leaf(c,i,108,44,true,-1);connector(c,i,108,44,108,53);leaf(c,i,108,53,false,-1);
 text(c,w.wave+' '+(o.selected+1)+'/8',64,32,i.bright,8,'center');text(c,o.selected>=o.open?w.locked:w.start,64,43,i.pulse,8,'center');text(c,'<    '+w.best+' '+o.best+'    >',64,54,i.rail,7,'center');
}
