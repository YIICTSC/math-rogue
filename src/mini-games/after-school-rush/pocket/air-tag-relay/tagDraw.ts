import {rival,type TagState,type Palette,type Scene} from './tagCore';
const themes={original:['#dcebd8','#bbd1bb','#94b19d','#253d36','#356f87','#b66e3b','#f2e5ad','#866a98'],pocket:['#e5e8d9','#c0c6b7','#93a093','#26352f','#4b665c','#8b9c8d','#e0e3d0','#647a6c']};
const C={
 title:[['紙風球の','高さ比べ'],['AIR TAG','RELAY'],['かみふうきゅうの','たかさくらべ']],
 select:['試験場','COURSE','しけんじょう'],open:['A 開始','A START','A はじめる'],pick:['A 開始 B 戻る','A START B BACK','A はじめる B もどる'],
 wind:['風','WIND','かぜ'],tries:['機会','TRY','きかい'],marks:['印','MARK','しるし'],
 ready:['準備','GET READY','じゅんび'],inspect:['B 風を確認','B INSPECT','B かくにん'],rise:['A で浮く','A TAP TO RISE','Aで うく'],tag:['上からタッチ！','HIGH TAG!','うえから タッチ！'],
 drop:['印を拾おう','GET RIBBON','しるしを ひろう'],again:['印が戻った','RIBBON RETURN','しるしが もどった'],
 win:['二つの印を回収！','TWO RIBBONS!','ふたつ クリア！'],lose:['機会がなくなった','NO TRIES LEFT','きかいが ない'],
 windless:['風がなくなった','OUT OF WIND','かぜが ない'],timeout:['時間切れ','TIME OVER','じかんぎれ'],complete:['全8試験達成！','ALL 8 COMPLETE!','ぜんぶ クリア！'],
 pause:['一時停止','PAUSE','おやすみ'],next:['A 次へ / B 一覧','A NEXT / B LIST','A つぎ / B えらぶ'],retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ'],
 record:['記録','BEST','きろく']
} as const;
const names=[['そよかぜ体育館','Breeze gym','そよかぜ たいいくかん'],['風の回廊','Wind lane','かぜの かいろう'],['あおぞら台','Sky court','あおぞら だい'],['紙の丘','Paper hill','かみの おか'],['羽根の広場','Ribbon yard','はねの ひろば'],['追い風','Tailwind','おいかぜ'],['風紋の間','Wind pattern','ふうもんの ま'],['観測杯','Weather cup','かんそく はい']];
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function txt(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,size=8,align:CanvasTextAlign='left',max=126){c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y,max);}
// Paper wind-balls use different folds, not recognizable commercial game characters.
function ball(c:CanvasRenderingContext2D,x:number,y:number,kind:number,p:readonly string[]){
 const ink=p[3],color=kind===2?p[4]:kind?p[7]:p[5];
 rect(c,x-2,y-4,5,1,ink);rect(c,x-3,y-3,7,6,ink);rect(c,x-2,y+3,5,1,ink);rect(c,x-2,y-2,5,5,color);
 if(kind===2){rect(c,x-1,y-2,3,1,p[6]);rect(c,x-1,y-1,1,3,p[6]);rect(c,x,y+1,2,1,p[6]);}
 else if(kind===0){rect(c,x-2,y,5,1,p[6]);rect(c,x,y-2,1,5,p[6]);}
 else {rect(c,x-2,y-2,2,2,p[6]);rect(c,x+1,y+1,2,2,p[6]);}
}
function ribbon(c:CanvasRenderingContext2D,x:number,y:number,i:number,p:readonly string[]){
 rect(c,x-2,y-3,5,3,p[3]);rect(c,x-1,y-2,3,1,i?p[7]:p[5]);rect(c,x-2,y,1,2,p[3]);rect(c,x+2,y,1,2,p[3]);rect(c,x,y,1,1,p[6]);
}
export function drawTag(c:CanvasRenderingContext2D,scene:Scene,s:TagState|undefined,stage:number,open:number,best:number,record:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const p=themes[palette],tr=(k:Exclude<keyof typeof C,'title'>)=>C[k][lang],floor=55;
 c.imageSmoothingEnabled=false;rect(c,0,0,128,64,p[0]);
 if(scene!=='field'||!s){
  rect(c,0,54,128,4,p[2]);for(let i=0;i<128;i+=8)rect(c,i,54,4,1,p[3]);
  if(scene==='title'){txt(c,C.title[lang][0],64,3,p[3],11,'center');txt(c,C.title[lang][1],64,15,p[3],11,'center');
   ball(c,43,34,2,p);ball(c,49,40,0,p);ball(c,80,33,1,p);ribbon(c,73,49,0,p);txt(c,tr('open'),64,55,p[3],8,'center');return;}
  if(scene==='complete'){txt(c,tr('complete'),64,9,p[3],12,'center');txt(c,tr('record')+' '+best,64,28,p[3],10,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;}
  txt(c,tr('select')+' '+(stage+1)+'/8',64,3,p[3],9,'center');
  for(let i=0;i<8;i++){const x=6+i*15;rect(c,x,17,12,12,i===stage?p[3]:p[2]);txt(c,i<open?String(i+1):'·',x+6,19,i===stage?p[6]:p[3],8,'center');}
  txt(c,names[stage][lang],64,32,p[3],8,'center');txt(c,tr('record')+' '+record,64,43,p[3],8,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;
 }
 rect(c,0,0,128,10,p[3]);txt(c,tr('wind')+' '+s.wind,2,1,p[6],7,'left',43);
 txt(c,tr('tries')+' '+s.attempts,64,1,p[6],7,'center',40);txt(c,tr('marks')+' '+s.marks+'/2',126,1,p[6],7,'right',42);
 // The original gym court grid conveys height and position without color.
 for(let x=10;x<119;x+=12){rect(c,x,14,1,40,p[1]);rect(c,x,53,2,1,p[2]);}
 for(let y=20;y<50;y+=8)for(let x=8;x<120;x+=6)rect(c,x,y,2,1,p[1]);
 rect(c,4,floor-1,120,3,p[2]);for(let x=4;x<124;x+=5)rect(c,x,floor,3,1,p[3]);
 const playerX=Math.round(s.px/4),playerY=floor-4-Math.round(s.py/4);
 for(let i=0;i<2;i++){
  const state=rival(s,i,'State'),x=Math.round(rival(s,i,'X')/4),y=floor-4-Math.round(rival(s,i,'Y')/4);
  if(state===0){ball(c,x,y,i,p);
   // Real relative-height cue, not an automatic jump: dashed rival altitude line.
   if(Math.abs(s.px-rival(s,i,'X'))<=100)for(let gx=Math.max(5,x-19);gx<Math.min(123,x+20);gx+=4){if(Math.abs(gx-x)>6)rect(c,gx,y,2,1,p[2]);}
  }else if(state===1||state===2){
   ribbon(c,x,y,i,p);
   if(state===1){rect(c,x-1,y-7,3,1,p[3]);rect(c,x,y-6,1,2,p[3]);}
   else{const life=rival(s,i,'Life');rect(c,x-5,floor+1,10,1,p[3]);rect(c,x-5,floor+1,Math.max(1,Math.min(10,Math.ceil(life/10))),1,p[6]);}
  }else{rect(c,114+i*5,12,4,4,p[3]);rect(c,115+i*5,13,2,2,p[6]);}
 }
 ball(c,playerX,playerY,2,p);
 rect(c,playerX-2,playerY-8,5,1,p[4]); // player-specific paper crest
 if(s.cool>0){rect(c,playerX-4,playerY-6,1,2,p[3]);rect(c,playerX+4,playerY-6,1,2,p[3]);}
 const hasRibbon=[0,1].some(i=>rival(s,i,'State')===1||rival(s,i,'State')===2);
 const label=s.preview?tr('inspect'):s.ready?tr('ready')+' '+Math.ceil(s.ready/20):hasRibbon?tr('drop'):s.hint===1?tr('tag'):s.revives&&s.age%100<16?tr('again'):tr('rise');
 rect(c,0,58,128,6,p[1]);txt(c,label,64,57,p[3],7,'center');
 if(cut||pause||s.phase){rect(c,11,19,106,28,p[0]);rect(c,11,19,106,2,p[3]);rect(c,11,45,106,2,p[3]);
  const label=cut?tr('timeout'):pause?tr('pause'):s.phase===1?tr('win'):s.reason===2?tr('windless'):s.reason===4?tr('timeout'):tr('lose');
  txt(c,label,64,23,p[3],9,'center',100);txt(c,tr('marks')+' '+s.marks+'/2',64,35,p[3],8,'center');
  if(!cut&&!pause&&s.stage!==8){rect(c,0,58,128,6,p[1]);txt(c,s.phase===1?tr('next'):tr('retry'),64,57,p[3],6,'center');}
 }
}
