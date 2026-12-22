import {type HatchFrame,type Palette,type Scene} from './hatchCore';
const routes=[
 ['みどりの うね','GREEN ROW'],['はなの もん','PETAL GATE'],['くもの みなと','CLOUD DOCK'],
 ['にじの はなだん','RAINBOW BANK'],['あさの いけ','MORNING POOL'],['かげの すいろ','SHADE CUT'],
 ['てんくうの にわ','SKY GARDEN'],['ほしの おんしつ','STAR HOUSE'],['はじめの はたけ','FIRST FIELD'],
] as const;
export function drawWaterHatch(c:CanvasRenderingContext2D,scene:Scene,m:HatchFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original';
 const deep=mono?'#17251c':'#102623', shade=mono?'#2a3c2e':'#1b423a', turf=mono?'#3c4d3b':'#1f5a45', moss=mono?'#4a6246':'#2f7451';
 const light=mono?'#f8f3c4':'#ffeeac', leaf=mono?'#bac58d':'#afe57e', edge=mono?'#6a8260':'#389971', water=mono?'#e1e5ab':'#60edf0';
 const rock=mono?'#a1ab85':'#ef9b72', shadow=mono?'#233425':'#132f37', dry=mono?'#d5c79a':'#f4be78';
 const r=(x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(x|0,y|0,w,h);};
 const txt=(s:string,x:number,y:number,size=7,k=light)=>{
  c.fillStyle=k;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);
 };
 const px=(x:number)=>4+x*7,py=(y:number)=>19+8*y;
 const plus=(x:number,y:number,k:string)=>{r(x-1,y,3,1,k);r(x,y-1,1,3,k);};
 const truck=(x:number,y:number,d:number,stopped:boolean)=>{
  r(x-4,y+3,9,1,shadow);r(x-3,y-3,7,6,deep);r(x-4,y-2,9,4,deep);
  r(x-3,y-2,6,3,dry);r(x+(d>0?2:-4),y-3,3,3,light);
  r(x+(d>0?3:-3),y-2,1,1,water); r(x-3,y+2,2,1,light);r(x+2,y+2,2,1,light);
  r(x-1,y-2,2,3,water);
  if(stopped){r(x-4,y+3,2,1,light);r(x+3,y+3,2,1,light);}
 };
 const swirl=(x:number,y:number,phase:number)=>{
  r(x,y,4,1,edge);r(x+(phase%3),y+2,5,1,water);r(x+2,y+4,3,1,moss);
 };
 const tank=(x:number,y:number,d:number,fill:number,full:number)=>{
  r(x-6,y-3,11,7,shadow);r(x-5,y-3,9,1,light);r(x-5,y+2,9,1,leaf);r(x-5,y-2,1,4,leaf);r(x+3,y-2,1,4,leaf);
  r(x-4,y-2,7,4,moss);
  const h=Math.ceil(fill*4/full);if(h)r(x-4,y+2-h,7,h,water);
  if(fill>=full)plus(x+1,y-1,light);
  r(x-7,y-(d?3:0),2,1,rock);
 };
 c.imageSmoothingEnabled=false;r(0,0,128,64,deep);
 r(0,13,128,43,turf);
 for(let i=0;i<42;i++){
  const x=(i*37+6)%126,y=14+(i*23)%42;
  if(i%7===0){plus(x,y,moss);r(x+2,y+2,1,1,leaf);}
  else r(x,y,1+i%2,1,moss);
 }
 for(let y=0;y<5;y++){
  const ky=py(y);r(8,ky-3,107,7,shade);r(8,ky+3,107,1,shadow);
  for(let x=1;x<=15;x++){
   const kx=px(x);r(kx-2,ky,1,1,edge);
   if(m&&([m.walls0,m.walls1,m.walls2,m.walls3,m.walls4][y]&(1<<x))){
    r(kx-3,ky-3,7,6,shadow);r(kx-2,ky-2,5,4,edge);r(kx-1,ky-2,2,2,leaf);r(kx-2,ky+2,5,1,rock);
   }
  }
 }
 const tick=m?.docked?m.flow:m?.age??0;
 for(let t=0;t<6;t++){swirl(1,14+t*7,tick>>3);swirl(118,16+t*7,(tick>>4)+t);}
 if(scene!=='field'||!m){
  r(9,10,110,43,shadow);r(10,11,108,41,shade);r(10,50,108,1,edge);
  r(15,34,25,1,edge);truck(28,34,1,true);tank(26,24,0,2,4);tank(26,43,1,4,4);
  if(scene==='title'){txt(ja?'きゅうすいびんの':'WATER STOP',46,14,9);txt(ja?'ていしゃハッチ':'HATCHES',46,27,9,water);txt(ja?'Aで はじめる':'A: START',46,42,7,leaf);return;}
  if(scene==='complete'){txt(ja?'ぜんぶ クリア！':'ALL CLEAR!',46,16,9);txt(ja?'Aで えらびなおす':'A: ROUTE LIST',46,39,7);return;}
  txt(ja?'きゅうすいろ':'WATER ROUTES',46,14,8);
  txt((stage+1)+'/'+open+' '+routes[stage][ja?0:1],46,26,7,water);
  txt((ja?'ベスト ':'BEST ')+best,46,37,6,leaf);txt(ja?'Aで しゅっぱつ':'A: GO',46,44,6);return;
 }
 const gx=px(m.goalX),gy=py(m.goalY);
 if(!m.phase){
  const st=m.docked||m.age%22<15?light:leaf;
  r(gx-5,gy-4,11,1,st);r(gx-5,gy+4,11,1,st);r(gx-5,gy-3,1,7,st);r(gx+5,gy-3,1,7,st);
  if(!m.docked){r(gx-1,gy-1,3,3,leaf);r(gx,gy,1,1,shade);}
  if(m.docked&&m.filling){
   const side=m.flow&7,w=m.room===0||m.room===3||m.room===6||m.room===8?4:m.room===1||m.room===4||m.room===7?5:3;
   const sign=(side===0||side<=w)?-1:1;
   for(let i=0;i<3;i++)r(gx-6-i*2,gy+sign*(i+1),2,1,i===0?light:water);
  }
  tank(gx-13,gy-5,0,m.north,m.northGoal);
  tank(gx+13,gy+5,1,m.south,m.southGoal);
 }
 truck(px(m.x),py(m.y),m.face,!!m.docked);
 r(0,0,128,13,deep);r(0,55,128,9,deep);
 txt(ja?'みず':'FLOW',3,2,7);
 function meter(x:number,have:number,need:number,tag:string){
   txt(tag,x,2,6,leaf);r(x+8,4,17,5,shadow);r(x+9,5,15,3,moss);
   if(have)r(x+9,5,Math.ceil(15*have/need),3,water);
 }
 meter(28,m.north,m.northGoal,ja?'う':'N');meter(56,m.south,m.southGoal,ja?'し':'S');
 for(let i=0;i<m.need;i++){r(88+i*5,3,4,6,i<m.done?water:edge);if(i>=m.done)r(89+i*5,4,2,4,deep);}
 for(let i=0;i<3;i++){const xx=109+i*5;r(xx+1,3,1,1,dry);r(xx,4,3,3,i<m.spills?rock:edge);r(xx+1,7,1,1,i<m.spills?rock:edge);}
 txt(ja?'A とめる  B みず':'A PARK  B PUMP',3,55,7,leaf);
 const state=m.filling?(ja?'きゅうすい':'PUMPING'):m.docked?(ja?'ていしゃ':'PARKED'):'';
 if(state)txt(state,72,55,6,water);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',110,55,7);
 if(paused||cut||m.phase){
  const banner=paused?(ja?'いちじていし':'PAUSED'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):
   m.phase===1?(ja?'はいだつ クリア！':'ROUTE CLEAR!'):(ja?'みずを こぼした':'THREE SPILLS');
  r(14,21,100,23,deep);r(15,22,98,1,m.phase===1?water:rock);r(15,42,98,1,m.phase===1?water:rock);
  txt(banner,21,27,10,m.phase===1?water:light);
 }
}
