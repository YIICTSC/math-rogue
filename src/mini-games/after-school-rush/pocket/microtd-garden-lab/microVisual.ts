import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {MicroPhase,type MicroCore,type MicroPalette,type MicroState} from './microCore';

const mono={night:'#141e19',base:'#253229',panel:'#1d2721',edge:'#3d5346',field:'#879b75',field2:'#80946e',lantern:'#fafdcb',
 rite:'#f8ffde',path:'#b4c5a1',path2:'#a8bb96',dark:'#1b261d',warm:'#dbe5ad',wat:'#d3efc2',spark:'#fffbe5',mist:'#adc6a5'};
const pocket={night:'#142333',base:'#26384b',panel:'#1e3449',edge:'#466074',field:'#6d9d79',field2:'#61916f',lantern:'#fff5c1',
 rite:'#eaffd8',path:'#e0be8b',path2:'#d9ac75',dark:'#192b3e',warm:'#f9cc79',wat:'#b9f3ec',spark:'#fff7cf',mist:'#9babc8'};
const own:Readonly<Record<string,readonly number[]>>={
 ラ:[0,62,0,127,2,4,24],ら:[16,12,32,60,34,4,24],テ:[0,62,0,127,8,16,32],
 そ:[62,4,8,126,16,32,28],き:[16,126,8,127,4,40,28],け:[34,34,47,34,34,20,8],ず:[5,126,16,60,22,4,24],
 に:[36,36,32,32,32,33,30],れ:[16,16,54,56,80,81,82],
 ャ:[0,0,16,61,18,12,8],プ:[5,112,8,8,8,16,32],ズ:[5,122,4,8,20,34,65],
 ち:[16,126,16,60,2,2,60],ひ:[0,68,68,74,74,81,34],か:[16,16,121,22,20,20,40],
 ろ:[0,60,8,20,34,2,28],ふ:[24,4,8,20,82,82,12],ゆ:[0,74,92,106,74,52,16],
 っ:[0,0,0,30,33,2,12],ぜ:[9,125,8,62,8,34,28],ぶ:[25,5,8,20,82,82,12],
 わ:[16,16,116,26,48,81,22],は:[36,36,47,36,36,58,39],ケ:[16,16,63,72,8,16,32],
 オ:[4,4,127,12,20,36,68],ミ:[0,60,2,56,4,32,30],ン:[32,16,0,2,4,72,48],
 シ:[32,16,34,20,8,16,96],ド:[5,32,40,36,34,32,32],く:[4,8,16,32,16,8,4],
};
const tiny:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],':':[0,2,0,2,0],'-':[0,0,7,0,0],'+':[0,2,7,2,0],'!':[2,2,2,0,2],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[3,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],Q:[7,5,5,7,2],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],'>':[4,2,1,2,4],'<':[1,2,4,2,1],
};
const J={title:'ほしの にわ',zone:['はなのにわ','ほしのテラス','みずのにわ','そらのにわ','つきのテラス','ほしのたな'],
 symbols:['サン','ミスト','プリズム','ちから','ひろさ','はじめる'],
 build:'A おく',market:'B もどる',wave:'インク',wait:'いちじていし',
 lose:'おしまい',win:'クリア',all:'ぜんぶクリア',timeout:'じかんぎれ',
 score:'スコア',retry:'A もういちど',next:'A つぎ',titleback:'B もどる',start:'A はじめる',
 enough:'おける',unavailable:'おけない',short:'おためし',pace:['ふつう','ゆっくり'],
} as const;
const E={title:'GARDEN LAB',zone:['BLOOM COURT','STAR TERRACE','RAIN GARDEN','SKY COURT','MOON TERRACE','ARCHIVE'],
 symbols:['SUN','MIST','PRISM','POWER','RANGE','RELEASE'],build:'A BUILD',market:'B CLOSE',wave:'INK',
 wait:'PAUSED',lose:'GAME OVER',win:'GARDEN CLEAR',all:'ALL GARDENS CLEAR',timeout:'TIME UP',
 score:'SCORE',retry:'A RETRY',next:'A NEXT',titleback:'B COVER',start:'A START',
 enough:'READY',unavailable:'NOT AVAILABLE',short:'TRIAL',pace:['NORMAL','GENTLE'],
} as const;
const values=(obj:typeof J)=>Object.values(obj).flat() as readonly string[];
const supports=(q:string)=>q===' '||q in tiny||q in own||hasLcdKana(q);
export function microKanaComplete(){return values(J).every(label=>[...label].every(supports));}
function width(v:string){let w=0;for(const c of v)w+=c===' '?3:c in tiny?4:8;return Math.max(0,w-1);}
type Colors=typeof mono;
type Brush={rect:(x:number,y:number,w:number,h:number,col:string)=>void;label:(v:string,x:number,y:number,col:string)=>void;center:(v:string,y:number,col:string)=>void;};
function make(ctx:CanvasRenderingContext2D):Brush{
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 function label(v:string,x:number,y:number,c:string){
  for(const ch of v){
   if(ch===' '){x+=3;continue;}
   const numbers=tiny[ch],custom=own[ch];
   if(numbers){numbers.forEach((m,dy)=>{for(let i=0;i<3;++i)if(m&(4>>i))rect(x+i,y+1+dy,1,1,c);});x+=4;continue;}
   if(custom){custom.forEach((m,dy)=>{for(let i=0;i<7;++i)if(m&(64>>i))rect(x+i,y+dy,1,1,c);});}
   else drawLcdKana(ctx,ch,x,y,c);
   x+=8;
  }
 }
 return {rect,label,center:(v,y,c)=>label(v,Math.floor((128-width(v))/2),y,c)};
}
function sprig(b:Brush,x:number,y:number,kind:number,c:Colors,glow=false){
 const r=b.rect,col=kind===1?c.warm:kind===2?c.wat:c.lantern;
 r(x+1,y+7,7,1,c.dark);r(x+2,y+6,5,1,c.dark);r(x+4,y+3,1,4,c.dark);
 if(kind===1){r(x+2,y+1,5,5,c.dark);r(x+3,y+2,3,3,col);r(x+4,y,1,6,col);r(x+1,y+3,7,1,col);}
 else if(kind===2){r(x+4,y,1,2,c.dark);r(x+3,y+2,3,2,c.dark);r(x+2,y+4,5,2,c.dark);r(x+3,y+4,3,1,col);r(x+4,y+2,1,2,col);r(x+4,y+5,1,1,col);}
 else{r(x+4,y,1,6,c.dark);r(x+3,y+1,3,4,c.dark);r(x+2,y+3,5,1,c.dark);r(x+4,y+1,1,4,col);r(x+3,y+3,3,1,col);}
 if(glow){r(x,y+1,1,1,c.spark);r(x+7,y+1,1,1,c.spark);r(x+4,y-1,1,1,c.spark);}
}
function frame(b:Brush,c:Colors){
 b.rect(0,0,128,64,c.night);b.rect(4,1,120,62,c.edge);b.rect(5,2,118,60,c.base);
 [[4,1],[121,1],[4,60],[121,60]].forEach(([x,y])=>b.rect(x,y,3,3,c.warm));
}
function cover(b:Brush,d:MicroState,c:Colors,jp:boolean){
 const t=jp?J:E,r=b.rect;
 frame(b,c);r(7,4,114,30,c.panel);r(7,33,114,1,c.edge);
 for(const [x,y] of [[14,8],[23,12],[18,20],[34,10],[110,8],[114,18],[100,10],[52,10],[77,8],[88,13]])r(x,y,1,1,c.lantern);
 for(const [x,n] of [[9,4],[19,7],[30,11],[91,11],[103,8],[114,4]]){
  r(x,32-n,3,n,c.field2);r(x+1,29-n,1,3,c.field);
 }
 sprig(b,21,23,2,c,true);sprig(b,97,22,3,c,true);
 b.center(t.title,14,c.rite);b.center('MICROTD',25,c.warm);
 b.center('< '+t.zone[d.stage]+' '+(d.stage+1)+'/6 >',37,c.rite);
 b.center(t.start,47,c.warm);b.center(t.pace[d.pace],55,c.mist);
}
function icon(b:Brush,x:number,y:number,i:number,c:Colors){
 if(i<3)return sprig(b,x,y,i+1,c);
 const r=b.rect;
 if(i===3){r(x+4,y+1,1,7,c.lantern);r(x+1,y+4,7,1,c.lantern);r(x+3,y+3,3,3,c.warm);}
 else if(i===4){r(x+1,y+1,3,1,c.wat);r(x+1,y+2,1,2,c.wat);r(x+5,y+1,3,1,c.wat);r(x+7,y+2,1,2,c.wat);r(x+1,y+6,1,2,c.wat);r(x+2,y+7,2,1,c.wat);r(x+7,y+6,1,2,c.wat);r(x+5,y+7,2,1,c.wat);}
 else{r(x+2,y+2,1,5,c.warm);r(x+3,y+3,2,3,c.warm);r(x+5,y+4,2,1,c.warm);}
}
export function drawMicro(ctx:CanvasRenderingContext2D,d:MicroState,c:MicroCore,palette:MicroPalette,jp:boolean,reduce:boolean,paused:boolean,untimedTrial=false){
 const b=make(ctx),r=b.rect,ink=palette==='pocket'?pocket:mono,t=jp?J:E;
 if(d.phase===MicroPhase.Cover){cover(b,d,ink,jp);return;}
 frame(b,ink);
 const cell=c.mt_cell;
 for(let yy=0;yy<6;yy++)for(let xx=0;xx<14;xx++){
  const i=yy*14+xx,x=8+8*xx,y=9+8*yy,tag=cell(i,0),kind=cell(i,1);
  r(x,y,8,8,tag?(i%2?ink.path:ink.path2):((xx+yy)%2?ink.field:ink.field2));
  if(tag){
   if(i%3===0)r(x+2,y+2,1,1,ink.path2);
   if(tag===2){r(x+1,y+1,6,6,ink.dark);r(x+2,y+2,4,4,ink.mist);r(x+3,y+3,2,2,ink.dark);}
   if(tag===3){r(x+1,y+1,6,6,ink.dark);r(x+2,y+2,4,4,ink.lantern);r(x+3,y+3,2,2,ink.warm);}
  }else if(kind){
   sprig(b,x,y-1,kind,ink,!reduce&&cell(i,4)>0);
   if(cell(i,2))r(x+1,y+1,1,2,ink.lantern);
   if(cell(i,3))r(x+6,y+4,1,2,ink.wat);
  }else if((i*11+d.stage*7)%5<2){
   r(x+2,y+6,2,1,ink.dark);r(x+3,y+5,1,1,ink.field);
   if((i*11+d.stage*7)%5===0)r(x+5,y+2,1,1,ink.lantern);
  }
 }
 const unit=c.mt_ink;
 for(let i=0;i<13;i++)if(unit(i,0)){
  const x=8+unit(i,1),y=9+unit(i,2),kind=unit(i,3),f=!reduce&&unit(i,6)>0;
  r(x-2,y-2,5,5,ink.dark);r(x-3,y-1,7,3,ink.dark);r(x-1,y-3,3,7,ink.dark);
  r(x-1,y-1,3,3,f?ink.spark:ink.mist);
  if(kind===1){r(x,y-2,1,4,ink.lantern);r(x+1,y,1,1,ink.lantern);}
  if(kind===2){r(x-2,y,5,1,ink.warm);r(x,y-2,1,5,ink.warm);}
  if(unit(i,7)>0)r(x-2,y+3,4,1,ink.wat);
 }
 const x=8+d.x*8,y=9+d.y*8;
 if(d.phase<=MicroPhase.Wave){
  for(const dx of [0,5])for(const dy of [0,5]){
   r(x+dx,y+dy,3,3,ink.dark);r(x+dx+(dx?2:0),y+dy+(dy?2:0),1,1,ink.lantern);
  }
 }
 b.label('+'+d.funds,8,1,ink.warm);b.center(d.wave+'/'+d.waves,1,ink.rite);
 r(97,3,2,2,ink.warm);r(99,4,1,2,ink.warm);r(100,3,2,2,ink.warm);
 b.label(String(d.lives),105,1,ink.rite);
 if(d.trial&&!untimedTrial){const left=Math.max(0,26000-d.elapsed);r(112,2,8,5,ink.panel);r(113,3,Math.ceil(left*6/26000),3,ink.wat);}
 const line=d.phase===MicroPhase.Wave?t.wave+' '+d.tagged:d.trial?t.short+'  '+t.build:t.build;
 b.center(line,57,ink.lantern);
 if(d.phase===MicroPhase.Menu){
  r(9,21,110,32,ink.dark);r(10,22,108,30,ink.panel);
  for(let i=0;i<6;i++){
   const x=13+i*17,c=i===d.menu?ink.warm:ink.edge;
   r(x,24,16,12,c);r(x+1,25,14,10,ink.panel);icon(b,x+3,26,i,ink);
   if(i<5&&!cA(i))r(x+11,33,3,1,ink.mist);
  }
  const line=t.symbols[d.menu]+(d.cost?' +'+d.cost:'');
  b.center(line,37,d.available?ink.lantern:ink.mist);
  b.center(d.available?t.enough:t.unavailable,45,d.available?ink.wat:ink.warm);
  r(8,57,112,7,ink.base);b.center(t.market,57,ink.mist);
 }
 if(d.phase>=MicroPhase.Win||paused){
  const win=d.phase===MicroPhase.Win||d.phase===MicroPhase.Finish;
  r(13,15,102,36,ink.night);r(14,16,100,34,ink.panel);
  b.center(paused?t.wait:d.phase===MicroPhase.Finish?t.all:win?t.win:d.phase===MicroPhase.Time?t.timeout:t.lose,20,ink.warm);
  b.center(t.score+' '+d.score,31,ink.rite);
  if(!d.trial&&!paused)b.center((win?t.next:t.retry)+' '+t.titleback,41,ink.mist);
 }
 function cA(i:number){return !!c.mt_read(26+i);}
}
