import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
export type SkatingCore={skate_begin:(stage:number,time:number)=>void;skate_end:()=>void;skate_step:(down:number,edge:number)=>number;skate_get:(field:number)=>number};
export type SkatingPalette='original'|'pocket';
export type SkatingScene='title'|'course'|'field';
export const sf={phase:0,age:1,left:2,x:3,y:4,vx:5,vy:6,face:7,lit:8,need:9,fault:10,brake:11,side:12,at:13,width:14,
 flashSide:15,flash:16,flashAt:17,kick:18,stop:19,score:20,pause:21,cue:22,bounces:23,center:24,count:25} as const;
const extra:Record<string,string[]>={
 'や':['0100000','0100100','1111110','0010001','0010110','0001000','0001000'],
 'が':['0100101','1110010','0110000','0101010','0101001','1001001','0010000'],
 'ろ':['0111100','0001000','0010000','0101100','0000010','0000010','0011100'],
 'ぞ':['0010101','0001000','0010000','1111111','0001000','0010000','0001110'],
 'ひ':['0000000','1100100','0100010','1000011','1000001','1000010','0111100'],
 'か':['0100100','0100010','1110001','0101000','0101000','1001000','0010000'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 'ケ':['0100000','0101110','0110100','1000100','0000100','0001000','0110000'],
 'と':['0010000','0010000','0011100','0100000','1000000','1000000','0111100'],
 'む':['0010010','1110001','0010000','0110000','1010001','0110010','0011100'],
 'れ':['0100000','1110010','0100101','0111001','1100001','0100011','0100000'],
};
const ascii:Record<string,string>={
 A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',
 G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101110100110101',L:'100100100100111',
 M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110110101',
 S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
 '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110',
 '6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110','/':'001001010100100','-':'000000111000000','!':'010010010000010',
};
const phrases={title:['ひかるかべ','WALL-GLOW'],sport:['スケート','SKATING'],start:['すすむ','START'],course:['れんしゅう','COURSE'],
 light:['ひかり','LIGHT'],finish:['とまろう','STOP CENTER'],win:['おしまい','COMPLETE'],lose:['やりなおし','TRY AGAIN'],time:['じかんぎれ','TIME OVER'],
 pause:['おやすみ','PAUSED'],wrong:['ちがう','OTHER WALL'],hit:['いいぞ','NICE']} as const;
export const skateLcdWords=Object.values(phrases).map(p=>p[0]);
export const hasSkateKana=(written:string)=>[...written].every(c=>c===' '||hasLcdKana(c)||Object.hasOwn(extra,c));

export function paintSkate(ctx:CanvasRenderingContext2D,scene:SkatingScene,v:number[],stage:number,best:number,en:boolean,mode:SkatingPalette){
 const mono=mode==='original';
 const p=mono?{ink:'#122722',wood:'#9fb297',line:'#b7c9a5',shadow:'#496b55',mat:'#5a785f',skin:'#eaf7d0',ribbon:'#20372d',center:'#eef8d3',lamp:'#efffd2',off:'#2e503d',bad:'#1c3325'}
  :{ink:'#202d41',wood:'#bd916e',line:'#ddba89',shadow:'#5c6361',mat:'#376c7b',skin:'#ffe4b7',ribbon:'#8d3754',center:'#adcac2',lamp:'#ffde79',off:'#7b635b',bad:'#852f47'};
 const {ink,wood,line,shadow,mat,skin,ribbon,center,lamp,off,bad}=p;
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h);};
 function hfont(str:string,x:number,y:number,c=lamp,m=1){
  [...str].forEach((ch,i)=>{
   const bits=ascii[ch];if(bits)for(let j=0;j<15;++j)if(bits[j]==='1')box(x+(i*4+j%3)*m,y+Math.floor(j/3)*m,m,m,c);
  });
 }
 function text(key:keyof typeof phrases,x:number,y:number,c=lamp,centered=false){
  const str=phrases[key][en?1:0];if(en){hfont(str,centered?Math.round(x-str.length*2+.5):x,y+1,c);return;}
  x=centered?Math.round(x-lcdKanaWidth(str)/2):x;
  [...str].forEach((ch,i)=>{
   if(extra[ch])extra[ch].forEach((row,j)=>[...row].forEach((n,k)=>{if(n==='1')box(x+i*8+k,y+j,1,1,c);}));
   else drawLcdKana(ctx,ch,x+i*8,y,c);
  });
 }
 function star(x:number,y:number,c:string){box(x-2,y,5,1,c);box(x,y-2,1,5,c);box(x-1,y-1,3,3,c);}
 function rider(x:number,y:number,face:number,brake:boolean,velocity:number){
  const px=Math.round(x),py=Math.round(y);
  const dx=face===0?1:face===2?-1:0,dy=face===1?-1:face===3?1:0;
  box(px-5,py+3,10,2,shadow);box(px-4,py-3,9,7,ink);box(px-3,py-3,7,5,ribbon);box(px-2,py-4,5,4,skin);
  box(px+dx*2,py-3+dy,2,1,ink);box(px-3,py+3,3,1,skin);box(px+2,py+3,3,1,skin);
  box(px+dx*4-1,py+dy*3,3,1,lamp);
  if(velocity>37&&!brake){box(px-dx*7-1,py-dy*6,2,1,skin);box(px-dx*10,py-dy*8,1,1,line);}
  if(brake){box(px-5,py+1,2,1,skin);box(px+4,py+1,2,1,skin);}
 }
 function arrow(x:number,y:number,side:number,col:string){
  const dx=side===0?1:side===2?-1:0,dy=side===1?-1:side===3?1:0;
  box(x-3,y-3,7,7,ink);box(x-2,y-2,5,5,shadow);
  for(let i=-1;i<=1;++i){box(x+dx*i,y+dy*i,1,1,col);}
  box(x+dx+dy,y+dy+dx,1,1,col);box(x+dx-dy,y+dy-dx,1,1,col);
 }
 box(0,0,128,64,ink);
 if(scene!=='field'){
  for(let x=4;x<125;x+=9)for(let y=4;y<63;y+=7)if((x+y)%3===0)box(x,y,1,1,line);
  box(11,7,106,48,shadow);box(13,9,102,44,wood);box(13,8,102,1,lamp);
  if(scene==='title'){
   text('title',64,13,ink,true);text('sport',64,24,ink,true);rider(65,42,0,false,58);
   star(88,41,lamp);star(45,42,lamp);text('start',65,55,lamp,true);hfont('A',41,56,lamp);
  }else{
   text('course',49,15,ink,true);hfont(String(stage),83,15,ink,2);box(21,30,86,1,off);
   hfont('BEST '+String(best),38,36,ink);hfont('A',41,51,lamp);text('start',65,50,lamp,true);
  }
  return;
 }
 const x=(i:number)=>v[i]??0,fit=(n:number)=>Math.round(n/16),side=x(sf.side),at=x(sf.at),lit=x(sf.lit),need=x(sf.need);
 text(side<0?'finish':'light',3,1,lamp);
 hfont(lit+'/'+need,52,2,lamp);hfont(x(sf.left)<0?'--':String(Math.ceil(x(sf.left)/30))+'S',86,2,skin);
 for(let i=0;i<3;++i){box(109+i*6,2,4,5,i<x(sf.fault)?bad:shadow);if(i<x(sf.fault))box(110+i*6,3,2,2,lamp);}
 box(0,10,128,45,wood);
 for(let y=13;y<55;y+=6){box(0,y,128,1,line);for(let i=y%17;i<128;i+=26)box(i,y,1,5,line);}
 box(55,27,19,13,ink);box(56,28,17,11,mat);
 for(const px of [57,70])for(const py of [29,37])box(px,py,2,2,center);
 box(62,32,5,3,center);box(64,30,1,7,center);
 if(side>=0){
  if(side===0||side===2)arrow(side===0?111:17,at,side,lamp);
  else arrow(at,side===1?22:45,side,lamp);
 }else if(x(sf.stop)){
  for(let i=0;i<x(sf.stop);++i)box(56+i*2,39,2,1,lamp);
 }
 if(x(sf.flash)>0){
  const fs=x(sf.flashSide),fc=x(sf.flashAt),c=x(sf.cue)===4||x(sf.cue)===6?bad:lamp;
  if(fs===0||fs===2){const px=fs===0?121:6;box(px,Math.max(12,fc-7),2,13,c);star(px+((fs===0)?-3:3),fc,c);}
  else{const y=fs===1?13:51;box(Math.max(1,fc-7),y,13,2,c);star(fc,y+((fs===1)?4:-4),c);}
 }
 rider(fit(x(sf.x)),fit(x(sf.y)),x(sf.face),!!x(sf.brake),Math.abs(x(sf.vx))+Math.abs(x(sf.vy)));
 box(0,55,128,9,ink);
 const filled=Math.round((18-x(sf.kick))*12/18);hfont('A',3,57,skin);box(9,58,13,3,shadow);if(filled>0)box(9,58,filled,3,lamp);
 hfont('B',26,57,x(sf.brake)?lamp:skin);hfont('II',31,57,x(sf.brake)?lamp:shadow);
 if(x(sf.cue)===3)text('hit',92,56,lamp,true);
 else if(x(sf.cue)===4||x(sf.cue)===6)text('wrong',92,56,lamp,true);
 else if(side<0)text('finish',87,56,lamp,true);
 if(x(sf.phase)||x(sf.pause)){
  box(18,18,92,28,ink);box(19,19,90,26,shadow);box(21,21,86,22,skin);
  text(x(sf.pause)?'pause':x(sf.phase)===1?'win':x(sf.phase)===2?'time':'lose',64,25,ink,true);
  hfont(x(sf.phase)===1?'OK '+x(sf.score):'A / B',51,36,ink);
 }
}
