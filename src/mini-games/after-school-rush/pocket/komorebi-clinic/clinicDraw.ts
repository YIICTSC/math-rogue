import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
export type ClinicCore={clinic_begin:(stage:number,time:number)=>void;clinic_end:()=>void;clinic_step:(down:number,edge:number)=>number;clinic_get:(field:number)=>number};
export type ClinicPalette='original'|'pocket';
export type ClinicScene='title'|'shift'|'field';
export const cf={phase:0,age:1,left:2,x:3,kit:4,water:5,refill:8,mistakes:9,progress:10,active:11,near:12,served:13,walked:14,total:15,score:16,pause:17,cue:18,problem:19,guest:20,count:36} as const;

const augment:Record<string,string[]>={
 'む':['0010010','1110001','0010000','0110000','1010001','0110010','0011100'],
 'か':['0100100','0100010','1110001','0101000','0101000','1001000','0010000'],
 'け':['0100100','0100100','0101111','0100100','0100100','1000100','0001000'],
 'れ':['0100000','1110010','0100101','0111001','1100001','0100011','0100000'],
 'び':['0010001','1001010','1001000','1010000','1100010','1000100','0111000'],
 'ず':['0001001','1111100','0001000','0011000','0101000','0011000','0010000'],
 'や':['0100000','0100100','1111110','0010001','0010110','0001000','0001000'],
 'オ':['0000100','1111111','0001100','0010100','0100100','1000100','0001100'],
 'き':['0001000','1111110','0001000','0111111','0000100','0100000','0011100'],
 'が':['0100101','1110010','0110000','0101010','0101001','1001001','0010000'],
};
const alphabet:Record<string,string>={
 A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',
 E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',
 I:'111010010010111',J:'001001001101010',K:'101110100110101',L:'100100100100111',
 M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',
 Q:'010101101111011',R:'110101110110101',S:'011100010001110',T:'111010010010010',
 U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
 Y:'101101010010010',Z:'111001010100111',
 '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001',
 '5':'111100110001110','6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110',
 '/':'001001010100100','-':'000000111000000','!':'010010010000010',':':'000010000010000','+':'000010111010000',
};
const words={title:['こもれび','KOMOREBI'],clinic:['ほけんしつ','CLINIC'],go:['すすむ','START'],slot:['よてい','SHIFT'],
 water:['みず','WATER'],snack:['おやつ','SNACK'],cloth:['タオル','TOWEL'],done:['おしまい','ALL SAFE'],
 time:['じかんぎれ','TIME OVER'],fail:['やりなおし','TRY AGAIN'], pause:['おやすみ','PAUSED'],
 mix:['ちがう','MISMATCH'],out:['なし','EMPTY'], refill:['ほきゅう','REFILL'], return:['もどる','BACK'], good:['よし','OK']} as const;
export const clinicLcdWords=Object.values(words).map(x=>x[0]);
export const hasClinicKana=(text:string)=>[...text].every(c=>hasLcdKana(c)||Object.hasOwn(augment,c));

export function paintClinic(ctx:CanvasRenderingContext2D,scene:ClinicScene,state:number[],stage:number,score:number,en:boolean,ink:ClinicPalette){
 const mono=ink==='original';
 const p=mono
  ? {black:'#132126',dark:'#23353b',mid:'#597078',wall:'#a8bcc1',floor:'#c4d3d8',light:'#f4fbeb',accent:'#eef8e1',pink:'#142528',green:'#f4fbeb',blue:'#273d45',yellow:'#142628',lav:'#172a31'}
  : {black:'#173139',dark:'#22585a',mid:'#57a187',wall:'#c7ddc0',floor:'#e6d4a8',light:'#fff5d1',accent:'#e5e7a2',pink:'#a94354',green:'#c9ed91',blue:'#317387',yellow:'#a26724',lav:'#714c79'};
 const {black,dark,mid,wall,floor,light,accent,pink,green,blue,yellow,lav}=p;
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h);};
 function glyph(c:string,x:number,y:number,color:string,scale=1){
  if(augment[c]) {augment[c].forEach((line,row)=>[...line].forEach((n,i)=>{if(n==='1')rect(x+i*scale,y+row*scale,scale,scale,color);}));return;}
  if(hasLcdKana(c)&&c!==' '){drawLcdKana(ctx,c,x,y,color,scale);return;}
  const g=alphabet[c];if(g)for(let j=0;j<15;++j)if(g[j]==='1')rect(x+(j%3)*scale,y+Math.floor(j/3)*scale,scale,scale,color);
 }
 function ascii(text:string,x:number,y:number,c=light,s=1){[...text].forEach((ch,i)=>glyph(ch,x+i*4*s,y,c,s));}
 function label(key:keyof typeof words,x:number,y:number,c=light,center=false){
  const text=words[key][en?1:0];
  if(en){ascii(text,center?Math.round(x-(text.length*4-1)/2):x,y+1,c);return;}
  const sx=center?Math.round(x-lcdKanaWidth(text)/2):x;
  [...text].forEach((ch,i)=>glyph(ch,sx+i*8,y,c));
 }
 const equipment=['water','snack','cloth'] as const;
 function kit(k:number,x:number,y:number,inkOnly=false){
  const c=inkOnly?light:[blue,yellow,lav][k];
  if(k===0){rect(x+2,y,2,2,c);rect(x+1,y+2,4,2,c);rect(x,y+4,6,2,c);rect(x+1,y+6,4,1,c);rect(x+1,y+4,1,1,inkOnly?dark:light);}
  if(k===1){rect(x,y+1,6,5,c);rect(x+1,y,4,7,c);rect(x+1,y+2,4,1,inkOnly?dark:light);rect(x+2,y+4,2,1,inkOnly?dark:light);}
  if(k===2){rect(x,y,6,7,c);rect(x+1,y+1,4,1,inkOnly?dark:light);rect(x+1,y+3,1,3,inkOnly?dark:light);rect(x+3,y+4,2,1,inkOnly?dark:light);}
 }
 function mascot(x:number,y:number,i:number,limb=0,recovered=false){
  const c=[light,accent,green,wall][i];
  rect(x-4,y+2,9,5,black);rect(x-6,y+5,13,7,black);
  rect(x-1,y+1,6,4,c);rect(x-5,y+5,11,6,c);
  if(i%2===0){rect(x-4,y,2,4,black);rect(x+2,y,2,4,black);rect(x-3,y+1,1,3,c);rect(x+2,y+1,1,3,c);}
  else{rect(x-5,y+2,4,3,black);rect(x+3,y+2,4,3,black);rect(x-4,y+3,2,2,c);rect(x+4,y+3,2,2,c);}
  rect(x-3,y+6,2,2,black);rect(x+2,y+6,2,2,black);rect(x,y+8,1,1,pink);
  rect(x-4-limb,y+12,3,2,black);rect(x+2+limb,y+12,3,2,black);
  rect(x-4,y+9,2,1,pink);rect(x+3,y+9,2,1,pink);
  if(recovered){rect(x-3,y+11,7,1,dark);rect(x+3,y+11,2,2,dark);}
 }
 function nurse(x:number,y:number,age:number,hold:boolean){
  rect(x-4,y+1,9,6,black);rect(x-3,y+2,7,3,light);rect(x-1,y+3,3,1,pink);
  rect(x-4,y+6,8,5,black);rect(x-3,y+6,6,4,accent);rect(x+1,y+7,1,2,black);
  rect(x-4,y+10,9,5,black);rect(x-3,y+10,7,4,light);rect(x-2,y+12,3,2,dark);
  rect(x-3-(!hold&&age%8>=4?1:0),y+15,3,2,black);rect(x+2,y+15,3,2,black);
  if(hold){rect(x+4,y+10,3,3,black);rect(x+4,y+10,3,2,light);}
 }
 rect(0,0,128,64,dark);rect(2,2,124,60,mid);
 if(scene!=='field'){
  for(let a=5;a<128;a+=9)for(let b=4;b<64;b+=8)if((a+b)%3===0)rect(a,b,1,1,green);
  rect(12,7,104,49,black);rect(13,8,102,47,wall);rect(14,9,100,1,light);
  if(scene==='title'){
   label('title',64,13,black,true);label('clinic',64,24,black,true);
   mascot(39,35,0);nurse(64,34,0,false);mascot(88,35,1);
   rect(10,55,108,7,dark);ascii('A',44,56,light);label('go',68,55,light,true);
  }else{
   label('slot',52,15,black,true);ascii(String(stage),78,15,black,2);
   rect(22,32,84,1,dark);ascii('BEST '+String(score),36,38,black);
   ascii('A',45,54,light);label('go',66,53,light,true);
  }
  return;
 }
 const v=(x:number)=>state[x]??0;
 rect(0,0,128,10,black);label('clinic',2,1,light);ascii(v(cf.walked)+'/'+v(cf.total),58,2,light);
 ascii(v(cf.left)>=0?String(Math.ceil(v(cf.left)/30))+'S':'--',87,2,accent);
 for(let i=0;i<3;++i){rect(109+i*6,2,4,5,i<v(cf.mistakes)?pink:mid);if(i<v(cf.mistakes)){rect(110+i*6,3,2,3,light);}}
 rect(0,11,128,29,wall);rect(0,39,128,15,floor);rect(0,38,128,1,light);
 for(const wx of [10,56,102]){
  rect(wx,12,16,14,dark);rect(wx+1,13,14,12,light);rect(wx+3,15,10,8,green);
  rect(wx+7,13,1,12,mid);rect(wx+2,18,12,1,mid);rect(wx-1,25,18,2,mid);
 }
 for(let floorx=0;floorx<126;floorx+=10){rect(floorx,49,7,1,wall);rect(floorx+2,52,5,1,wall);}
 rect(2,27,12,15,black);rect(3,28,10,12,mid);rect(4,29,8,4,light);
 rect(7,30,2,2,blue);rect(6,31,4,1,blue);rect(3,37,10,1,black);
 ascii(String(v(cf.refill)),7,43,black);
 rect(113,24,14,18,black);rect(114,25,12,16,mid);rect(117,26,8,15,green);
 rect(119,30,5,1,dark);rect(121,28,1,5,dark);rect(117,36,1,2,dark);
 for(let i=0;i<v(cf.total);++i){
  const idx=cf.guest+4*i;
  const [seat,gx,need,mode]=state.slice(idx,idx+4);
  rect(seat-7,36,15,2,mid);rect(seat-6,38,2,3,dark);rect(seat+4,38,2,3,dark);
  if(mode===2)continue;
  if(mode===0){
    rect(seat-5,13,11,11,v(cf.near)===i?black:dark);rect(seat-4,14,9,9,light);
    kit(need,seat-3,15);rect(seat,23,2,2,dark);
  }
  mascot(gx,mode===0?24:33+i%2,i,mode===1?Math.floor(v(cf.age)/2)%2:0,mode===1);
 }
 nurse(v(cf.x),36,v(cf.age),!!v(cf.progress));
 if(v(cf.progress)){
  rect(v(cf.x)-7,31,15,4,black);rect(v(cf.x)-6,32,13,2,mid);rect(v(cf.x)-6,32,v(cf.progress),2,green);
 }
 rect(0,54,128,10,black);
 for(let i=0;i<3;++i){
  const x=3+i*20,sel=i===v(cf.kit);
  rect(x-1,55,18,8,sel?dark:black);if(sel)rect(x-1,62,18,1,green);
  kit(i,x,55,true);ascii(String(v(cf.water+i)),x+8,56,light);
 }
 const cue=v(cf.cue);
 const note=cue===5?'mix':cue===6?(v(cf.problem)===3?'return':'out'):cue===7?'refill':cue===4?'good':equipment[v(cf.kit)];
 label(note??'water',95,55,light,true);
 if(v(cf.phase)||v(cf.pause)){
  rect(19,19,90,26,black);rect(20,20,88,24,dark);rect(21,21,86,22,light);
  label(v(cf.pause)?'pause':v(cf.phase)===1?'done':v(cf.phase)===2?'time':'fail',64,26,black,true);
  ascii(v(cf.phase)===1?'OK '+v(cf.score):v(cf.pause)?'MENU':'A / B',v(cf.phase)===1?48:54,36,black);
 }
}
