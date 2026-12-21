import {ATLAS,type FoldAtlasFrame,type Palette,type Scene} from './foldCore';
const px=(p:number)=>14+33*(p%4),py=(p:number)=>16+17*(p>>2);
export function drawFoldAtlas(c:CanvasRenderingContext2D,scene:Scene,m:FoldAtlasFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const bg=mono?'#16201a':'#10202e',sheet=mono?'#2a3a2c':'#203444',rail=mono?'#95af87':'#83b5bc';
 const ink=mono?'#f0f1cd':'#fff1cb',hint=mono?'#aabd9c':'#b1d3e2',dark=mono?'#405648':'#465d80';
 const stroke=mono?'#d5e4aa':'#f4bc6c',tag=mono?'#b8d9a6':'#7be8cb';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(s:string,x:number,y:number,sz=7,color=ink)=>{c.font='bold '+sz+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.fillStyle=color;c.textBaseline='top';c.fillText(s,x,y);};
 function dash(x1:number,y1:number,x2:number,y2:number,done:boolean){
  const x=Math.min(x1,x2),y=Math.min(y1,y2),w=Math.abs(x1-x2),h=Math.abs(y1-y2);
  if(w){rect(x+4,y-1,w-7,3,dark);if(done)rect(x+4,y,w-7,1,stroke);else for(let i=6;i<w-3;i+=4)rect(x+i,y,2,1,rail);}
  if(h){rect(x-1,y+4,3,h-7,dark);if(done)rect(x,y+4,1,h-7,stroke);else for(let i=6;i<h-3;i+=4)rect(x,y+i,1,2,rail);}
 }
 function node(x:number,y:number,home:boolean){
  if(home){rect(x-4,y-3,9,7,tag);rect(x-2,y-4,5,9,tag);rect(x-2,y-2,5,5,bg);rect(x,y-1,1,3,tag);}
  else{rect(x-3,y-2,7,5,rail);rect(x-2,y-3,5,7,rail);rect(x-1,y-1,3,3,bg);}
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 const atlas=ATLAS[area];
 if(scene!=='field'||!m){
  rect(81,11,43,35,sheet);rect(83,13,17,30,dark);rect(102,13,19,30,bg);rect(101,12,1,31,rail);
  dash(90,21,112,21,true);dash(112,21,112,35,true);dash(90,35,112,35,false);dash(90,21,90,35,false);
  node(90,21,true);node(112,21,false);node(112,35,false);node(90,35,false);
  if(scene==='title'){text(ja?'つなぎちずの':'FOLD ATLAS',4,11,10);text(ja?'みまわり':'CIRCUIT',4,27,9,tag);}
  else if(scene==='complete'){text(ja?'みまわり おしまい':'All maps done',4,11,8);text((ja?'ベスト ':'BEST ')+best,4,29,8,tag);}
  else{text(ja?atlas.kana:atlas.en,4,11,8);text((area+1)+' / '+open,4,27,9,tag);}
  text(scene==='halls'?(ja?'Aで しゅっぱつ':'A: Start map'):(ja?'Aで えらぶ':'A: Choose map'),4,52);
  return;
 }
 rect(4,10,120,43,sheet);rect(3,11,122,41,sheet);
 for(const x of [29,63,96])for(let y=12;y<51;y+=4)rect(x,y,1,1,dark);
 for(let i=0;i<atlas.edges.length;i++){
  const [a,b]=atlas.edges[i];
  dash(px(a),py(a),px(b),py(b),!!(m.used&(1<<i)));
 }
 const points=[...new Set(atlas.edges.flat())];
 for(const p of points){
  node(px(p),py(p),p===m.home);
  if(m.chart){
   const remaining=atlas.edges.filter(([a,b],i)=>(p===a||p===b)&&!(m.used&(1<<i))).length;
   text(String(remaining),px(p)+5,py(p)-4,6,remaining?ink:hint);
  }
 }
 const a=Math.min(1,m.age/4),x=px(m.from)+(px(m.room)-px(m.from))*a,y=py(m.from)+(py(m.room)-py(m.from))*a;
 rect(x-3,y-3,7,7,bg);rect(x-2,y-2,5,5,stroke);rect(x-1,y-3,3,1,ink);rect(x-1,y,3,1,bg);
 const count=atlas.edges.length;
 text(m.chart?(ja?'のこりの へん':'UNUSED BORDER COUNTS'):(ja?atlas.kana:atlas.en),4,1,7);
 text(m.left>=0?Math.ceil(m.left/30)+'s':(m.chart?'B BACK':'B MAP'),99,1,6,hint);
 const complete=m.cross===count&&m.room===m.home;
 const note=complete?(ja?'もどったら A':'A: Sign off'):
 m.chart?(ja?'Bで とじる':'B: Close chart'):
 m.event===3?(ja?'まだ へんが ある':'Borders remain'):
 m.event===5?(ja?'もとの ばしょへ':'Return to start'):
 (ja?'いちどずつ わたる':'Cross once');
 text(note,4,55,6,complete?stroke:ink);
 text(m.cross+'/'+count,102,55,7,tag);
 if(pause||cut||m.phase){
  rect(13,25,102,15,bg);rect(13,25,102,1,tag);
  const msg=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'ひとまわり できた！':'Circuit complete!'):(ja?'おなじ へんは いちど':'That border was already crossed');
  text(msg,17,29,7);
 }
}
