import { W,H,TURN,label,names,type FanState,type Field,type Lang,type Palette,type RecordSave } from './fanCore';
export const copy={
 title:['温室の扇戸回廊','Fan Door Conservatory','おんしつの おうぎど かいろう'],
 stage:['コース選択','Choose a route','コースを えらぶ'],
 intro:['扇戸を開けて、2つの苗を育苗棚へ。','Open the shutters and bring both seedlings to their shelves.','おうぎどを あけて、なえを ふたつ たなへ。'],
 play:['A：コースを選ぶ','A: Choose a route','A：コースを えらぶ'],
 choose:['十字でコース選択・Aで開始','D-pad: select · A: start','じゅうじで えらぶ・Aで はじめる'],
 route:['温室の道','Greenhouse route','おんしつの みち'],
 count:['苗','Trays','なえ'], locks:['駆動','Motor','モーター'],
 moving:['扉の周りを空けて待とう','Keep clear while the door turns','とびらの そばを あけて まとう'],
 blocked:['扇戸が物に当たった！ 反対にも回せる','Something blocks the swing. Try the other direction.','とびらが つかえた！ はんたいに まわせる'],
 console:['A：右回り　B：左回り','A: clockwise   B: counterclockwise','A：みぎまわり　B：ひだりまわり'],
 lift:['B：苗を持つ','B: Pick up the seedling','B：なえを もつ'],
 plant:['B：同じ印の棚に届ける','B: Deliver to the matching shelf','B：おなじ しるしの たなへ'],
 carry:['同じ印のある棚を探そう','Find the shelf with the matching mark','おなじ しるしの たなを さがそう'],
 guide:['扉の前では、足元の操作台を探そう','Find the floor control for each shutter','とびらの まえでは そうさだいを さがそう'],
 clear:['苗を2つ届けた！','Both seedlings delivered!','なえを ふたつ とどけた！'],
 lost:['モーターが停止した','The motor shut down','モーターが とまった'],
 timeout:['時間切れ','Time over','じかんぎれ'],
 done:['全8コース達成！','All eight routes cleared!','ぜんぶの コースを クリア！'],
 next:['A：次のコース　B：選択','A: next route   B: routes','A：つぎの コース　B：えらぶ'],
 retry:['A：やり直す　B：選択','A: retry   B: routes','A：やりなおす　B：えらぶ'],
 paused:['一時停止','Paused','いちじていし'],
 loading:['温室を読み込み中','Loading the conservatory','おんしつを よみこみちゅう'],
 failed:['温室を開けませんでした','Could not open the conservatory','おんしつを ひらけなかった'],
 reload:['再読み込み','Reload','もういちど よみこむ'],
 controls:['扇戸回廊の操作','Conservatory controls','おうぎど かいろうの そうさ'],
 help:['十字：移動。台でA：右回り・B：左回り。苗と棚ではBで持つ・届ける。','D-pad: move. On a switch, A turns right and B turns left. Elsewhere B picks up or delivers seedlings.','じゅうじ：いどう。だいでA：みぎ、B：ひだりまわり。なえと たなではBで もつ・とどける。'],
 infinity:['時間制限なし','Untimed','じかんせいげん なし'],
 back:['戻る','Back','もどる'],
 sound:['ゲーム音','Game sound','ゲームのおと'],
 source:['出典','Source','しゅってん'],
 build:['ビルド','Build','ビルド'],
} as const satisfies Record<string,Lang>;
const color={bg:'#0f2424',header:'#1e4240',stone:'#1d3836',stoneL:'#2c4c47',floor:'#3b5950',floorL:'#4e6d60',paper:'#f1efc8',light:'#f7d181',frame:'#89a897',dark:'#182c29',fern:'#b8d883',teal:'#8ce0ce',door0:'#d8af69',door1:'#85bdc0',error:'#f0a483',glass:'#4b7c6c'};
const mono={bg:'#161d1c',header:'#363e3a',stone:'#292f2c',stoneL:'#3b4440',floor:'#4e5950',floorL:'#66736a',paper:'#f1f0dc',light:'#ededbb',frame:'#b0b7ad',dark:'#202522',fern:'#d4dabe',teal:'#dfe5dd',door0:'#c2c7b4',door1:'#a7b6ab',error:'#f5eddb',glass:'#64766a'};
const dx=26,dy=35,tw=22,th=15;
export type Scene='title'|'route'|'field'|'done';
export function paintFan(c:CanvasRenderingContext2D,scene:Scene,s:FanState|undefined,f:Field|undefined,stage:number,record:RecordSave,lang:string,palette:Palette,paused:boolean,short:boolean){
 const P=palette==='pocket'?color:mono;
 const L=(key:keyof typeof copy)=>label(copy[key],lang);
 const R=(x:number,y:number,w:number,h:number,fill:string)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const S=(str:string,x:number,y:number,size:number,fill=P.paper,align:CanvasTextAlign='left',max=362)=>{
  c.fillStyle=fill;c.textBaseline='middle';c.textAlign=align;c.font='bold '+size+'px "Noto Sans CJK JP",system-ui,sans-serif';c.fillText(str,x,y,max);
 };
 const line=(x:number,y:number,a:number,b:number,ink:string,width=1)=>{c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();};
 const at=(i:number)=>({x:dx+i%W*tw+tw/2,y:dy+Math.floor(i/W)*th+th/2});
 const icon=(i:number,x:number,y:number,fill:string,scale=1)=>{
  c.fillStyle=fill;c.beginPath();
  if(i===0){c.moveTo(x,y-5*scale);c.lineTo(x+5*scale,y);c.lineTo(x,y+5*scale);c.lineTo(x-5*scale,y);c.closePath();}
  else c.arc(x,y,4.6*scale,0,Math.PI*2);
  c.fill();
 };
 c.imageSmoothingEnabled=false;R(0,0,384,192,P.bg);
 if(scene!=='field'||!s||!f){
  for(let i=0;i<26;i++){R(13+i*14,(i*29+13)%184,3,3,i%4===0?P.frame:P.stone);}
  R(38,27,308,136,P.header);line(38,27,346,27,P.frame,2);line(38,163,346,163,P.frame,2);
  if(scene==='title'){
   for(let g=0;g<2;g++){const x=171+g*41;line(x,59,x+(g?14:-14),48,g?P.door1:P.door0,5);icon(g,x,59,P.light,1.2);}
   S(L('title'),192,88,21,P.paper,'center',283);S(L('intro'),192,113,11,P.fern,'center',284);S(L('play'),192,142,12,P.light,'center');
  }else if(scene==='route'){
   S(L('stage'),192,49,16,P.paper,'center');S(stage+' / 8   '+label(names[stage],lang),192,88,16,P.light,'center',276);
   for(let i=1;i<=8;i++)R(100+24*(i-1),108,16,5,i===stage?P.light:i<=record.open?P.fern:P.stone);
   S(L('choose'),192,138,11,P.paper,'center');
  }else{S(L('done'),192,81,21,P.fern,'center',278);S('BEST '+record.best,192,114,14,P.paper,'center');}
  return;
 }
 R(0,0,384,32,P.header);line(0,31,384,31,P.frame,1);
 S(short?L('title'):L('route')+' '+stage+'/8',10,9,11,P.paper,'left',177);
 S(label(names[s.stage],lang),10,23,10,P.fern,'left',177);
 S(L('count'),198,9,9,P.paper,'left',37);
 for(let i=0;i<2;i++)icon(i,241+i*16,9,s.planted&(1<<i)?P.fern:s.held===i+1?P.light:P.stoneL,.85);
 S(L('locks'),198,23,9,P.paper,'left',43);
 for(let i=0;i<3;i++)R(248+8*i,21,6,4,i<3-s.strain?P.door0:P.stone);
 S(s.phase===3?'0s':s.time?Math.ceil(s.time/10)+'s':'∞',360,16,14,P.light,'center',31);
 for(let i=0;i<W*H;i++){
  const {x,y}=at(i), left=x-tw/2, top=y-th/2, row=Math.floor(i/W), col=i%W;
  R(left,top,tw-1,th-1,f.cells[i]?(row+col)%2?P.floor:P.floorL:P.stone);
  if(!f.cells[i]){R(left+2,top+3,tw-5,2,P.stoneL);R(left+3,top+9,tw-8,1,P.stoneL);}
  else if((row*7+col)%9===0){R(left+3,top+3,2,2,P.frame);R(left+6,top+6,1,3,P.glass);}
 }
 for(let i=0;i<2;i++){
  const seed=at(f.markers[i]),shelf=at(f.markers[i+2]),plantColor=i?P.teal:P.fern;
  R(shelf.x-8,shelf.y-5,16,11,P.dark);R(shelf.x-6,shelf.y+4,12,1,plantColor);icon(i,shelf.x,shelf.y-1,s.planted&(1<<i)?plantColor:P.frame,.85);
  if(s.held!==i+1&&!(s.planted&(1<<i))){R(seed.x-7,seed.y-5,14,11,P.dark);icon(i,seed.x,seed.y,plantColor);}
 }
 s.gates.forEach((g,i)=>{
  const o=at(g.pivot),switchAt=at(g.pad),ink=i?P.door1:P.door0;
  R(switchAt.x-8,switchAt.y-5,16,11,P.dark);
  R(switchAt.x-7,switchAt.y+4,14,1,ink);S(i?'Ⅱ':'Ⅰ',switchAt.x,switchAt.y,9,ink,'center');
  if(s.active===i&&g.corner>=0){const q=at(g.corner);R(q.x-10,q.y-6,19,12,P.glass);}
  const a=(g.angle+(s.active===i?g.turn*(1-s.left/TURN):0))*Math.PI/2-Math.PI/2;
  const end={x:o.x+tw*Math.cos(a),y:o.y+th*Math.sin(a)};
  line(o.x,o.y,end.x,end.y,P.dark,8);line(o.x,o.y,end.x,end.y,ink,5);
  R(end.x-2,end.y-2,4,4,P.light);R(o.x-4,o.y-4,8,8,P.dark);R(o.x-2,o.y-2,4,4,ink);
 });
 if((s.event===4||s.event===7)&&s.square>=0){const x=at(s.square);line(x.x-4,x.y-4,x.x+4,x.y+4,P.error,2);line(x.x+4,x.y-4,x.x-4,x.y+4,P.error,2);}
 const me=at(s.pos);R(me.x-7,me.y-6,14,12,P.dark);R(me.x-6,me.y-5,12,9,P.light);R(me.x-4,me.y+4,8,2,P.paper);
 if(s.held)icon(s.held-1,me.x,me.y,s.held===1?P.fern:P.teal,.72);
 else {R(me.x-3,me.y-3,2,2,P.dark);R(me.x+2,me.y-3,2,2,P.dark);}
 R(0,173,384,19,P.header);
 const clue=s.event===4||s.event===7?'blocked':s.active>=0?'moving':s.gates.some(g=>g.pad===s.pos)?'console':
  s.held&&f.markers[1+s.held]===s.pos?'plant':s.held?'carry':(f.markers[0]===s.pos&&!(s.planted&1))||(f.markers[1]===s.pos&&!(s.planted&2))?'lift':'guide';
 S(L(clue),192,183,10,s.event===4?P.error:P.paper,'center',362);
 if(s.phase||paused){
  R(37,62,310,64,P.dark);line(37,62,347,62,s.phase===1?P.fern:P.error,2);
  S(L(paused?'paused':s.phase===1?'clear':s.phase===2?'lost':'timeout'),192,86,17,P.paper,'center',293);
  S(paused?'MENU / B':short?(s.phase===1?'✓':'×'):L(s.phase===1?'next':'retry'),192,110,11,P.light,'center',293);
 }
}
