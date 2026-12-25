import type {SwingPalette,SwingScene,SwingState} from './swingCore';
type Ink={bg:string;sky:string;cloud:string;ground:string;metal:string;ink:string;panel:string;line:string;hot:string;ok:string;warn:string;parcel:string};
const original:Ink={bg:'#101c36',sky:'#1a3151',cloud:'#547b9e',ground:'#293c55',metal:'#a1c5d3',ink:'#fff3db',panel:'#243d59',line:'#779dad',hot:'#ffd765',ok:'#9ee2ab',warn:'#ff9987',parcel:'#e99b6c'};
const pocket:Ink={bg:'#152a33',sky:'#203e45',cloud:'#577d7b',ground:'#355256',metal:'#bed2b9',ink:'#e9f1d3',panel:'#2a494b',line:'#71968f',hot:'#e7d17e',ok:'#b9dca8',warn:'#dfb2a0',parcel:'#d0b27d'};
const mono:Ink={bg:'#192629',sky:'#263a40',cloud:'#638184',ground:'#435a5c',metal:'#b8cdca',ink:'#f2f6ea',panel:'#34494b',line:'#83a09e',hot:'#f1f3dc',ok:'#dcebd6',warn:'#b5c7bc',parcel:'#9ab1b0'};
const colors=(p:SwingPalette)=>p==='pocket'?pocket:p==='mono'?mono:original;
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

Object.assign(glyph,{
 'つ':['00000','01110','10001','00001','00010','00100','01000'],
 'な':['01010','11100','01001','01010','00101','01110','00001'],
 'ぎ':['00101','11100','00101','11100','00100','10000','01110'],
 'ま':['00100','11111','00100','11110','00100','01110','10001'],
 'ゆ':['00100','10111','10101','11101','10101','00110','01100'],
 'れ':['01000','11101','01010','01110','11001','01001','01010'],
 'わ':['01000','11100','01011','01101','11001','01001','01010'],
 'は':['10010','10010','10111','10010','10010','10111','01001'],
 'ね':['01000','11100','01011','01101','11001','01010','01101'],
 'む':['01000','11111','01000','11100','10101','01101','00111'],
 'み':['11100','00100','01101','10111','10101','01001','00110'],
 'け':['10010','10111','10010','10010','10010','01010','00100'],
 'し':['01000','01000','01000','01000','01001','01010','00100'],
 'ん':['01000','01000','01100','01100','10101','10101','10010'],
 '中':['0001000','0001000','1111111','1001001','1001001','1111111','0001000'],
 '継':['1010101','0101010','1111111','0101010','1010101','0111111','0100001'],
 '待':['1001110','0100100','1011111','0100100','0111111','0101010','0100010'],
 '飛':['1111100','0001000','1111100','0010000','1111101','0010110','0001011'],
 '行':['1001111','0100000','1011111','0100010','0100010','0100010','0100110'],
 '今':['0001000','0010100','0100010','1000001','0111110','0000010','0000100'],
 '案':['0001000','1111111','1001001','0111110','0010100','1111111','0010100'],
 '内':['1111111','1001001','1001001','1010101','1100011','1000001','1000011'],
 '・':['000','000','010','000','000'],'←':['00100','01000','11111','01000','00100'],'→':['00100','00010','11111','00010','00100']
});
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){if(w<=0||h<=0)return;c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){rect(c,x,y,w,1,k);rect(c,x,y+h-1,w,1,k);rect(c,x,y,1,h,k);rect(c,x+w-1,y,1,h,k);}
function line(c:CanvasRenderingContext2D,ax:number,ay:number,bx:number,by:number,k:string,dashed=false){let x=Math.round(ax),y=Math.round(ay);const ex=Math.round(bx),ey=Math.round(by),dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;let error=dx+dy,n=0;for(let i=0;i<512;i++){if(!dashed||n++%2===0)rect(c,x,y,1,1,k);if(x===ex&&y===ey)break;const e=error*2;if(e>=dy){error+=dy;x+=sx;}if(e<=dx){error+=dx;y+=sy;}}}
function label(c:CanvasRenderingContext2D,s:string,x:number,y:number,k:string){let dx=x;for(const ch of s){if(ch===' '){dx+=3;continue;}const a=glyph[ch]??glyph['?'];for(let j=0;j<a.length;j++)for(let i=0;i<a[j].length;i++)if(a[j][i]==='1')rect(c,dx+i,y+j,1,1,k);dx+=a[0].length+1;}}
function center(c:CanvasRenderingContext2D,s:string,y:number,k:string,size=9){c.fillStyle=k;c.font=size+'px "Noto Sans CJK JP", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,64,y,124);}
function star(c:CanvasRenderingContext2D,x:number,y:number,k:string){for(const [a,b] of [[2,0],[2,1],[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[1,4],[3,4]])rect(c,x+a,y+b,1,1,k);}
function pod(c:CanvasRenderingContext2D,x:number,y:number,k:Ink,selected:boolean,done:boolean){
 for(let j=-4;j<=4;j++){const w=6-Math.abs(j);rect(c,x-w,y+j,w*2+1,1,selected?k.hot:k.metal);if(w>2)rect(c,x-w+1,y+j,w*2-1,1,done?k.line:k.panel);}
 line(c,x-6,y,x,y-4,k.ink);line(c,x,y-4,x+6,y,k.ink);
 line(c,x-4,y+1,x-1,y+3,k.sky);line(c,x+4,y+1,x+1,y+3,k.sky);rect(c,x-1,y-2,3,3,done?k.line:k.hot);rect(c,x,y+4,1,2,k.ink);
}
function ring(c:CanvasRenderingContext2D,x:number,y:number,r:number,k:string){
 const q=Math.max(3,r);line(c,x-q+1,y-q,x+q-1,y-q,k);line(c,x-q,y-q+1,x-q,y+q-1,k);line(c,x+q,y-q+1,x+q,y+q-1,k);line(c,x-q+1,y+q,x+q-1,y+q,k);
 rect(c,x,y,1,1,k);
}
function courier(c:CanvasRenderingContext2D,x:number,y:number,k:Ink,flying:boolean){
 rect(c,x-2,y-4,5,1,k.ink);rect(c,x-3,y-3,7,5,k.parcel);rect(c,x-2,y-2,5,3,k.hot);rect(c,x-1,y-1,3,1,k.bg);
 rect(c,x-2,y+2,5,3,k.metal);rect(c,x-4,y+2,2,2,k.ink);rect(c,x+3,y+2,2,2,k.ink);
 rect(c,x-2,y+5,2,2,k.ink);rect(c,x+1,y+5,2,2,k.ink);
 if(flying){line(c,x-7,y-1,x-4,y-1,k.cloud);line(c,x-8,y+1,x-5,y+1,k.cloud);}
}
const txt={
 title:['ゆれる風紋の渡り便','SWING CLOUD RELAY','ゆれる かぜの わたりびん'],
 sub:['風の係留体を渡ろう','Deliver through the wind','かぜの わを わたろう'],
 levels:['渡り便コース','RELAY COURSES','コースを えらぶ'],
 help1:['Aで揺れの接線に沿って離れる','A: release with real momentum','ゆれに あわせて Aで はなす'],
 help2:['次の動く係留輪に着けば中継','Reach the actual moving ring','つぎの うごく わに とどく'],
 help3:['Bで予測案内を切替','B: toggle prediction guide','Bで あんない きりかえ'],
 links:['中継','LINK','つなぎ'],go:['今 A','A NOW','いま A'],wait:['待つ','WAIT','まつ'],fly:['飛行中','FLY','とぶ'],help:['案内','GUIDE','あんない'],
 clear:['渡り便成功！','RELAY CLEAR!','わたりびん クリア！'],
 miss:['係留輪に届かなかった','MISSED THE RING','わに とどかなかった'],
 pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],all:['全8コース達成！','8 RELAYS CLEAR','ぜんぶ クリア！']
} as const;
export function drawSwing(c:CanvasRenderingContext2D,scene:SwingScene,s:SwingState|undefined,stage:number,open:number,best:number,records:number[],lang:number,p:SwingPalette,paused=false,cut=false){
 const k=colors(p),t=(n:keyof typeof txt)=>txt[n][lang];c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);rect(c,0,0,128,64,k.bg);
 if(scene==='title'||scene==='complete'){
  rect(c,0,16,128,31,k.sky);for(const [x,y] of [[7,34],[24,25],[45,31],[83,26],[105,39]])line(c,x,y,x+11,y,k.cloud);
  pod(c,30,24,k,false,false);pod(c,65,23,k,true,false);pod(c,101,25,k,false,false);line(c,30,28,37,42,k.ink);courier(c,37,42,k,false);ring(c,65,40,4,k.hot);
  if(scene==='title'){center(c,t('title'),8,k.ink,9);center(c,t('sub'),52,k.ink,7);label(c,'A START  B INFO',34,59,k.hot);}
  else{center(c,t('all'),8,k.ink,9);label(c,'BEST '+best,45,52,k.hot);}
  return;
 }
 if(scene==='info'){center(c,t('title'),7,k.ink,9);center(c,t('help1'),19,k.ink,8);center(c,t('help2'),31,k.ink,8);center(c,t('help3'),43,k.ink,8);label(c,'A START  B BACK',34,56,k.hot);return;}
 if(scene==='levels'){
  center(c,t('levels'),7,k.ink,9);
  for(let n=0;n<8;n++){const x=3+(n%4)*31,y=16+Math.floor(n/4)*20;rect(c,x,y,28,17,n===stage?k.panel:k.bg);border(c,x,y,28,17,n===stage?k.hot:k.line);label(c,String(n+1),x+3,y+5,n<open?k.ink:k.line);if(n<open){for(let j=0;j<3;j++)star(c,x+9+j*6,y+6,j<records[n]?k.hot:k.cloud);}else{rect(c,x+13,y+7,7,6,k.line);border(c,x+14,y+3,5,6,k.line);}}
  label(c,'BEST '+best,4,59,k.ink);label(c,'A',119,59,k.hot);return;
 }
 if(!s)return;
 rect(c,0,10,128,45,k.sky);
 for(let j=0;j<7;j++){const x=((j*43-s.camera*0.5)%140+140)%140-8,y=13+(j*7)%31;line(c,x,y,x+8+(j%3)*2,y,k.cloud);rect(c,x+2,y+1,4,1,k.cloud);}
 for(let x=0;x<128;x++){const y=53-((x+s.camera*2)%17<5?2:0);rect(c,x,y,1,3,k.ground);}
 const cx=(n:number)=>n/256-s.camera,cy=(n:number)=>n/256;
 for(let i=0;i<s.pods.length;i++){const q=s.pods[i],x=cx(q[0]),y=cy(q[1]);if(x>=-12&&x<=140)pod(c,x,y,k,i===s.anchor+1,i<s.anchor);}
 const px=cx(s.px),py=cy(s.py),nx=cx(s.nx),ny=cy(s.ny)+s.length;
 if(s.anchor<s.goal){ring(c,nx,ny,s.radius,s.ready&&s.guide?k.ok:k.line);line(c,nx,cy(s.ny)+5,nx,ny-s.radius,k.line,true);}
 if(s.phase===0){line(c,px,py+3,cx(s.x),cy(s.y),k.ink);if(s.guide){let x=s.x,y=s.y,vy=s.vy;for(let j=1;j<=42;j++){x+=s.vx;vy+=s.gravity;y+=vy;if(j%3===0&&x/256-s.camera>=0&&x/256-s.camera<128&&y/256>=11&&y/256<54)rect(c,cx(x),cy(y),1,1,s.ready?k.ok:k.cloud);if(s.ready&&j>=s.eta||y/256>63)break;}}}
 courier(c,cx(s.x),cy(s.y),k,s.phase===1);
 rect(c,0,0,128,10,k.bg);rect(c,0,9,128,1,k.line);
 label(c,t('links'),3,1,k.ink);label(c,s.transfers+'/'+s.goal,26,2,k.hot);label(c,String(s.score),49,2,k.ink);
 for(let i=0;i<s.goal;i++){border(c,93+i*6,2,5,5,k.line);if(i<s.transfers)rect(c,94+i*6,3,3,3,k.ok);}
 rect(c,0,55,128,9,k.bg);rect(c,0,55,128,1,k.line);
 label(c,s.phase===1?t('fly'):s.ready&&s.guide?t('go'):t('wait'),3,57,s.ready&&s.guide?k.ok:k.ink);
 label(c,s.vx>=0?'→':'←',57,57,k.hot);label(c,'B',72,57,k.ink);label(c,t('help'),79,57,k.ink);if(s.guide)rect(c,121,58,5,4,k.ok);else border(c,121,58,5,4,k.line);
 if(s.phase>=2||paused||cut){rect(c,8,23,112,25,k.bg);border(c,8,23,112,25,k.ink);center(c,cut?t('cut'):paused?t('pause'):s.phase===2?t('clear'):t('miss'),32,s.phase===3?k.warn:k.ink,9);label(c,'SCORE '+s.score,45,41,k.hot);}
}
