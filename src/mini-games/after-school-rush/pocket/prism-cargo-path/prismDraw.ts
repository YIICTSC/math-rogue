import type {PrismPalette,PrismScene,PrismState} from './prismCore';
export function drawPrism(c:CanvasRenderingContext2D,scene:PrismScene,s:PrismState|undefined,stage:number,open:number,best:number,lang:number,palette:PrismPalette,pause:boolean,cut:boolean){
 const p=palette==='pocket'?['#23372b','#c4d6a7','#758a61','#4c644b','#859e70','#304a35','#f1f8d6','#e2ebc4','#49614a','#a8bb89']:['#112a36','#738d82','#56716c','#314653','#298fa2','#114b6b','#ffffaa','#d6ffdf','#e69a52','#aef5fb'];
 const [bg,floor,grit,wall,water,wave,ray,white,wood,glass]=p;
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const text=(x:number,y:number,t:string,size=7,col=white)=>{c.fillStyle=col;c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(t,x,y);};
 const pick=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 function block(x:number,y:number){rect(x+1,y+1,6,6,wood);rect(x+2,y+2,4,1,white);rect(x+2,y+3,1,3,bg);rect(x+5,y+3,1,3,bg);rect(x+3,y+5,2,1,bg);}
 function mirror(x:number,y:number,back:boolean){rect(x+1,y+1,6,6,wall);for(let i=1;i<7;i++){rect(x+i,y+(back?i:7-i),1,1,white);if(i<6)rect(x+i+1,y+(back?i:7-i),1,1,glass);}}
 function cart(x:number,y:number,d:number){
  rect(x+2,y+1,4,6,bg);rect(x+1,y+2,6,4,bg);rect(x+2,y+2,4,4,glass);rect(x+3,y+3,2,2,white);
  const fx=[3,6,3,0][d],fy=[0,3,6,3][d];rect(x+fx,y+fy,d%2?2:2,d%2?2:2,ray);
 }
 function portal(x:number,y:number){rect(x+1,y,6,8,bg);rect(x+2,y+1,4,6,white);rect(x+3,y+2,2,4,water);rect(x+3,y+3,1,2,ray);}
 if(scene==='title'){
  text(8,5,pick('光台の水路工房','PRISM CARGO PATH','ひかりの こうぼう'),10);
  text(14,20,pick('光と鏡で資材を運ぶ','LIGHT • MIRROR • CARGO','ひかりで はこぶ'),8);
  for(let i=0;i<16;i++){rect(i*8,47,8,17,floor);if(i>6&&i<10){rect(i*8,47,8,17,water);rect(i*8+1,51,6,1,wave);}}
  rect(50,49,28,1,ray);cart(42,46,1);mirror(78,46,false);block(58,46);portal(108,46);
  text(22,34,pick('A つづき  B 案内','A START  B GUIDE','A はじめる B あんない'),7);
  return;
 }
 if(scene==='info'){
  text(5,3,pick('光台の操作案内','PRISM CARGO GUIDE','ひかりだいの あんない'),9);
  text(4,16,pick('十字で移動、Aで光','D-PAD MOVE • A LIGHT','じゅうじ いどう A ひかり'),7);
  text(4,28,pick('鏡で光を曲げて資材を橋に','BEND LIGHT TO BRIDGE','かがみで まげて はしに'),7);
  text(4,40,pick('Bで光路を見る','B PREVIEW LIGHT PATH','Bで ひかりを みる'),7);
  text(4,54,pick('A 続き  B 最初','A RESUME  B FIRST','A つづき B さいしょ'),7);return;
 }
 if(scene==='levels'||scene==='complete'){
  text(5,3,scene==='complete'?pick('全8水路を工事完了！','ALL 8 CANALS CLEAR!','8つ ぜんぶ クリア！'):pick('水路を選ぶ','SELECT CANAL','すいろを えらぶ'),9);
  for(let i=0;i<8;i++){
   const x=5+30*(i%4),y=18+17*Math.floor(i/4);rect(x,y,26,14,i===stage?water:wall);
   text(x+4,y+3,i<open?String(i+1):'?',8,i<open?white:grit);if(i<open)block(x+15,y+3);
  }
  text(5,54,pick('記録','BEST','きろく')+' '+best+'  A ▶',7);return;
 }
 if(!s)return;
 text(1,0,pick('橋','BRIDGE','はし')+' '+s.bridges+'/'+s.goal,7);text(77,0,pick('水路','CANAL','みち')+' '+(stage===8?'S':stage+1),7,ray);
 for(let i=0;i<s.grid.length;i++){
  const x=(i%16)*8,y=8+Math.floor(i/16)*8,t=s.grid[i];
  rect(x,y,8,8,floor);rect(x+(i*3)%7,y+(i*5)%7,1,1,grit);
  if(t===1){rect(x,y,8,8,wall);rect(x,y,8,1,grit);rect(x+3+(i%2),y+2,1,5,bg);rect(x,y+7,8,1,bg);}
  else if(t===2||t===3){
   rect(x,y,8,8,water);rect(x+1,y+2,4,1,wave);rect(x+5,y+3,2,1,wave);rect(x+2,y+6,4,1,wave);
   if(t===3){rect(x,y+1,8,6,wood);for(let a=0;a<8;a+=2)rect(x+a,y+1,1,6,bg);rect(x,y+1,8,1,white);rect(x,y+6,8,1,white);}
  }else if(t===4)block(x,y);
  else if(t===5||t===6)mirror(x,y,t===6);
  else if(t===7)portal(x,y);
  else if(t===8){rect(x,y,8,8,wall);for(let a=1;a<8;a+=3){rect(x+a,y+1,1,6,glass);rect(x+1,y+a,6,1,glass);}}
 }
 for(let i=0;i<s.trace.length;i++){
  const bits=s.trace[i];if(!bits)continue;const x=(i%16)*8+3,y=8+Math.floor(i/16)*8+3;
  for(let d=0;d<4;d++)if(bits&(1<<d)){
   const dx=[0,1,0,-1][d],dy=[-1,0,1,0][d];
   for(let a=0;a<=(d===0||d===3?3:4);a++)if(!s.preview||a%2===0)rect(x+dx*a,y+dy*a,1,1,ray);
  }
 }
 const x=(s.player%16)*8,y=8+Math.floor(s.player/16)*8;
 if(s.phase!==2)cart(x,y,s.face);else{rect(x+1,y+1,6,6,white);rect(x+2,y+2,4,4,wave);}
 if(s.phase||pause||cut){
  const title=cut?pick('時間切れ','TIME OVER','じかんぎれ'):pause?pick('一時停止','PAUSE','おやすみ'):s.phase===1?pick('水路開通！','CANAL CLEAR!','すいろ クリア！'):pick('水路に落ちた','WATER DROP','みずに おちた');
  rect(14,19,100,30,bg);rect(14,19,100,1,glass);rect(14,48,100,1,glass);text(22,24,title,9);
  const detail=cut||stage===8&&s.phase===2?pick('運搬終了','DELIVERY ENDED','はこび おわり'):pause?pick('A 再開','A RESUME','A つづき'):s.phase===1?pick('記録','SCORE','きろく')+' '+s.score:pick('A もう一度','A RETRY','A もういちど');
  text(22,38,detail,7,ray);
 }
}
