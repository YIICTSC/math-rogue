import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
import {CLOUD_H,CLOUD_W,type CloudScreen,type CloudPalette,type CloudLcdLanguage} from './cloudgardenCore';

const ink={
 original:{night:'#101010',deep:'#171717',dim:'#303030',line:'#535353',muted:'#969696',body:'#c8c8c8',white:'#f0f0f0',rain:'#9c9c9c',bud:'#dfdfdf',root:'#606060',cap:'#fff'},
 pocket:{night:'#101d28',deep:'#162a35',dim:'#284252',line:'#41606a',muted:'#91a99e',body:'#a9cfc0',white:'#f6e6ab',rain:'#83c6ce',bud:'#e0bd84',root:'#598078',cap:'#fff0bf'},
} as const;
type Plot=(x:number,y:number,w:number,h:number,color:string)=>void;
const type:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],
 T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],Y:[5,5,2,2,2],'>':[4,2,1,2,4],
};
const fw=(s:string,k=1)=>Math.max(0,s.length*4-1)*k;
function letters(p:Plot,s:string,x:number,y:number,k:number,color:string){
 for(const [i,ch] of [...s].entries())for(const [j,row] of (type[ch]??[]).entries()){
  for(let a=0;a<3;a++)if(row&(4>>a))p(x+(i*4+a)*k,y+j*k,k,k,color);
 }
}
const copy={
 title:['CLOUDGARDEN','あめのにわ'],start:['A OR B TO START','はじめる'],ready:['READY','よーい'],
 score:['SCORE','スコア'],cloud:['CLOUD','くも'],pause:['PAUSE','いちじていし'],over:['GAME OVER','おしまい'],
 best:['NEW BEST','きろく'],resume:['RESUME','さいかい'],restart:['RESTART','さいちょうせん'],titleMenu:['TITLE','タイトル'],
 okay:['OK','はい'],cancel:['CANCEL','やめる'],preview:['FIRST SPROUT','めがでた'],grow:['GROW','そだつ'],
} as const;
type CopyKey=keyof typeof copy;
const own:Readonly<Record<string,readonly string[]>>={
 'に':['1000000','1001110','1000000','1000000','1000000','1010000','1001110'],
 'わ':['0100000','1111100','0100010','0110010','1100010','0100100','0100000'],
 'は':['1000100','1000100','1011110','1000100','1000100','1001110','1001011'],
 'き':['0010000','0111110','0001000','0111110','0000100','0100000','0011100'],
 'か':['0100000','0100010','1111101','0100101','0100100','1000100','1001000'],
 'イ':['0000010','0000100','0001000','0011000','0101000','1001000','0001000'],
 'が':['0100101','0100000','1111100','0100101','0100101','1000100','1001000'],
 'で':['1111101','0000100','0001000','0010000','0010000','0010000','0001100'],
 'ろ':['0111100','0001000','0010000','0111100','0000010','0000010','0011100'],
 'や':['0101000','0100010','1111101','0010001','0010110','0010000','0001000'],
 'そ':['0011000','0001000','0010000','1111110','0011000','0100000','0011100'],
 'だ':['0100101','1110000','0100110','0100000','1000100','1001000','1000110'],
};
export function cloudKanaComplete(){
 return Object.values(copy).every(([,label])=>[...label].every(ch=>hasLcdKana(ch)||Object.hasOwn(own,ch)));
}
export function renderCloudGarden(ctx:CanvasRenderingContext2D,s:CloudScreen,palette:CloudPalette='original',language:CloudLcdLanguage='en',trialClear=false){
 const c=ink[palette],kana=language==='kana';
 const p:Plot=(x,y,w,h,color)=>{
   if(x>=CLOUD_W||y>=CLOUD_H||x+w<=0||y+h<=0||w<=0||h<=0)return;
   const endX=Math.min(CLOUD_W,x+w),endY=Math.min(CLOUD_H,y+h);
   x=Math.max(0,x);y=Math.max(0,y);
   ctx.fillStyle=color;ctx.fillRect(x,y,endX-x,endY-y);
 };
 const wrap=(x:number,y:number,w:number,h:number,color:string)=>{
   const x0=x&127;p(x0,y,w,h,color);if(x0+w>128)p(x0-128,y,w,h,color);
 };
 const text=(k:CopyKey,x:number,y:number,size=1,color:string=c.white)=>{
   const t=copy[k][kana?1:0];
   if(!kana){letters(p,t,x,y,size,color);return;}
   for(const [i,ch] of [...t].entries()){
     const pattern=own[ch],left=x+i*8*size;
     if(pattern){pattern.forEach((row,dy)=>{for(let dx=0;dx<7;dx++)if(row[dx]==='1')p(left+dx*size,y+dy*size,size,size,color);});}
     else drawLcdKana({fillStyle:color,fillRect:(x0,y0,w,h)=>p(x0,y0,w,h,color)},ch,left,y,color,size);
   }
 };
 const width=(k:CopyKey,scale=1)=>kana?lcdKanaWidth(copy[k][1],scale):fw(copy[k][0],scale);
 const center=(k:CopyKey,y:number,scale=1,color:string=c.white)=>text(k,(128-width(k,scale))>>1,y,scale,color);
 const panel=(x:number,y:number,w:number,h:number)=>{
   p(x,y,w,h,c.night);p(x,y,w,1,c.line);p(x,y+h-1,w,1,c.line);
 };
 p(0,0,128,64,c.night);
 // Original Learning Rogue campus-garden horizon; quiet so rain and seedlings read.
 for(let x=0;x<128;x++){
   for(let y=16;y<58;y++){
    if((x*13+y*31)%191===0)p(x,y,1,1,c.dim);
   }
   const ripple=((x*9+(x>>2))%24)<12?1:0;
   p(x,55-ripple,1,4+ripple,c.deep);
 }
 for(const [i,g] of s.grounds.entries()){
   const x=i*8,wet=g.wet>>9;
   p(x,59,8,5,c.deep);
   if(wet===0){p(x+1,61,1,1,c.dim);p(x+5,62,1,1,c.dim);}
   else if(wet<3){p(x+1,61,5,1,c.line);p(x+3,63,4,1,c.line);}
   else if(wet<5){p(x+1,60,6,2,c.rain);p(x+2,63,1,1,c.rain);p(x+5,63,1,1,c.rain);}
   else{p(x+1,60,6,1,c.body);p(x+1,62,6,1,c.rain);if(wet===7)p(x+1,63,6,1,c.body);}
   if(g.growth>0){
     const height=Math.max(2,g.growth>>8),y=59-height,healthy=g.power>240;
     p(x+3,y+1,1,height,healthy?c.rain:c.line);
     for(let iy=y+4;iy<56;iy+=5)p(x+((iy&1)?4:2),iy,2,1,healthy?c.root:c.dim);
     if(healthy){
       p(x+1,y,2,1,c.bud);p(x+4,y-1,2,1,c.bud);p(x+2,y+1,3,1,c.body);
       if(g.life<=180){p(x+3,y-2,1,2,c.white);p(x+2,y-1,3,1,c.bud);}
     }else{p(x+4,y+1,2,1,c.root);p(x+5,y+2,1,2,c.muted);}
   }
 }
 for(const [i,b] of s.clouds.entries()){
   if(!b.life)continue;
   if(b.life<120){
     const length=Math.min(11,Math.max(2,(60-Math.abs(b.life-60))>>2));
     for(let j=0;j<6;j++){
       const bx=b.x+((i+j*3)&7),by=b.y+6+(s.frame*2+i*9+j*13)%Math.max(1,52-b.y);
       wrap(bx,by,1,length,c.rain);
     }
   }
   wrap(b.x+1,b.y+1,5,4,c.dim);wrap(b.x+2,b.y,3,2,c.body);
   wrap(b.x,b.y+3,8,2,c.body);wrap(b.x+6,b.y+2,1,1,c.white);
   wrap(b.x+2,b.y+5,4,1,c.line);
 }
 for(const flower of s.flowers){
   if(flower.y<=0)continue;
   wrap(flower.x,flower.y,1,3,c.bud);wrap(flower.x-1,flower.y+1,3,1,c.bud);
   wrap(flower.x,flower.y+1,1,1,c.white);
 }
 if(s.phase!==0&&s.phase!==6){
   // New rain-club student: small pointed hood, face, gliding cape, star clasp.
   const x=s.x-4,y=s.y-3,facesRight=s.vx>=0;
   wrap(x+3,y,3,1,c.body);wrap(x+2,y+1,5,2,c.body);
   wrap(x+3,y+2,3,2,c.white);wrap(x+(facesRight?5:3),y+2,1,1,c.deep);
   wrap(x,y+4,8,1,c.muted);wrap(x+1,y+3,6,1,c.dim);
   wrap(x+2,y+5,3,1,c.rain);wrap(x+4,y+3,1,1,c.cap);
 }
 if(s.phase===0||s.phase===6){
   panel(11,14,106,42);center('title',20,2);center('start',43);
   if(kana)letters(p,'A B',57,53,1,c.muted);
   return;
 }
 // Numeric positions remain stable when switching language or LCD tint.
 panel(0,0,29,15);panel(99,0,29,15);
 text('score',1,1,1,c.muted);text('cloud',127-width('cloud'),1,1,c.muted);
 letters(p,String(s.score),1,9,1,c.white);
 const resource=String(s.cloudsLeft);letters(p,resource,127-fw(resource),9,1,s.cloudsLeft<=10?c.bud:c.white);
 if(s.fast){p(54,1,18,8,c.deep);letters(p,'>>',59,2,1,c.muted);}
 if(s.phase===1){
   panel(34,24,60,17);center('ready',27,2);
 }else if(trialClear){
   panel(15,23,98,19);center('preview',26,2);
 }else if(s.phase===3){
   panel(22,23,84,s.newRecord?26:18);center('over',26,2);
   if(s.newRecord)center('best',42,1,c.bud);
 }else if(s.phase===4){
   panel(21,17,86,44);center('pause',21);
   const options:readonly CopyKey[]=s.confirm?['okay','cancel']:['resume','restart','titleMenu'];
   options.forEach((k,i)=>{
     if(i===s.menu)letters(p,'>',28,32+i*8,1,c.cap);
     text(k,35,31+i*8,1,i===s.menu?c.white:c.muted);
   });
 }
}
