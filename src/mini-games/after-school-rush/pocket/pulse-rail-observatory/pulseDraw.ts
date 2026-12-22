import {type Palette,type Scene,type PulseFrame} from './pulseCore';
const names=[
 ['どうの わたり','COPPER CROSSING'],['ゆうばえ','SUNSET RAIL'],['あおい ろうか','BLUE GALLERY'],['かぜの たに','WIND VALE'],
 ['しろい はし','CHALK BRIDGE'],['やこうせん','NIGHT LINE'],['ガラスおか','GLASS RIDGE'],['きたの ほし','NORTH STAR'],
 ['はじめの ひかり','FIRST LIGHT'],
] as const;
export function drawPulseRail(c:CanvasRenderingContext2D,scene:Scene,m:PulseFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',deep=mono?'#161e1b':'#102032', sky=mono?'#2b3b32':'#243659',hill=mono?'#3c4c42':'#334f71',rail=mono?'#7e8f76':'#76a2ab',
  lit=mono?'#fff7ce':'#ffe89d',cold=mono?'#c8d7bc':'#b6f6dc',hot=mono?'#f4edc4':'#ff997c',black=mono?'#101614':'#101724';
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(s:string,x:number,y:number,size=7,color=lit)=>{c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const polygon=(points:readonly(readonly[number,number])[],color:string)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const px=(v:number)=>10+v*1.12,py=(l:number)=>l===0?36:49;
 const gate=(x:number,y:number,on:boolean)=>{const color=on?lit:rail;rect(x-4,y-7,1,9,color);rect(x+4,y-7,1,9,color);rect(x-2,y-9,5,1,color);rect(x,y-11,1,3,color);};
 c.imageSmoothingEnabled=false;rect(0,0,128,64,deep);rect(0,1,128,55,sky);
 for(let i=0;i<15;i++){const x=(i*37+19)%127,y=(i*17+3)%25;rect(x,y,1,1,i%4===0?lit:rail);}
 polygon([[0,33],[15,25],[27,28],[47,16],[67,32],[81,27],[99,15],[117,25],[128,22],[128,55],[0,55]],hill);
 rect(0,54,128,10,black);
 for(let lane=0;lane<2;lane++){const y=py(lane);rect(9,y+1,111,2,black);rect(10,y+1,109,1,rail);for(let x=12;x<119;x+=7)rect(x,y+3,3,1,rail);}
 if(scene!=='field'||!m){
  rect(9,8,110,45,black);rect(10,9,108,43,sky);gate(26,41,true);rect(19,41,15,1,lit);
  if(scene==='title'){txt(ja?'ひかりの レール':'PULSE RAIL',46,14,9);txt(ja?'かんそくじょ':'OBSERVATORY',46,27,8,cold);txt(ja?'Aで はじめる':'A: START',46,41);return;}
  if(scene==='complete'){txt(ja?'ぜんぶ クリア！':'ALL COMPLETE!',46,17,8);txt(ja?'Aで えらぶ':'A: MAPS',46,37);return;}
  txt(ja?'かんそくじょ':'OBSERVATORIES',46,13,7);txt((stage+1)+'/'+open+'  '+names[stage][ja?0:1],46,25,6,cold);
  txt((ja?'ベスト ':'BEST ')+best,46,37,6,rail);txt(ja?'Aで すすむ':'A: GO',46,45,6);return;
 }
 const ch=px(m.charger),g=px(m.goal),y=py(m.goalLane);
 rect(ch-5,34,11,5,black);rect(ch-4,35,9,2,cold);rect(ch,29,1,7,lit);rect(ch-2,32,5,1,lit);
 if(m.marked<m.need)gate(g,y,!!m.charge);
 const sx=px(m.sx),sy=py(m.slane);
 polygon([[sx,sy-8],[sx+5,sy-4],[sx,sy],[sx-5,sy-4]],black);
 polygon([[sx,sy-7],[sx+4,sy-4],[sx,sy-1],[sx-4,sy-4]],m.charge&&m.lane===m.slane?cold:hot);
 rect(sx-1,sy-5,3,2,black);
 const x=px(m.x),y2=py(m.lane);
 if(m.charge){rect(x-m.dir*6-1,y2-4,3,1,cold);rect(x-m.dir*8-1,y2-2,2,1,rail);rect(x-6,y2-6,12,1,lit);}
 if(!m.grace||m.grace%4<2){rect(x-4,y2-4,9,4,black);rect(x-3,y2-4,7,3,lit);rect(x-2,y2-6,5,2,cold);rect(x-3,y2,2,1,cold);rect(x+2,y2,2,1,cold);
  rect(x+m.dir*4,y2-3,2,1,lit);}
 rect(0,0,128,10,black);txt(ja?'ひかり':'PULSE',3,2,7);
 for(let i=0;i<10;i++)rect(31+i*3,4,2,3,i*4<m.charge?cold:hill);
 for(let i=0;i<m.need;i++)rect(68+i*6,3,4,5,i<m.marked?lit:rail);
 for(let i=0;i<m.armor;i++)rect(104+i*5,4,4,3,hot);
 txt(ja?'A はんてん B せんろ':'A REVERSE B TRACK',4,56,6,cold);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',104,55,7,lit);
 if(paused||cut||m.phase){
  const title=paused?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):
   m.phase===1?(ja?'かんそく クリア！':'SURVEY CLEAR'):(ja?'くるまが とまった':'RAIL CAR STOPPED');
  rect(12,21,104,25,black);rect(13,22,102,23,rail);rect(14,23,100,21,deep);txt(title,19,28,9,m.phase===1?lit:hot);
 }
}
