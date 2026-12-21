import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {LakePhase,type LakeCore,type LakePalette,type LakeScreen} from './lakeCore';

const tiny:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],':':[0,2,0,2,0],'-':[0,0,7,0,0],'+':[0,2,7,2,0],'!':[2,2,2,0,2],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,7,4,7],F:[7,4,7,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[3,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],Q:[7,5,5,7,2],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const local:Readonly<Record<string,readonly number[]>>={
 ず:[9,121,8,28,10,4,24],べ:[9,9,0,32,80,8,7],え:[56,0,120,16,56,38,67],
 は:[36,36,47,36,36,58,39],け:[36,38,63,36,36,4,24],か:[16,16,121,22,20,20,40],
 き:[8,62,8,62,4,32,30],ぼ:[42,40,47,40,40,60,35],と:[16,16,14,24,32,32,30],
 し:[32,32,32,32,34,36,24],ふ:[24,4,8,20,82,82,12],ば:[42,40,47,40,40,58,39],
 を:[16,124,16,30,52,8,30],づ:[5,122,0,2,2,4,56],ら:[28,4,32,60,2,2,28],
 れ:[16,16,54,56,80,81,82],ぞ:[65,123,32,60,14,16,14],ひ:[0,74,82,66,66,36,24],
 ね:[16,16,62,48,81,85,26],が:[17,21,120,22,20,20,40],
 に:[64,75,64,64,64,69,58],ン:[0,33,18,2,4,8,48],ぜ:[9,125,8,62,8,34,28],ぶ:[25,5,8,20,82,82,12],ろ:[56,8,16,60,2,2,28],わ:[16,16,55,56,80,18,12],だ:[18,126,40,48,16,36,35],
 や:[8,12,34,126,34,16,16],び:[9,74,82,66,66,36,24],さ:[18,127,4,8,32,32,28],
};
const JP={title:'みずうみのまち',start:'はじめる',resume:'つづきから',replay:'れんしゅう',village:'まち',clear:'クリア',
 hot:'じかんぎれ',all:'ぜんぶクリア',unlock:'つくれる',people:'ひと',food:'たべもの',houses:'すみか', 
 goal:'めあて',days:'ひ',build:'たてる',cost:'コイン',blocked:'ここはだめ',nofunds:'コインがたりない',shore:'みずべにたてる',high:'きろく'} as const;
const EN={title:'LAGUNITA LAKESHORE',start:'START',resume:'CONTINUE',replay:'PRACTICE',village:'TOWN',clear:'CLEARED',
 hot:'TIME UP',all:'ALL CLEAR',unlock:'UNLOCKED',people:'POP',food:'FOOD',houses:'BEDS',
 goal:'GOAL',days:'DAY',build:'BUILD',cost:'COINS',blocked:'BLOCKED PLOT',nofunds:'NOT ENOUGH COINS',shore:'BUILD BY WATER',high:'BEST'} as const;
const JPN=['','いえ','はたけ','こうぼう','としょしつ','あかり','ふなば','かたづけ','いわ','はやし','みず'];
const ENG=['','HOME','PATCH','STUDIO','HALL','LAMP','PIER','CLEAR','ROCK','GROVE','WATER'];
const tuples={
 mon:['#11221f','#213731','#455947','#72846a','#a4bda2','#d0e5cb','#284b47','#476354'],
 ink:['#192134','#293a4a','#435852','#758b6a','#d6cfa2','#f2ead0','#283d64','#495880'],
 amber:['#29232b','#503140','#70594a','#a77e58','#ebc87d','#fff3c7','#423d68','#785988'],
 pine:['#102831','#214450','#3e675e','#749073','#bbce8c','#eceeb3','#1b4053','#3d6780'],
 violet:['#1d2446','#394267','#56588a','#7d82a0','#e6cfa7','#f1ebd1','#2f5379','#646493'],
} as const;
const pkeys=['ink','amber','pine','violet'] as const;

function width(s:string){return [...s].reduce((sum,c)=>sum+(/[a-z0-9/:!+\-]/i.test(c)?4:c===' '?3:8),0)-1;}
function box(ctx:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){
 ctx.fillStyle=col;ctx.fillRect(Math.floor(x),Math.floor(y),w,h);
}
function label(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,col:string){
 for(const c of s){
  if(c===' '){x+=3;continue;}
  const glyph=tiny[c.toUpperCase()];
  if(glyph){
   for(let j=0;j<glyph.length;j++)for(let k=0;k<3;k++)if(glyph[j]&(4>>k))box(ctx,col,x+k,y+1+j,1,1);
   x+=4;
  }else{
   if(hasLcdKana(c))drawLcdKana(ctx,c,x,y,col);
   else {
    const bits=local[c];
    if(!bits)throw Error('Unregistered Lakeshore LCD glyph: '+c);
    for(let j=0;j<bits.length;j++)for(let k=0;k<7;k++)if(bits[j]&(64>>k))box(ctx,col,x+k,y+j,1,1);
   }
   x+=8;
  }
 }
}
function center(ctx:CanvasRenderingContext2D,s:string,y:number,col:string){label(ctx,s,Math.floor((128-width(s))/2),y,col);}
function rect(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){
 box(ctx,c,x,y,w,1);box(ctx,c,x,y+h-1,w,1);box(ctx,c,x,y,1,h);box(ctx,c,x+w-1,y,1,h);
}
function roof(c:CanvasRenderingContext2D,p:readonly string[],x:number,y:number){
 box(c,p[4],x+3,y,3,1);box(c,p[4],x+2,y+1,5,1);box(c,p[4],x+1,y+2,7,1);box(c,p[5],x+3,y,2,1);
}
function sil(c:CanvasRenderingContext2D,p:readonly string[],x:number,y:number,type:number,work:number,time:number){
 const cover=p[3],light=p[5],lit=p[4],deep=p[0],dark=p[2];
 if(type===0){if((x&8)===0)box(c,dark,x+4,y-1,2,1);return;}
 if(type===10){
  box(c,p[6],x,y-3,8,4);box(c,p[7],x+((time>>3)&3),y-2,4,1);box(c,lit,x+1,y,2,1);return;
 }
 if(type===9){
  box(c,cover,x+3,y-12,2,3);box(c,cover,x+2,y-9,4,3);box(c,dark,x+1,y-6,6,3);box(c,lit,x+3,y-3,2,3);return;
 }
 if(type===8){
  box(c,cover,x+2,y-5,4,4);box(c,dark,x+1,y-3,7,3);box(c,lit,x+3,y-5,2,1);return;
 }
 if(work){
  box(c,cover,x+1,y-2,6,2);box(c,lit,x+2,y-8,1,6);box(c,lit,x+6,y-7,1,5);
  box(c,cover,x+2,y-7,4,1);box(c,light,x+((time>>3)&3)+2,y-4,1,1);return;
 }
 switch(type){
  case 1:
   roof(c,p,x-1,y-10);box(c,cover,x+1,y-7,6,7);box(c,deep,x+5,y-3,1,3);box(c,light,x+2,y-6,2,2);break;
  case 2:
   box(c,cover,x+1,y-3,6,2);box(c,lit,x+2,y-6,1,4);box(c,lit,x+4,y-5,1,3);box(c,lit,x+6,y-7,1,5);
   box(c,light,x+5,y-6,2,1);box(c,light,x+1,y-1,2,1);break;
  case 3:
   box(c,cover,x+1,y-8,6,8);box(c,lit,x+1,y-9,6,2);box(c,dark,x+4,y-13,2,4);
   box(c,light,x+2,y-6,4,2);box(c,deep,x+4,y-3,2,3);break;
  case 4:
   roof(c,p,x-1,y-13);box(c,cover,x,y-10,8,10);box(c,lit,x+1,y-8,6,2);box(c,light,x+1,y-6,2,3);
   box(c,light,x+5,y-6,2,3);box(c,deep,x+3,y-3,2,3);break;
  case 5:
   box(c,cover,x+3,y-9,2,9);box(c,deep,x+2,y-12,4,3);box(c,light,x+3,y-13,2,3);
   if((time>>3)%2===0||p===tuples.mon){box(c,lit,x+1,y-11,1,1);box(c,lit,x+6,y-11,1,1);}break;
  case 6:
   box(c,lit,x,y-5,8,2);box(c,cover,x+1,y-3,1,3);box(c,cover,x+6,y-3,1,3);
   box(c,light,x+5,y-9,1,4);box(c,lit,x+3,y-9,2,1);break;
 }
}
function scene(c:CanvasRenderingContext2D,p:readonly string[],s:LakeScreen,n:LakeCore){
 box(c,p[1],0,12,128,31);
 const stage=s.stage, wave=(s.tick>>3)+stage, parallax=(s.x+stage*3)>>1;
 box(c,p[4],97,17,9,9);box(c,p[4],99,15,5,13);box(c,p[1],98,23,9,5);
 for(let j=0;j<6;j++){
  const mx=(j*28+12-parallax)%142;
  for(let k=0;k<7;k++)box(c,p[2],mx+k*2-8,31-k,k===6?5:2,k+6);
 }
 box(c,p[6],0,32,128,7);
 for(let i=0;i<10;i++){
  const ripple=(i*19+wave)%138;
  box(c,p[7],ripple,34+(i%3),2+(i%4),1);
 }
 box(c,p[2],0,39,128,4);
 for(let i=0;i<16;i++){
  const tx=(s.x+i-7+s.width)%s.width,raw=n.lag_plot(tx);
  if(tx%2===0)box(c,p[3],i*8,40,3,1);
  sil(c,p,i*8,39,raw&255,raw>>8,s.tick);
 }
 const pos=7*8;
 if(s.reason===0){rect(c,p[5],pos,24,8,17);box(c,p[5],pos+3,22,2,1);}
 else {
  box(c,p[5],pos,23,2,1);box(c,p[5],pos+6,23,2,1);
  box(c,p[5],pos,24,1,2);box(c,p[5],pos+7,24,1,2);
  box(c,p[5],pos+3,42,2,1);
 }
}
function panel(c:CanvasRenderingContext2D,p:readonly string[]){
 box(c,p[0],4,14,120,45);rect(c,p[3],4,14,120,45);rect(c,p[2],6,16,116,41);
}
export function renderLake(ctx:CanvasRenderingContext2D,n:LakeCore,s:LakeScreen,palette:LakePalette,kana:boolean,untimedTrial=false){
 const t=kana?JP:EN, names=kana?JPN:ENG, p=palette==='original'?tuples.mon:tuples[pkeys[s.stage%4]];
 ctx.imageSmoothingEnabled=false;box(ctx,p[0],0,0,128,64);
 if(s.phase===LakePhase.Title||s.phase===LakePhase.Select){
  box(ctx,p[1],0,11,128,32);box(ctx,p[6],0,28,128,8);box(ctx,p[2],0,36,128,8);
  for(let k=0;k<12;k++){
   if((k*5)%13<5)box(ctx,p[7],k*11,30+(k%3),4,1);
   sil(ctx,p,k*11,38,[10,9,1,2,1,4,5,9,3,1,6,10][k],0,0);
  }
  center(ctx,t.title,2,p[5]);
  if(s.phase===LakePhase.Title){
   label(ctx,(s.menu===0?'A ':'  ')+(s.cleared>0&&s.cleared<s.courses?t.resume:t.start),7,46,s.menu?p[3]:p[5]);
   label(ctx,(s.menu===1?'A ':'  ')+t.replay,7,55,s.menu?p[5]:p[3]);
   label(ctx,s.cleared+'/'+s.courses,98,49,p[4]);
  }else{
   center(ctx,t.replay+' '+(s.preview+1)+'/'+s.courses,50,p[5]);
  }
  return;
 }
 scene(ctx,p,s,n);
 label(ctx,t.people+' '+s.people+'/'+s.target,3,2,p[5]);
 const top=s.trial&&!untimedTrial?String(s.seconds):t.days+' '+s.days;
 label(ctx,top,125-width(top),2,p[4]);
 let fill=limit(Math.floor(s.people/s.target*120),0,120);
 box(ctx,p[2],4,10,120,1);if(fill)box(ctx,p[4],4,10,fill,1);
 const job=(names[s.objective]??'')+' '+n.lag_built(s.objective)+'/'+s.objectiveCount;
 if(s.phase===LakePhase.Play&&!s.panel){
  label(ctx,names[s.chosen]??'',4,46,p[5]);label(ctx,'A '+t.build,4,55,p[4]);
  const budget=t.cost+' '+s.coins;
  label(ctx,budget,124-width(budget),46,p[4]);
  label(ctx,job,124-width(job),55,p[5]);
 }
 if(s.phase===LakePhase.Clear||s.phase===LakePhase.Time||s.phase===LakePhase.Finish){
  panel(ctx,p);
  const phase=s.phase===LakePhase.Time?t.hot:s.phase===LakePhase.Finish?t.all:t.clear;
  center(ctx,phase,21,p[5]);
  center(ctx,t.people+' '+s.people+'/'+s.target,32,p[4]);
  if(s.phase!==LakePhase.Time)center(ctx,t.high+' '+(s.best||Math.ceil(s.elapsed/32)),45,p[5]);
 }else if(s.panel){
  panel(ctx,p);
  if(s.panel===1){ 
   const msg=s.notice<8?t.unlock:s.notice===9?t.blocked:s.notice===10?t.nofunds:t.shore;
   center(ctx,msg,22,p[5]);
   if(s.notice<8)center(ctx,names[s.notice],33,p[4]);
  }else if(s.panel===2){
   center(ctx,t.village,21,p[5]);
   label(ctx,t.houses+' '+s.housing,14,33,p[4]);label(ctx,t.food+' '+s.food,60,33,p[4]);
  }else{
   center(ctx,t.goal,21,p[5]);center(ctx,job,33,p[4]);
  }
  center(ctx,'B',46,p[5]);
 }
}
function limit(n:number,a:number,b:number){return n<a?a:n>b?b:n;}

export function lakeKanaComplete(){
 return [...Object.values(JP),...JPN].every(label=>[...label].every(c=>c===' '||hasLcdKana(c)||Object.hasOwn(local,c)));
}
