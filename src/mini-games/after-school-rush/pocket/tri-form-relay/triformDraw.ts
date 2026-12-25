import type {TriPalette,TriScene,TriState} from './triformCore';
export function drawTri(c:CanvasRenderingContext2D,scene:TriScene,s:TriState|undefined,stage:number,open:number,best:number,lang:number,palette:TriPalette,pause:boolean,cut:boolean){
 const p=palette==='pocket'?['#213627','#a6bd87','#536f4d','#7e9a64','#354d39','#eff5d5','#c6d7a6','#8aa674','#dce9bd']:['#203752','#8bcfc7','#396b65','#57988a','#2e475c','#fff1bf','#efb05c','#d5a6ec','#80e1ec'];
 const [bg,sky,earth,grass,deep,white,roll,spring,sail]=p,colors=[roll,spring,sail];
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const text=(x:number,y:number,t:string,size=7,col=white)=>{c.fillStyle=col;c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(t,x,y);};
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 function symbol(x:number,y:number,f:number,col=colors[f]){
  if(f===0){rect(x+1,y+1,5,5,col);rect(x+2,y+2,3,3,deep);rect(x+3,y+3,1,1,white);}
  else if(f===1){rect(x+3,y,1,1,col);rect(x+2,y+1,3,2,col);rect(x+1,y+3,5,2,col);rect(x,y+5,7,1,col);}
  else{rect(x+2,y+1,3,5,col);rect(x+1,y+2,5,3,col);rect(x+3,y+3,1,1,deep);}
 }
 function robot(x:number,y:number,f:number){
  const col=colors[f];
  if(f===0){
   rect(x+1,y+1,6,5,deep);rect(x+2,y+2,4,3,col);rect(x+4,y+2,1,1,white);rect(x+1,y+6,2,2,white);rect(x+5,y+6,2,2,white);
  }else if(f===1){
   rect(x+2,y,4,4,deep);rect(x+3,y+1,2,2,col);rect(x+4,y+1,1,1,white);rect(x+2,y+4,4,1,col);rect(x+3,y+5,3,1,col);rect(x+2,y+6,4,1,col);rect(x+1,y+7,6,1,white);
  }else{
   rect(x+2,y+1,4,5,deep);rect(x+3,y+2,2,3,col);rect(x+4,y+2,1,1,white);rect(x,y+3,2,2,col);rect(x+6,y+1,2,3,col);rect(x+1,y+5,6,1,white);
  }
 }
 if(scene==='title'){
  text(8,5,tr('三形態ロボの採集便','TRI-FORM RELAY','さんけいたい ロボ'),10);
  text(13,20,tr('形を変えて谷と門へ','CHANGE • LEAP • GLIDE','かたちを かえて'),8);
  rect(0,49,128,15,earth);rect(0,48,128,2,grass);
  robot(22,40,0);robot(60,38,1);robot(98,36,2);symbol(30,35,0);symbol(68,32,1);symbol(106,30,2);
  text(15,55,tr('A はじめる B 案内','A START  B GUIDE','A はじめる B あんない'),7);return;
 }
 if(scene==='info'){
  text(5,2,tr('形態を使い分けよう','THREE FORMS','かたちを つかおう'),9);
  for(let f=0;f<3;f++){robot(7,17+12*f,f);text(19,17+12*f,[tr('四角：低い門','ROLL • LOW GATE','しかく：ひくい もん'),tr('ばね：高い足場','SPRING • HIGH LEDGE','ばね：たかい あしば'),tr('翼：長い谷','SAIL • LONG GAP','つばさ：ながい たに')][f],7);}
  text(5,55,tr('A 続き B 最初','A RESUME B FIRST','A つづき B さいしょ'),7);return;
 }
 if(scene==='levels'||scene==='complete'){
  text(5,3,scene==='complete'?tr('全8コースを踏破！','ALL 8 ROUTES CLEAR!','8つ ぜんぶ クリア！'):tr('採集コースを選ぶ','SELECT ROUTE','みちを えらぶ'),9);
  for(let i=0;i<8;i++){const x=5+30*(i%4),y=18+17*Math.floor(i/4);rect(x,y,26,14,i===stage?grass:deep);text(x+4,y+3,i<open?String(i+1):'?',8,i<open?white:earth);if(i<open)symbol(x+15,y+3,i%3);}
  text(5,54,tr('記録','BEST','きろく')+' '+best+'  A ▶',7);return;
 }
 if(!s)return;
 const camera=Math.max(0,Math.min(s.width-16,s.x-5));
 rect(0,8,128,56,sky);
 for(let i=0;i<8;i++){const xx=(i*29-Math.floor(camera*2)+232)%232;rect(xx,24+(i%3)*6,18,40,grass);rect(xx+3,22+(i%3)*6,12,2,grass);}
 rect(0,56,128,8,deep);
 for(let i=0;i<16;i++){
  const x=i*8,k=camera+i;if(k>=s.width)continue;const h=s.floor[k],fy=56-8*h;
  if(h>=0){rect(x,fy,8,64-fy,earth);rect(x,fy,8,2,grass);for(let q=fy+3;q<64;q+=4)rect(x+(k*3+q)%7,q,2,1,deep);}
  else{rect(x,56,8,8,deep);rect(x+(k%2)*2,61,4,1,grass);}
  if(s.gate[k]){
   const f=(s.gate[k]-1)%3,passed=s.gate[k]>3;
   rect(x,Math.max(10,fy-18),1,Math.min(18,fy-10),passed?grass:deep);rect(x+7,Math.max(10,fy-18),1,Math.min(18,fy-10),passed?grass:deep);
   rect(x,fy-18,8,2,passed?grass:deep);symbol(x,fy-15,f,passed?deep:colors[f]);if(f===0)rect(x,fy-9,8,1,deep);
  }
  if(s.item[k])symbol(x,fy-7,s.item[k]-1);
  if(k===s.width-2){rect(x,fy-14,8,14,deep);rect(x+1,fy-13,6,12,white);rect(x+2,fy-11,4,8,grass);}
 }
 const px=(s.x-camera)*8,py=Math.min(58,48-s.y*8);
 if(s.phase===2){rect(px+1,Math.min(py,58),6,5,white);rect(px+2,Math.min(py+1,59),4,3,deep);}
 else robot(px,py,s.form);
 if(s.form===2&&!s.ground&&s.glide>0){rect(px-2,py+5,2,1,white);rect(px-4,py+7,3,1,white);}
 rect(0,0,128,8,bg);symbol(0,0,s.form);
 text(9,0,[tr('四角','ROLL','しかく'),tr('ばね','SPRING','ばね'),tr('翼','SAIL','つばさ')][s.form],7);
 text(51,0,tr('品','ITEM','ひん')+' '+s.collected+'/'+s.goal,7);
 text(91,0,tr('門','GATE','もん')+' '+s.gates+'/'+s.gateGoal,7);
 if(s.phase||pause||cut){
  const title=cut?tr('時間切れ','TIME OVER','じかんぎれ'):pause?tr('一時停止','PAUSE','おやすみ'):s.phase===1?tr('採集完了！','RELAY CLEAR!','さいしゅう クリア！'):tr('谷に落ちた','FELL INTO GAP','たにに おちた');
  rect(14,19,100,30,bg);rect(14,19,100,1,white);rect(14,48,100,1,white);text(22,24,title,9);
  const detail=cut||stage===8&&s.phase===2?tr('採集終了','RELAY ENDED','さいしゅう おわり'):pause?tr('A 再開','A RESUME','A つづき'):s.phase===1?tr('記録','SCORE','きろく')+' '+s.score:tr('A もう一度','A RETRY','A もういちど');
  text(22,38,detail,7,sail);
 }
}
