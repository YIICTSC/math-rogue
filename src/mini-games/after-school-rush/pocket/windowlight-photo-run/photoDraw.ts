import type {PhotoFrame,Palette,Scene} from './photoCore';
const names=[["はじめの のはら","Meadow Line"],["あさひの まち","Sunrise Town"],["しおかぜせん","Tide Line"],["あめの やま","Rain Hill"],["くれないだに","Crimson Vale"],["ゆきの やま","Snow Pass"],["つきあかりせん","Moonlight Line"],["ほしふる せん","Starfall Line"],["おためし","Practice"]];
const labels=[["ふうしゃ","Windmill"],["とけいとう","Clock"],["ボート","Boat"],["とり","Bird"],["てつばし","Bridge"],["ききゅう","Balloon"]];
const forms=[
 ['....#....','.#..#..#.','..#.#.#..','...###...','#########','....#....','...###...','...#.#...','..#####..'],
 ['....#....','...###...','..#####..','..#..##..','..##.##..','..#####..','..#...#..','..#.#.#..','.#######.'],
 ['....#....','...##....','..####...','....#....','#########','.#######.','..#####..','.........','..##.##..'],
 ['.........','.#.....#.','.##...##.','..##.##..','...###...','....#....','...#.#...','.........','.........'],
 ['.........','..##.##..','.#..#..#.','#...#...#','#########','.#.....#.','.#.....#.','.##...##.','.........'],
 ['...###...','..##.##..','.#..#..#.','.#..#..#.','..##.##..','...###...','...#.#...','...###...','.........'],
];
export function drawPhoto(c:CanvasRenderingContext2D,scene:Scene,m:PhotoFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',ink=mono?'#ecfad4':'#fff4d1',bg=mono?'#18261f':'#172133';
 const sky=mono?'#36513c':['#465e76','#825b74','#455e7e','#5d5770','#765e53','#596f84','#42496d','#393456','#526a75'][m?.stage??stage];
 const land=mono?'#658458':['#81a68c','#cca799','#80a0ad','#8f97ad','#d79472','#a8c0c4','#797ea5','#7861a1','#9abb8d'][m?.stage??stage];
 const accent=mono?'#d4efa6':['#f5d488','#ffa99b','#9ce6f0','#ded0f2','#ffd185','#c9f8fe','#e2cfff','#f099d0','#f9e09c'][m?.stage??stage];
 const mid=mono?'#90ac77':'#c0b8bd';
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const text=(t:string,x:number,y:number,size=7,color=ink)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=color;c.textBaseline='top';c.fillText(t,x,y);};
 function icon(i:number,x:number,y:number,color:string,scale=1){
  forms[i].forEach((line,a)=>Array.from(line).forEach((b,k)=>{if(b==='#')box(x+k*scale,y+a*scale,scale,scale,color);}));
 }
 function landscape(t:number){
  box(0,11,128,44,sky);box(0,33,128,21,land);
  const moon=105-Math.floor(t/14)%26;box(moon,15,9,5,accent);box(moon+2,13,5,9,accent);
  const route=(m?.stage??stage)%8;
  for(let i=-1;i<8;i++){
   const x=5+i*20-Math.floor(t/8)%20,b=(i%3+3)%3;
   if(route===1){box(x,23+b*2,12,10-b*2,mid);box(x+3,20+b*2,7,4,mid);box(x+6,25+b*2,2,3,sky);}
   else if(route===2){box(x,31,13,1,mid);box(x+3,34,14,1,sky);box(x+9,38,9,1,accent);}
   else if(route===6||route===7){box(x,13+b*6,2,1,accent);box(x+1,12+b*6,1,3,accent);box(x,31-b,12,2,mid);}
   else for(let j=0;j<5;j++)box(x+j*(route===3?1:2),32-j-(route===5?j:0),Math.max(3,25-j*(route===4?4:5)),2,mid);
  }
  for(let i=-1;i<10;i++){
   const x=5+i*14-Math.floor(t/2)%14,b=(i%3+3)%3;
   if(route===2){box(x,44+b,8,1,sky);box(x+3,47+b,8,1,mid);}
   else if(route===5){box(x+2,44+b,7,1,sky);box(x+5,41+b,1,7,sky);}
   else if(route===1||route===4){box(x,48,9,2,sky);box(x+3,43-b,3,5+b,sky);box(x+1,44-b,7,1,sky);}
   else {box(x,48,9,2,sky);box(x+4,44,3,4,sky);box(x+6,42,4,2,sky);}
  }
  for(let i=-1;i<9;i++){const x=6+i*17-t%17;box(x,52,9,1,bg);}
  box(0,10,128,1,mid);box(0,54,128,2,mid);box(0,11,2,43,bg);box(126,11,2,43,bg);
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  landscape(0);box(3,12,72,40,bg);
  for(let i=0;i<3;i++){box(78+i*15,28-i*4,17,13,bg);icon(i,82+i*15,30-i*4,i%2?accent:ink);}
  text(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ とれた！':'ALL ALBUMS'):names[stage][+!ja],5,14,8);
  text(scene==='title'?(ja?'しゃそうカメラ':'WINDOWLIGHT'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,27,8,accent);
  if(best&&scene==='routes')text((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,41);
  text(scene==='routes'?(ja?'A で しゅっぱつ':'A: DEPART'):(ja?'A で えらぶ':'A: CHOOSE LINE'),4,56,7,accent);return;
 }
 landscape(m.ticks);c.save();c.beginPath();c.rect(2,11,124,43);c.clip();
 for(const depth of [1,0])for(const s of m.subjects)if(s.plane===depth){
  if(!depth){box(s.x-8,s.y-5,17,11,bg);box(s.x-6,s.y+4,13,1,mid);}
  else{box(s.x-5,s.y+4,11,1,sky);}
  const color=s.plane===m.plane?ink:mid;
  icon(s.kind,s.x-4,s.y-4,color);
 }
 const ok=m.aim===4,ret=ok?accent:ink;
 for(const dx of [-1,1])for(const dy of [-1,1]){
  box(m.x+dx*8+(dx>0?-3:0),m.y+dy*6,4,1,ret);
  box(m.x+dx*8,m.y+dy*6+(dy>0?-3:0),1,4,ret);
 }
 box(m.x,m.y,1,1,ret);c.restore();
 icon(m.target,2,0,accent);
 text(labels[m.target][+!ja],14,0,7,accent);
 text((m.plane?(ja?'おく':'FAR'):(ja?'てまえ':'NEAR')),54,0,7,ink);
 text(m.taken+'/'+m.total,84,0);text((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',106,0,7,accent);
 const hint=ok?(ja?'A で とる':'A: SNAP'):m.aim===2?(ja?'Bで ピント':'B: FOCUS'):m.aim===3?(ja?'てまえが すぎるまで まつ':'WAIT FOR CLEAR'):(ja?'めじるしを ねらう':'TRACK THE SUBJECT');
 text(hint,4,56,7,ok?accent:ink);
 for(let a=0;a<2;a++){box(111+7*a,57,5,5,a<m.stock?accent:sky);box(112+7*a,58,3,3,bg);}
 if(cut||pause||m.phase){
  box(18,23,92,17,bg);box(18,23,92,1,accent);box(18,39,92,1,accent);
  text(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'アルバム かんせい！':'ALBUM COMPLETE!'):(ja?'フィルムぎれ':'OUT OF FILM'),22,27,8,accent);
 }
}