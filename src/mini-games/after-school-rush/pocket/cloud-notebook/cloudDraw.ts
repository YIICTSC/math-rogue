import type {CloudFrame,CloudPalette} from './cloudCore';
export type CloudScene='title'|'choose'|'board'|'end';
const tones=[
 ['#172c38','#31535a','#80b6a6','#effacf','#ffd7a5'],
 ['#152b40','#3e516c','#789a9d','#f5f2db','#ffe2aa'],
 ['#243247','#535669','#a09994','#f8f0d6','#eec6a1'],
 ['#1c3342','#416476','#81b6bd','#ecfafe','#ffbf96'],
 ['#1d2c3d','#405166','#8fa2ac','#f4f5e5','#e9ce93'],
 ['#1f2838','#505267','#a48496','#fff5da','#f3c195'],
 ['#273140','#52646e','#88a9a7','#fbf3d6','#eec18e'],
 ['#242b46','#475b75','#8ba9ae','#fcf4e9','#ffc2ad']
] as const;
const mono=['#202322','#414946','#7d8b83','#f2f4e9','#c8d0c8'] as const;
const kana=['かすみ','こがらし','こもれび','くものみち','しらゆき','ゆうやけ','つきかげ','ほしぐも'];
const names=['MIST','NORTH','GLADE','CLOUDWAY','SNOW','SUNSET','MOON','STAR'];
export function drawCloud(c:CanvasRenderingContext2D,scene:CloudScene,f:CloudFrame|undefined,stage:number,open:number,palette:CloudPalette,ja:boolean,paused:boolean,trial:boolean,untimed=false){
 const [dark,shade,mid,white,bright]=palette==='pocket'?tones[stage%tones.length]:mono;
 const r=(x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(x:number,y:number,x2:number,y2:number,k:string)=>{c.strokeStyle=k;c.beginPath();c.moveTo(x+.5,y+.5);c.lineTo(x2+.5,y2+.5);c.stroke();};
 const label=(s:string,x:number,y:number,n=7,k:string=white,center=false)=>{c.font='bold '+n+'px "Noto Sans CJK JP", sans-serif';c.textAlign=center?'center':'left';c.textBaseline='top';c.fillStyle=k;c.fillText(s,x,y);};
 const triangle=(x:number,y:number,size:number,high:number,k:string)=>{c.fillStyle=k;c.beginPath();c.moveTo(x-size,y);c.lineTo(x,y-high);c.lineTo(x+size,y);c.closePath();c.fill();};
 const cloud=(x:number,y:number,k:string)=>{r(x-4,y,9,2,k);r(x-2,y-2,6,2,k);r(x,y-3,2,1,k);};
 const banner=(y:number)=>{r(16,y,96,22,dark);r(17,y+1,94,1,bright);r(17,y+20,94,1,bright);};
 const landscape=()=>{
  r(0,0,128,64,dark);
  for(let i=0;i<8;i++)r(4+i*17,3+(i*7)%14,1,1,mid);
  for(let i=0;i<5;i++){const x=i*30,y=59,w=20+i%3*6,h=24+(i*17)%24;triangle(x,y,w,h,shade);triangle(x,59-h+7,Math.floor(w*7/h),7,mid);}
  for(let i=0;i<4;i++)cloud(i*37+9,17+(i*13)%8,mid);
  for(let i=0;i<14;i++)line(i*10-2,63,i*10+3,62,shade);
 };
 landscape();
 if(scene!=='board'||!f){
  banner(17);
  if(scene==='title'){
   label(ja?'くもの かんそく':'CLOUDBANK',64,20,9,white,true);label(ja?'ノート':'SKETCH EXPEDITION',64,29,8,bright,true);
   label(ja?'A  しゅっぱつ':'A  START',64,53,7,white,true);
  }else if(scene==='choose'){
   label(ja?'かんそくち':'CHOOSE STUDY AREA',64,19,7,white,true);
   label('‹ '+(stage+1)+' '+(ja?kana[stage]:names[stage])+' ›',64,28,8,bright,true);
   label((ja?'ひらいた ':'OPEN ')+open+'/8',64,54,7,white,true);
  }else{label(ja?'ぜんぶ かんりょう！':'ALL SURVEYS COMPLETE',64,23,8,white,true);label('A',64,31,7,bright,true);}
  return;
 }
 r(1,1,126,12,dark);line(1,13,126,13,bright);
 label(trial?(ja?'おためし':'TRIAL'):(ja?kana[stage]:names[stage]),4,2,7);
 label((ja?'げんき ':'ENERGY ')+f.energy,49,2,7);
 if(trial&&!untimed){label(String(Math.ceil(f.time/30))+'s',108,2,7,bright);}
 const arrow=(x:number,y:number,dir:number,k:string)=>{line(x-4,y,x+4,y,k);line(x+dir*4,y,x+dir*2,y-2,k);line(x+dir*4,y,x+dir*2,y+2,k);};
 for(let i=0;i<15;i++){
  const x=3+(i%5)*16,y=17+Math.floor(i/5)*14,k=f.cells[i],t=k&7;
  r(x,y,15,13,shade);r(x+1,y+1,13,11,dark);r(x+1,y+1,13,1,mid);
  if(t===1){triangle(x+7,y+11,6,8,mid);r(x+6,y+5,3,1,white);line(x+2,y+12,x+12,y+12,mid);}
  else if(t===5){triangle(x+7,y+9,5,5,white);r(x+3,y+9,9,2,mid);r(x+6,y+7,3,4,dark);}
  else if(t===4||t===6)arrow(x+7,y+9,t===4?1:-1,bright);
  else if(t===3){line(x+2,y+7,x+9,y+5,mid);line(x+4,y+9,x+12,y+7,mid);line(x+5,y+11,x+12,y+9,mid);}
  else if(t===2){line(x+2,y+10,x+12,y+7,mid);line(x+3,y+11,x+12,y+9,mid);}
  else r(x+4+(i%5),y+8,1,1,mid);
  if(k&8){
   if(k&32){line(x+3,y+4,x+5,y+6,white);line(x+5,y+6,x+10,y+3,white);}
   else if(k&16){r(x+4,y+3,6,5,bright);r(x+5,y+4,4,1,dark);}
   else cloud(x+7,y+5,white);
  }
  if(i===f.pos){
   line(x+1,y+2,x+13,y+2,bright);line(x+1,y+11,x+13,y+11,bright);
   line(x+1,y+2,x+1,y+11,bright);line(x+13,y+2,x+13,y+11,bright);
   r(x+11,y+3,1,3,white);r(x+10,y+5,3,2,white);
  }
 }
 r(85,16,40,43,shade);r(86,17,38,41,dark);
 label(ja?'しゅうろく':'FILED',105,19,7,white,true);label(f.logged+'/'+f.goal,105,27,9,bright,true);
 label((ja?'てもち ':'BAG ')+f.carry,89,38,7);
 label((ja?'ひなん ':'BACK ')+f.retreats+'/3',89,48,7,mid);
 const hints:Record<number,readonly[string,string]>={2:['うつした','SKETCH'],3:['できない','BLOCKED'],4:['きろくした','FILED'],5:['ひなん','RETREAT'],6:['ふぶき！','WHITEOUT'],9:['きち：A','BASE: A'],10:['かいふく','REST']};
 const message=hints[f.action]??[f.pos===5?'きち：A':'くも：A',f.pos===5?'BASE: A':'CLOUD: A'];
 r(0,59,128,5,dark);label(message[ja?0:1],3,58,6,f.action===3||f.action===6?bright:white);
 if(paused||f.phase){
  banner(21);
  const m=paused?(ja?'やすみちゅう':'PAUSED'):f.phase===1?(ja?'かんそく かんりょう！':'SURVEY COMPLETE!'):f.phase===2?(ja?'じかんぎれ':'TIME UP'):(ja?'かんそくは ここまで':'SURVEY ENDED');
  label(m,64,25,8,white,true);label(paused?'MENU':(ja?'きろく ':'FILED ')+f.logged+'/'+f.goal,64,34,7,bright,true);
 }
}