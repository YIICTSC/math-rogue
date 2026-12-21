import type {WarpFrame,Palette,Scene} from './warpCore';
const names=[["はじめのぬの","First Cloth"],["あさやけおり","Dawn Weave"],["うみのむすび","Tide Bind"],["あめのもよう","Rain Pattern"],["こかげのぬの","Shade Cloth"],["あおいむすび","Blue Bind"],["つきのもよう","Moon Pattern"],["ほしのおりき","Star Loom"],["おためし","Practice"]];
export function drawWarp(c:CanvasRenderingContext2D,scene:Scene,m:WarpFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#172218':'#181c31',cloth=mono?'#3a5138':'#413d62',dim=mono?'#809675':'#a499bd';
 const light=mono?'#f0f9d4':'#fff0d9',accent=mono?'#d2eba4':['#f3ae9e','#fed77b','#90dfd1','#bcdbf6','#f5cc96','#9bdbff','#dfbfed','#ffa37e','#f6cc88'][m?.stage??stage];
 const box=(x:number,y:number,w:number,h:number,ink:string)=>{c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(t:string,x:number,y:number,size=7,ink=light)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=ink;c.textBaseline='top';c.fillText(t,x,y);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(83,10,38,39,cloth);
  for(let i=0;i<7;i++){box(85+5*i,12,2,31,dim);box(85,15+4*i,33,1,accent);}
  for(let i=0;i<4;i++){box(87+i*7,18+4*i,6,5,light);box(89+i*7,19+4*i,2,3,bg);}
  text(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ おれた！':'ALL WOVEN'):names[stage][+!ja],5,10,8);
  text(scene==='title'?(ja?'はたおりきゅうこう':'WARP SHUTTLE'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,24,8,accent);
  if(best&&scene==='routes')text((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',4,38);
  text(scene==='routes'?(ja?'A で はじめる':'A: Open pattern'):(ja?'A で えらぶ':'A: Choose pattern'),4,53);return;
 }
 text(names[m.stage][+!ja],3,1,7,accent);text(m.row+'/'+m.total,68,1,7,light);
 text((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',104,1,7,accent);
 box(6,10,116,44,cloth);for(let i=0;i<11;i++){const x=14+10*i;box(x,12,1,38,dim);}
 const field=(i:number)=>14+i*10,left=field(m.x-m.span),right=field(m.x+m.span);
 const targetL=field(m.target-m.targetSpan),targetR=field(m.target+m.targetSpan);
 const y=13+25*Math.min(1,m.frame/Math.max(1,m.rate-5));
 const near=m.frame>=m.rate-24&&m.frame<m.rate-4;
 for(const hx of [targetL,targetR]){box(hx-3,y,7,7,near?accent:dim);box(hx-1,y+2,3,3,bg);box(hx-1,y+6,3,3,near?light:dim);}
 box(left,46,right-left+1,2,m.stable?accent:dim);
 box(left-3,44,7,7,light);box(right-3,44,7,7,light);
 box(left-1,46,3,3,bg);box(right-1,46,3,3,bg);
 if(m.grip)box(left,51,Math.max(1,(right-left+1)*m.grip/7),2,accent);
 for(let a=0;a<2;a++)box(111+7*a,58,5,3,a<m.stock?accent:cloth);
 const sub=m.stable?(near?(ja?'A で おる':'A: WEAVE'):(ja?'あわせた':'ALIGNED')):(ja?'りょうはしを あわせる':'SET BOTH HOOKS');
 text(sub,4,56,6,m.stable?accent:light);text((ja?'はやさ ':'PACE ')+(90/m.rate).toFixed(1),77,56,6,accent);
 if(cut||pause||m.phase){
  box(18,24,92,16,bg);box(18,24,92,1,accent);box(18,39,92,1,accent);
  text(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'きれいに おれた！':'WELL WOVEN!'):(ja?'いとが からまった':'THREAD TANGLED'),23,28,8,accent);
 }
}
