import {bot,type StackState,type Palette,type Scene} from './stackCore';
const themes={original:['#e2ebd6','#b7c9aa','#8fa68f','#24423b','#436e81','#ae633c','#efe6ab','#638b6c'],pocket:['#e7e9db','#b7bcb0','#838c7f','#26312a','#4d6155','#69776a','#d4d7c6','#879b8e']};
const C={
 title:[['かさね跳びの','風球試験'],['STACK LEAP','RELAY'],['かさねとびの','ふうきゅうしけん']],
 select:['試験場','COURSE','しけんじょう'],open:['A 開始','A START','A はじめる'],pick:['A 開始 B 戻る','A START B BACK','A はじめる B もどる'],
 gate:['風球','BALL','ふうきゅう'],team:['仲間','TEAM','なかま'],ready:['準備','GET READY','じゅんび'],rest:['次の風球','NEXT BALL','つぎの ふうきゅう'],
 low:['低い風球','LOW BALL','ひくい ふうきゅう'],high:['高い風球','HIGH BALL','たかい ふうきゅう'],
 stacked:['仲間が足場！','TEAM SUPPORT!','なかまが あしば！'],jump:['A 今だ！','A LEAP NOW!','A いまだ！'],
 preview:['B 風球を見る','B INSPECT','B かくにん'],bound:['単独の限界','SOLO LIMIT','ひとりの げんかい'],
 win:['試験成功！','RELAY CLEAR!','しけん クリア！'],fail:['仲間が足りない','TOO FEW LEFT','なかまが たりない'],alllost:['全員リタイア','ALL RETIRED','ぜんいん おやすみ'],
 timeout:['時間切れ','TIME OVER','じかんぎれ'],complete:['全8試験達成！','ALL 8 COMPLETE!','ぜんぶ クリア！'],
 pause:['一時停止','PAUSE','おやすみ'],next:['A 次へ / B 一覧','A NEXT / B LIST','A つぎ / B えらぶ'],retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ'],
 record:['記録','BEST','きろく']
} as const;
const names=[['そよかぜ','Breeze','そよかぜ'],['風向き','Windward','かざむき'],['雲の影','Cloudshade','くもの かげ'],['小高い丘','Hillocks','こだかい おか'],['風の庭','Gust garden','かぜの にわ'],['観測台','Lookout','かんそくだい'],['追い風','Tailwind','おいかぜ'],['風の塔','Wind tower','かぜの とう']];
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function txt(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,size=8,align:CanvasTextAlign='left',max=126){c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y,max);}
function robot(c:CanvasRenderingContext2D,x:number,feet:number,kind:number,p:readonly string[],linked:boolean){
 const y=Math.round(feet)-10;
 // Two independently drawn weather-study robots; silhouette communicates role without color.
 rect(c,x-2,y+1,5,7,p[3]);rect(c,x-1,y+2,3,4,kind?p[4]:p[5]);rect(c,x-1,y+3,1,1,p[6]);rect(c,x+1,y+3,1,1,p[6]);
 if(kind){rect(c,x,y-1,1,2,p[3]);rect(c,x-1,y-1,3,1,p[4]);}
 else{rect(c,x-2,y,5,1,p[3]);rect(c,x,y+5,1,1,p[6]);}
 rect(c,x-2,y+8,2,2,p[3]);rect(c,x+1,y+8,2,2,p[3]);
 if(linked){rect(c,x-2,y+9,5,1,p[6]);}
}
export function drawStack(c:CanvasRenderingContext2D,scene:Scene,s:StackState|undefined,stage:number,open:number,best:number,record:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const p=themes[palette],tr=(k:Exclude<keyof typeof C,'title'>)=>C[k][lang],floor=54;
 c.imageSmoothingEnabled=false;rect(c,0,0,128,64,p[0]);
 if(scene!=='field'||!s){
  // Original silhouettes, no upstream title/layout.
  for(let i=0;i<128;i+=7)rect(c,i,52+(i%3),5,1,p[2]);rect(c,0,54,128,4,p[7]);
  if(scene==='title'){
   txt(c,C.title[lang][0],64,3,p[3],11,'center');txt(c,C.title[lang][1],64,15,p[3],11,'center');
   robot(c,41,49,0,p,false);robot(c,45,39,1,p,true);robot(c,53,49,0,p,false);robot(c,57,39,1,p,true);
   rect(c,80,28,8,26,p[3]);rect(c,82,30,4,22,p[2]);for(let y=33;y<51;y+=5)rect(c,81,y,6,2,p[6]);
   txt(c,tr('open'),64,55,p[3],8,'center');return;
  }
  if(scene==='complete'){txt(c,tr('complete'),64,9,p[3],12,'center');txt(c,tr('record')+' '+best,64,28,p[3],10,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;}
  txt(c,tr('select')+' '+(stage+1)+'/8',64,3,p[3],9,'center');
  for(let i=0;i<8;i++){const x=6+i*15;rect(c,x,17,12,12,i===stage?p[3]:p[2]);txt(c,i<open?String(i+1):'·',x+6,19,i===stage?p[6]:p[3],8,'center');}
  txt(c,names[stage][lang],64,32,p[3],9,'center');txt(c,tr('record')+' '+record,64,43,p[3],8,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;
 }
 // Everything relevant to clearance and support is driven directly by core fields.
 rect(c,0,0,128,10,p[3]);txt(c,tr('gate')+' '+Math.min(2,s.gate+1)+'/2',2,1,p[6],7,'left',61);
 txt(c,tr('team')+' '+s.alive+'/'+s.quota,126,1,p[6],7,'right',59);
 for(let x=0;x<128;x+=16){rect(c,x,45+(x/16+stage)%3,9,1,p[1]);rect(c,x+4,47,1,7,p[1]);}
 rect(c,0,floor,128,4,p[7]);for(let x=0;x<128;x+=4)rect(c,x,floor+1,2,1,p[3]);
 const bound=floor-Math.ceil(s.isolatedMax/4);
 if(s.gate===1||s.preview){for(let x=30;x<127;x+=4)rect(c,x,bound,2,1,p[2]);txt(c,tr('bound'),1,bound-7,p[3],6,'left',31);}
 if(!s.delay){
  const x=Math.round(s.gateX/4),h=Math.ceil(s.gateHeight/4);
  // Inflated rolling wind capsule, with a rotating striped seam. Its
  // 7-pixel collision width and real native height remain visibly readable.
  rect(c,x-2,floor-h,5,1,p[3]);rect(c,x-3,floor-h+1,7,1,p[3]);
  rect(c,x-4,floor-h+2,9,Math.max(1,h-4),p[3]);
  rect(c,x-3,floor-2,7,1,p[3]);rect(c,x-2,floor-1,5,1,p[3]);
  rect(c,x-2,floor-h+2,5,Math.max(1,h-4),s.gate?p[5]:p[4]);
  for(let y=floor-h+3;y<floor-2;y++){const seam=((y+s.age)%6+6)%6;if(seam<2){rect(c,x-2,y,5,1,p[6]);if(seam===1)rect(c,x+1,y,2,1,p[2]);}}
  rect(c,x-6,floor,12,1,p[2]);
  if(x>8){rect(c,x-8,floor-3,3,1,p[3]);rect(c,x-8,floor-4,1,3,p[3]);}
 }
 for(const i of [0,1,2,3].sort((a,b)=>bot(s,a,'Feet')-bot(s,b,'Feet'))){
  const x=Math.round(bot(s,i,'X')/4),y=floor-Math.round(bot(s,i,'Feet')/4);
  if(!bot(s,i,'Alive')){rect(c,x-2,floor-2,5,1,p[2]);continue;}
  robot(c,x,y,bot(s,i,'Kind'),p,bot(s,i,'Support')>=0);
  if(bot(s,i,'Support')>=0){const j=bot(s,i,'Support'),bx=Math.round(bot(s,j,'X')/4);rect(c,Math.min(x,bx),y,Math.abs(x-bx)+1,1,p[3]);}
 }
 let label=s.preview?tr('preview'):s.ready?tr('ready')+' '+Math.ceil(s.ready/20):s.delay?tr('rest'):s.hint?tr('jump'):s.supportCount?tr('stacked'):s.gate?tr('high'):tr('low');
 rect(c,0,58,128,6,p[1]);txt(c,label,64,57,p[3],7,'center');
 if(cut||pause||s.phase){
  rect(c,12,18,104,29,p[0]);rect(c,12,18,104,2,p[3]);rect(c,12,45,104,2,p[3]);
  const t=cut?tr('timeout'):pause?tr('pause'):s.phase===1?tr('win'):s.reason===3?tr('timeout'):s.reason===1?tr('alllost'):tr('fail');
  txt(c,t,64,22,p[3],10,'center',98);
  txt(c,tr('team')+' '+s.alive+' / '+s.quota,64,34,p[3],8,'center',98);
  if(!cut&&!pause&&s.stage!==8){rect(c,0,58,128,6,p[1]);txt(c,s.phase===1?tr('next'):tr('retry'),64,57,p[3],6,'center');}
 }
}
