import type {Palette,Scene,State} from './kleinCore';
const W=14,H=8,X=8,Y=13,CW=7,CH=6;
const copy={
 title:['クライン回廊','Klein Corridor','クラインかいろう'],
 subtitle:['星つなぎ','Trail','ほしつなぎ'],
 titleGo:['Aで出発','A: start','Aで はじめる'],
 levels:['回廊を選ぶ','Choose a corridor','かいろうを えらぶ'],
 best:['記録','Best','きろく'],
 stage:['回廊','Route','かいろう'],
 star:['星','Stars','ほし'],
 mirror:['反転','Flip','はんてん'],
 remain:['残','Left','のこり'],
 start:['Aで出発','PRESS A','Aで しゅっぱつ'],
 paused:['一時停止','Paused','おやすみ'],
 clear:['探査完了！','Route clear!','クリア！'],
 all:['全8回廊を探査！','All eight cleared!','8つ クリア！'],
 lost:['探索終了','Trail ended','おわり'],
 self:['尾に接触','Trail contact','しっぽに ふれた'],
 post:['柱に接触','Post contact','はしらに ふれた'],
 limit:['歩数不足','Steps used','ほすう おわり'],
 time:['時間切れ','Time over','じかんぎれ'],
 replay:['A 次  B 一覧','A next  B list','A つぎ  B いちらん'],
 retry:['A 再挑戦','A retry','A もういちど'],
} as const;
type Tone={bg:string,ink:string,muted:string,wall:string,grid:string,accent:string,body:string,soft:string};
const colors:Record<Palette,Tone>={
 pocket:{bg:'#eadfc0',ink:'#253b3d',muted:'#7b8b7c',wall:'#4d6662',grid:'#c7c7a1',accent:'#b96f4a',body:'#507e70',soft:'#d7d8b7'},
 original:{bg:'#102d3b',ink:'#f0f6df',muted:'#8ba99f',wall:'#b1c6bc',grid:'#274553',accent:'#ffcf69',body:'#65c9b8',soft:'#214752'}
};
const rect=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
function line(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,col:string){c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(x1+.5,y1+.5);c.lineTo(x2+.5,y2+.5);c.stroke();}
function txt(c:CanvasRenderingContext2D,v:string,x:number,y:number,col:string,size=7,align:CanvasTextAlign='left'){c.fillStyle=col;c.font=`bold ${size}px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN",sans-serif`;c.textBaseline='top';c.textAlign=align;c.fillText(v,x,y);}
function star(c:CanvasRenderingContext2D,x:number,y:number,t:Tone){rect(c,x+2,y,1,5,t.accent);rect(c,x,y+2,5,1,t.accent);rect(c,x+1,y+1,3,3,t.accent);rect(c,x+2,y+2,1,1,t.ink);}
function arrow(c:CanvasRenderingContext2D,x:number,y:number,d:number,col:string){if(d===1||d===2){line(c,x-2,y,x+2,y,col);const s=d===1?-1:1;line(c,x+2*s,y,x,y-2,col);line(c,x+2*s,y,x,y+2,col);}else{const s=d===4?-1:1;line(c,x,y-2,x,y+2,col);line(c,x,y+2*s,x-2,y,col);line(c,x,y+2*s,x+2,y,col);}}
function topology(c:CanvasRenderingContext2D,t:Tone,x:number,y:number,w:number,h:number){
 c.strokeStyle=t.muted;c.strokeRect(x+.5,y+.5,w-1,h-1);
 for(let i=0;i<3;i++){rect(c,x-2,y+2+i*(h-4)/3,2,2,t.accent);rect(c,x+w,y+h-4-i*(h-4)/3,2,2,t.accent);}
 arrow(c,x+w/2,y-3,2,t.muted);arrow(c,x+w/2,y+h+2,2,t.muted);
}
export function drawKlein(c:CanvasRenderingContext2D,scene:Scene,s:State|undefined,stage:number,open:number,best:number,lang:number,palette:Palette,paused:boolean,cut:boolean){
 const t=colors[palette],l=(k:keyof typeof copy)=>copy[k][lang];c.imageSmoothingEnabled=false;rect(c,0,0,128,64,t.bg);
 if(scene==='title'){
  topology(c,t,12,28,38,21);for(let i=0;i<5;i++){rect(c,17+4*i,34+(i%2)*3,3,3,t.body);}
  star(c,39,40,t);txt(c,l('title'),64,2,t.ink,12,'center');txt(c,l('subtitle'),64,17,t.accent,9,'center');
  txt(c,l('titleGo'),84,32,t.ink,8,'center');txt(c,l('best')+' '+best,84,46,t.muted,7,'center');return;
 }
 if(scene==='levels'){
  txt(c,l('levels'),64,1,t.ink,10,'center');txt(c,l('best')+' '+best,64,12,t.muted,7,'center');
  for(let n=0;n<8;n++){const x=10+(n%4)*28,y=22+Math.floor(n/4)*17,locked=n>=open,sel=n===stage;rect(c,x,y,24,14,sel?t.accent:t.soft);c.strokeStyle=sel?t.ink:t.wall;c.strokeRect(x+.5,y+.5,23,13);txt(c,locked?'×':String(n+1),x+12,y+2,sel?t.bg:locked?t.muted:t.ink,10,'center');if(!locked&&!sel)rect(c,x+2,y+12,2,1,t.ink);}
  txt(c,'A / B',64,56,t.muted,7,'center');return;
 }
 if(scene==='complete'){txt(c,l('all'),64,13,t.ink,12,'center');for(let i=0;i<8;i++)star(c,23+i*11,32,t);txt(c,l('best')+' '+best,64,47,t.accent,9,'center');return;}
 if(!s)return;
 const ss=Math.max(0,s.budget-s.steps);
 txt(c,l('star')+' '+s.collected+'/'+s.total,2,1,t.ink,7);txt(c,l('mirror')+' '+s.mirror+'/'+s.need,47,1,t.ink,7);txt(c,l('remain')+' '+ss,126,1,t.ink,7,'right');
 rect(c,X-1,Y-1,W*CW+2,H*CH+2,t.grid);rect(c,X,Y,W*CW,H*CH,t.bg);
 for(let a=0;a<=W;a++)line(c,X+a*CW,Y,X+a*CW,Y+H*CH-1,t.grid);
 for(let b=0;b<=H;b++)line(c,X,Y+b*CH,X+W*CW-1,Y+b*CH,t.grid);
 /* The two sides carry opposite row markers. The same printed marker is the linked row. */
 if(s.guide){for(let row=0;row<H;row++){const py=Y+row*CH;const v=row+1,w=H-row;txt(c,String(v),2,py-1,t.accent,5);txt(c,String(w),X+W*CW+1,py-1,t.accent,5);}
  for(let col=0;col<W;col+=2){rect(c,X+col*CW+2,Y-3,2,1,t.wall);rect(c,X+col*CW+2,Y+H*CH+2,2,1,t.wall);}
 }
 for(const id of s.blocks){const x=X+(id%W)*CW+1,y=Y+Math.floor(id/W)*CH+1;rect(c,x,y,5,4,t.wall);rect(c,x,y,1,1,t.bg);rect(c,x+4,y+3,1,1,t.bg);line(c,x+1,y+3,x+3,y+1,t.bg);}
 if(s.star>=0){const id=s.star;star(c,X+(id%W)*CW+1,Y+Math.floor(id/W)*CH,t);}
 /* Body is drawn as individual cells so the mirror teleport is not falsely drawn as a screen-spanning segment. */
 for(let i=s.body.length-1;i>=0;i--){const id=s.body[i],x=X+(id%W)*CW+1,y=Y+Math.floor(id/W)*CH+1;rect(c,x,y,5,4,i===0?t.ink:t.body);if(i!==0){rect(c,x+1,y+1,3,2,t.bg);rect(c,x+2,y+1,1,2,t.body);}}
 const hx=X+s.headX*CW+3,hy=Y+s.headY*CH+3;arrow(c,hx,hy,s.dir,t.bg);
 /* Orientation changes ONLY after an actual reflected seam crossing. */
 const rx=118;line(c,rx,19,rx,35,t.muted);arrow(c,rx,24,s.orient?8:4,t.ink);arrow(c,rx,31,s.orient?4:8,t.accent);txt(c,String(s.normal),rx,39,t.muted,7,'center');rect(c,112,51,13,2,t.grid);rect(c,112,51,Math.floor(13*s.stepAge/Math.max(1,s.speed)),2,t.accent);
 if(!s.mode&&!s.phase&&!cut&&!paused){rect(c,33,28,62,10,t.soft);txt(c,l('start'),64,29,t.ink,7,'center');}
 if(s.phase||paused||cut){rect(c,14,18,100,30,t.soft);c.strokeStyle=t.wall;c.strokeRect(14.5,18.5,99,29);const title=cut?l('time'):paused?l('paused'):s.phase===1?l('clear'):l('lost');txt(c,title,64,20,t.ink,10,'center');const issue=s.reason===1?l('self'):s.reason===2?l('post'):s.reason===3?l('limit'):l('time');txt(c,cut?'':paused?'A / B':s.phase===1?l('replay'):issue,64,33,t.ink,7,'center');}
}
