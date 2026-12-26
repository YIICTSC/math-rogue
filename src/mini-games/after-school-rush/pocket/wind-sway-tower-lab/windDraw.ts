import type {WindState,Palette,Scene} from './windCore';
const TXT={
 title:['風揺れの積み木工房','WIND-SWAY TOWER LAB','つみきの こうぼう'],sub:['観測塔を安全に作ろう','Build a steady tower','ゆれずに たてよう'],start:['Aで 出発','A: START','Aで しゅっぱつ'],
 level:['工房を選ぶ','CHOOSE WORKSHOP','こうぼうを えらぶ'],choose:['十字で選択  Aで開始','D-PAD / A: START','じゅうじ / A'],locked:['未開放','LOCKED','まだ'],best:['記録','BEST','きろく'],
 tower:['塔','TWR','とう'],load:['品質','LOAD','しつ'],wind:['風','WIND','かぜ'],sway:['揺れ','SWAY','ゆれ'],brake:['制動','BRK','ゆるめ'],stabilize:['完成確認','CHECKING','できたかな'],
 won:['完成！','COMPLETE!','できた！'],lost:['実験終了','WORKSHOP LOST','おしまい'],all:['全工房完成！','ALL COMPLETE!','ぜんぶ できた！'],pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],
 miss:['部材が足りない','NO BLOCKS','きが ない'],tilt:['傾き過ぎた','UNSTABLE','かたむき'],poor:['品質が足りない','LOW LOAD','しつが たりない'],go:['A 次 / B 一覧','A NEXT / B LIST','A つぎ / B えらぶ'],retry:['A　もう一度','A RETRY','A もういちど']
} as const;
export function drawWind(c:CanvasRenderingContext2D,scene:Scene,s:WindState|undefined,stage:number,open:number,best:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='pocket',ink=mono?'#233724':'#192d3c',bg=mono?'#c0d49c':'#e0ecd9',accent=mono?'#3b5636':'#416c7b',light=mono?'#a2bd85':'#f5d18f',wood=mono?'#809d6d':'#bd874e',danger=mono?'#3b5636':'#ad4a42',sky=mono?'#afc28a':'#cfe2d9';
 const t=(k:keyof typeof TXT)=>TXT[k][lang as 0|1|2], rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const out=(x:number,y:number,w:number,h:number,col:string)=>{c.strokeStyle=col;c.lineWidth=1;c.strokeRect(Math.round(x)+.5,Math.round(y)+.5,w-1,h-1);};
 const line=(a:number,b:number,d:number,e:number,col:string)=>{c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(Math.round(a)+.5,Math.round(b)+.5);c.lineTo(Math.round(d)+.5,Math.round(e)+.5);c.stroke();};
 const label=(x:number,y:number,tx:string,col=ink,size=7,max=126)=>{c.font='bold '+size+'px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(tx,x,y,max);};
 const center=(y:number,tx:string,col=ink,size=7,max=126)=>{c.font='bold '+size+'px monospace';const w=Math.min(c.measureText(tx).width,max);label((128-w)/2,y,tx,col,size,max);};
 const piece=(x:number,y:number,w:number,q:number,fall=false)=>{const bx=Math.round(x-w/2);rect(bx,y,w,5,q>=8?light:wood);out(bx,y,w,5,ink);rect(bx+2,y+2,Math.max(1,w-5),1,accent);rect(Math.round(x)-1,y+1,2,3,ink);if(fall)rect(bx+1,y+1,1,3,ink);};
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 if(scene==='title'){
  rect(0,0,128,11,ink);center(2,t('title'),bg,7);rect(0,11,128,42,sky);
  line(7,15,120,15,ink);rect(43,13,19,5,accent);line(52,16,52,21,ink);piece(52,22,20,10,true);
  for(let y=45,i=0;i<5;i++,y-=5)piece(73+(i%2?2:0),y,20,11-i);
  rect(58,50,31,3,ink);line(15,36,29,36,accent);line(24,34,28,36,accent);line(24,38,28,36,accent);
  center(54,t('start'),ink,8);center(12,t('sub'),ink,5,124);
  return;
 }
 if(scene==='levels'){
  rect(0,0,128,12,ink);center(2,t('level'),bg,8);
  for(let i=0;i<8;i++){const x=4+(i%4)*31,y=16+Math.floor(i/4)*15;rect(x,y,27,12,i===stage?accent:bg);out(x,y,27,12,ink);label(x+3,y+2,String(i+1)+(i>=open?' ×':''),i===stage?bg:ink,7);}
  center(47,t('best')+' '+best,ink,7);center(56,t('choose'),ink,6);return;
 }
 if(scene==='complete'){center(16,t('all'),ink,10);center(32,t('best')+' '+best);center(48,t('go'));return;}
 if(!s)return;
 rect(0,0,128,11,ink);label(1,2,t('tower')+' '+Math.min(s.station+1,s.stations)+'/'+s.stations,bg,7,38);
 label(40,2,t('load')+' '+s.capacity+'/'+s.need,bg,7,49);
 for(let i=0;i<3;i++){const x=103+i*8;out(x,2,6,6,bg);if(i<s.spares)rect(x+1,3,4,4,light);}
 rect(0,11,128,44,sky);
 for(let i=0;i<11;i++){const x=i*12;rect(x,(i%2?21:29),4,1,bg);rect(x+1,(i%2?22:30),2,1,bg);}
 line(8,13,120,13,ink);line(8,12,8,16,ink);line(120,12,120,16,ink);
 const cart=s.carrier/16;rect(cart-6,11,12,4,wood);out(cart-6,11,12,4,ink);line(cart,15,cart,17,ink);
 if(!s.fall&&!s.settle)piece(cart,17,s.width,10,true);
 const base=s.base;
 rect(base-15,55,30,3,ink);rect(base-12,57,24,1,accent);
 for(let i=0;i<s.level;i++){const px=s['center'+i as keyof WindState]+s['offset'+i as keyof WindState];piece(px,51-i*5,s.width,s['q'+i as keyof WindState],false);}
 if(s.level===0)out(base-s.width/2,50,s.width,5,accent);
 if(s.fall)piece(s.fallX/16,s.fallY/16,s.width,10,true);
 const top=s.top;line(top,Math.max(20,s.surface-9),top,Math.max(22,s.surface-7),ink);
 if(s.wind!==0){const y=27,ax=s.wind>0?108:19;line(ax-6,y,ax+6,y,accent);const lead=ax+6*Math.sign(s.wind);line(lead,y,lead-4*Math.sign(s.wind),y-2,accent);line(lead,y,lead-4*Math.sign(s.wind),y+2,accent);}
 label(2,36,t('wind')+':'+s.wind,ink,6,34);label(2,44,t('sway')+':'+s.sway,ink,6,34);
 rect(0,58,128,6,ink);label(2,58,t('brake'),bg,5,25);rect(28,60,30,2,accent);rect(28,60,Math.max(0,Math.round(30*s.brakeLeft/30)),2,light);label(62,58,String(s.brakeLeft),bg,5,15);label(102,58,s.level+'/'+s.target,bg,5,24);
 if(s.settle){rect(22,24,84,12,bg);out(22,24,84,12,ink);center(26,t('stabilize'),ink,7);}
 if(pause||cut||s.phase){
  rect(8,19,112,29,bg);out(8,19,112,29,ink);
  center(21,cut?t('cut'):pause?t('pause'):s.phase===1?t('won'):t('lost'),s.phase===2?danger:ink,9);
  if(!cut&&!pause){center(32,s.phase===1?t('best')+' '+s.score:s.reason===1?t('miss'):s.reason===2?t('tilt'):s.reason===3?t('poor'):t('cut'),ink,7);center(40,s.phase===1?t('go'):t('retry'),ink,6);}
  else if(pause)center(35,t('go'),ink,7);
 }
}
