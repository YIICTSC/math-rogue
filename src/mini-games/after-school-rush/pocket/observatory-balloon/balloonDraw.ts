import type {BalloonPalette,BalloonScene,BalloonState} from './balloonCore';
type Ink={bg:string;panel:string;line:string;ink:string;hot:string;ok:string;warn:string;sky:string;metal:string;paper:string};
const original:Ink={bg:'#111930',panel:'#263759',line:'#6684a5',ink:'#fff1da',hot:'#ffd55d',ok:'#84edbc',warn:'#ff8d8b',sky:'#8ac6db',metal:'#b9ced5',paper:'#f1a875'};
const pocket:Ink={bg:'#182b33',panel:'#345050',line:'#73948a',ink:'#e9f1cf',hot:'#f0d380',ok:'#bcdda4',warn:'#f29984',sky:'#a6d2cf',metal:'#bcd2be',paper:'#d5a47d'};
const mono:Ink={bg:'#18262b',panel:'#34484b',line:'#75918b',ink:'#eef4e4',hot:'#f9fbea',ok:'#ccded1',warn:'#b8cac2',sky:'#9baea5',metal:'#c4d0c9',paper:'#8da199'};
const colors=(p:BalloonPalette)=>p==='pocket'?pocket:p==='mono'?mono:original;
const glyph:Record<string,string[]>={
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111'],
 A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['111','100','100','100','111'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['111','100','101','101','111'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],J:['011','001','001','101','111'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','111','101'],O:['111','101','101','101','111'],P:['110','101','110','100','100'],Q:['111','101','101','111','001'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['101','101','111','111','101'],X:['101','101','010','101','101'],Y:['101','101','010','010','010'],Z:['111','001','010','100','111'], '/':['001','001','010','100','100'],':':['000','010','000','010','000'],'!':['010','010','010','000','010'],'-':['000','000','111','000','000'],'+':['000','010','111','010','000'],
 'く':['00010','00100','01000','10000','01000','00100','00010'],
 'う':['01110','00000','11110','00001','00001','00010','01100'],
 'き':['00100','11111','00100','11111','00110','10000','01110'],
 'の':['01110','10101','10101','10101','11001','10001','01110'],
 'こ':['00000','01110','00010','00000','10000','10000','01111'],
 'り':['10010','10010','10010','10010','01010','00010','01100'],
 'そ':['01110','00100','01000','11111','00100','01000','00111'],
 'お':['01000','11100','01011','01101','11001','10001','01010'],
 'す':['00100','11111','00100','01110','01010','00100','01000'],
 'ち':['01000','11111','01000','01110','00001','10001','01110'],
 'い':['10000','10001','10001','10001','10010','01010','00100'],
 'と':['01000','01001','00110','01000','10000','10000','01111'],
 'ぶ':['00100','01000','00101','10000','10010','10101','01010'],
 'ひ':['00000','11101','01001','10010','10010','10010','01100'],
 'ろ':['11110','00100','01000','11110','00001','10001','01110'],
 'た':['01000','11110','01000','01111','01000','10000','10111'],
 'か':['01000','11110','01010','01011','01001','10001','10010'],
 '空':['0001000','1111111','1010101','0011100','0001000','0011100','1111111'],
 '気':['0011111','0100000','0011110','0101010','0010100','0101010','1000011'],
 '残':['1110100','0101111','0100010','1111111','0100100','0011010','1100011'],
 '底':['0111111','0100100','0101111','0101000','0101110','0111010','1000001'],
 '押':['1011111','1110101','1011111','1110101','1011111','1010100','0100100'],
 '跳':['1101010','1010101','1101010','0101010','1110111','1011001','1010011'],
 '小':['0001000','0001000','0101010','0101001','1001001','0001000','0011000'],
 '大':['0001000','0001000','1111111','0011100','0010100','0100010','1000001'],
 '高':['0001000','1111111','0100010','0111110','1111111','1011101','1011101'],
 '度':['0111111','0101010','0111111','0100100','0111110','0001100','1110011'],
 '上':['0001000','0001000','0001110','0001000','0001000','0001000','1111111'],
 '昇':['0011110','0010010','0011110','0010010','1111111','0010100','0100100'],
 '遅':['1000000','0101110','0001010','1011111','1010100','1001111','0111111'],
 'さ':['00100','11111','00010','00111','00001','10000','01111'],
 'ぼ':['10111','10100','10111','10100','10101','10110','10001'],
 'る':['11110','00100','01000','11110','00001','10101','01110'],
 '%':['10001','10010','00100','01001','10001'],'>':['100','010','001','010','100'],'?':['111','001','010','000','010'],
};
const lcd={title:['観測気球の空気工房','BALLOON WORKSHOP','かんそくききゅう'],sub:['空気をためて空を観測','Pump to explore the sky','くうきをためて そらへ'],
 choose:['観測コース','OBSERVATION COURSE','そらを えらぶ'],info1:['A 小ジャンプ / B 大ジャンプ','A short / B high jump','A ちい B おおジャンプ'],
 info2:['底に着いたらもう一度！','Jump again at the bottom.','そこに ついたら ジャンプ'],
 info3:['空気をためて高さを競う','Fill balloon; reach its goal.','くうきを ためて そらへ'],
 air:['空気','AIR','くうき'],left:['残り','LEFT','のこり'],ready:['底!','JUMP!','そこ!'],late:['遅い','LATE','おそい'],jump:['跳','HOP','とぶ'],pump:['押す','PUMP','おす'],up:['上昇','RISE','のぼる'],height:['高度','ALT','たかさ'],small:['A小 B大','A LOW B HIGH','Aちい Bおお'],win:['観測成功！','OBSERVED!','かんそく クリア！'],lose:['高度が足りない','TOO LOW','たかさが たりない'],pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],all:['全8観測を達成！','8 COURSES CLEAR','ぜんぶ クリア！']} as const;
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){rect(c,x,y,w,1,k);rect(c,x,y+h-1,w,1,k);rect(c,x,y,1,h,k);rect(c,x+w-1,y,1,h,k);}
function pixel(c:CanvasRenderingContext2D,s:string,x:number,y:number,k:string){let dx=x;for(const ch of s){const a=glyph[ch];if(!a){dx+=4;continue;}for(let j=0;j<a.length;j++)for(let i=0;i<a[j].length;i++)if(a[j][i]==='1')rect(c,dx+i,y+j,1,1,k);dx+=a[0].length+1;}}
function centered(c:CanvasRenderingContext2D,s:string,x:number,y:number,k:string,size=9){c.fillStyle=k;c.font=size+'px "Noto Sans CJK JP", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,124);}
function star(c:CanvasRenderingContext2D,x:number,y:number,k:string){for(const [a,b] of [[2,0],[2,1],[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[1,4],[3,4]])rect(c,x+a,y+b,1,1,k);}
function balloon(c:CanvasRenderingContext2D,x:number,y:number,r:number,k:Ink){ // real silhouette size based on stored or remaining air
 for(let j=-r;j<=r;j++){const hw=Math.floor(Math.sqrt(Math.max(0,r*r-j*j)));if(hw){rect(c,x-hw,y+j,hw*2+1,1,k.line);if(hw>1&&j>-r&&j<r)rect(c,x-hw+1,y+j,hw*2-1,1,k.hot);}}
 rect(c,x-1,y+r,3,3,k.paper);rect(c,x-r+3,y-r+3,2,4,k.ink);
}
function scientist(c:CanvasRenderingContext2D,x:number,y:number,k:Ink,airborne:boolean){ // independent pixel student/field recorder
 rect(c,x-3,y,7,1,k.ink);rect(c,x-4,y+1,9,3,k.paper);rect(c,x-3,y+4,7,3,k.ink);rect(c,x+1,y+5,1,1,k.bg);
 rect(c,x-4,y+7,9,5,k.sky);rect(c,x-5,y+8,2,4,k.metal);rect(c,x+5,y+8,2,3,k.paper);
 rect(c,x-3,y+12,2,airborne?2:3,k.ink);rect(c,x+2,y+12,2,3,k.ink);
}
function cloud(c:CanvasRenderingContext2D,x:number,y:number,k:Ink){rect(c,x+2,y,8,2,k.sky);rect(c,x,y+2,14,2,k.sky);rect(c,x+3,y+4,11,1,k.sky);}
function gauge(c:CanvasRenderingContext2D,x:number,y:number,w:number,value:number,max:number,k:Ink){border(c,x,y,w,8,k.line);let fill=Math.floor((w-2)*value/max);rect(c,x+1,y+1,fill,6,k.ok);for(let j=1;j<4;j++)rect(c,x+Math.floor(w*j/4),y+1,1,6,k.panel);}
export function drawBalloon(c:CanvasRenderingContext2D,scene:BalloonScene,s:BalloonState|undefined,stage:number,open:number,best:number,records:number[],lang:number,p:BalloonPalette,paused=false,cut=false){
 const k=colors(p),t=(n:keyof typeof lcd)=>lcd[n][lang];c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);rect(c,0,0,128,64,k.bg);
 if(scene!=='field'||!s){
  if(scene==='title'){balloon(c,14,32,9,k);balloon(c,114,32,7,k);centered(c,t('title'),64,10,k.ink,10);centered(c,t('sub'),64,32,k.ink,8);pixel(c,'BEST:'+best,4,54,k.hot);pixel(c,'A > B ?',88,54,k.hot);}
  else if(scene==='levels'){centered(c,t('choose'),64,7,k.ink,9);for(let i=0;i<8;i++){const x=6+(i%4)*30,y=15+Math.floor(i/4)*17;border(c,x,y,26,14,i===stage?k.hot:k.line);pixel(c,String(i+1),x+3,y+3,i<open?k.ink:k.line);for(let j=0;j<3;j++)star(c,x+9+j*5,y+6,j<records[i]?k.hot:k.panel);}pixel(c,'A',8,54,k.hot);pixel(c,'BEST:'+best,74,54,k.ink);}
  else if(scene==='info'){centered(c,t('info1'),64,11,k.ink,9);centered(c,t('info2'),64,28,k.hot,9);centered(c,t('info3'),64,46,k.ink,9);}
  else {centered(c,t('all'),64,15,k.ink,11);balloon(c,64,36,11,k);pixel(c,'BEST:'+best,45,56,k.hot);}
  return;
 }
 rect(c,0,0,128,13,k.panel);
 if(s.phase<3){
  pixel(c,t('air'),3,3,k.ink);gauge(c,25,2,58,s.air,s.capacity,k);pixel(c,t('left'),88,3,k.ink);pixel(c,String(s.remaining),120,4,k.hot);
  rect(c,2,52,124,1,k.line);rect(c,0,50,128,2,k.metal);
  for(let i=0;i<8;i++)rect(c,i*16+2,48,2,2,k.line);
  /* Observatory hand pump, its visible spring and moving plate. */
  const surface=44-Math.floor((s.top-s.plate)*11/s.top), feet=surface;
  rect(c,21,47,30,3,k.line);border(c,30,35,12,13,k.line);rect(c,34,surface+2,4,Math.max(1,47-surface-1),k.metal);
  for(let iy=surface+3;iy<48;iy+=3)rect(c,31+(iy%2)*6,iy,7,1,k.sky);
  rect(c,22,surface,29,2,s.phase===0&&s.bottomAge<=8?k.hot:k.ink);
  rect(c,50,47,42,1,k.line);rect(c,91,41,1,7,k.line);border(c,89,41,5,5,k.line);
  const displayY=s.phase===1?44-Math.floor(s.jumpY*11/s.top):feet;
  scientist(c,36,Math.max(14,displayY-15),k,s.phase===1);
  balloon(c,92,31,4+Math.floor(s.air*11/s.capacity),k);
  for(let y=34+Math.floor(s.air*10/s.capacity);y<42;y++)if((y&1)===0)rect(c,92,y,1,1,k.metal);
  pixel(c,String(s.quality)+'%',5,15,k.line); // numeric quality has independent bar and streak dots
  gauge(c,5,23,17,s.quality,100,k);for(let j=0;j<4;j++)rect(c,5+j*4,34,3,3,j<s.streak?k.hot:k.panel);
  // Goal visible before the launch.
  pixel(c,t('height'),105,20,k.line);pixel(c,String(s.goal),108,29,k.ink);
  const cue:keyof typeof lcd=s.phase===0?(s.bottomAge<=8||!s.strokes?'ready':'late'):s.phase===1?'jump':'pump';
  pixel(c,t(cue),3,55,cue==='ready'?k.hot:k.ink);pixel(c,t('small'),63,55,k.ink);
  if(s.phase===0){rect(c,52,40,9,1,k.hot);rect(c,54,38,5,1,k.hot);rect(c,56,36,1,2,k.hot);}
 }else{
  pixel(c,t('height'),3,3,k.ink);pixel(c,String(s.peak)+'/'+s.goal,29,4,k.hot);gauge(c,83,2,42,s.fuel,s.capacity,k);
  // Vertical parallax is derived from measured altitude, never a scripted destination.
  const altitude=Math.floor(s.flightY/75);for(let j=0;j<6;j++){let y=15+((j*17+altitude)%39);const x=(j*31+11)%110;cloud(c,x,y,k);}
  for(let j=0;j<8;j++){const x=(j*19+5)%126,y=15+((j*29+Math.floor(altitude/2))%38);if(altitude>=60)star(c,x,y,k.sky);}
  let marker=33-Math.round((s.goal-altitude)/2);
  if(marker>=15&&marker<=51){for(let x=1;x<128;x+=6)rect(c,x,marker,3,1,k.ok);pixel(c,'G',116,marker-5,k.ok);}
  const r=4+Math.floor(s.fuel*12/s.capacity);balloon(c,64,29,r,k);rect(c,61,30+r,7,4,k.panel);rect(c,63,33+r,3,4,k.ink);
  rect(c,2,53,124,1,k.line);pixel(c,t('up'),3,56,k.ink);pixel(c,'AIR '+Math.floor(s.fuel*100/s.capacity),87,56,k.ink);
 }
 if(paused||cut||s.phase>=4){
  rect(c,9,15,110,36,k.bg);border(c,9,15,110,36,cut||s.phase===5?k.warn:k.hot);
  centered(c,cut?t('cut'):paused?t('pause'):s.phase===4?t('win'):t('lose'),64,23,k.ink,9);
  if(!paused&&!cut){pixel(c,String(s.peak)+'/'+String(s.goal),15,34,k.hot);pixel(c,'PTS:'+s.score,79,34,k.ink);for(let i=0;i<3;i++)star(c,51+i*9,43,i<s.stars?k.hot:k.panel);}
  else centered(c,'A / B',64,39,k.hot,9);
 }
}
