import type {ForkFrame,Palette,Scene} from './forkCore';
const names=[
 ['さくらざか','Cherry Rise'],['うみのかぜ','Seabreeze'],['もくせいばし','Cedar Bridge'],['あさひのもり','Morning Grove'],
 ['ゆうやけとうげ','Sunset Pass'],['ゆきのえき','Snow Station'],['しおのみち','Salt Track'],['つきのていえん','Moon Terrace'],
 ['おためし','Practice'],
] as const;
const accents=['#eef6ad','#82ebcf','#ffc47c','#c2edaa','#ff98a2','#addef0','#f6d79a','#d6baff','#efc879'];
const seconds=(ticks:number)=>((Math.ceil(ticks/3))/10).toFixed(1);
export function drawFork(c:CanvasRenderingContext2D,scene:Scene,m:ForkFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',night=mono?'#152118':'#151c2b',terrain=mono?'#223729':'#22334a',ridge=mono?'#345040':'#324f5d';
 const text=mono?'#efffce':'#f3f7e9',dim=mono?'#a4be9d':'#adc3c9',accent=mono?'#d1f19a':accents[m?.stage??stage];
 const color=['#81aeca','#996c52','#8e7b51'];
 const box=(x:number,y:number,w:number,h:number,s:string)=>{c.fillStyle=s;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const label=(copy:string,x:number,y:number,size=7,ink=text)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=ink;c.textBaseline='top';c.fillText(copy,x,y);};
 function line(x1:number,y1:number,x2:number,y2:number,s:string,w=1){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.moveTo(x1+.5,y1+.5);c.lineTo(x2+.5,y2+.5);c.stroke();}
 const cart=(x:number,y:number,t:number)=>{box(x-4,y-3,8,6,accent);box(x-2,y-4,4,2,text);box(x+1,y-2,2,3,night);box(x-3,y+3,2,1,text);box(x+2,y+3,2,1,text);if(t>0)box(x-8,y,3,1,dim);};
 c.imageSmoothingEnabled=false;box(0,0,128,64,night);
 if(scene!=='field'||!m){
  box(77,7,46,44,terrain);
  for(let n=0;n<7;n++){box(78+n*7,10+(n*17)%34,2,2,ridge);}
  for(const y of [18,39]){line(80,29,94,y,dim,3);line(94,y,109,y,dim,3);line(109,y,119,29,dim,3);}
  cart(104,18,0);box(116,24,3,3,text);box(119,27,3,3,text);box(116,30,3,3,text);
  label(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんコース クリア':'ALL COURSES CLEAR'):names[stage][+!ja],5,10,8);
  label(scene==='title'?(ja?'わかれみち ラリー':'FORKLINE RALLY'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,24,8,accent);
  if(scene==='routes'&&best)label((ja?'きろく ':'BEST ')+seconds(best)+'s',5,38,7);
  label(scene==='routes'?(ja?'A で はじめる':'A: Start course'):(ja?'A で えらぶ':'A: Choose course'),5,53,7);
  return;
 }
 box(0,11,128,46,terrain);
 for(let x=4;x<124;x+=9){box(x,14+(x*5)%40,1,2,ridge);box(x+3,16+(x*7)%36,2,1,ridge);}
 label(names[m.stage][+!ja],3,2,7,accent);
 label((m.segment+1)+'/'+m.legs,67,2);
 label((m.left>=0?seconds(m.left):seconds(m.ticks))+'s',103,2,7,accent);
 for(let i=0;i<2;i++){
  const p=m.paths[i],y=i===0?26:46,sel=i===m.choice,base=mono?'#5b785a':color[p.kind];
  line(9,36,24,y,base,4);line(24,y,102,y,base,5);line(102,y,119,36,base,4);
  if(sel){line(25,y-4,100,y-4,accent);line(25,y+4,100,y+4,accent);box(4,y-3,2,7,accent);}
  for(let x=27;x<101;x+=p.kind===0?13:p.kind===1?6:8){
   if(p.kind===0)box(x,y,6,1,text);
   else if(p.kind===1){box(x,y-1,1,1,text);box(x+2,y+1,1,1,text);}
   else {box(x,y-2,1,5,text);box(x+2,y-2,1,5,night);}
  }
  const surface=(ja?['ほそう','じゃり','いた']:['PAVED','GRAVEL','BOARD'])[p.kind];
  label((i===0?'↑ ':'↓ ')+surface+'  '+p.length+'  '+seconds(p.eta)+'s',25,y-13,6,sel?accent:text);
 }
 const selected=m.paths[m.choice],x=m.driving?10+109*m.distance/selected.length:9;
 const y=36+(m.choice===0?-10:10)*Math.min(1,(x-9)/17,(120-x)/17);
 cart(x,y,m.speed);
 box(118,29,2,14,text);box(120,30,2,3,accent);box(122,33,2,3,accent);box(120,36,2,3,accent);
 if(cut||pause||m.phase){
  box(15,26,98,14,night);box(15,26,98,1,accent);box(15,40,98,1,accent);
  label(cut||m.phase===2?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):(ja?'ゴール！ ':'FINISH! ')+seconds(m.ticks)+'s',22,30,8,accent);
 }
 box(0,58,128,6,night);
 label(m.driving?(ja?'A はしる  B ブレーキ':'A: Drive  B: Brake'):(ja?'↑↓ えらぶ  A はっしゃ':'UP/DOWN: Route   A: Go'),4,57,6,dim);
}
