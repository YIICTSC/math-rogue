import type {TowerView} from './towerCore';
export type Palette='original'|'pocket';
export type Scene='title'|'select'|'field';
type Ink={bg:string;wall:string;rail:string;railTop:string;ink:string;hero:string;heroShadow:string;wind:string;open:string;flag:string;accent:string};
const colored:Ink={bg:'#16273c',wall:'#294052',rail:'#7595a4',railTop:'#b4d0d6',ink:'#ecedd9',hero:'#f6d084',heroShadow:'#c48862',wind:'#dbaeeb',open:'#7bd6d6',flag:'#a7d3a1',accent:'#ffd99a'};
const plain:Ink={bg:'#17291d',wall:'#2a412e',rail:'#718a69',railTop:'#bed0a6',ink:'#eff4d8',hero:'#edf0bb',heroShadow:'#8ea16e',wind:'#d1e7ac',open:'#f4f8d8',flag:'#b3c895',accent:'#e2efb7'};
const w=[
 {title:'風穴の塔',start:'Aで開始',select:'層を選ぶ',best:'記録',life:'命',goal:'上へ！',win:'塔を踏破！',lose:'最下段で力尽きた',time:'時間切れ',retry:'A 再挑戦',next:'A 次の塔',hint:'穴の下で A',stun:'きぜつ',rise:'ジャンプ',fall:'落下'},
 {title:'WINDGATE TOWER',start:'A START',select:'CHOOSE TOWER',best:'BEST',life:'LIFE',goal:'UP!',win:'TOWER CLEAR!',lose:'BOTTOM LOST',time:'TIME OVER',retry:'A RETRY',next:'A NEXT TOWER',hint:'A UNDER GAP',stun:'DAZED',rise:'JUMP',fall:'FALL'},
 {title:'かざあなの とう',start:'Aで はじめる',select:'とうを えらぶ',best:'きろく',life:'いのち',goal:'うえへ！',win:'のぼれた！',lose:'ちからつきた',time:'じかんぎれ',retry:'A もういちど',next:'A つぎの とう',hint:'あなの したで A',stun:'きぜつ',rise:'ジャンプ',fall:'おちる'},
]as const;
function box(c:CanvasRenderingContext2D,t:string,x:number,y:number,a:number,b:number){c.fillStyle=t;c.fillRect(x,y,a,b)}
function label(c:CanvasRenderingContext2D,t:string,x:number,y:number,color:string,size=7,align:CanvasTextAlign='left'){c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillText(t,x,y);}
const mod=(x:number)=>((x%120)+120)%120;
const dist=(a:number,b:number)=>Math.min(Math.abs(a-b),120-Math.abs(a-b));
function hero(c:CanvasRenderingContext2D,p:Ink,x:number,y:number,stun:boolean){
 for(const off of [-120,0,120]){const a=x+4+off,b=Math.round(y);box(c,p.heroShadow,a-2,b+2,5,3);box(c,p.hero,a-1,b,3,2);box(c,p.hero,a-2,b+4,2,1);box(c,p.hero,a+1,b+4,2,1);if(stun){box(c,p.accent,a-3,b-1,1,1);box(c,p.accent,a+3,b-1,1,1);}}
}
function base(c:CanvasRenderingContext2D,p:Ink){box(c,p.bg,0,0,128,64);for(let x=5;x<127;x+=20){box(c,p.wall,x,10,1,54);for(let y=15;y<60;y+=12){box(c,p.wall,x+3,y,2,1);}}}
export function drawTower(c:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;selected:number;open:number;best:number;scores:number[];resume:number;view?:TowerView}){
 const p=o.palette==='pocket'?colored:plain,l=w[o.locale]??w[0];base(c,p);
 if(o.scene==='title'){
  for(let k=0;k<5;k++){const y=53-k*9;box(c,p.rail,8,y,112,2);box(c,p.bg,18+(k*23)%80,y,19,2);}
  hero(c,p,41,44,false);box(c,p.flag,99,7,1,12);box(c,p.flag,100,7,9,5);
  box(c,p.bg,12,10,103,21);label(c,'JUMPING JACK',64,10,p.accent,10,'center');label(c,l.title,64,22,p.ink,8,'center');box(c,p.bg,36,55,58,8);label(c,l.start,64,55,p.ink,7,'center');return;
 }
 if(o.scene==='select'){label(c,l.select,4,0,p.ink,8);label(c,l.best+' '+o.best,124,0,p.accent,7,'right');
  for(let i=0;i<8;i++){const x=6+(i%4)*30,y=13+Math.floor(i/4)*22,active=i===o.selected,available=i<o.open;box(c,active?p.open:p.wall,x,y,26,19);box(c,p.bg,x+1,y+1,24,17);label(c,String(i+1),x+13,y+1,available?p.ink:p.rail,8,'center');label(c,available?(o.scores[i]?String(o.scores[i]):i===o.resume?'○':'−'):'×',x+13,y+10,available?p.accent:p.rail,7,'center');}
  label(c,l.start,64,56,p.ink,7,'center');return;
 }
 const v=o.view;if(!v)return;
 const step=v.target===3?14:7,fy=(i:number)=>60-i*step;
 const hole=(floor:number,x:number)=>v.holes.some(g=>g[0]===floor&&dist(g[1],x)<=g[2]-1);
 // Playfield is clipped horizontally; circular openings and runner genuinely wrap.
 c.save();c.beginPath();c.rect(4,9,120,55);c.clip();
 for(let f=0;f<=v.target;f++){const y=fy(f);for(let x=0;x<120;x++)if(f===0||!hole(f,x))box(c,p.railTop,x+4,y,1,1);for(let x=0;x<120;x++)if(f===0||!hole(f,x))box(c,p.rail,x+4,y+1,1,1);
  if(f>0)for(const h of v.holes){if(h[0]!==f)continue;const min=mod(h[1]-h[2]),max=mod(h[1]+h[2]);box(c,p.open,min+4,y,1,2);box(c,p.open,max+4,y,1,2);if(h[5]){const a=h[1]+4;box(c,p.open,a,y-2,1,1);box(c,p.open,a+(h[4]>0?1:-1),y-3,1,1);}}
 }
 for(const g of v.wind){const y=fy(g[0])-4,a=g[1]+4;box(c,p.wind,a-1,y+1,3,2);box(c,p.wind,a,y,1,4);}
 let lev=v.layer;if(v.mode===1)lev=v.climbFrom+(12-v.timer)/12;
 if(v.mode===2)lev=v.layer-(10-v.timer)/10;
 hero(c,p,v.x,fy(lev)-5,v.mode===3);c.restore();
 box(c,p.bg,0,0,128,9);label(c,l.life+' '+v.lives,2,0,p.accent,7);label(c,v.layer+'/'+v.target,63,0,p.ink,7,'center');label(c,String(v.score),126,0,p.ink,7,'right');
 if(v.mode===3&&!v.status){box(c,p.bg,88,52,39,7);label(c,l.stun,126,52,p.accent,6,'right');}
 if(v.status){box(c,p.bg,8,22,112,22);box(c,p.open,8,22,112,1);label(c,v.status===1?l.win:v.status===2?l.lose:l.time,64,24,p.accent,8,'center');label(c,v.trial?String(v.score):v.status===1?l.next:l.retry,64,35,p.ink,7,'center');}
}