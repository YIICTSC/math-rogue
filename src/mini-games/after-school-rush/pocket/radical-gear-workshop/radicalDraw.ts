import type {Palette,Scene,State} from './radicalCore';
const words={
 title:['ギア工房','GEAR LAB','ギアこうぼう'],choose:['挑戦を選ぶ','CHOOSE TEST','えらぶ'],go:['A 開始','A START','A はじめる'],
 goal:['目標','GOAL','もくひょう'],heat:['熱','HEAT','ねつ'],speed:['速','SPD','はやさ'],rpm:['回転','SPIN','かいてん'],gear:['段','G','ギア'],
 shift:['変速','SHIFT','へんそく'],hold:['A 長押し','HOLD A','A おしたまま'],power:['B 動力','B POWER','B うごく'],cool:['B 離して冷却','RELEASE B','B はなす'],rival:['競争','RIVAL','きょうそう'],solo:['単独','SOLO','ひとり'],
 end:['合格！','PASSED!','クリア！'],loss:['不合格','TRY AGAIN','しっぱい'],hot:['熱が限界','TOO HOT','ねつ いっぱい'],clutch:['変速失敗','SHIFT FAULT','ギア しっぱい'],late:['先に到着された','RIVAL FIRST','まけた'],skill:['変速を2回','SHIFT TWICE','2かい ギア'],time:['時間切れ','TIME OVER','じかんぎれ'],
 pause:['一時停止','PAUSE','おやすみ'],menu:['B 一覧','B LIST','B えらぶ'],again:['A 再挑戦','A RETRY','A もういちど'],next:['A 次','A NEXT','A つぎ'],done:['全工房合格！','ALL PASSED!','ぜんぶ クリア！'],hist:['記録','BEST','きろく'],open:['解放','OPEN','かいほう'],
} as const;
export function drawRadical(c:CanvasRenderingContext2D,scene:Scene,s:State|undefined,stage:number,unlocked:number,best:number,lang:number,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#d6e1b1':'#e4f0d9',ink=mono?'#23382d':'#173d53',accent=mono?'#5b7453':'#477a69',warning=mono?'#23382d':'#b44a43',light=mono?'#c1d2a0':'#abc7b5';
 const t=(k:keyof typeof words)=>words[k][lang]??words[k][0];
 const rect=(x:number,y:number,w:number,h:number,fill=ink)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const label=(v:string,x:number,y:number,size=8,color=ink)=>{c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillStyle=color;c.fillText(v,x,y);};
 const center=(v:string,y:number,size=9,color=ink)=>{c.font=size+'px "Noto Sans CJK JP",sans-serif';label(v,Math.max(0,Math.floor((128-c.measureText(v).width)/2)),y,size,color);};
 const border=(x:number,y:number,w:number,h:number)=>{rect(x,y,w,1);rect(x,y+h-1,w,1);rect(x,y,1,h);rect(x+w-1,y,1,h);};
 const bar=(x:number,y:number,w:number,h:number,n:number,m:number,color=ink)=>{border(x,y,w,h);const z=Math.floor((w-2)*Math.min(m,Math.max(0,n))/m);rect(x+1,y+1,z,h-2,color);};
 const cart=(x:number,y:number,color=ink)=>{rect(x,y+3,12,4,color);rect(x+3,y+1,6,3,color);rect(x+1,y+7,3,2,color);rect(x+8,y+7,3,2,color);rect(x+5,y+2,2,1,bg);};
 rect(0,0,128,64,bg);c.imageSmoothingEnabled=false;
 if(scene==='title'){border(2,2,124,60);center(t('title'),7,12);rect(10,25,108,1);cart(36,30);cart(68,30,accent);rect(24,42,80,2);center(t('go'),47,8);return;}
 if(scene==='levels'){center(t('choose'),3,9);for(let i=0;i<8;i++){let x=7+i%4*30,y=15+Math.floor(i/4)*16;border(x,y,24,12);if(i===stage)rect(x+1,y+1,22,10,ink);label(i<unlocked?String(i+1):'--',x+6,y+1,8,i===stage?bg:ink);}center(t('hist')+' '+best+'  '+t('go'),49,8);return;}
 if(scene==='complete'){center(t('done'),16,12);center(t('hist')+' '+best,34,9);center(t('menu'),48,8);return;}
 if(!s)return;
 label(t('gear')+' '+s.gear,2,1);label(t('rpm'),32,1);bar(51,2,30,7,s.rpm,100,s.rpm>=82?warning:accent);
 label(t('heat'),84,1);bar(103,2,23,7,s.heat,100,s.heat>=74?warning:accent);
 if(s.heat>=74)label('!',122,10,8,warning);
 label(t('speed')+' '+s.speed,2,12,8);label((s.duel?t('rival'):t('solo'))+' '+(s.stage+1),58,12,8);
 const x=5+Math.min(105,Math.floor(105*s.distance/s.goal)),rx=5+Math.min(105,Math.floor(105*s.rival/s.goal));
 rect(1,24,126,1);rect(1,44,126,1);for(let i=0;i<128;i+=17)rect(i,34,8,1,accent);
 for(let i=0;i<4;i++)rect(116+(i&1)*4,25+Math.floor(i/2)*5,4,5,i%2===Math.floor(i/2)?ink:light);
 cart(Math.min(110,x),25);if(s.duel)cart(Math.min(110,rx),35,accent);
 bar(2,46,60,5,s.distance,s.goal,accent);label(t('goal')+' '+Math.min(100,Math.floor(s.distance*100/s.goal))+'%',65,45,7);
 if(s.shift){label(t('shift')+' '+s.gear+'>'+s.target,2,53,8);bar(67,54,35,7,s.shiftMax-s.shift,s.shiftMax);label('A',108,52,9);}
 else if(s.hMode){label('1—3—5',1,52,7);label('2—4',37,52,7);label(t('hold'),65,52,7);}
 else if(s.heat>50){label(t('cool'),2,52,8,warning);label('!'+s.faults,111,52,8);}
 else{label(t('power')+'  '+t('shift')+' A+↑↓',2,52,7);label('!'+s.faults,111,52,8);}
 if(s.phase||paused||cut){rect(12,14,104,36,bg);border(12,14,104,36);const outcome=cut?'time':paused?'pause':s.phase===1?'end':'loss';center(t(outcome),17,11);
  const detail=cut?'menu':paused?'menu':s.phase===1?'hist':s.reason===1?'hot':s.reason===2?'clutch':s.reason===3?'late':'skill';
  center(t(detail)+(detail==='hist'?' '+s.score:''),31,8);if(!cut&&!paused)center(t(s.phase===1?'next':'again'),40,7);
 }
}
