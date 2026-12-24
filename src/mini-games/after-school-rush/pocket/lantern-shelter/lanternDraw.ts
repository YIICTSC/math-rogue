import {lanternRadius,type LanternView} from './lanternCore';
export type Palette='original'|'pocket';
export type Locale=0|1|2;
type Ink={night:string;frame:string;line:string;bright:string;lamp:string;closed:string;pollen:string;glow:string;glowfill:string};
const mono:Ink={night:'#16271e',frame:'#29412e',line:'#73916f',bright:'#edf3d1',lamp:'#e9f1c7',closed:'#638068',pollen:'#b5c9a7',glow:'#d6ebbb',glowfill:'#3d6548'};
const color:Ink={night:'#1d3048',frame:'#35546a',line:'#7ea8a0',bright:'#eff4d7',lamp:'#ffda77',closed:'#647d88',pollen:'#d5b8e5',glow:'#a4ecdc',glowfill:'#396e75'};
export const words=[
 {name:'ナイトレイド',sub:'雨灯の温室',wave:'観測波',endless:'無限',locked:'未解放',best:'記録',enter:'A で開始',start:'A 雨灯開始',light:'光',shelter:'温室',remain:'花粉',pause:'一時停止',win:'温室保全！',lose:'全温室閉鎖',time:'時間切れ',next:'A 次へ',again:'A 再挑戦',all:'全8波完了！'},
 {name:'NIGHT RAID',sub:'LANTERN SHELTER',wave:'WAVE',endless:'ENDLESS',locked:'LOCKED',best:'BEST',enter:'A START',start:'A BEGIN',light:'LIGHT',shelter:'HUT',remain:'POLLEN',pause:'PAUSED',win:'SHELTERED!',lose:'ALL SHUT',time:'TIME OUT',next:'A NEXT',again:'A RETRY',all:'ALL 8 WAVES!'},
 {name:'ナイトレイド',sub:'あめあかりの おんしつ',wave:'なみ',endless:'むげん',locked:'みかいほう',best:'きろく',enter:'A はじめる',start:'A あめあかり',light:'ひかり',shelter:'おんしつ',remain:'かふん',pause:'おやすみ',win:'まもった！',lose:'ぜんぶ とじた',time:'じかんぎれ',next:'A つぎへ',again:'A もういちど',all:'8なみ クリア！'},
] as const;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,i:string){c.fillStyle=i;c.fillRect(Math.round(x),Math.round(y),w,h)}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,i:string){c.strokeStyle=i;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
function text(c:CanvasRenderingContext2D,t:string,x:number,y:number,ink:string,size=8,a:CanvasTextAlign='left'){c.font=`bold ${size}px "Noto Sans CJK JP",sans-serif`;c.textBaseline='top';c.textAlign=a;c.fillStyle=ink;c.fillText(t,x,y);}
function greenhouse(c:CanvasRenderingContext2D,i:Ink,x:number,on:boolean){
 x=Math.round(x);const ink=on?i.lamp:i.closed;
 rect(c,x-7,58,15,4,ink);rect(c,x-6,55,13,3,ink);rect(c,x-4,53,9,2,ink);rect(c,x-2,52,5,1,ink);
 rect(c,x-4,57,9,4,i.night);
 if(on){rect(c,x-3,58,2,3,i.bright);rect(c,x+2,58,2,3,i.bright);rect(c,x,55,1,4,ink);}
 else {rect(c,x-3,58,7,1,i.closed);rect(c,x-2,59,5,1,i.closed);}
}
function pollen(c:CanvasRenderingContext2D,i:Ink,x:number,y:number){
 x=Math.round(x);y=Math.round(y);rect(c,x,y-1,1,3,i.pollen);rect(c,x-1,y,3,1,i.pollen);rect(c,x,y,1,1,i.bright);
}
function aura(c:CanvasRenderingContext2D,i:Ink,x:number,y:number,r:number){
 x=Math.round(x);y=Math.round(y);const lo=(r-1)*(r-1),hi=(r+1)*(r+1);
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  const sq=dx*dx+dy*dy;
  if(sq>=lo&&sq<=hi)rect(c,x+dx,y+dy,1,1,i.glow);
  else if(sq<lo&&(dx+dy)%4===0&&dx%2===0)rect(c,x+dx,y+dy,1,1,i.glowfill);
 }
 rect(c,x,y,1,1,i.bright);
}
function cursor(c:CanvasRenderingContext2D,i:Ink,x:number,y:number){
 x=Math.round(x);y=Math.round(y);rect(c,x-4,y,2,1,i.bright);rect(c,x+3,y,2,1,i.bright);rect(c,x,y-4,1,2,i.bright);rect(c,x,y+3,1,2,i.bright);rect(c,x,y,1,1,i.lamp);
}
function field(c:CanvasRenderingContext2D,i:Ink,v:LanternView,l:Locale){
 const n=(k:number)=>v.values[k],w=words[l];rect(c,0,0,128,64,i.night);
 // Greenhouse trusses and distant glass, independent original pixel art.
 rect(c,0,9,128,1,i.line);rect(c,0,63,128,1,i.line);
 for(let x=5;x<125;x+=20){rect(c,x,10,1,42,i.frame);rect(c,x,10,7,1,i.frame);}
 for(let y=14;y<51;y+=10)for(let x=3;x<127;x+=9)rect(c,x,y,1,1,i.frame);
 for(const g of v.glows)if(g.active)aura(c,i,g.x,g.y,lanternRadius(g.age));
 for(const p of v.pollen)if(p.active)pollen(c,i,p.x,p.y);
 v.shelters.forEach((x,k)=>greenhouse(c,i,x,!!(n(13)&(1<<k))));
 cursor(c,i,n(16)/256,n(17)/256);
 rect(c,0,0,128,9,i.night);text(c,w.shelter+' '+n(12)+'/'+n(29),2,0,i.lamp,7);
 text(c,w.light+' '+n(15)+'/'+n(12),49,0,i.glow,7);
 text(c,n(3)?w.endless:w.remain+' '+(n(7)-n(9)),125,0,i.bright,7,'right');
 if(!n(4)){rect(c,30,23,68,12,i.night);border(c,30,23,68,12,i.line);text(c,w.start,64,25,i.lamp,7,'center');}
}
export function drawLantern(c:CanvasRenderingContext2D,o:{scene:'menu'|'field';palette:Palette;locale:Locale;selected:number;open:number;best:number;pause:boolean;view?:LanternView}){
 const i=o.palette==='pocket'?color:mono,w=words[o.locale];c.imageSmoothingEnabled=false;
 if(o.scene==='field'&&o.view){const v=o.view,n=(k:number)=>v.values[k];field(c,i,v,o.locale);
  if(o.pause||n(0)){
   rect(c,14,21,100,27,i.night);border(c,14,21,100,27,i.bright);const label=o.pause?w.pause:n(0)===1?(n(1)===7&&!n(2)?w.all:w.win):n(20)===2?w.time:w.lose;
   text(c,label,64,23,i.lamp,9,'center');text(c,o.pause?'MENU':n(0)===1?w.next:w.again,64,36,i.glow,7,'center');if(!o.pause)text(c,String(n(18)),111,40,i.bright,7,'right');
  }return;
 }
 rect(c,0,0,128,64,i.night);border(c,1,1,126,62,i.line);
 text(c,w.name,64,5,i.lamp,10,'center');text(c,w.sub,64,17,i.bright,8,'center');
 greenhouse(c,i,12,true);greenhouse(c,i,115,true);aura(c,i,16,42,7);pollen(c,i,112,32);
 text(c,o.selected===8?w.endless:w.wave+' '+(o.selected+1)+'/8',64,31,i.bright,8,'center');
 text(c,o.selected!==8&&o.selected>=o.open?w.locked:w.enter,64,42,i.glow,8,'center');
 text(c,'<   '+w.best+' '+o.best+'   >',64,54,i.line,7,'center');
}
