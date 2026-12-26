import type {SurveyState,Palette,Scene} from './surveyCore';
const TXT={
 title:['星組みの観測競争','STAR ASSEMBLY SURVEY','ほしぐみ かんそく'],sub:['観測部材を集めよう','Gather shared samples','ぶひんを あつめよう'],start:['Aで出発','A: START','Aで しゅっぱつ'],
 level:['観測場を選ぶ','CHOOSE SURVEY','ばしょを えらぶ'],choose:['十字で選択  Aで開始','D-PAD / A: START','じゅうじ / A'],best:['記録','BEST','きろく'],
 own:['納品','LOG','のう'],assembly:['組立','BUILD','くみ'],quality:['質','Q','しつ'],tag:['印','TAG','しるし'],pauseUse:['休','PAUSE','やすみ'],charge:['残','C','のこり'],
 won:['観測完了！','SURVEY COMPLETE!','できた！'],lost:['観測終了','SURVEY ENDED','おしまい'],all:['全観測 完了！','ALL COMPLETE!','ぜんぶ できた！'],pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],
 noise:['測定ノイズが多い','TOO MUCH NOISE','ノイズ いっぱい'],miss:['搬入の観測見逃し','MISSED HANDOFF','しるし わすれ'],material:['部材が足りない','NO SAMPLES','ぶひんが ない'],go:['A 次 / B 一覧','A NEXT / B LIST','A つぎ / B えらぶ'],retry:['A　もう一度','A RETRY','A もういちど']
} as const;
export function drawSurvey(c:CanvasRenderingContext2D,scene:Scene,s:SurveyState|undefined,stage:number,open:number,best:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='pocket',ink=mono?'#263723':'#172c42',bg=mono?'#c5d6a1':'#e5edf2',field=mono?'#b3c995':'#d4e3e9',dim=mono?'#8ea779':'#91b1be',checker=mono?'#a6bf86':'#c0d4da',accent=mono?'#405a3c':'#286a83',own=mono?'#e3edbd':'#f0e8a1',robot=mono?'#789662':'#cf9a63',bright=mono?'#e8f1c4':'#fff7d1',rival=mono?'#637f57':'#a66c9a',alert=mono?'#425a39':'#9d4e54';
 const t=(k:keyof typeof TXT)=>TXT[k][lang as 0|1|2],rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.strokeStyle=col;c.lineWidth=1;c.strokeRect(Math.round(x)+.5,Math.round(y)+.5,w-1,h-1);};
 const label=(x:number,y:number,tx:string,col=ink,size=7,max=126)=>{c.font='bold '+size+'px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(tx,x,y,max);};
 const center=(y:number,tx:string,col=ink,size=7,max=126)=>{c.font='bold '+size+'px monospace';const w=Math.min(c.measureText(tx).width,max);label((128-w)/2,y,tx,col,size,max);};
 const x=(n:number)=>4+n*8+3,y=(n:number)=>12+n*6+2;
 const gem=(px:number,py:number,marked=false)=>{rect(px-1,py-2,3,5,ink);rect(px-2,py-1,5,3,ink);rect(px-1,py-1,3,3,bright);rect(px,py,1,1,marked?accent:robot);if(marked)rect(px+2,py-2,1,1,ink);};
 const player=(px:number,py:number,has=false,flash=false)=>{rect(px-3,py-1,7,3,ink);rect(px-1,py-3,3,7,ink);rect(px-2,py-1,5,3,own);rect(px-1,py-2,3,5,own);rect(px,py,1,1,ink);if(has)rect(px+2,py-2,2,2,accent);if(flash){rect(px-3,py-3,1,1,alert);rect(px+3,py+3,1,1,alert);}};
 const courier=(px:number,py:number,has=false,rest=false)=>{rect(px-3,py-2,7,5,ink);rect(px-2,py-1,5,3,robot);rect(px-2,py+3,1,1,ink);rect(px+2,py+3,1,1,ink);rect(px,py-3,1,2,ink);if(has)rect(px+1,py-3,2,2,bright);if(rest)rect(px-3,py-4,1,1,alert);};
 const globe=(px:number,py:number,stopped=false)=>{rect(px-2,py-3,5,7,ink);rect(px-3,py-2,7,5,ink);rect(px-2,py-2,5,5,rival);rect(px-1,py-1,3,3,bright);rect(px,py-2,1,5,accent);rect(px-2,py,5,1,accent);if(stopped){rect(px-3,py-3,1,7,bright);rect(px+3,py-3,1,7,bright);}};
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 if(scene==='title'){
  rect(0,0,128,11,ink);center(2,t('title'),bg,7);rect(0,11,128,42,field);
  for(let i=0;i<9;i++){rect(12+i*13,26+(i%2)*12,2,1,dim);}
  box(10,30,14,12,accent);box(12,32,10,8,accent);player(32,36,true);gem(51,28);gem(63,40,true);courier(83,33,true);globe(106,38);
  center(14,t('sub'),ink,6);center(55,t('start'),ink,8);return;
 }
 if(scene==='levels'){rect(0,0,128,12,ink);center(2,t('level'),bg,8);for(let i=0;i<8;i++){const a=4+(i%4)*31,b=16+Math.floor(i/4)*15;rect(a,b,27,12,i===stage?accent:bg);box(a,b,27,12,ink);label(a+3,b+2,String(i+1)+(i>=open?' ×':''),i===stage?bg:ink,7);}center(47,t('best')+' '+best);center(56,t('choose'),ink,6);return;}
 if(scene==='complete'){center(16,t('all'),ink,10);center(32,t('best')+' '+best);center(48,t('go'));return;}
 if(!s)return;
 rect(0,0,128,11,ink);
 label(1,2,t('own')+' '+s.own+'/'+s.quota,bg,7,39);
 label(41,2,t('assembly')+' '+s.assembly+'/'+s.assemblyGoal,bg,7,46);
 label(92,2,t('quality'),bg,6,8);
 for(let i=0;i<s.initialIntegrity;i++){const u=101+i*7;box(u,2,6,6,bg);if(i<s.integrity)rect(u+1,3,4,4,own);}
 rect(0,11,128,45,field);
 for(let row=0;row<7;row++)for(let col=0;col<15;col++){if((row+col)&1)rect(4+col*8,12+row*6,8,6,checker);rect(x(col),y(row),1,1,dim);}
 rect(x(1)-4,y(3)-4,9,9,own);box(x(1)-4,y(3)-4,9,9,accent);box(x(1)-2,y(3)-2,5,5,accent);
 rect(x(13)-4,y(3)-4,9,9,robot);box(x(13)-4,y(3)-4,9,9,ink);
 for(let i=0;i<s.assembly;i++){const a=x(13)-3+(i%2)*3,b=y(3)-2+Math.floor(i/2)*3;rect(a,b,2,2,bright);}
 for(let i=0;i<s.tokenCount;i++)if(s['token'+i+'State' as keyof SurveyState]===0)gem(x(s['token'+i+'X' as keyof SurveyState]),y(s['token'+i+'Y' as keyof SurveyState]),s['token'+i+'Tag' as keyof SurveyState]>0);
 for(let i=0;i<s.robots;i++)courier(x(s['bot'+i+'X' as keyof SurveyState]),y(s['bot'+i+'Y' as keyof SurveyState]),s['bot'+i+'Carry' as keyof SurveyState]>=0,s['bot'+i+'Rest' as keyof SurveyState]>0);
 if(s.assembly>=s.assemblyGoal)globe(x(s.globeX),y(s.globeY),s.pauseTicks>0);
 player(x(s.px),y(s.py),s.carry>=0,s.noise>0);
 if(s.tagFlash)rect(x(s.px)-3,y(s.py)-4,7,1,accent);
 if(s.ownFlash)rect(x(1)-4,y(3)+4,9,1,accent);
 rect(0,56,128,8,ink);label(1,57,'A '+t('tag')+' '+s.marks+'/'+s.marksNeed,bg,6,42);label(44,57,'B '+t('pauseUse')+' '+s.pauses+'/'+s.pauseNeed,bg,6,44);label(91,57,t('charge'),bg,6,13);
 for(let i=0;i<3;i++){box(105+i*7,57,6,6,bg);if(i<s.charges)rect(106+i*7,58,4,4,own);}
 if(s.pauseTicks>0){rect(45,63,42,1,dim);rect(45,63,Math.floor(42*s.pauseTicks/27),1,bright);}
 if(pause||cut||s.phase){
  rect(8,19,112,29,bg);box(8,19,112,29,ink);
  center(21,cut?t('cut'):pause?t('pause'):s.phase===1?t('won'):t('lost'),s.phase===2?alert:ink,9);
  if(!cut&&!pause){center(32,s.phase===1?t('best')+' '+s.score:s.reason===1?t('noise'):s.reason===2?t('miss'):s.reason===3?t('material'):t('cut'),ink,7);center(40,s.phase===1?t('go'):t('retry'),ink,6);}
  else if(pause)center(35,t('go'),ink,7);
 }
}
