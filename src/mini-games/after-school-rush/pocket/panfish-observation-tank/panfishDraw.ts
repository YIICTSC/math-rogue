import type {PanfishPalette,PanfishScene,PanfishState} from './panfishCore';
export function drawPanfish(c:CanvasRenderingContext2D,scene:PanfishScene,s:PanfishState|undefined,stage:number,open:number,best:number,lang:number,palette:PanfishPalette,paused:boolean,cut:boolean,notice:number){
 const p=palette==='pocket'?['#253b28','#b8cd9b','#89a875','#63835c','#405b40','#f0f7d7','#e3efc5','#b5cd8a','#789c66','#456b46','#d6e5ab']:['#20374b','#b0e4e2','#81c4d4','#5d9eb8','#265e77','#fff7d5','#f2bf69','#91e2be','#cbacf5','#ef93a8','#deecda'];
 const [ink,sky,shallow,mid,deep,light,g1,g2,g3,g4,glow]=p,colors=[g1,g2,g3,g4];
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,t:string,n=7,color=light)=>{c.font=n+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillStyle=color;c.fillText(t,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const fishColor=(need:number)=>colors[need%4];
 function fish(x:number,y:number,kind:number,need:number,recorded:boolean,beat=0){
  const col=fishColor(need);
  if(kind===0||kind===5){box(x-2,y-1,5,3,col);box(x-3,y,6,1,col);box(x-4,y-1+(beat%2),2,3,col);box(x+1,y,1,1,ink);if(kind===5)box(x-1,y-2,2,1,col);}
  else if(kind===1||kind===4){box(x-2,y-2,4,5,col);box(x-3,y-1,6,3,col);box(x-4,y,2,2,col);box(x+1,y-1,1,1,ink);if(kind===4)box(x,y+3,2,1,light);}
  else if(kind===2||kind===6){box(x-2,y-2,5,4,col);box(x-3,y-1,7,3,col);box(x-1,y+2,3,1,col);box(x+1,y-1,1,1,ink);box(x-2,y+3,5,1,deep);if(kind===6)box(x-1,y-1,1,1,light);}
  else{box(x,y-3,1,7,col);box(x-1,y-2,3,5,col);box(x-2,y-1,5,3,col);box(x-3,y,7,1,col);box(x+1,y,1,1,ink);if(kind===7)box(x,y-4,1,1,light);}
  // Motion icons are distinctive even when colour is disabled.
  if(need===1){box(x-2,y-4,5,1,ink);box(x-2,y-5,1,3,ink);box(x+2,y-5,1,3,ink);}
  else if(need===2){box(x-2,y-4,1,1,ink);box(x+1,y-4,1,1,ink);}
  else if(need===0){box(x-1,y-5,3,3,ink);box(x,y-4,1,1,col);}
  else{box(x+4,y-3,1,5,ink);box(x+3,y-3,3,1,ink);box(x+3,y+1,3,1,ink);}
  if(recorded){box(x+3,y+2,2,1,light);box(x+4,y+1,1,1,light);box(x+5,y,1,1,light);}
 }
 function cable(x:number,y:number,slow:boolean){box(x-3,8,7,2,light);box(x-2,7,5,1,g1);box(x,10,1,Math.max(1,y-10),ink);box(x-2,y-1,5,3,light);box(x,y-2,1,5,light);box(x,y,1,1,slow?g3:ink);}
 c.imageSmoothingEnabled=false;box(0,0,128,64,ink);
 if(scene==='title'){
  txt(5,3,tr('水底の観察室','UNDERWATER WATCH','すいちゅう かんさつ'),9);
  txt(7,16,tr('動きを合わせて記録','MATCH THE MOTION','うごきを あわせて'),7);
  box(0,26,128,27,shallow);box(0,38,128,15,mid);fish(23,36,0,1,false);fish(66,44,2,0,false);fish(103,37,3,3,false);box(45,26,1,17,ink);box(43,41,5,3,light);
  txt(5,56,tr('A はじめる B 説明','A START  B GUIDE','A はじめる B せつめい'),7);return;
 }
 if(scene==='guide'){
  txt(5,2,tr('動きと深さを合わせる','MOTION + DEPTH','うごきと ふかさ'),9);
  fish(10,18,0,1,false);txt(22,15,tr('横：左右で誘導','HORIZONTAL: SIDEWAYS','よこ：さゆう'),8);
  fish(10,30,1,2,false);txt(22,27,tr('緩：Aでゆっくり','SLOW: TOGGLE A','ゆっくり：A'),8);
  fish(10,42,2,0,false);txt(22,39,tr('静：止まって待つ','STILL: WAIT','しずかに まつ'),8);
  fish(10,54,3,3,false);txt(22,51,tr('縦：上下で誘導','VERTICAL: UP / DOWN','たて：うえした'),7);txt(98,56,'A ▶',7);return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(5,3,scene==='complete'?tr('全水槽を観察！','ALL 8 TANKS CLEAR!','ぜんぶ クリア！'):tr('水槽を選ぶ','SELECT TANK','すいそうを えらぶ'),9);
  for(let i=0;i<8;i++){const xx=5+30*(i%4),yy=18+17*Math.floor(i/4);box(xx,yy,26,14,i===stage?mid:deep);txt(xx+3,yy+3,i<open?String(i+1):'?',8,i===stage?ink:light);if(i<open)fish(xx+18,yy+8,i,i%4,false);}
  txt(5,55,tr('記録','BEST','きろく')+' '+best+'   A ▶',7);return;
 }
 if(!s)return;
 const xx=(col:number)=>5+col*6,yy=(d:number)=>11+d*8;
 box(0,9,100,55,sky);box(0,18,100,16,shallow);box(0,34,100,16,mid);box(0,50,100,14,deep);box(0,9,100,1,light);
 for(let d=1;d<=6;d++){const y=yy(d);for(let px=8;px<98;px+=7)box(px,y,2,1,d>=5?mid:deep);txt(1,y-3,String(d),6,ink);}
 for(let k=0;k<16;k++){const dep=s.weeds[k];if(!dep)continue;const px=xx(k),top=yy(dep);
  box(px,top,1,63-top,ink);for(let y=top+1;y<62;y+=5){box(px-2,y,3,1,ink);box(px+1,y+2,3,1,ink);}box(px-2,top,4,2,g2);}
 for(let i=0;i<s.fish.length;i++){const f=s.fish[i],px=xx(f.x),py=yy(f.depth);fish(px,py,f.kind,f.need,!!(s.observed&(1<<i)),s.ticks+i);if(f.interest){box(px+2,py-6,1,1,light);box(px+4,py-8,1,1,light);}}
 cable(xx(s.x),yy(s.depth),!!s.slow);
 box(0,0,128,8,ink);txt(2,0,tr('観察','WATCH','かんさつ')+' '+s.found+'/'+s.count,7);
 if(notice)txt(48,0,notice===1?tr('新種！','NEW!','しんしゅ！'):notice===2?tr('重複','DUP','おなじ'):tr('水草','WEEDS','くさ'),7,notice===1?g2:g4);
 box(100,8,28,56,ink);txt(102,9,tr('耐久','LINE','ケーブル'),6);for(let i=0;i<3;i++)box(102+i*8,17,6,4,i<s.integrity?g1:deep);
 txt(102,24,tr('深さ','DEPTH','ふかさ'),7);txt(103,32,String(s.depth),8);
 txt(102,41,s.slow?tr('緩速','SLOW','ゆっくり'):s.motion===0?tr('静止','STILL','しずか'):s.motion===1?tr('横','SIDE','よこ'):s.motion===3?tr('上下','VERT','たて'):tr('観察','WATCH','みる'),6,s.slow?g3:light);
 for(let i=0;i<s.count;i++)box(102+(i%5)*5,51,4,3,s.observed&(1<<i)?g2:deep);
 txt(102,56,String(s.score),7,glow);
 if(s.phase||paused||cut){
  box(8,18,112,32,ink);box(8,18,112,1,light);box(8,49,112,1,light);
  const message=cut?tr('時間切れ','TIME OVER','じかんぎれ'):paused?tr('一時停止','PAUSED','おやすみ'):s.phase===1?tr('全種類観察！','ALL RECORDED!','ぜんぶ かんさつ！'):tr('ケーブル終了','LINE EXHAUSTED','ケーブル おわり');
  txt(16,24,message,10);txt(16,38,cut?tr('終了','END','おわり'):paused?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A 再挑戦','A RETRY','A もういちど'),7,g1);
 }
}
