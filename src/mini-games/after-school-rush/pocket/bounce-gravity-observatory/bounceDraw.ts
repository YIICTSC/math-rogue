import type {BounceView} from './bounceCore';
export type Palette='original'|'pocket';
export type Locale=0|1|2;
type Ink={dark:string;dim:string;mid:string;bright:string;hot:string;mark:string;done:string};
const mono:Ink={dark:'#15221c',dim:'#26392d',mid:'#6f9071',bright:'#e4efd1',hot:'#b5c0a2',mark:'#f3f8da',done:'#9fba91'};
const color:Ink={dark:'#172940',dim:'#27415a',mid:'#75afb1',bright:'#ecf5d1',hot:'#f8ab88',mark:'#ffe288',done:'#97dcb5'};
export const lcdCopy=[
 {name:'バウンス反重力',sub:'観測室',pick:'観測路',lock:'未解放',record:'記録',begin:'A で開始',goal:'印',exit:'出口',gravity:'重力',pause:'一時停止',win:'観測成功！',loss:'観測失敗',time:'時間切れ',next:'A で次へ',retry:'A 再挑戦',title:'B で戻る',all:'全観測完了'},
 {name:'BOUNCE GRAVITY',sub:'OBSERVATORY',pick:'ROUTE',lock:'LOCKED',record:'BEST',begin:'A START',goal:'SEAL',exit:'EXIT',gravity:'GRAV',pause:'PAUSED',win:'COMPLETE!',loss:'FAILED',time:'TIME OVER',next:'A NEXT',retry:'A RETRY',title:'B BACK',all:'ALL CLEARED'},
 {name:'バウンス',sub:'はんじゅうりょく',pick:'みち',lock:'みかいほう',record:'きろく',begin:'A はじめる',goal:'しるし',exit:'でぐち',gravity:'じゅうりょく',pause:'おやすみ',win:'クリア！',loss:'しっぱい',time:'じかんぎれ',next:'A つぎへ',retry:'A もういちど',title:'B もどる',all:'ぜんぶ クリア'},
] as const;
function txt(c:CanvasRenderingContext2D,v:string,x:number,y:number,s:string,size=8,align:CanvasTextAlign='left'){
 c.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillStyle=s;c.fillText(v,x,y);
}
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,ink:string){c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h)}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,ink:string){c.strokeStyle=ink;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
function sphere(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,jump:boolean){
 x=Math.round(x);y=Math.round(y);rect(c,x-2,y-3,5,7,i.bright);rect(c,x-3,y-2,7,5,i.bright);rect(c,x-2,y-2,3,2,i.mark);
 rect(c,x+1,y+1,2,2,i.dark);if(jump)rect(c,x-1,y+4,3,1,i.done);
}
function arrow(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,g:number){
 rect(c,x,y,1,5,i.bright);const p=g>0?y+3:y;rect(c,x-1,p,3,1,i.bright);rect(c,x-2,g>0?p-1:p+1,5,1,i.bright);
}
function surface(c:CanvasRenderingContext2D,i:Ink,top:number){
 rect(c,3,top,122,3,i.mid);rect(c,3,top+(top<25?2:0),122,1,i.bright);
 for(let q=8;q<123;q+=7)rect(c,q,top+(top<25?0:2),3,1,i.dark)
}
function mark(c:CanvasRenderingContext2D,i:Ink,x:number,top:boolean,isExit:boolean,phase:number,active:boolean,complete:boolean,age:number){
 const y=top?10:59,ink=complete?i.done:active?i.mark:i.mid;
 if(isExit){rect(c,x-6,y,13,3,ink);rect(c,x-6,top?13:55,1,4,ink);rect(c,x+6,top?13:55,1,4,ink);rect(c,x-2,top?14:57,5,1,ink)}
 else {rect(c,x-7,y,15,3,ink);for(let j=0;j<=phase;j++){rect(c,x-5+4*j,top?14:56,2,2,ink);}}
 if(active&&!complete&&Math.floor(age/12)%2===0){rect(c,x-2,top?19:51,5,1,i.bright);rect(c,x-1,top?18:52,3,1,i.bright);}
}
function heat(c:CanvasRenderingContext2D,i:Ink,x:number,top:boolean){
 const y=top?11:57;for(let q=-7;q<=7;q+=4){rect(c,x+q,y,2,3,i.hot);rect(c,x+q+1,top?14:56,1,1,i.hot);}
}
function board(c:CanvasRenderingContext2D,i:Ink,v:BounceView,l:Locale){
 rect(c,0,0,128,64,i.dark);
 for(let x=6;x<124;x+=11)for(let y=20;y<56;y+=10)rect(c,x,y,1,1,i.dim);
 surface(c,i,10);surface(c,i,59);rect(c,3,13,2,46,i.mid);rect(c,123,13,2,46,i.mid);
 const targets=[v.t0,v.t1,v.t2,v.t3];
 for(let p=0;p<v.targetCount;p++)mark(c,i,targets[p],p%2===1,p===v.targetCount-1,p,p===v.phase,p<v.phase,v.age);
 if(v.hazards>0)heat(c,i,v.h0,false);if(v.hazards>1)heat(c,i,v.h1,true);
 const obs=[[v.b0x,v.b0y,v.b0r,v.b0b],[v.b1x,v.b1y,v.b1r,v.b1b]];
 for(let p=0;p<v.blocks;p++){
  const [x,y,r,b]=obs[p];rect(c,x,y,r-x,b-y,i.dim);border(c,x,y,r-x,b-y,i.mid);rect(c,x+1,y+1,r-x-2,1,i.bright);
  for(let u=x+3;u<r-1;u+=4)rect(c,u,y+3,1,Math.max(1,b-y-5),i.mid);
 }
 const w=lcdCopy[l], label=v.phase===v.targetCount-1?w.exit:w.goal;
 txt(c,`${label} ${Math.min(v.phase+1,v.targetCount)}/${v.targetCount}`,2,0,i.bright,7);
 txt(c,w.gravity,51,0,i.mid,7);arrow(c,i,82,2,v.gravity);
 for(let j=0;j<3;j++){border(c,99+9*j,2,7,6,i.mid);if(j<v.lives)rect(c,101+9*j,3,3,4,i.mark);}
 sphere(c,i,v.x/256,v.y/256,!!v.jumpReady);
 if(v.event===3){const x=v.x/256,y=v.y/256;rect(c,x-7,y,2,1,i.mark);rect(c,x+6,y,2,1,i.mark);}
}
export function drawBounce(c:CanvasRenderingContext2D,o:{scene:'menu'|'board';palette:Palette;locale:Locale;index:number;open:number;best:number;pause:boolean;view?:BounceView}){
 const i=o.palette==='pocket'?color:mono,w=lcdCopy[o.locale];c.imageSmoothingEnabled=false;
 if(o.scene==='board'&&o.view){
  const v=o.view;board(c,i,v,o.locale);
  if(o.pause||v.status){
   rect(c,12,20,104,30,i.dark);border(c,12,20,104,30,i.bright);
   const msg=o.pause?w.pause:v.status===1?(v.stage===7&&!v.trial?w.all:w.win):v.reason===2?w.time:w.loss;
   txt(c,msg,64,23,i.mark,10,'center');
   txt(c,o.pause?'MENU':v.status===1?w.next:w.retry,64,36,i.bright,8,'center');
   if(!o.pause)txt(c,String(v.score),108,43,i.done,7,'right');
  }return;
 }
 rect(c,0,0,128,64,i.dark);border(c,1,1,126,62,i.mid);
 rect(c,5,4,118,1,i.mid);txt(c,w.name,64,7,i.bright,10,'center');txt(c,w.sub,64,18,i.mark,8,'center');
 sphere(c,i,16,37,true);rect(c,7,43,18,2,i.mid);rect(c,105,29,15,2,i.mid);sphere(c,i,113,35,false);
 txt(c,w.pick+' '+String(o.index+1)+'/8',64,32,i.bright,8,'center');
 txt(c,o.index>=o.open?w.lock:w.begin,64,43,i.mark,8,'center');
 txt(c,'<    '+w.record+' '+o.best+'    >',64,54,i.done,7,'center');
}
