import {RIDGES,type RidgeRopeFrame,type Palette,type Scene} from './ropeCore';
export function drawRidgeRope(c:CanvasRenderingContext2D,scene:Scene,m:RidgeRopeFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const bg=mono?'#17231d':'#162330',dark=mono?'#314238':'#354052',dim=mono?'#adc2a3':'#9ac4cb',ink=mono?'#f6f5d2':'#fcf0d6',peach=mono?'#d6e4a1':'#ffc985',mint=mono?'#a9c8a2':'#9be2c2',alert=mono?'#ede1a9':'#ff957e';
 const layer=mono?['#27392e','#3c523c','#506b4d','#789264']:['#283f4d','#38505c','#5a6470','#818076'];
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,hue=ink)=>{c.fillStyle=hue;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const pos=(p:number)=>[3+21*(p%6),17+12*Math.floor(p/6)];
 function dashed(x:number,y:number,x2:number,y2:number,colour:string,dash=0){
  x=Math.round(x);y=Math.round(y);x2=Math.round(x2);y2=Math.round(y2);
  const d=Math.max(Math.abs(x-x2),Math.abs(y-y2));
  if(!d)return;
  for(let i=0;i<=d;i++)if(!dash||i%dash!==dash-1)rect(x+(x2-x)*i/d,y+(y2-y)*i/d,1,1,colour);
 }
 function goal(x:number,y:number,who:number){
  const color=who?mint:peach;
  if(who){rect(x-4,y-3,9,1,color);rect(x-4,y+3,9,1,color);rect(x-4,y-2,1,5,color);rect(x+4,y-2,1,5,color);}
  else for(const [dx,dy] of [[0,-4],[-1,-3],[1,-3],[-2,-2],[2,-2],[-3,-1],[3,-1],[-4,0],[4,0],[-3,1],[3,1],[-2,2],[2,2],[-1,3],[1,3],[0,4]])rect(x+dx,y+dy,1,1,color);
 }
 function person(x:number,y:number,who:number,active=false){
  const a=who?mint:peach;
  rect(x-4,y-3,9,8,bg);rect(x-2,y-2,5,6,a);rect(x-1,y-4,3,3,a);
  rect(x-2,y+4,2,1,ink);rect(x+1,y+4,2,1,ink);rect(x+2,y,1,2,bg);
  if(who)rect(x-3,y-5,7,1,ink);else rect(x-1,y-6,3,2,ink);
  if(active){rect(x-6,y-2,1,5,ink);rect(x+6,y-2,1,5,ink);}
 }
 c.imageSmoothingEnabled=false;
 rect(0,0,128,64,bg);
 const r=RIDGES[area];
 if(scene!=='field'||!m){
  rect(84,7,40,41,dark);
  for(let k=0;k<4;k++){
   rect(88+k*6,37-k*6,32-k*6,8+k*6,layer[k]);rect(88+k*6,36-k*6,32-k*6,1,dim);
  }
  dashed(98,32,116,19,ink,4);person(98,32,0);person(116,19,1);
  if(scene==='title'){txt(ja?'とうげの':'RIDGE ROPE',5,12,10);txt(ja?'ふたりロープ':'PARTNERS',5,27,9,mint);}
  else if(scene==='complete'){txt(ja?'ぜんぶ ついた！':'All ridges done',5,15,8);txt((ja?'ベスト ':'BEST ')+best,5,30,8,mint);}
  else{txt(ja?r.kana:r.en,5,11,8);txt((area+1)+' / '+open,5,28,9,mint);}
  txt(scene==='halls'?(ja?'Aで しゅっぱつ':'A: Begin'):(ja?'Aで とうげを えらぶ':'A: Pick a ridge'),5,53);
  return;
 }
 txt((ja?'あし ':'BOOT ')+m.fuel0+'/'+m.fuel1,3,3,7,ink);
 txt((ja?'ロープ ':'ROPE ')+m.span+'/'+m.max,47,3,7,m.span===m.max?alert:mint);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',109,3,6,dim);
 const map=r.rows.join('');
 for(let i=0;i<18;i++){
  const [x,y]=pos(i),tier=map[i];
  rect(x,y,19,10,tier==='#'?dark:layer[+tier]);
  if(tier==='#'){
   dashed(x+2,y+1,x+16,y+8,dim,4);dashed(x+2,y+8,x+16,y+1,dim,4);
  }else{
   for(let j=0;j<=+tier;j++)rect(x+1+j*2,y+8,1,1,ink);
   rect(x,y,19,1,layer[Math.min(3,+tier+1)]);
  }
  if(i===m.goal0)goal(x+13,y+5,0);
  if(i===m.goal1)goal(x+13,y+5,1);
 }
 const [x,y]=pos(m.p0),[u,v]=pos(m.p1);
 dashed(x+7,y+6,u+7,v+6,m.span===m.max?alert:dim,4);
 if(m.preview>=0){
  const [i,j]=pos(m.preview),color=m.reason?alert:ink;
  rect(i-1,j-1,21,1,color);rect(i-1,j+10,21,1,color);rect(i-1,j,1,10,color);rect(i+19,j,1,10,color);
  if(m.cost)txt(String(m.cost),i+13,j+2,6,color);
 }
 person(x+7,y+6,0,m.lead===0);person(u+7,v+6,1,m.lead===1);
 const msg=m.reason===2?(ja?'ロープが はる / Bで こうたい':'Taut rope / B: Switch'):m.reason===1?(ja?'そこは とおれない':'That step is blocked'):
 m.reason===3?(ja?'あしの ちからが たりない':'Not enough steps'):
 m.preview>=0?(ja?'Aで あるく、Bで こうたい':'A: Step, B: Switch'):(ja?'じゅうじで したみ、Bで こうたい':'D-pad: Preview, B: Switch');
 txt(msg,3,55,7,m.reason?alert:ink);
 if(pause||cut||m.phase){
  rect(11,24,106,15,bg);rect(11,24,106,1,mint);
  const over=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'ふたりとも ついた！':'Both hikers arrived!'):(ja?'あるく ちからが なくなった':'Out of steps');
  txt(over,15,28,7,ink);
 }
}
