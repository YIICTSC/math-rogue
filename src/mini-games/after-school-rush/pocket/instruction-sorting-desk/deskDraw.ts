import {history,page,type DeskState,type DeskCore,type Palette,type Scene} from './deskCore';
const themes={original:['#e8e9d4','#c4d1b0','#97b39a','#293e36','#467c81','#b5654b','#f0d989','#718b65'],pocket:['#e8e9dd','#c0c7b6','#929e8f','#293630','#536c63','#73786e','#d8ddc6','#819686']};
const C={
 title:[['指令仕分けの','稼働室'],['INSTRUCTION','SORTING DESK'],['しれいしわけの','かどうしつ']],
 select:['仕事場','COURSE','しごとば'],start:['A 開始','A START','A はじめる'],pick:['A 開始 B 戻る','A START B BACK','A はじめる B もどる'],
 score:['記録','SEAL','きろく'],integrity:['調子','CARE','ちょうし'],tray:['仕事','TASK','しごと'],
 asc:['小さい順','ASCENDING','ちいさい じゅん'],desc:['大きい順','DESCENDING','おおきい じゅん'],
 keep:['そのまま','KEEP','そのまま'],swap:['入れ替え','SWAP','いれかえ'],queue:['列','Q','れつ'],load:['読込','LOAD','よみこみ'],send:['排出','PASS','だす'],reject:['除外','SKIP','のぞく'],
 good:['合う','MATCH','あう'],bad:['違う','REJECT','ちがう'],auto:['自動読込','AUTO LOAD','じどう よみこみ'],error:['破損','CORRUPT','こわれた'],
 waiting:['次の指令','NEXT MODULE','つぎの しれい'],output:['出力','OUTPUT','しゅつりょく'],record:['記録','BEST','きろく'],
 inspect:['履歴','HISTORY','りれき'],between:['仕事1 完了','TASK 1 DONE','しごと1 できた'],nextTask:['A 次の仕事','A NEXT TASK','Aで つぎの しごと'],
 guide:['↑ 合う  ↓ 違う','UP MATCH / DOWN REJECT','↑ あう  ↓ ちがう'],done:['二つの仕事成功！','BOTH TASKS DONE!','ふたつ できた！'],
 integrityLost:['調子がなくなった','INTEGRITY LOST','ちょうしが ない'],reportLost:['報告が足りない','REPORT INCOMPLETE','ほうこく たりない'],timeout:['時間切れ','TIME OVER','じかんぎれ'],
 complete:['全8仕事場達成！','ALL 8 COMPLETE!','ぜんぶ クリア！'],pause:['一時停止','PAUSE','おやすみ'],next:['A 次へ / B 一覧','A NEXT / B LIST','A つぎ / B えらぶ'],retry:['A 再挑戦 / B 一覧','A RETRY / B LIST','A もういちど / B えらぶ']
} as const;
const names=[['紙の稼働室','Paper lab','かみの かどうしつ'],['折り目の列','Fold queue','おりめの れつ'],['二つの箱','Twin bins','ふたつの はこ'],['並びの机','Order desk','ならびの つくえ'],['報告の窓','Report window','ほうこくの まど'],['紙の仕切り','Sheet divider','かみの しきり'],['検査台','Check station','けんさだい'],['整える工房','Order workshop','ととのえる こうぼう']];
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function txt(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,size=8,align:CanvasTextAlign='left',max=126){c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y,max);}
function pair(c:CanvasRenderingContext2D,a:number,b:number,x:number,y:number,swap:number,p:readonly string[],small=false){
 const w=small?10:16,h=small?10:13,g=small?3:6;
 rect(c,x,y,w,h,p[3]);rect(c,x+1,y+1,w-2,h-2,p[6]);rect(c,x+w+g,y,w,h,p[3]);rect(c,x+w+g+1,y+1,w-2,h-2,p[6]);
 txt(c,String(a),x+w/2,y+(small?1:2),p[3],small?8:10,'center');txt(c,String(b),x+w+g+w/2,y+(small?1:2),p[3],small?8:10,'center');
 if(swap){rect(c,x+w+1,y+3,g-1,1,p[5]);rect(c,x+w+1,y+6,g-1,1,p[5]);if(g>3){rect(c,x+w+g-1,y+2,1,3,p[5]);rect(c,x+w+1,y+5,1,3,p[5]);}}
 else if(g>3){rect(c,x+w+1,y+5,g-1,1,p[7]);rect(c,x+w+g-1,y+4,1,3,p[7]);}
}
function actualPages(c:CanvasRenderingContext2D,s:DeskState,t:number,y:number,p:readonly string[]){
 for(let i=0;i<s.capacity;i++){
  const x=3+i*31,id=page(s,t,i,'Id'),a=page(s,t,i,'A'),b=page(s,t,i,'B'),valid=page(s,t,i,'Valid'),kind=page(s,t,i,'Kind');
  rect(c,x,y,28,9,p[3]);rect(c,x+1,y+1,26,7,id<0?p[1]:valid?p[6]:p[2]);
  if(id>=0){if(kind===4){txt(c,'× ×',x+14,y+1,p[3],7,'center');}else{txt(c,a+' '+b,x+12,y+1,p[3],7,'center',22);}
   if(!valid){rect(c,x+23,y+2,2,6,p[5]);rect(c,x+21,y+4,6,2,p[5]);}
   else{rect(c,x+23,y+5,2,2,p[7]);rect(c,x+25,y+3,1,3,p[7]);}
   if(kind===2)rect(c,x+1,y+1,4,1,p[4]); // real untrained page flag
  }
 }
}
export function drawDesk(c:CanvasRenderingContext2D,e:DeskCore,scene:Scene,s:DeskState|undefined,stage:number,open:number,best:number,record:number,recordPages:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const p=themes[palette],tr=(k:Exclude<keyof typeof C,'title'>)=>C[k][lang];
 c.imageSmoothingEnabled=false;rect(c,0,0,128,64,p[0]);
 if(scene!=='field'||!s){
  if(scene==='title'){txt(c,C.title[lang][0],64,3,p[3],11,'center');txt(c,C.title[lang][1],64,15,p[3],11,'center');pair(c,2,7,19,33,0,p);pair(c,8,3,70,33,1,p);txt(c,tr('start'),64,55,p[3],8,'center');return;}
  if(scene==='complete'){txt(c,tr('complete'),64,9,p[3],12,'center');txt(c,tr('record')+' '+best,64,28,p[3],10,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;}
  txt(c,tr('select')+' '+(stage+1)+'/8',64,3,p[3],9,'center');
  for(let i=0;i<8;i++){const x=6+i*15;rect(c,x,17,12,12,i===stage?p[3]:p[2]);txt(c,i<open?String(i+1):'·',x+6,19,i===stage?p[6]:p[3],8,'center');}
  txt(c,names[stage][lang],64,32,p[3],8,'center');txt(c,tr('record')+' '+record+' / '+recordPages,64,43,p[3],8,'center');txt(c,tr('pick'),64,55,p[3],7,'center');return;
 }
 rect(c,0,0,128,10,p[3]);txt(c,tr('score')+' '+s.seals,2,1,p[6],7,'left',40);
 txt(c,tr('integrity')+' '+s.integrity,64,1,p[6],7,'center',41);txt(c,tr('tray')+' '+(s.tray+1)+'/2',126,1,p[6],7,'right',42);
 rect(c,0,10,128,10,p[1]);txt(c,tr((s.state===2?!s.goal:s.goal)?'asc':'desc'),64,10,p[3],8,'center',68);
 rect(c,100,13,25,4,p[3]);rect(c,101,14,Math.max(0,Math.min(23,Math.ceil(23*s.remaining/s.window))),2,s.remaining<8?p[5]:p[6]);
 // Two immutable FIFO heads; the actual current lane is outlined.
 for(let i=0;i<2;i++){
  const x=i?99:1,head=i?s.head1:s.head0,id=i+2*head,active=s.state===0&&s.lane===i;
  rect(c,x,21,28,17,active?p[3]:p[2]);rect(c,x+1,22,26,15,p[1]);
  txt(c,tr('queue')+(i+1),x+14,22,p[3],6,'center',26);
  if(id<s.count)pair(c,e.desk_module(s.stage,id,0),e.desk_module(s.stage,id,1),x+3,28,e.desk_module(s.stage,id,2),p,true);
  else txt(c,'—',x+14,28,p[3],8,'center');
 }
 if(s.state===0){
  pair(c,s.moduleA,s.moduleB,43,21,s.op,p);
  txt(c,tr(s.op?'swap':'keep'),64,34,p[3],7,'center',65);
  if(s.mark){rect(c,31,21,10,13,s.mark>0?p[4]:p[5]);txt(c,s.mark>0?'↑':'↓',36,23,p[6],9,'center');}
 }else if(s.state===1){txt(c,tr('waiting'),64,22,p[3],8,'center',66);txt(c,s.lastResult===3?tr('auto'):s.lastResult===1?tr('send'):s.lastResult===2?tr('reject'):tr('error'),64,32,p[3],7,'center',65);}
 else if(s.state===2){txt(c,tr('between'),64,22,p[3],9,'center',76);txt(c,tr('nextTask'),64,33,p[3],7,'center',78);}
 // Actual buffered pages, not a decorative score. B history toggles previous
 // tray if it exists; on tray 1 it identifies the last load while timer runs.
 const shown=s.preview&&s.tray===1?0:s.tray;
 txt(c,(s.preview?tr('inspect'):tr('output'))+' '+ (shown===0?s.valid0:s.valid1),2,40,p[3],6,'left',49);
 if(s.preview&&s.loads){const t=s.position?s.tray:Math.max(0,s.tray-1),ix=(s.position||s.count)-1;const result=history(s,t,ix,'Result');txt(c,'#'+(history(s,t,ix,'Id')+1)+' '+(result===3?tr('auto'):result===1?tr('send'):result===2?tr('reject'):tr('error')),126,40,p[3],6,'right',75);}
 actualPages(c,s,shown,46,p);
 rect(c,0,55,128,9,p[1]); // tiny bottom status is intentionally shorter
 if(s.state===0)txt(c,tr('guide'),64,55,p[3],7,'center');
 if(cut||pause||s.phase){
  rect(c,12,18,104,28,p[0]);rect(c,12,18,104,2,p[3]);rect(c,12,44,104,2,p[3]);
  const label=cut?tr('timeout'):pause?tr('pause'):s.phase===1?tr('done'):s.reason===1?tr('integrityLost'):s.reason===3?tr('timeout'):tr('reportLost');
  txt(c,label,64,22,p[3],10,'center',99);txt(c,tr('score')+' '+s.seals+'  '+tr('integrity')+' '+s.integrity,64,34,p[3],7,'center',99);
  if(!pause&&!cut&&s.stage!==8){rect(c,0,55,128,9,p[1]);txt(c,s.phase===1?tr('next'):tr('retry'),64,55,p[3],7,'center');}
 }
}
