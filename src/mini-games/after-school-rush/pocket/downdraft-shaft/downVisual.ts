import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {DownPhase,DownPad,type DownPalette,type DownScreen,type DownCore} from './downCore';
// Owned graphics: strut-fitted violet mine, copper dust and rescue lantern drone.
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
const J={title:'たてあなレスキュー',instruction:'A はじめる',zone:'エリア',finish:'ぜんぶクリア',win:'クリア',
 lose:'おしまい',time:'じかんぎれ',retry:'A もういちど',back:'B もどる',pace:['ふつう','ゆっくり'],
 next:'A つぎ',score:'スコア',shatter:'こわす',safe:'チャージ',gate:'ゴール'} as const;
const E={title:'DOWNDRAFT SHAFT',instruction:'A START',zone:'SHAFT',finish:'ALL SHAFTS CLEAR',win:'SHAFT CLEAR',
 lose:'GAME OVER',time:'TIME UP',retry:'A RETRY',back:'B COVER',pace:['NORMAL','GUIDED'],next:'A NEXT',
 score:'SCORE',shatter:'BREAK',safe:'CHARGE',gate:'EXIT'} as const;
const own:Readonly<Record<string,readonly number[]>>={
 ふ:[24,4,8,20,82,82,12], ゆ:[0,74,92,106,74,52,16], っ:[0,0,0,30,33,2,12],
 ぜ:[9,125,8,62,8,34,28], ぶ:[25,5,8,20,82,82,12], わ:[16,16,116,26,48,81,22], は:[36,36,47,36,36,58,39], エ:[0,62,8,8,8,127,0], か:[16,16,121,22,20,20,40], れ:[16,16,54,56,80,81,82], キ:[8,62,8,62,4,32,30], ュ:[0,0,0,30,2,2,63],
 チ:[6,120,8,127,8,16,32], ャ:[0,0,16,61,18,12,8], ジ:[69,17,64,0,1,6,56], ゴ:[5,120,4,4,4,4,120],
};
export function downKanaComplete(){return Object.values(J).flat().every(s=>[...s].every(q=>q===' '||q in tiny||q in own||hasLcdKana(q)));}
const colors={
 original:['#0a1116','#233139','#35444a','#778584','#c1cebc','#fffde9','#eff8d5','#394c4b'],
 oyster:['#1c1c2e','#2c2e43','#41394b','#876e7e','#e7a66f','#fff0cf','#ffd779','#50384b'],
 mint:['#12252a','#233b46','#355466','#7aab9a','#b8dfc6','#fffae8','#d3ef9c','#30555c'],
 rose:['#271d31','#3a2f46','#574059','#a27992','#e6b89f','#fff2d9','#fbdd99','#523c54'],
 iron:['#191a29','#292c4c','#393f6f','#8593ad','#bdc7e9','#fff4df','#ffdaac','#394160'],
} as const;
const tint=['oyster','mint','rose','iron'] as const;
type Ink=CanvasRenderingContext2D;
function rect(c:Ink,s:string,x:number,y:number,w:number,h:number){c.fillStyle=s;c.fillRect(Math.floor(x),Math.floor(y),w,h);}
function box(c:Ink,s:string,x:number,y:number,w:number,h:number){
 rect(c,s,x,y,w,1);rect(c,s,x,y+h-1,w,1);rect(c,s,x,y,1,h);rect(c,s,x+w-1,y,1,h);
}
const wide=(s:string)=>[...s].reduce((n,q)=>n+(q===' '?3:tiny[q]?4:8),0);
function word(c:Ink,s:string,x:number,y:number,col:string){
 for(const q of s){
  if(q===' '){x+=3;continue;}
  if(tiny[q]){for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(tiny[q][j]&(4>>i))rect(c,col,x+i,y+j+1,1,1);x+=4;continue;}
  if(hasLcdKana(q))drawLcdKana(c,q,x,y,col);
  else if(own[q])for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(own[q][j]&(64>>i))rect(c,col,x+i,y+j,1,1);
  x+=8;
 }
}
const center=(c:Ink,s:string,y:number,col:string)=>word(c,s,Math.floor((129-wide(s))/2),y,col);
function crystal(c:Ink,a:string,b:string,x:number,y:number,r:number){
 for(let j=-r;j<=r;j++)rect(c,a,x-(r-Math.abs(j)),y+j,2*(r-Math.abs(j))+1,1);
 rect(c,b,x-1,y-2,1,3);
}
function lantern(c:Ink,x:number,y:number,facing:number,diving:boolean,hi:string,lo:string,glow:string){
 rect(c,lo,x-1,y+3,10,5);rect(c,hi,x+1,y+1,7,5);rect(c,glow,x+3,y,3,1);
 rect(c,lo,x+(facing>0?5:2),y+2,2,2);rect(c,hi,x+1,y+6,2,2);rect(c,hi,x+6,y+6,2,2);
 if(diving){rect(c,glow,x+3,y-2,2,2);rect(c,hi,x+2,y+8,5,1);rect(c,hi,x+3,y+9,3,1);}
 else rect(c,glow,x+(facing>0?-2:9),y+5,2,1);
}
export function drawDown(c:Ink,r:DownScreen,core:DownCore,palette:DownPalette,jp:boolean,reduced:boolean,paused:boolean,untimedTrial=false){
 const [dark,shade,stone,silt,rock,white,bright,deep]=colors[palette==='original'?'original':tint[r.stage%tint.length]];
 const l=jp?J:E;
 rect(c,dark,0,0,128,64);
 if(r.phase===DownPhase.Title){
  for(let j=0;j<60;j++){
   const d=Math.floor(1.35*Math.sin(j*.48));
   rect(c,shade,5+d,j,13+(j%7===0?4:0),1);rect(c,deep,111-d,j,12,1);
   if(j%8===0){rect(c,stone,5+d,j,10,1);rect(c,stone,112-d,j,10,1);}
  }
  crystal(c,rock,white,15,18,6);crystal(c,silt,white,110,26,5);
  box(c,silt,21,4,86,36);box(c,stone,23,6,82,32);
  center(c,l.title,9,white);lantern(c,61,22,1,false,rock,dark,bright);
  for(let i=0;i<8;i++){box(c,i<=r.unlocked?rock:silt,33+8*i,33,5,3);if(i===r.stage)rect(c,bright,34+i*8,34,3,1);}
  center(c,l.zone+' '+(r.stage+1)+' / 8',42,rock);
  center(c,l.instruction+'  '+l.pace[r.pace],54,bright);return;
 }
 const tintDrift=reduced?0:Math.floor(r.depth);
 c.save();c.beginPath();c.rect(0,11,128,53);c.clip();
 for(let j=11;j<64;j++){
  const t=tintDrift+j;
  const d=Math.floor(2*Math.sin(t*.13));
  rect(c,deep,d-1,j,9+(t%11===3?3:0),1);rect(c,shade,120-d,j,10,1);
  if(t%6===0){rect(c,stone,3+d,j,4,1);rect(c,stone,121-d,j,4,1);}
 }
 for(let i=0;i<21;i++){
  const x=12+((i*31+17*r.stage)%104), yy=11+((i*17-tintDrift%53+53)%53);
  const color=i%3===0?silt:stone;rect(c,color,x,yy,i%3===0?2:1,1);
 }
 const p=core.dd_pad;
 for(let i=0;i<r.count;i++){
  const x=p(i,0),y=Math.round(p(i,1)-r.depth),w=p(i,2),type=p(i,3),on=p(i,4);
  if(y<8||y>65)continue;
  if(!on){if(type===DownPad.Soft&&r.event===3&&!reduced&&r.flash>3){
   for(let j=0;j<5;j++)rect(c,bright,x+(9*j+3)%w,y-(18-r.flash)*.55+j%2,2,2);
  }continue;}
  if(type===DownPad.Bar){
   for(let j=0;j<w-2;j+=4){rect(c,white,x+j+1,y,1,1);rect(c,white,x+j,y+1,3,1);}
   rect(c,rock,x,y+2,w,3);continue;
  }
  if(type===DownPad.Soft){
   for(let j=0;j<w;j+=5){
    const cellW=Math.min(4,w-j);rect(c,bright,x+j,y,cellW,1);rect(c,rock,x+j+1,y+1,Math.max(0,cellW-1),2);
   }
  }else{
   rect(c,rock,x,y,w,2);rect(c,silt,x,y+2,w,1);
   for(let j=2;j<w-2;j+=9)rect(c,stone,x+j,y+3,3,1);
   if(type===DownPad.Charge){
    crystal(c,white,deep,x+Math.floor(w/2),y+5,4);
   }else if(type===DownPad.Exit){
    const cX=x+Math.floor(w/2);
    for(let j=0;j<5;j++)rect(c,bright,cX-j,y-10+j,2*j+1,1);
    box(c,white,x,y-5,w,7);
    word(c,l.gate,Math.max(6,cX-Math.floor(wide(l.gate)/2)),y+4,white);
   }
  }
 }
 const aX=Math.round(r.x),aY=Math.round(r.y);
 if(r.respawn>0)box(c,bright,aX-2,aY-2,12,12);
 if(r.buoy)box(c,silt,aX-3,aY-3,14,14);
 lantern(c,aX,aY,r.dir,r.dive,white,dark,bright);
 // Reserve the first eleven scan lines for the HUD regardless of sector / palette.
 c.restore();rect(c,shade,0,0,128,10);rect(c,silt,0,10,128,1);
 for(let i=0;i<3;i++){box(c,white,3+8*i,2,6,6);const w=Math.floor(Math.min(1,Math.max(0,r.energy-i))*4);
  if(w)rect(c,bright,4+8*i,3,w,4);}
 for(let i=0;i<r.lives;i++){rect(c,white,30+5*i,4,3,3);rect(c,white,31+5*i,3,1,5);}
 const markerX=52;
 for(let j=0;j<3;j++)rect(c,white,markerX+j*3,3,2,3);
 word(c,r.breaks+'/'+r.goal,markerX+12,1,bright);
 word(c,r.trial&&!untimedTrial?Math.max(0,28-Math.floor(r.elapsed/1000))+'S':String(Math.floor(r.depth)).padStart(3,'0')+'M',106,1,white);
 if(paused||r.phase!==DownPhase.Play){
  rect(c,dark,12,15,104,37);box(c,rock,12,15,104,37);
  const label=paused?(jp?'いちじていし':'PAUSED'):
   r.phase===DownPhase.Finish?l.finish:r.phase===DownPhase.Win?l.win:r.phase===DownPhase.Time?l.time:l.lose;
  center(c,label,20,white);
  if(!paused){
   center(c,l.score+' '+r.score,31,rock);
   if(!r.trial)center(c,r.phase===DownPhase.Win?l.next+'  '+l.back:r.phase===DownPhase.Finish?l.back:l.retry+'  '+l.back,42,bright);
  }
 }
}
