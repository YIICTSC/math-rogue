import type {SeedPalette,SeedScene,SeedState} from './seedCore';
const words={
 title:['木の実の跳ね橋','SEED BOUNCE','きのみの はねはし'],intro:['3回跳ねてかごへ','THREE BOUNCES','3かい はねよう'],
 levels:['組を選ぶ','CHOOSE GROUP','くみを えらぶ'],record:['記録','BEST','きろく'],start:['A:開始','A:START','A:はじめる'],
 seed:['実','SEED','み'],drop:['落下','DROP','おち'],cargo:['荷物','LOAD','にもつ'],net:['左右:ネット','D-PAD:NET','じゅうじ:ネット'],
 cart:['A:積む・届ける','A:LOAD/SEND','A:つむ・とどける'],brake:['B:ブレーキ','B:BRAKE','B:とめる'],
 win:['運搬完了！','DELIVERED!','はこんだ！'],shortwin:['木の実を届けた！','SEEDS SAVED!','きのみを とどけた！'],
 lose:['3つ落下…','THREE DROPS','3つ おちた…'],all:['全8組クリア！','ALL GROUPS CLEAR','8くみ クリア！'],
 pause:['一時停止','PAUSED','おやすみ'],time:['時間切れ','TIME OVER','じかんぎれ']
} as const;
type Lang=0|1|2;
export function drawSeed(c:CanvasRenderingContext2D,scene:SeedScene,s:SeedState|undefined,level:number,open:number,best:number,lang:Lang,palette:SeedPalette,pause:boolean,cut:boolean){
 const mono=palette==='original',col=mono?{bg:'#17251b',ink:'#f0f3c9',leaf:'#8da46c',stem:'#50674b',ground:'#405b40',net:'#dce9a5',nut:'#edf0ba',basket:'#829b6d',warn:'#c6d17c',dark:'#213423',white:'#fff5d0'}
 :{bg:'#19312e',ink:'#f7f0cd',leaf:'#72bd8a',stem:'#416e5a',ground:'#376456',net:'#a8e6d1',nut:'#edc279',basket:'#b98c59',warn:'#df9562',dark:'#263c35',white:'#fff0c9'};
 c.imageSmoothingEnabled=false;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(k:keyof typeof words,x:number,y:number,align:CanvasTextAlign='left',size=7)=>{c.font=size+'px sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=col.ink;c.fillText(words[k][lang],x,y);};
 const num=(n:number,x:number,y:number,size=8)=>{c.font='bold '+size+'px monospace';c.textAlign='left';c.textBaseline='top';c.fillStyle=col.ink;c.fillText(String(n),x,y);}
 rect(0,0,128,64,col.bg);
 function nut(x:number,y:number,id:number){
  if(id%2){rect(x-2,y-2,5,4,col.nut);rect(x-1,y-3,3,1,col.leaf);rect(x,y+2,1,1,col.white);}
  else{rect(x-1,y-3,3,5,col.leaf);rect(x-3,y-1,2,3,col.nut);rect(x+2,y-1,2,2,col.leaf);rect(x,y+2,1,2,col.white);}
 }
 function basket(x:number,y:number,n:number){rect(x-8,y,16,2,col.basket);rect(x-7,y+2,14,8,col.basket);rect(x-5,y+4,10,2,col.dark);rect(x-4,y+7,8,1,col.dark);for(let i=0;i<Math.min(4,n);i++)nut(x-5+i*3,y-3-(i%2)*2,i+1);}
 function bridge(){rect(0,53,128,4,col.ground);rect(0,54,128,1,col.stem);}
 function net(x:number){rect(x-11,48,22,2,col.net);rect(x-9,50,2,3,col.white);rect(x+7,50,2,3,col.white);for(let i=-7;i<=7;i+=4)rect(x+i,48,1,1,col.dark);}
 function canopy(){rect(4,12,3,26,col.stem);rect(0,12,15,5,col.leaf);rect(2,9,10,4,col.stem);rect(4,16,11,3,col.leaf);}
 if(scene==='title'){text('title',64,4,'center',10);canopy();basket(116,35,1);bridge();net(64);nut(37,22,1);nut(82,16,2);text('intro',64,57,'center',6);return;}
 if(scene==='levels'){text('levels',64,4,'center',9);for(let i=0;i<8;i++){const x=14+(i%4)*25,y=19+Math.floor(i/4)*13;rect(x,y,21,11,i===level?col.ink:col.stem);c.fillStyle=i===level?col.bg:col.ink;c.font='8px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(i<open?String(i+1):'?',x+10,y+2);}text('record',10,50);num(best,37,50);text('start',118,50,'right');return;}
 if(scene==='complete'){text('all',64,10,'center',10);bridge();basket(64,30,4);text('record',22,57,'left',6);num(best,58,55,8);return;}
 if(!s)return;
 if(s.mode===0){
  canopy();bridge();basket(116,35,s.delivered);
  for(let i=0;i<3;i++){const x=32+i*32;rect(x-8,51,16,1,col.stem);rect(x-1,52,2,1,col.ink);}
  for(const [active,id,hop,t,d] of s.seeds){
   if(!active||d<=0)continue;const u=t/d,from=[4,32,64,96][hop],to=[32,64,96,116][hop],a=[16,48,48,48][hop],b=[48,48,48,35][hop],h=[14,27,27,19][hop];
   nut(from+(to-from)*u,a+(b-a)*u-4*h*u*(1-u),id);
  }
  net(s.net);text('seed',2,1);num(s.delivered,18,0,9);num(s.quota,32,0,8);rect(28,3,2,1,col.ink);
  text('drop',83,1);num(s.misses,111,0,9);text('net',64,57,'center',6);
 }else{
  bridge();rect(3,29,17,23,col.stem);rect(6,34,11,18,col.dark);rect(6,30,13,2,col.net);basket(114,32,s.basket);
  [s.rough0,s.rough1,s.rough2].forEach((x,j)=>{if(!x)return;const shade=s.passed&(1<<j)?col.net:col.warn;for(let i=-3;i<=3;i+=2)rect(x+i,51,1,3,shade);});
  const x=s.cartX;rect(x-9,41,18,8,col.basket);rect(x-7,43,14,4,col.dark);rect(x-6,49,4,4,col.ink);rect(x+3,49,4,4,col.ink);for(let i=0;i<Math.min(4,s.cargo);i++)nut(x-6+i*4,39,i+1);
  text('cargo',2,1);num(s.cargo,23,0,9);text('drop',83,1);num(s.misses,111,0,9);text('cart',2,57,'left',6);text('brake',126,57,'right',6);
 }
 const k=cut?'time':pause?'pause':s.phase===2?'lose':s.phase===1?(s.level===8?'shortwin':'win'):null;
 if(k){rect(6,24,116,17,col.bg);c.strokeStyle=col.ink;c.strokeRect(6.5,24.5,115,16);text(k,64,28,'center',9);}
}
