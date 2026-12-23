import type {LangCopy,MapData} from './climateData';
import type {ClimateState,Palette} from './climateModel';
export const climateObjective=['2つの標本を守って届けよう。','Protect and deliver both specimens.','ふたつの ひょうほんを まもって とどけよう。'] as const;
export const labels={
 title:['温湿トレーの保護実習','Climate Tray Lab','おんしつ トレーの ほごじっしゅう'],
 seed:['種','SEED','たね'],moss:['苔','MOSS','こけ'],heat:['温冷','TEMP','おんど'],dry:['防水','DRY','ぼうすい'],
 begin:['A：コース選択','A: Courses','A：コースを えらぶ'],intro:['2つの標本を守ろう','Protect the two specimens','ふたつの ひょうほんを まもろう'],
 select:['十字：選ぶ　A：開始','D-pad: choose  A: Start','じゅうじ：えらぶ　A：はじめる'],
 stage:['実習コース','Course','じっしゅう コース'], route:['ルート','Route','ルート'],retry:['A：やり直す　B：選択','A: retry  B: courses','A：やりなおす　B：えらぶ'],
 next:['A：次のコース　B：選択','A: next  B: courses','A：つぎ　B：えらぶ'],
 clear:['標本を届けた！','Both specimens delivered!','ひょうほんを とどけた！'],
 complete:['全8コース達成！','All eight courses cleared!','ぜんぶの コースを クリア！'],
 lost:['標本が傷んでしまった','A specimen was damaged','ひょうほんが いたんだ'],
 timeout:['時間切れ','Time over','じかんぎれ'],safe:['A：交換台で付け替え　B：温室へ納品','A: swap at bench  B: deliver at greenhouse','A：だいで つけかえ　B：おんしつに おく'],
 bench:['Aでシートの行き先を選ぶ','A: Assign the covers','Aで シートの さきを えらぶ'],
 house:['Bで標本を届ける','B: Deliver both specimens','Bで ひょうほんを とどける'],
 blocked:['移動か交換台を確認','Check the path or use a bench','みちか こうかんだいを かくにん'],
 covered:['シートが標本を守った！','The cover protected a specimen!','シートが ひょうほんを まもった！'],
 hurt:['標本が少し傷んだ','The specimen took damage','ひょうほんが すこし いたんだ'],
 pause:['一時停止','Paused','いちじていし'],
} as const satisfies Record<string,LangCopy>;
export const climateKey=(lang:string)=>lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0;
export const msg=(x:LangCopy,lang:string)=>x[climateKey(lang)];
type Page='title'|'level'|'board'|'complete';
const original={night:'#10242a',deep:'#193b41',surface:'#365458',grid:'#517271',paper:'#ecf2c9',ink:'#13272b',leaf:'#acd078',leaf2:'#7fa960',warm:'#db9462',cold:'#96c8df',wet:'#78c7b9',alert:'#ffc089',light:'#f5e69c',rue:'#293944'};
const mono={night:'#121719',deep:'#2b3234',surface:'#424b4d',grid:'#606566',paper:'#eff0dc',ink:'#1e2626',leaf:'#c1c7bc',leaf2:'#8d9290',warm:'#d6d8cf',cold:'#a8b2b3',wet:'#959a96',alert:'#efeee0',light:'#f1f0da',rue:'#374245'};
export function drawClimate(
 c:CanvasRenderingContext2D,page:Page,s:ClimateState|undefined,map:MapData,lang:string,skin:Palette,stage:number,unlocked:number,best:number,paused:boolean,isShort:boolean,
){
 const P=skin==='pocket'?original:mono,w=384,h=192;
 const rect=(x:number,y:number,W:number,H:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,W,H);};
 const str=(t:string,x:number,y:number,z=11,col=P.paper,align:CanvasTextAlign='left',max=350)=>{
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font='bold '+z+'px "Noto Sans CJK JP",system-ui,sans-serif';c.fillText(t,x,y,max);
 };
 const line=(x:number,y:number,a:number,b:number,color:string,lw=1)=>{
  c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
 };
 const bar=(x:number,y:number,n:number,total:number,col:string)=>{
  for(let i=0;i<total;i++)rect(x+7*i,y,5,5,i<n?col:P.grid);
 };
 const L=(x:keyof typeof labels)=>msg(labels[x],lang);
 c.imageSmoothingEnabled=false;rect(0,0,w,h,P.night);
 if(page!=='board'||!s){
  for(let i=0;i<30;i++){const x=(37*i+17)%384,y=(19*i+11)%192;rect(x,y,2,2,i%4?P.deep:P.grid);}
  const type=page==='title'?L('title'):page==='complete'?L('complete'):L('stage');
  rect(42,28,300,128,P.deep);line(42,29,342,29,P.grid,2);line(42,155,342,155,P.leaf,2);
  if(page==='title'){
   for(let j=0;j<2;j++){
    const x=174+j*39;rect(x-12,44,24,20,P.paper);rect(x-9,47,18,14,j?P.wet:P.warm);
    line(x,57,x+2,50,P.ink,2);line(x-4,51,x+4,55,P.ink,1);
   }
   str(type,192,84,22,P.paper,'center');str(L('intro'),192,113,12,P.leaf,'center');str(L('begin'),192,137,10,P.light,'center');
  }else if(page==='level'){
   str(type,192,53,18,P.paper,'center');str((stage+1)+' / 8     '+msg(map.name,lang),192,86,16,P.light,'center');
   for(let i=0;i<8;i++)rect(100+24*i,111,18,5,i===stage?P.light:i<unlocked?P.leaf:P.rue);
   str(L('select'),192,137,10,P.paper,'center');
  }else{
   str(type,192,83,21,P.light,'center');str('BEST '+best,192,110,13,P.leaf,'center');str(L('select'),192,136,10,P.paper,'center');
  }
  return;
 }
 const x0=16,y0=46,tw=27,th=23;
 rect(0,0,384,39,P.deep);rect(0,38,384,1,P.grid);
 str(isShort?L('title'):L('route')+' '+String(stage+1)+' / 8',10,8,11,P.paper,'left',136);
 str(msg(map.name,lang),10,24,10,P.leaf,'left',136);
 const st=(x:number,y:number,n:number,max:number,t:string,col:string)=>{str(t,x,y,9,col);bar(x+41,y-2,n,max,col);};
 st(152,10,s.seed,3,L('seed'),P.warm);st(152,27,s.moss,3,L('moss'),P.leaf);
 st(229,10,s.heat,3,L('heat')+' '+(s.heatOn?'◆':'●'),P.light);st(229,27,s.dry,3,L('dry')+' '+(s.dryOn?'◆':'●'),P.cold);
 str(s.phase===3?'0s':s.ticks?Math.ceil(s.ticks/10)+'s':'∞',361,19,15,P.paper,'center',39);
 const cells=map.rows.join('');
 for(let i=0;i<cells.length;i++){
  const tile=cells[i],x=x0+i%13*tw,y=y0+Math.floor(i/13)*th;
  if(tile==='#'){rect(x,y,tw-1,th-1,P.rue);rect(x+2,y+5,tw-5,2,P.deep);continue;}
  rect(x,y,tw-1,th-1,P.surface);
  if(tile==='h'){
   rect(x+1,y+1,tw-3,th-3,P.warm);
   for(let j=0;j<3;j++){line(x+8+5*j,y+17,x+12+5*j,y+5,P.ink,1.6);}
  }else if(tile==='c'){
   rect(x+1,y+1,tw-3,th-3,P.cold);
   line(x+6,y+11,x+20,y+11,P.ink,1.5);line(x+13,y+4,x+13,y+18,P.ink,1.5);
   line(x+8,y+6,x+18,y+16,P.ink);line(x+8,y+16,x+18,y+6,P.ink);
  }else if(tile==='~'){
   rect(x+1,y+1,tw-3,th-3,P.wet);
   for(let j=0;j<2;j++){line(x+5,y+8+6*j,x+11,y+10+6*j,P.ink,1.5);line(x+11,y+10+6*j,x+16,y+8+6*j,P.ink,1.5);line(x+16,y+8+6*j,x+21,y+10+6*j,P.ink,1.5);}
  }else if(tile==='B'){
   rect(x+5,y+8,16,7,P.paper);rect(x+7,y+14,2,5,P.paper);rect(x+17,y+14,2,5,P.paper);
   str('A',x+13,y+11,8,P.ink,'center');
  }else if(tile==='G'){
   const k=P.leaf;c.fillStyle=k;c.beginPath();c.moveTo(x+3,y+8);c.lineTo(x+13,y+1);c.lineTo(x+23,y+8);c.fill();
   rect(x+5,y+8,16,11,k);rect(x+10,y+9,6,10,P.ink);str('B',x+13,y+14,7,P.paper,'center');
  }else if(tile==='S'){rect(x+4,y+3,18,2,P.grid);rect(x+6,y+16,14,1,P.paper);}
 }
 const x=x0+s.pos%13*tw,y=y0+Math.floor(s.pos/13)*th;
 rect(x+4,y+4,19,16,s.event===4?P.light:P.paper);rect(x+6,y+6,15,12,P.ink);
 c.fillStyle=P.warm;c.beginPath();c.arc(x+10,y+11,3,0,Math.PI*2);c.fill();
 c.fillStyle=P.leaf;c.beginPath();c.moveTo(x+17,y+6);c.lineTo(x+20,y+13);c.lineTo(x+14,y+13);c.fill();
 rect(x+6,y+17,15,2,P.grid);
 rect(0,162,384,30,P.deep);
 const context=s.event===3?'blocked':s.event===4?'covered':s.event===5?'hurt':cells[s.pos]==='B'?'bench':cells[s.pos]==='G'?'house':'safe';
 str(L(context),192,178,11,s.event===5?P.alert:s.event===4?P.light:P.paper,'center',364);
 if(s.phase||paused){
  rect(34,67,316,59,P.ink);line(34,67,350,67,s.phase===1?P.leaf:P.alert,2);
  str(paused?L('pause'):s.phase===1?L('clear'):s.phase===2?L('lost'):L('timeout'),192,87,17,P.paper,'center',302);
  str(paused?'MENU / B':s.phase===1?isShort?'✓':L('next'):isShort?'×':L('retry'),192,109,11,P.light,'center',302);
 }
}
