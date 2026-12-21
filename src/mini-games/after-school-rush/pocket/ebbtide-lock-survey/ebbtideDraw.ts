import {TIDES,type EbbtideFrame,type Palette,type Scene} from './ebbtideCore';
const arrow:Record<string,readonly[number,number]>={'<':[-1,0],'>':[1,0],'^':[0,-1],v:[0,1]};
export function drawEbbtide(c:CanvasRenderingContext2D,scene:Scene,m:EbbtideFrame|undefined,area:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original';
 const bg=mono?'#111e13':'#141e29',water=mono?'#263e28':'#193b50',shore=mono?'#3f5840':'#503941',brick=mono?'#738970':'#836657';
 const ink=mono?'#e7f1c8':'#fff0c8',faint=mono?'#a2b899':'#9bbbc5',stone=mono?'#51694e':'#467280',light=mono?'#c4d9a4':'#72f2c5',warm=mono?'#bbcfa7':'#ffc372';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(s:string,x:number,y:number,sz=7,color=ink)=>{c.font='bold '+sz+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.fillStyle=color;c.textBaseline='top';c.fillText(s,x,y);};
 function lock(x:number,y:number,dx:number,dy:number,closed:boolean){
  if(closed){
   rect(x-3,y-3,7,7,shore);
   for(const k of [-2,0,2]){rect(x+k,y-3,1,7,ink);}
   rect(x-3,y-1,7,3,brick);rect(x,y,1,1,ink);
  }else{
   rect(x-4,y-4,9,9,stone);rect(x-3,y-3,7,7,bg);
   for(let k=-2;k<3;k++)rect(x+dx*k,y+dy*k,1,1,light);
   for(const j of [-1,1])rect(x+dx-dy*j,y+dy+dx*j,1,1,light);
  }
 }
 function mark(i:number,x:number,y:number,done:boolean){
  const hue=done?light:warm;
  rect(x-3,y-3,7,7,hue);rect(x-2,y-2,5,5,done?hue:bg);
  if(done){rect(x-2,y,1,2,bg);rect(x-1,y+1,1,1,bg);rect(x,y,1,1,bg);rect(x+1,y-1,1,1,bg);}
  else if(i===1){rect(x,y-1,1,3,hue);}
  else if(i===2){rect(x-1,y-1,1,3,hue);rect(x+1,y-1,1,3,hue);}
  else{rect(x-1,y-1,3,1,hue);rect(x-1,y+1,3,1,hue);rect(x,y,1,1,hue);}
 }
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 const map=TIDES[area];
 if(scene!=='field'||!m){
  rect(80,9,45,35,shore);rect(82,11,41,31,water);
  for(let i=0;i<3;i++)for(let j=0;j<6;j++){rect(83+j*7+(i%2)*2,16+i*8,3,1,stone);}
  lock(103,26,1,0,false);mark(1,92,31,false);mark(2,115,20,true);
  if(scene==='title'){text(ja?'ひきしおの':'EBBTIDE LOCK',4,10,10);text(ja?'かたみち すいもん':'SURVEY',4,25,8,light);}
  else if(scene==='complete'){text(ja?'ちょうさ おしまい':'Survey complete',4,11,8);text((ja?'ベスト ':'BEST ')+best,4,29,8,light);}
  else{text(ja?map.kana:map.en,4,11,8);text((area+1)+' / '+open,4,28,9,light);}
  text(scene==='halls'?(ja?'Aで しゅっぱつ':'A: Start survey'):(ja?'Aで えらぶ':'A: Choose channel'),4,52);
  return;
 }
 text(ja?map.kana:map.en,4,1,7);text(m.left>=0?Math.ceil(m.left/30)+'s':'B MAP',100,1,6,faint);
 let gate=0;
 for(const [iy,row] of map.rows.entries())for(const [ix,tile] of row.split('').entries()){
  const x=13+10*ix,y=13+9*iy;
  if(tile==='#'){
   rect(x-5,y-4,10,9,shore);rect(x-4,y-3,8,1,brick);rect(x+(iy%2?1:-2),y-3,1,4,brick);rect(x-3,y+2,7,1,brick);continue;
  }
  rect(x-5,y-4,10,9,water);
  if(!m.chart){rect(x-4+(m.t/15|0)%3,y+3,2,1,stone);rect(x+2,y-2,1,1,stone);}
  if(arrow[tile]){
   const [dx,dy]=arrow[tile];lock(x,y,dx,dy,!!(m.closed&(1<<gate++)));
  }else if(tile>='1'&&tile<='3')mark(+tile,x,y,!!(m.marks&(1<<(+tile-1))));
  else if(tile==='E'){
   const ok=m.cross&&m.marks===m.need,hue=ok?light:faint;
   rect(x-3,y-4,7,8,hue);rect(x-2,y-3,5,7,bg);rect(x-1,y-2,3,3,hue);
  }else if(tile==='S'){
   rect(x-4,y+2,8,2,stone);rect(x-3,y+1,1,3,faint);rect(x+2,y+1,1,3,faint);
  }
 }
 const x=13+10*(m.pos%11),y=13+9*(m.pos/11|0);
 rect(x-3,y-3,7,7,bg);rect(x-2,y-2,5,4,ink);rect(x-1,y-3,3,1,ink);rect(x-1,y,3,1,bg);rect(x,y+2,1,1,light);
 rect(0,55,128,9,bg);text(m.chart?(ja?'ちず Bでもどる':'CHART B: Back'):(ja?'きろく':'READINGS'),4,56,6);
 for(let i=0;i<3;i++)if(m.need&(1<<i))mark(i+1,72+i*9,59,!!(m.marks&(1<<i)));
 text(m.cross+' '+(ja?'もん':'LOCK'),103,56,6,light);
 if(m.chart){
  rect(0,0,128,9,bg);text(ja?'やじるしの むきだけ':'Follow the arrows',4,1,7,light);
 }
 if(pause||cut||m.phase){
  rect(13,26,102,14,bg);rect(13,26,102,1,light);
  const msg=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'ちょうさ かんりょう！':'Survey finished!'):(ja?'きろくが たりない':'Readings missing');
  text(msg,17,29,8);
 }
}
