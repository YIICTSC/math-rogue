import {type Palette,type Scene,type RelayFrame} from './relayCore';
const rooms=[
 ['ひるの コート','MORNING'],['ふたつの わ','DOUBLE RING'],['あおい かべ','BLUE WALL'],['なみの コート','WAVE HALL'],
 ['ななめの ひかり','SLANT COURT'],['がらすの まど','GLASS GATE'],['ほしの コート','STAR ROOM'],['さいごの ラリー','FINAL RELAY'],
] as const;
export function drawRelay(c:CanvasRenderingContext2D,scene:Scene,m:RelayFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',deep=mono?'#1a271e':'#17152e', turf=mono?'#293c29':'#242650',
  turf2=mono?'#344933':'#2b345f',line=mono?'#7f9a73':'#7d96a9', pale=mono?'#def3c2':'#bafbeb',
  bright=mono?'#f5ffdc':'#fff8b6',hot=mono?'#acbc90':'#ffaa88',dark=mono?'#111d15':'#161831';
 const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const str=(s:string,x:number,y:number,size=7,color=bright)=>{c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const gate=(y:number,half:number,on:boolean)=>{
  const col=on?bright:pale;
  box(63,y-half,3,1,col);box(63,y+half,3,1,col);
  box(61,y-half,1,3,col);box(67,y-half,1,3,col);box(61,y+half-2,1,3,col);box(67,y+half-2,1,3,col);
 };
 c.imageSmoothingEnabled=false;
 box(0,0,128,64,deep);
 box(2,10,124,48,turf);
 for(let x=3;x<126;x+=14)box(x,11,7,46,turf2);
 for(let x=4;x<125;x+=5){box(x,11,2,1,line);box(x,56,2,1,line);}
 for(let y=12;y<55;y+=4)box(64,y,1,2,line);
 box(12,13,1,43,line);box(115,13,1,43,line);
 if(scene!=='field'||!m){
  box(8,8,112,47,dark);box(10,10,108,43,turf);
  box(16,21,4,23,pale);box(29,14,3,23,hot);
  for(let i=0;i<8;i++)box(20+i*3,28-i%2,1,1,line);box(23,28,4,3,bright);
  if(scene==='title'){str(ja?'はんしゃ クラブ':'REFLECTION',45,13,9);str(ja?'おうふく パス':'CLUB RELAY',45,27,8,pale);str(ja?'Aで はじめる':'A: START',45,42);return;}
  if(scene==='complete'){str(ja?'ぜんぶ クリア！':'ALL COURTS CLEAR',45,15,7);str((ja?'ベスト ':'BEST ')+best,45,28,7,pale);str(ja?'Aで えらぶ':'A: COURTS',45,41);return;}
  str(ja?'コートを えらぶ':'SELECT COURT',45,13,7);str((stage+1)+'/'+open+'  '+rooms[stage][ja?0:1],45,25,7,pale);
  str((ja?'ベスト ':'BEST ')+best,45,37,6,line);str(ja?'Aで すすむ':'A: GO',45,45);return;
 }
 const U=256,x=m.x/U,y=m.y/U;
 str(ja?'ラリー':'RALLY',4,2,7);str(String(m.chain)+'/'+String(m.goal),34,2,7);
 for(let i=0;i<m.life;i++){box(108+i*6,3,4,3,pale);box(109+i*6,6,2,1,pale);}
 gate(m.gate,m.window,!!m.passed);
 if(m.nextgate!==m.gate){box(70,m.nextgate-1,1,3,line);box(72,m.nextgate,1,1,line);}
 const board=(center:number,side:0|1)=>{
  const px=side?112:10,active=m.selected===side;
  box(px-1,center-m.half,5,m.half*2+1,dark);
  box(px,center-m.half,3,m.half*2+1,active?bright:pale);
  box(side?px+4:px-2,center-2,1,5,active?bright:line);
  if(active){box(px,center-1,3,3,dark);box(px-1,center-m.half-2,5,1,bright);}
 };
 board(m.left,0);board(m.right,1);
 if(!m.ready&&!cut){
  for(let i=3;i>0;i--)box(x-i*m.vx/U,y-i*m.vy/U,1,1,line);
  const incoming=m.vx>0,meet=incoming?114:13,raw=y+(meet-x)*m.vy/m.vx;
  const rebound=13+Math.abs((((raw-56)%86)+86)%86-43);
  const tip=incoming?107:20;
  box(tip-1,rebound,3,1,pale);box(tip,rebound-1,1,3,pale);
 }
 box(x-1,y-1,3,3,bright);box(x,y,1,1,dark);
 if(paused||cut||m.phase){
  box(25,19,78,26,dark);box(26,20,76,1,line);box(26,43,76,1,line);
  const jp=paused?'いちじ ていし':cut||m.phase===3?'じかん ぎれ':m.phase===1?'ラリー クリア！':'ラリー おしまい';
  const en=paused?'PAUSED':cut||m.phase===3?'TIME OVER':m.phase===1?'RALLY CLEAR!':'RALLY OVER';
  str(ja?jp:en,32,25,8);
  if(m.phase===1)str((ja?'スコア ':'SCORE ')+m.score,32,35,7,pale);
  else str(ja?'A / B':'A / B',33,35,6,line);
 }
 box(0,57,128,7,deep);
 // Use an explicit alphabetic baseline so 6 px Japanese glyphs cannot
 // fall under the LCD edge on fonts with a larger top-to-ink offset.
 c.fillStyle=bright;c.font='bold 6px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='alphabetic';
 c.fillText(ja?(m.ready?'Aで サーブ   ひだり A / みぎ B':'ひだり A   ・   みぎ B'):(m.ready?'A: SERVE     LEFT A / RIGHT B':'LEFT A   ·   RIGHT B'),3,62);
}
