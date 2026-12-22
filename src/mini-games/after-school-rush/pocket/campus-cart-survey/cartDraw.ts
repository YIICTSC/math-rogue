import {rooms,type CartFrame,type Palette,type Scene} from './cartCore';
export function drawCart(c:CanvasRenderingContext2D,scene:Scene,m:CartFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original';
 const ink=mono?'#e7edcf':'#f5eee0',edge=mono?'#8eab92':'#659ead',road=mono?'#324b42':'#254960';
 const blue=mono?'#1e332c':'#18344c',bg=mono?'#101f19':'#10243d',path=mono?'#436052':'#355a54';
 const brick=mono?'#5e7960':'#476d82',green=mono?'#b7d28d':'#99e785',gold=mono?'#e6e3a3':'#ffc862',rose=mono?'#a2b69c':'#ee9ba1';
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,size=7,color=ink)=>{c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const cart=(x:number,y:number,h:number,occupied:boolean)=>{box(x,y+1,7,5,bg);box(x+1,y+2,5,3,occupied?gold:rose);box(x+1,y,1,1,ink);box(x+5,y,1,1,ink);box(x+1,y+6,1,1,ink);box(x+5,y+6,1,1,ink);
  box(x+[3,6,3,0][h],y+[1,3,5,3][h],1,1,occupied?gold:rose);if(occupied)box(x+3,y+3,1,1,bg);};
 const walker=(x:number,y:number)=>{box(x+3,y,2,2,ink);box(x+2,y+2,4,3,green);box(x+1,y+3,1,2,green);box(x+2,y+5,1,2,ink);box(x+5,y+5,1,2,ink);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(3,4,122,56,road);box(4,6,120,1,edge);box(4,57,120,1,edge);
  box(9,17,24,30,blue);c.save();c.translate(10,17);c.scale(3,3);cart(0,1,1,true);c.restore();
  if(scene==='title'){
   txt(ja?'こうていカートの':'CAMPUS CART',41,14,8,gold);txt(ja?'かんそくろ':'SURVEY TRAIL',41,29,8);
   txt(ja?'Aで はじめる':'A: START',41,45,7,green);return;
  }
  if(scene==='complete'){txt(ja?'ぜんぶ クリア':'ALL ROUTES',41,22,8,gold);txt(ja?'Aで みちを えらぶ':'A: MAPS',41,44);return;}
  txt(ja?'かんそくろ':'ROUTES',41,11,8,gold);txt((stage+1)+' / '+open,100,11,7,green);
  txt(rooms[stage][ja?'ka':'en'],41,29,7);txt((ja?'ベスト ':'BEST ')+best,41,44,7,rose);return;
 }
 const route=rooms[m.room];
 box(0,0,84,9,road);box(0,8,84,1,edge);txt(ja?'こうてい ちず':'CAMPUS MAP',3,0,7,ink);txt(String(m.room===8?1:m.room+1).padStart(2,'0'),70,0,7,gold);
 box(84,0,44,64,bg);box(84,0,1,64,edge);
 for(let y=0;y<6;y++)for(let x=0;x<10;x++){
  const t=route.rows[y][x],k=y*10+x,px=2+x*8,py=10+y*8;
  if(t==='#'){box(px,py,7,7,brick);box(px,py,7,1,edge);box(px+2,py+3,4,1,blue);box(px+4,py+5,1,2,blue);continue;}
  const foot=t==='w'||t==='2'||t==='4';
  box(px,py,7,7,foot?path:(x+y)%2?road:blue);
  if(foot)for(let a=1;a<6;a+=2)box(px+a,py+5-a,1,1,edge);
  if(t==='H'){box(px,py,7,1,gold);box(px,py+1,1,6,gold);box(px+6,py+1,1,6,gold);box(px+1,py+2,5,4,bg);txt('H',px+2,py+1,5,gold);}
  if(t==='S'){box(px+1,py+1,5,5,bg);box(px+3,py+3,1,1,green);}
  if(t>='1'&&t<='4'){
   const tag=+t-1,done=!!((m.mask>>tag)&1),wait=t.charCodeAt(0)===m.next;
   box(px+1,py+1,5,5,bg);txt(done?'v':t,px+2,py+1,5,done?green:wait?gold:edge);
   if(wait){box(px,py,1,1,gold);box(px+6,py+6,1,1,gold);}
  }
  if(k===m.cart)cart(px,py,m.heading,!!m.mounted);
  if(!m.mounted&&k===m.pos)walker(px,py);
 }
 txt(m.mounted?(ja?'カート':'CART'):(ja?'あるく':'ON FOOT'),88,4,7,m.mounted?gold:green);
 if(m.mounted)cart(101,16,m.heading,true);else walker(101,16);
 const goal=m.next===72?(ja?'しゃこ':'GARAGE'):(ja?'つぎ ':'NEXT ')+String.fromCharCode(m.next||45);
 txt(goal,88,28,7,ink);
 for(let n=0;n<m.goal;n++){
   box(88+n*7,41,5,5,n<m.stamped?green:road);if(n<m.stamped)box(90+n*7,42,1,3,bg);
 }
 for(let n=0;n<m.tickets;n++)box(88+n*6,48,4,2,rose);
 const state=m.event===6?(ja?'せまい':'NO EXIT'):m.event===7?(ja?'とおい':'TOO FAR'):m.event===5?(ja?'ちがう':'WRONG'):m.event===2?(ja?'ていしゃ':'PARKED'):'';
 txt(state|| (m.left>=0?Math.ceil(m.left/30)+'s':ja?'B きろく':'B: LOG'),88,55,6,state?rose:ink);
 if(paused||cut||m.phase){
  box(12,23,104,20,bg);box(12,23,104,1,edge);box(12,42,104,1,edge);
  txt(paused?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):
      m.phase===1?(ja?'しゃこに ついた！':'SURVEY CLEAR'):(ja?'インクぎれ':'OUT OF INK'),19,28,9,m.phase===1?green:ink);
 }
}
