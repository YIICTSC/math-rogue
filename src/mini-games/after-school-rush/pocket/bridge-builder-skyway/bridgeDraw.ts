import type {BridgeView} from './bridgeCore';
export type Palette='original'|'pocket';
type Scene='title'|'field';
type Ink={sky:string;far:string;line:string;floor:string;pillar:string;mark:string;player:string;paper:string;notice:string};
const mono:Ink={sky:'#151c18',far:'#303d32',line:'#e4ecd8',floor:'#dce8c6',pillar:'#a4b79a',mark:'#1c2620',player:'#eaf2d7',paper:'#fff8db',notice:'#dce8c6'};
const pocket:Ink={sky:'#19304a',far:'#35546b',line:'#f9efd0',floor:'#d7ead5',pillar:'#648588',mark:'#1b3148',player:'#ffc170',paper:'#ffecae',notice:'#f2ba75'};
const words=[
 {title:'放課後の連絡橋',ready:'A 長押し',rise:'A を離す',roll:'橋を架ける',walk:'わたる',center:'中央 +50',short:'短すぎ',long:'長すぎ',clear:'全クリア！',lose:'落下…',time:'時間切れ',pause:'一時停止',begin:'A で開始',retry:'A でもう一度',best:'記録',cross:'渡れ',from:'連絡便'},
 {title:'SKYWAY STUDIO',ready:'HOLD A',rise:'RELEASE A',roll:'LAY BRIDGE',walk:'CROSSING',center:'CENTER +50',short:'TOO SHORT',long:'TOO LONG',clear:'ALL CLEAR!',lose:'MISJUDGED',time:'TIME OVER',pause:'PAUSED',begin:'A TO START',retry:'A TO RETRY',best:'BEST',cross:'CROSS',from:'COURIER'},
 {title:'ほうかごの れんらくきょう',ready:'A ながおし',rise:'A を はなす',roll:'はしを かける',walk:'わたる',center:'まんなか +50',short:'みじかい',long:'ながい',clear:'クリア！',lose:'おちた…',time:'じかんぎれ',pause:'おやすみ',begin:'A で はじめる',retry:'A で もういちど',best:'きろく',cross:'わたれ',from:'れんらくびん'},
] as const;
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,ink:string,size=8,align:CanvasTextAlign='left'){
 ctx.fillStyle=ink;ctx.font=`bold ${size}px "Noto Sans CJK JP",sans-serif`;ctx.textBaseline='top';ctx.textAlign=align;ctx.fillText(s,x,y);
}
function line(ctx:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,color:string,width=2){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='square';ctx.beginPath();ctx.moveTo(Math.round(x1),Math.round(y1));ctx.lineTo(Math.round(x2),Math.round(y2));ctx.stroke();
}
function skyline(ctx:CanvasRenderingContext2D,c:Ink){
 ctx.fillStyle=c.sky;ctx.fillRect(0,0,128,64);
 ctx.fillStyle=c.far;
 ctx.fillRect(2,25,15,19);ctx.fillRect(5,22,9,4);ctx.fillRect(21,30,18,15);ctx.fillRect(24,26,12,5);
 ctx.fillRect(71,28,17,17);ctx.fillRect(90,24,14,21);ctx.fillRect(107,31,18,14);
 for(const x of [5,10,24,29,34,74,79,95,100,112,117]){ctx.fillStyle=c.sky;ctx.fillRect(x,32,2,3);ctx.fillRect(x,38,2,3);}
 ctx.fillStyle=c.far;ctx.fillRect(43,18,13,2);ctx.fillRect(46,16,7,2);ctx.fillRect(111,15,10,2);ctx.fillRect(114,13,4,2);
 ctx.fillStyle=c.mark;ctx.fillRect(0,56,128,8);
}
function platform(ctx:CanvasRenderingContext2D,c:Ink,x:number,span:number,top:number,mark:boolean){
 const a=Math.round(x);ctx.fillStyle=c.pillar;ctx.fillRect(a,top+2,span,10);
 ctx.fillStyle=c.floor;ctx.fillRect(a,top,span,3);
 if(span>5){ctx.fillStyle=c.mark;ctx.fillRect(a+2,top+4,2,7);ctx.fillRect(a+span-4,top+4,2,7);}
 if(mark){const m=a+Math.floor(span/2);ctx.fillStyle=c.mark;ctx.fillRect(m,top,1,3);ctx.fillRect(m-1,top+4,3,1);
   // The central landing notch is visible in either palette and always the same width.
   ctx.fillStyle=c.notice;ctx.fillRect(m,top-3,1,2);ctx.fillRect(m-1,top-2,3,1);}
}
function courier(ctx:CanvasRenderingContext2D,c:Ink,x:number,y:number,step=0){
 x=Math.round(x);y=Math.round(y);
 ctx.fillStyle=c.player;ctx.fillRect(x-2,y-9,5,4);ctx.fillRect(x-1,y-10,3,1);
 ctx.fillRect(x-2,y-5,5,4);ctx.fillRect(x-2,y-1,1,1);ctx.fillRect(x+2,y-1,1,1);
 ctx.fillStyle=c.mark;ctx.fillRect(x+1,y-8,1,1);
 ctx.fillStyle=c.paper;ctx.fillRect(x-4,y-5,2,3);
 if(step%6<3){ctx.fillRect(x-3,y-1,2,1);}else ctx.fillRect(x+2,y-1,2,1);
}
export function drawBridge(ctx:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;pause:boolean;best:number;bestCross:number;view?:BridgeView}){
 const c=o.palette==='pocket'?pocket:mono,w=words[o.locale]??words[0];
 ctx.imageSmoothingEnabled=false;skyline(ctx,c);
 if(o.scene==='title'||!o.view){
  platform(ctx,c,5,27,44,false);platform(ctx,c,64,18,44,true);
  line(ctx,31,43,55,9,c.floor,2);courier(ctx,c,27,43);
  text(ctx,w.title,64,2,c.line,o.locale===2?8:9,'center');text(ctx,w.best+' '+o.best+'  '+o.bestCross+'/8',64,14,c.paper,7,'center');
  text(ctx,w.begin,64,56,c.line,8,'center');return;
 }
 const v=o.view,shift=v.phase===4?Math.round((v.next+v.width-1-v.pivot)*v.frame/18):0,p=v.pivot-shift,top=v.top;
 platform(ctx,c,4-shift,v.pivot-3,top,false);
 platform(ctx,c,v.next-shift,v.width,top,true);
 if(v.length>0){
   const angle=v.phase===1?0:v.phase===2?Math.PI/2*(v.frame/20):Math.PI/2;
   const x=p+Math.sin(angle)*(v.length-1),y=top-1-Math.cos(angle)*(v.length-1);
   line(ctx,p,top-1,x,y,c.paper,2);
 }
 courier(ctx,c,v.heroX-shift,v.heroY,v.phase===3?v.heroX:0);
 ctx.fillStyle=c.sky;ctx.fillRect(0,0,128,10);
 text(ctx,w.cross+' '+v.crossed+'/'+v.target,2,1,c.line,7);text(ctx,String(v.score),126,1,c.paper,8,'right');
 const state=v.phase===1?w.rise:v.phase===2?w.roll:v.phase===3?w.walk:v.phase===4&&v.center?w.center:v.phase===5?(v.reason===1?w.short:w.long):w.ready;
 text(ctx,state,64,56,c.line,7,'center');
 if(o.pause||v.status){
  ctx.fillStyle=c.mark;ctx.fillRect(12,16,104,31);line(ctx,12,16,115,16,c.floor,1);line(ctx,12,46,115,46,c.floor,1);
  const headline=o.pause?w.pause:v.status===1?w.clear:v.status===3?w.time:v.reason===1?w.short:w.long;
  text(ctx,headline,64,19,c.line,11,'center');
  text(ctx,o.pause?w.begin:w.best+' '+v.score+' · '+v.crossed+'/'+v.target,64,33,c.paper,8,'center');
 }
}
