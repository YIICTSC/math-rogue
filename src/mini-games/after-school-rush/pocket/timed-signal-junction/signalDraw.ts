import type {SignalPalette,SignalScene,SignalState} from './signalCore';
export function drawSignal(c:CanvasRenderingContext2D,scene:SignalScene,s:SignalState|undefined,stage:number,open:number,best:number,lang:number,palette:SignalPalette,paused:boolean,cut:boolean,notice:number){
 const p=palette==='pocket'?['#273d2a','#416648','#7f9b68','#d2e3ad','#edf4d4','#a5be87','#b9d0a0','#f3f7dd']:['#162b42','#25475d','#57909a','#9ee2dc','#fff4d9','#f9c56f','#bcaff0','#f3ffeb'];
 const [ink,grid,trace,light,white,amber,lilac,glow]=p;
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,t:string,n=7,col=white)=>{c.font=n+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillStyle=col;c.fillText(t,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const label=(x:number,y:number,v:string,col=white)=>txt(x,y,v,7,col);
 function shape(x:number,y:number,tag:number,wait=0){
  if(tag===1){box(x-2,y-2,5,5,ink);box(x-1,y-1,3,3,amber);box(x,y,1,1,white);}
  else if(tag===2){box(x-2,y-2,5,5,ink);box(x-2,y,5,1,light);box(x,y-2,1,5,light);}
  else{box(x-2,y-2,5,5,ink);box(x,y-2,1,5,lilac);box(x-1,y-1,3,3,lilac);box(x-2,y,5,1,lilac);box(x,y,1,1,white);}
  if(wait>0){box(x-2,y-4,1,1,white);box(x+2,y-4,1,1,white);}
 }
 function turn(x:number,y:number,v:number){
  box(x-3,y-3,7,7,grid);
  if(v===0){box(x-3,y,6,1,light);box(x+1,y-1,1,3,light);box(x+2,y,1,1,white);}
  else if(v===1){box(x-3,y+2,4,1,light);box(x,y-2,1,5,light);box(x-1,y-1,3,1,white);}
  else{box(x-3,y-2,4,1,light);box(x,y-2,1,5,light);box(x-1,y+1,3,1,white);}
 }
 function gate(x:number,y:number,open:boolean){box(x-3,y-3,7,7,ink);box(x-3,y-3,1,7,light);box(x+3,y-3,1,7,light);if(open){box(x-1,y-3,3,1,glow);box(x-1,y+3,3,1,glow);}else{box(x-2,y-1,5,3,amber);for(let k=-2;k<=2;k+=2)box(x+k,y,1,1,ink);}}
 function split(x:number,y:number,dir:number){box(x-3,y-3,7,7,grid);box(x-3,y,7,1,glow);box(x-1,y-1,3,3,white);box(x,y+(dir===1?1:-3),1,3,glow);}
 c.imageSmoothingEnabled=false;box(0,0,128,64,ink);
 if(scene==='title'){
  txt(4,3,tr('時差信号の分岐室','TIMED SIGNAL JUNCTION','じさ しんごうの へや'),9);
  txt(7,16,tr('信号の順番と時間を合わせる','ROUTE TWO SIGNALS','じゅんばんを あわせる'),7);
  box(9,28,110,24,grid);for(let i=15;i<115;i+=8)box(i,39,3,1,trace);
  split(30,39,1);shape(48,39,1);shape(30,47,2);gate(70,39,true);turn(86,39,1);shape(104,34,3);
  txt(6,56,tr('A はじめる B 説明','A START  B GUIDE','A はじめる B せつめい'),7);return;
 }
 if(scene==='guide'){
  txt(5,2,tr('信号の時間と順番','TIMING AND ORDER','じかんと じゅんばん'),9);
  turn(12,18,1);txt(22,15,tr('Aで直・左・右','A: STRAIGHT / L / R','Aで まげる'),7);
  box(9,28,7,7,grid);label(11,28,'2');txt(22,27,tr('数字は待つ拍数','NUMBER: WAIT BEATS','すうじは まつ はく'),7);
  split(12,42,1);gate(25,42,true);txt(35,39,tr('分岐で門を開く','SPLIT OPENS GATE','ぶんきで もん'),7);
  txt(6,54,tr('Bで送信  Aで変更','B SEND / A EDIT','Bで おくる'),7);return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(5,3,scene==='complete'?tr('全8室を実験完了！','ALL 8 JUNCTIONS CLEAR!','ぜんぶ クリア！'):tr('実験室を選ぶ','SELECT JUNCTION','へやを えらぶ'),9);
  for(let i=0;i<8;i++){const x=5+(i%4)*30,y=18+Math.floor(i/4)*17;box(x,y,26,14,i===stage?trace:grid);txt(x+3,y+3,i<open?String(i+1):'?',8,i===stage?ink:white);if(i<open){split(x+19,y+7,i%2?1:3);}}
  txt(5,55,tr('記録','BEST','きろく')+' '+best+'  A ▶',7);return;
 }
 if(!s)return;
 const ox=3,oy=11,cx=(x:number)=>ox+x*10+4,cy=(y:number)=>oy+y*10+4;
 for(let k=0;k<45;k++){
  const x=cx(k%9),y=cy(Math.floor(k/9)),t=s.tiles[k],v=s.settings[k];
  box(x-4,y-4,9,9,grid);box(x-3,y-3,7,7,ink);box(x,y,1,1,trace);
  if(t===1||t===2){box(x-3,y-3,7,7,t===1?amber:lilac);label(x-2,y-4,t===1?'A':'B',ink);}
  else if(t===3)split(x,y,s.branchDir);
  else if(t===4){box(x-3,y-3,7,7,grid);box(x-3,y-1,7,3,s.detected?glow:trace);box(x,y-3,1,7,white);}
  else if(t===5||t===10){box(x-3,y-3,7,7,trace);label(x-2,y-4,String(t===5?v:v*2),ink);box(x-3,y+3,7,1,light);}
  else if(t===6){box(x-3,y-2,7,5,s.switchHits?glow:trace);box(x-1,y-3,3,7,s.switchHits?glow:trace);box(x,y,1,1,ink);}
  else if(t===7)gate(x,y,!!(s.running&&s.clock<s.gateUntil));
  else if(t===8||t===11||t===12)turn(x,y,v);
  else if(t===9||t===13){const active=t===9?s.arrivalA:s.arrivalB;box(x-3,y-3,7,7,active?glow:trace);box(x-2,y-2,5,5,ink);label(x-2,y-4,t===9?'A':'B',active?glow:white);}
 }
 for(const q of s.packets){if(!q.active)continue;shape(cx(q.x),cy(q.y),q.tag,q.wait);}
 const x=cx(s.cursor%9),y=cy(Math.floor(s.cursor/9));box(x-5,y-5,3,1,white);box(x-5,y-5,1,3,white);box(x+3,y-5,3,1,white);box(x+5,y-5,1,3,white);box(x-5,y+3,1,3,white);box(x-5,y+5,3,1,white);box(x+3,y+5,3,1,white);box(x+5,y+3,1,3,white);
 box(0,0,128,9,ink);txt(2,0,s.running?tr('送信','SEND','おくる'):tr('設定','EDIT','きめる'),7,white);txt(36,0,'A'+(s.first===1?' > ':' < ')+'B',7,amber);txt(66,0,'B@'+s.launch,7,lilac);txt(94,0,String(s.clock).padStart(2,'0'),7,glow);
 box(96,9,32,55,ink);txt(98,10,tr('時間差','GAP','じさ'),7);txt(99,18,s.minGap+'-'+s.maxGap,8,amber);
 txt(98,28,tr('門','GATE','もん')+' '+s.window,7);txt(99,36,s.running&&s.gateUntil>s.clock?'+'+(s.gateUntil-s.clock):'0',8,glow);
 txt(98,46,tr('残り','LEFT','のこり'),7);for(let i=0;i<3;i++)box(99+i*8,54,6,4,i<s.attempts?amber:grid);
 if(s.phase||paused||cut){
  box(7,17,114,33,ink);box(7,17,114,1,light);box(7,49,114,1,light);
  const title=cut||s.phase===3?tr('時間切れ','TIME OVER','じかんぎれ'):paused?tr('一時停止','PAUSED','おやすみ'):s.phase===1?tr('信号到着！','SIGNALS DELIVERED!','しんごう とうちゃく！'):tr('実験終了','TEST FAILED','じっけん おわり');
  txt(15,24,title,10);txt(15,38,cut||s.phase===3?tr('終了','END','おわり'):paused?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A 再挑戦','A RETRY','A もういちど'),7,amber);
 }else if(!s.running&&notice===8){box(31,2,2,4,amber);}
}
