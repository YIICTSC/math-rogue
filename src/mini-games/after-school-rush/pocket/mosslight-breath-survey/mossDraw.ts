import {MOSS_MAPS,type MosslightFrame,type Palette,type Scene} from './mossCore';
export function drawMosslight(c:CanvasRenderingContext2D,scene:Scene,m:MosslightFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const ink=mono?'#eff5d2':'#f8f4e6',dim=mono?'#b8cda0':'#a4c9d2',bg=mono?'#18221a':'#11172b',rock=mono?'#303e2e':'#35304a',slab=mono?'#455a42':'#514765',floor=mono?'#394a38':'#253d52',floor2=mono?'#223525':'#17324a';
 const aqua=mono?'#a4bc91':'#67cee9',green=mono?'#d6e9ae':'#b8ef84',brass=mono?'#dceca9':'#f3c479',warm=mono?'#bac786':'#f59d87';
 const rect=(x:number,y:number,w:number,h:number,hue:string)=>{c.fillStyle=hue;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,hue=ink)=>{c.fillStyle=hue;c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const loc=(i:number)=>[1+(i%6)*21,16+Math.floor(i/6)*12];
 function moss(x:number,y:number,live=true){
  rect(x-5,y+2,11,1,dim);
  for(const [dx,dy,h] of [[-4,0,2],[-2,-3,5],[0,-1,3],[2,-5,7],[4,-2,4]])rect(x+dx,y+dy,1,h,live?green:slab);
  if(live){rect(x-3,y-4,1,1,brass);rect(x+4,y-3,1,1,aqua);}
 }
 function scout(x:number,y:number,air:number){
  rect(x-4,y-3,8,7,bg);rect(x-3,y-4,6,7,brass);rect(x-2,y-5,4,1,ink);
  rect(x-2,y-2,4,2,air>8?floor2:warm);rect(x-2,y+3,1,1,ink);rect(x+1,y+3,1,1,ink);
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 const r=MOSS_MAPS[area];
 if(scene!=='field'||!m){
  rect(85,8,38,39,rock);rect(87,10,34,35,floor2);
  for(let i=0;i<7;i++){rect(88+i*4,10,2,2,slab);rect(88+i*4,42-i%3,2,2,slab);}
  moss(110,34);moss(96,38);scout(101,29,16);
  rect(117,19,2,2,aqua);rect(116,15,1,1,green);rect(113,13,1,1,aqua);
  if(scene==='title'){txt(ja?'ひかりごけの':'MOSSLIGHT',5,12,10);txt(ja?'いきつぎ':'BREATH SURVEY',5,28,9,green);}
  else if(scene==='complete'){txt(ja?'しらべ おしまい':'All hollows done',5,15,8);txt((ja?'ベスト ':'BEST ')+best,5,30,8,green);}
  else{txt(ja?r.kana:r.en,5,12,8);txt((area+1)+' / '+open,5,29,9,green);}
  txt(scene==='halls'?(ja?'Aで しゅっぱつ':'A: Start survey'):(ja?'Aで えらぶ':'A: Choose hollow'),5,53);
  return;
 }
 txt(ja?'くうき':'AIR',2,3,7);
 rect(25,3,58,7,rock);rect(26,4,Math.round(56*m.air/28),5,m.air<=8?warm:aqua);
 for(let x=34;x<78;x+=8)rect(x,4,1,5,floor2);
 if(m.pending){for(let i=0;i<5;i++){const h=Math.ceil(m.pending/5);if(i<h){rect(86+i*3,5-(i%2),2,2,green);rect(86+i*3,8,1,1,dim);}}}
 txt(m.stamp+'/'+(m.need===7?3:2),107,3,7,brass);
 const grid=r.rows.join('');
 for(let i=0;i<18;i++){
  const [x,y]=loc(i),tile=grid[i],test=/^[123]$/.test(tile);
  rect(x,y,20,11,tile==='#'?rock:(tile==='~'||test)?floor2:floor);
  if(tile==='#'){
   rect(x+1,y+2,8,1,slab);rect(x+10,y+7,8,1,slab);rect(x+4,y+8,2,1,slab);
  }else if(tile==='~'||test){
   for(let k=0;k<4;k++)rect(x+2+k*5,y+4+(k+i)%4,2,1,aqua);
  }
  if(tile==='m')moss(x+10,y+6,!(m.vents&(1<<i)));
  if(test){
   const got=!!(m.readings&(1<<(Number(tile)-1)));
   rect(x+6,y+3,9,5,got?green:brass);rect(x+9,y+1,3,9,got?green:brass);
   rect(x+8,y+4,5,3,got?floor2:ink);
  }
  if(tile==='E'){
   rect(x+7,y+2,7,8,m.readings===m.need&&m.flow>=2?green:brass);
   rect(x+9,y+4,3,6,bg);rect(x+14,y+7,2,1,ink);
  }
 }
 const [fromX,fromY]=loc(m.from),[toX,toY]=loc(m.room);const eased=Math.min(m.age/3,1);
 const px=10+fromX+(toX-fromX)*eased,py=5+fromY+(toY-fromY)*eased;
 scout(px,py,m.air);
 if(m.pending){
  const k=Math.floor(m.t/4)%4;
  rect(px-6-k,py-1-(k%2)*3,2,2,aqua);rect(px-4+k,py-7-k%2,1,1,green);
 }
 const spot=grid[m.room];
 const note=m.event===5&&spot==='E'?(ja?'しるしと くうきを はこぶ':'Need readings + flow'):
  spot==='m'&&!(m.vents&(1<<m.room))?(ja?'Bで こけの くうき':'B: Tap moss'):
  m.event===5?(ja?'くうきが たりない':'Need more air'):
  /^[123]$/.test(spot)&&!(m.readings&(1<<(Number(spot)-1)))?(ja?'Aで しらべる':'A: Take reading'):
  spot==='E'?(ja?'Aで でぐちへ':'A: Use exit'):
  m.pending?(ja?'くうきが とどく':'Air is flowing'):
  (ja?'しるしを さがす':'Find the survey marks');
 txt(note,3,55,7,m.air<=8?warm:ink);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',104,55,6,dim);
 if(pause||cut||m.phase){
  rect(13,24,102,15,bg);rect(13,24,102,1,green);
  const ended=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'しらべおわった！':'Survey done!'):(ja?'くうきが なくなった':'Out of air');
  txt(ended,17,28,7);
 }
}
