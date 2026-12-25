import type {RotaryPalette,RotaryScene,RotaryState} from './rotaryCore';
export function drawRotary(c:CanvasRenderingContext2D,scene:RotaryScene,s:RotaryState|undefined,stage:number,open:number,best:number,lang:number,palette:RotaryPalette,paused:boolean,cut:boolean,notice:number){
 const colors=palette==='pocket'?['#25382a','#4b684a','#78976b','#a7bc88','#e6f0c8','#c1df94','#f3f6d8','#6f9467']:['#171f3f','#344766','#596c97','#96bdbe','#e7f4dc','#efc775','#fff4bc','#75d9d1'];
 const [ink,beam,tower,soft,light,amber,white,glow]=colors;
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,t:string,n=7,col=light)=>{c.font=n+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillStyle=col;c.fillText(t,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const line=(x:number,y:number,xx:number,yy:number,col:string)=>{let a=Math.round(x),b=Math.round(y);const u=Math.round(xx),v=Math.round(yy),dx=Math.abs(u-a),dy=-Math.abs(v-b),sx=a<u?1:-1,sy=b<v?1:-1;let e=dx+dy;while(true){box(a,b,1,1,col);if(a===u&&b===v)break;const d=2*e;if(d>=dy){e+=dy;a+=sx;}if(d<=dx){e+=dx;b+=sy;}}};
 function hook(x:number,y:number,kind:number,flash=false){
  // Actual pin centre is the central pixel; shape distinguishes target and visited.
  if(kind===2){
   box(x-3,y-2,7,5,ink);box(x-2,y-3,5,7,ink);box(x-1,y-3,3,1,amber);box(x-3,y-1,1,3,amber);box(x+3,y-1,1,3,amber);box(x-1,y+3,3,1,amber);box(x,y,1,1,white);
   if(flash){box(x-4,y-4,2,1,white);box(x+3,y-4,2,1,white);}
  }else if(kind===1){box(x-2,y-2,5,5,beam);box(x-1,y-1,3,3,glow);box(x,y,1,1,ink);}
  else{box(x-2,y-1,5,3,tower);box(x-1,y-2,3,5,tower);box(x,y,1,1,soft);}
 }
 function pod(x:number,y:number,falling=false){
  box(x-4,y-3,9,7,ink);box(x-3,y-4,7,9,ink);
  box(x-3,y-3,7,7,soft);box(x-2,y-2,5,4,beam);box(x-1,y-1,3,2,white);box(x+2,y-2,1,4,glow);
  box(x-4,y+1,2,3,light);box(x+3,y+1,2,3,light);box(x-1,y+4,3,1,amber);
  if(falling){box(x-2,y-7,1,2,amber);box(x+3,y-9,1,3,amber);}
 }
 c.imageSmoothingEnabled=false;box(0,0,128,64,ink);
 if(scene==='title'){
  txt(5,3,tr('回転ケーブルの観測塔','ROTARY ANCHOR','かいてん ケーブル'),9);
  txt(6,15,tr('光の係留点をつなぐ','REACH THE NEXT PIN','つぎの かなぐへ'),7);
  box(6,28,116,24,beam);line(18,49,109,49,tower);line(28,30,28,49,tower);line(94,30,94,49,tower);
  pod(47,43);line(47,43,73,31,white);hook(73,31,2,true);hook(96,43,0);txt(7,56,tr('A はじめる B 説明','A START  B GUIDE','A はじめる B せつめい'),7);return;
 }
 if(scene==='guide'){
  txt(4,2,tr('回転ケーブルで登る','ROTARY ASCENT','ケーブルで のぼる'),9);
  pod(16,25);line(16,25,36,19,white);hook(36,19,2,true);txt(45,16,tr('A長押しで伸ばす','HOLD A TO REACH','Aで のばす'),7);
  hook(16,36,1);pod(32,30);txt(45,30,tr('先端が触れて乗継','TOUCH TO TRANSFER','ふれて のりつぐ'),7);
  pod(21,53,true);txt(45,44,tr('外れたら落下','MISS: FALL','はずすと おちる'),7);txt(98,56,'A ▶',7);return;
 }
 if(scene==='levels'||scene==='complete'){
  txt(5,3,scene==='complete'?tr('全観測塔を踏破！','ALL 8 TOWERS CLEAR!','ぜんぶ クリア！'):tr('観測塔を選ぶ','SELECT TOWER','とうを えらぶ'),9);
  for(let i=0;i<8;i++){const x=5+30*(i%4),y=18+17*Math.floor(i/4);box(x,y,26,14,i===stage?tower:beam);txt(x+3,y+3,i<open?String(i+1):'?',8,i===stage?white:light);if(i<open){line(x+17,y+11,x+22,y+3,soft);hook(x+22,y+3,1);}}
  txt(5,55,tr('記録','BEST','きろく')+' '+best+'  A ▶',7);return;
 }
 if(!s)return;
 const yy=(h:number)=>58-h+s.camera;
 c.save();c.beginPath();c.rect(0,9,98,55);c.clip();
 box(0,9,98,55,beam);box(9,9,80,55,ink);
 // Original observatory panels, stars, and lattice. Absolute height drives parallax.
 for(let i=0;i<24;i++){const px=13+(17*i+7)%71,y=10+((i*13+s.camera)%53);box(px,y,i%4===0?2:1,1,tower);}
 for(const side of [5,91]){box(side,9,3,55,tower);for(let h=s.camera-8;h<s.camera+50;h++)if(h%14===0){const y=yy(h);line(side,y,side===5?11:85,y-6,tower);line(side,y+1,side+3,y+1,soft);}}
 for(let i=0;i<s.pins.length;i++){
  const pin=s.pins[i],y=yy(pin.h);if(y<3||y>70)continue;
  const kind=i===s.anchor+1?2:i<=s.anchor?1:0;
  const side=pin.x<48?8:90;for(let x=Math.min(pin.x,side);x<Math.max(pin.x,side);x+=3)box(x,y,1,1,tower);
  hook(pin.x,y,kind,s.hint>0);
  if(i===s.goal){box(pin.x-2,y-7,5,1,amber);box(pin.x-1,y-8,3,1,amber);}
 }
 const py=yy(s.height),ty=yy(s.tipHeight);
 if(s.mode!==2){
  if(s.hint)for(const [x,y] of [[s.x-6,py],[s.x+6,py],[s.x,py-6],[s.x,py+6]])box(x,y,1,1,amber);
  line(s.x,py,s.tipX,ty,s.mode===1?white:soft);
  box(s.tipX-1,ty-1,3,3,s.mode===1?amber:light);box(s.tipX,ty,1,1,ink);
 }
 pod(s.x,py,s.mode===2);
 if(notice===1){box(s.x-5,py-7,1,1,white);box(s.x+5,py-8,1,1,white);box(s.x,py-10,1,1,amber);}
 c.restore();
 box(0,0,128,9,ink);txt(2,0,tr('係留','PIN','かなぐ')+' '+s.anchor+'/'+s.goal,7);
 if(notice===1)txt(48,0,tr('乗継！','LINK!','つながった！'),7,glow);
 else if(s.mode===2)txt(49,0,tr('落下','FALL','おちる'),7,amber);
 else if(s.hint)txt(49,0,tr('Aで伸ばす','HOLD A','Aで のばす'),7,white);
 box(98,9,30,55,ink);txt(100,10,tr('高度','ALT','たかさ'),7);txt(100,18,String(s.height),8,white);
 txt(100,29,tr('長さ','LINE','ながさ'),7);box(101,38,24,3,beam);box(101,38,Math.max(0,Math.floor(24*s.length/s.maximum)),3,amber);
 const mode=s.mode===1?tr('伸びる','REACH','のばす'):s.mode===2?tr('落下','FALL','おちる'):s.lock?tr('離す','LET GO','はなす'):s.hint?tr('長押し','HOLD A','ながく A'):tr('待つ','WAIT','まつ');
 txt(100,44,mode,7,s.hint||s.mode===1?white:light);
 txt(100,54,s.trial&&!s.untimed?String(Math.ceil(s.left*0.08))+'s':String(s.score),7,glow);
 if(s.phase||paused||cut){
  box(7,17,114,33,ink);box(7,17,114,1,light);box(7,49,114,1,light);
  const title=cut||s.phase===3?tr('時間切れ','TIME OVER','じかんぎれ'):paused?tr('一時停止','PAUSED','おやすみ'):s.phase===1?tr('観測塔到達！','TOWER REACHED!','とうに ついた！'):tr('落下！','FELL!','おちた！');
  txt(15,24,title,10);txt(15,38,cut||s.phase===3?tr('終了','END','おわり'):paused?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A 再挑戦','A RETRY','A もういちど'),7,amber);
 }
}
