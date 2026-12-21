import type {DuetFrame,DuetPalette} from './duetCore';
export type DuetScene='title'|'choose'|'board'|'end';
const themes=[
 ['#142635','#325057','#729891','#fff2c7','#f2a492'],['#1f2932','#4b4764','#8c8ca6','#ffedca','#ebba81'],
 ['#172639','#3d4762','#7e8eab','#fff1d7','#e9a4ad'],['#242638','#484665','#8d789e','#fff5d1','#f1b885'],
 ['#162d30','#395452','#82a691','#ecfacd','#f1bd8e'],['#232638','#504460','#886c82','#fff4da','#fac5a4'],
 ['#1e2540','#3d507b','#7b9dad','#ffecca','#eda8c7'],['#20273a','#4f4b6c','#8793a3','#ffeed2','#f2af83'],
] as const;
const mono=['#222222','#4b4b4b','#858585','#f4f4f4','#cbcaca'] as const;
const kana=['さくら','つき','まど','かえで','みず','ゆうひ','そら','ほし'];
const names=['CHERRY','MOON','SKYLIGHT','MAPLE','RIVER','SUNSET','SKY','STAR'];
const formSymbol:Record<number,string>={1:'‹',2:'›',16:'A',32:'B'};
export function drawDuet(c:CanvasRenderingContext2D,scene:DuetScene,f:DuetFrame|undefined,stage:number,open:number,palette:DuetPalette,ja:boolean,paused:boolean,trial:boolean){
 const [dark,shade,mid,light,accent]=palette==='pocket'?themes[stage%themes.length]:mono;
 const r=(x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(x:number,y:number,x2:number,y2:number,k:string,width=1)=>{c.strokeStyle=k;c.lineWidth=width;c.beginPath();c.moveTo(Math.round(x)+.5,Math.round(y)+.5);c.lineTo(Math.round(x2)+.5,Math.round(y2)+.5);c.stroke();};
 const label=(s:string,x:number,y:number,n=7,k:string=light,center=false)=>{c.font='bold '+n+'px "Noto Sans CJK JP", sans-serif';c.textAlign=center?'center':'left';c.textBaseline='top';c.fillStyle=k;c.fillText(s,x,y);};
 const diamond=(x:number,y:number,size:number,k:string)=>{line(x-size,y,x,y-size,k);line(x,y-size,x+size,y,k);line(x+size,y,x,y+size,k);line(x,y+size,x-size,y,k);};
 const star=(x:number,y:number,k:string)=>{line(x-2,y,x+2,y,k);line(x,y-2,x,y+2,k);r(x,y,1,1,light);};
 const athlete=(x:number,y:number,flip:number,pose:number,k:string)=>{
  const sway=pose===1?3:pose===2?5:0, rise=pose===2?-2:0;
  line(x-5,y+1,x+6,y+1,dark);r(x-3,y-12+rise,6,6,light);
  r(x-4,y-13+rise,7,3,k);r(x-4,y-11+rise,2,4,k);r(x+flip,y-10+rise,1,1,dark);
  r(x-2,y-6+rise,5,5,k);r(x-2,y-3+rise,5,1,light);
  line(x-1,y-2,x-3,y,light);line(x+1,y-2,x+4,y,light);
  line(x-2,y-5+rise,x-5*flip,y-3,k);line(x+flip,y-5+rise,x+(5+sway)*flip,y-6-rise,k,2);
  r(x+(5+sway)*flip,y-7-rise,2,1,light);
 };
 const ribbon=(x:number,y:number,span:number,amp:number,t:number,k:string)=>{
  let prev=x,py=y;
  for(let n=3;n<=Math.abs(span);n+=3){const nx=x+n*Math.sign(span),ny=y+Math.sin(n/4+t)*amp+(n/Math.abs(span))*2;line(prev,py,nx,ny,k,n<Math.abs(span)-4?2:1);prev=nx;py=ny;}
 };
 r(0,0,128,64,dark);r(0,47,128,17,shade);
 for(let k=0;k<5;k++){
  const x=5+k*25;
  r(x,16,20,25,mid);r(x+1,17,18,22,shade);r(x+2,18,16,15,dark);r(x+3,30,14,1,mid);
  r(x+9,17,1,22,mid);line(x+2,40,x+17,40,light);
  const mx=x+4+(stage+k*3)%12,my=20+(k*5+stage*3)%9;r(mx,my,1,1,light);
 }
 line(0,46,127,46,mid);line(0,49,127,49,mid);line(0,55,127,55,mid);
 for(let k=0;k<7;k++)line(28+k*12,47,k*22-4,63,mid);
 if(scene!=='board'||!f){
  athlete(18,53,1,2,accent);athlete(105,53,-1,2,mid);
  ribbon(29,44,30,4,.4,accent);ribbon(94,44,-30,5,2.6,light);
  r(22,10,84,25,dark);r(23,11,82,1,accent);r(23,34,82,1,accent);
  if(scene==='title'){
   label(ja?'ほうかご リボン':'AFTER-SCHOOL',64,13,9,light,true);
   label(ja?'デュエット':'RIBBON DUET',64,23,9,accent,true);
   label(ja?'A  はじめる':'A  START',64,55,7,light,true);
  }else if(scene==='choose'){
   label(ja?'たいいくかん':'CHOOSE COURT',64,12,7,light,true);
   label('‹ '+(stage+1)+' '+(ja?kana[stage]:names[stage])+' ›',64,22,9,accent,true);
   label((ja?'ひらいた ':'OPEN ')+open+'/8',64,54,7,light,true);
  }else{label(ja?'ぜんぶ クリア！':'ALL COURTS CLEAR',64,16,9,light,true);label('A',64,27,7,accent,true);}
  return;
 }
 const success=f.decided===1, miss=f.decided<0, live=f.window!==0;
 r(0,0,128,13,dark);r(0,12,128,1,accent);
 label((trial?(ja?'おためし':'TRIAL'):(ja?kana[stage]:names[stage]))+' '+(f.cue+1)+'/'+f.count,4,2,7);
 // Align the right HUD by hand; text above occupies x=4..55.
 r(86,0,42,11,dark);label((ja?'せいこう':'SYNC')+' '+f.stamps+'/'+f.goal,124-(ja?36:33),2,7);
 const mirrorLeft=f.form===1, mirrorRight=f.form===2,y=53;
 athlete(mirrorLeft?28:mirrorRight?99:94,y,mirrorLeft?1:-1,live||f.pending?2:1,mid);
 athlete(mirrorLeft?94:mirrorRight?27:30,y,mirrorLeft?-1:1,f.pending||success?2:0,accent);
 const sway=f.at*.32, reveal=Math.min(7,2+f.at/6);
 if(mirrorLeft||mirrorRight){
  const dir=mirrorLeft?1:-1;
  ribbon(mirrorLeft?37:89,45,22*dir,reveal,sway,light);
  if(f.pending||success)ribbon(mirrorLeft?81:39,45,-19*dir,5,-sway,accent);
 }else{
  const amp=f.form===32?8:3;
  ribbon(83,44,-30,amp,sway,light);
  if(f.pending||success)ribbon(40,44,35,amp,-sway,accent);
 }
 if(success)for(let i=0;i<4;i++)star(54+7*i,34+(i%2)*5,accent);
 const k=success?light:miss?mid:live?light:accent;
 r(42,15,44,19,dark);
 if(live){r(43,16,42,17,light);label(formSymbol[f.form],57,18,10,dark,true);label(ja?'いま！':'GO!',72,20,8,dark,true);}
 else {
  diamond(49,23,3,k);label(success?(ja?'あった！':'SYNC!'):miss?(ja?'つぎへ':'NEXT'):formSymbol[f.form],64,18,9,k,true);
  diamond(79,23,3,k);
 }
 if(f.feint&&!f.pending){line(105,21,110,17,mid);line(122,21,117,17,mid);label(formSymbol[f.feint],114,19,7,mid,true);label(ja?'かげ':'FAKE',114,29,6,light,true);}
 r(16,57,96,4,dark);for(let i=0;i<6;i++)r(18+i*15,58,13,2,mid);
 const progress=Math.min(91,Math.floor(f.at*91/f.beat));
 r(18,58,progress,2,k);
 const marker=18+Math.floor(f.from*91/f.beat);r(marker,55,2,7,accent);
 if(paused||f.phase){
  r(17,19,94,27,dark);r(18,20,92,1,accent);r(18,44,92,1,accent);
  const p=paused?(ja?'やすみちゅう':'PAUSED'):f.phase===1?(ja?'デュエット せいこう！':'DUET COMPLETE!'):f.phase===2?(ja?'じかんぎれ':'TIME UP'):(ja?'もうすこし！':'ALMOST IN SYNC');
  label(p,64,24,8,light,true);label(paused?'MENU':(ja?'せいこう ':'SYNC ')+f.stamps+'/'+f.goal+'  '+f.score,64,35,7,accent,true);
 }
}