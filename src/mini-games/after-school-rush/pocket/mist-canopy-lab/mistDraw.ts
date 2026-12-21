import type {MistFrame,Palette,Scene} from './mistCore';
const names=[["こもれびのほん","Dappled Archive"],["あめのとしょ","Rainy Stacks"],["ふるほんのへや","Old Book Room"],["くものしおり","Cloud Bookmarks"],["ほしのたな","Starlit Shelf"],["かぜのしおり","Wind Bookmarks"],["ゆきのとしょ","Snow Archive"],["あさひのしゅうり","Morning Repairs"],["おためし","Practice"]];
export function drawMist(c:CanvasRenderingContext2D,scene:Scene,m:MistFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#162419':'#162037',bench=mono?'#324a32':'#304262',dim=mono?'#678465':'#778c9e';
 const light=mono?'#eefad4':'#f6f4e5',accent=mono?'#d0f1a5':['#f7bf84','#a7e0f5','#f3a8a8','#d4c4ea','#ebd780','#aee6c8','#afc7f5','#f4b98a','#f4cb7f'][m?.stage??stage];
 const rect=(x:number,y:number,w:number,h:number,ink:string)=>{c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const text=(t:string,x:number,y:number,size=7,ink=light)=>{c.font='bold '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';c.fillStyle=ink;c.textBaseline='top';c.fillText(t,x,y);};
 function page(x:number,y:number,bright:boolean){rect(x,y,12,15,bright?light:dim);rect(x+2,y+2,8,11,bench);rect(x+3,y+4,6,1,bright?accent:dim);rect(x+3,y+7,6,1,bright?accent:dim);rect(x+3,y+10,4,1,bright?accent:dim);}
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 if(scene!=='field'||!m){
  rect(83,9,39,36,bench);rect(84,31,35,3,dim);page(88,12,true);page(102,16,false);for(let x=85;x<=115;x+=7)rect(x,37,4,1,accent);
  text(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ なおせた':'RESTORED ALL'):names[stage][+!ja],5,10,8);
  text(scene==='title'?(ja?'きりよけこうぼう':'MIST CANOPY LAB'):scene==='complete'?(ja?'おめでとう！':'WELL DONE!'):(stage+1)+' / '+open,5,24,8,accent);
  if(best&&scene==='routes')text((ja?'きろく ':'BEST ')+(best/30).toFixed(1)+'s',5,38);
  text(scene==='routes'?(ja?'A で はじめる':'A: Open room'):(ja?'A で えらぶ':'A: Choose room'),4,53);return;
 }
 const count=m.stage===8?2:3;
 text(names[m.stage][+!ja],3,1,7,accent);text(m.count+'/'+count,70,1,7,light);
 text((m.left>=0?m.left/30:m.ticks/30).toFixed(0)+'s',103,1,7,accent);
 const fog=m.wave%2===1,active=m.age>=m.interval-26&&m.age<m.interval-5;
 const left=m.lane<0?0:m.lane,right=m.lane<0?2:m.lane;
 const progress=m.age/m.interval;
 for(let i=0;i<3;i++){
  const x=4+i*41,selected=i===m.slot,event=i>=left&&i<=right;
  rect(x,13,38,40,selected?dim:bench);rect(x+2,15,34,33,bg);
  if(event){
   if(fog&&active){for(let k=0;k<4;k++)for(let j=0;j<7;j++)rect(x+5+j*4,16+k*6+((j+k)%3),3,1,dim);}
   else if(!fog&&active){rect(x+3,16,32,2,accent);if(selected)rect(x+4,45,m.ink*4,2,accent);}
   else{rect(x+4,16,Math.max(1,Math.floor(progress*30)),1,dim);}
  }
  page(x+13,24,event&&!fog&&active);
  if(selected){
   rect(x+5,47,28,3,accent);
   if(m.shade){rect(x+6,20,26,2,light);rect(x+8,22,22,2,dim);rect(x+5,22,2,17,light);rect(x+31,22,2,17,light);}
  }
  text(String(i+1),x+4,21,6,selected?light:dim);
 }
 const message=fog?(ja?'きり  B で ふせぐ':'MIST: HOLD B'):(ja?'しるし  A で よむ':'MARK: HOLD A');
 text(message,4,55,6,active?accent:light);
 rect(83,58,24,3,bench);rect(83,58,m.charge/52*24,3,light);for(let k=0;k<2;k++)rect(112+k*7,57,5,4,k<m.stock?accent:bench);
 if(cut||pause||m.phase){
  rect(17,25,94,15,bg);rect(17,25,94,1,accent);rect(17,39,94,1,accent);
  text(cut||m.phase===3?(ja?'じかんぎれ':'TIME OVER'):pause?(ja?'いちじていし':'PAUSED'):m.phase===1?(ja?'なおせた！':'RESTORED!'):(ja?'かみが ぬれた':'PAPER SOAKED'),22,29,8,accent);
 }
}
