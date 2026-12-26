import type {RingPalette,RingScene,RingState} from './ringCore';
type Ink={bg:string;panel:string;field:string;line:string;ink:string;hot:string;ok:string;warn:string;paper:string[]};
const original:Ink={bg:'#17233b',panel:'#303c60',field:'#213252',line:'#7491a6',ink:'#fff3dd',hot:'#f2d276',ok:'#9fe4bb',warn:'#ef917e',paper:['#cfa763','#9fd8ad','#78bfe8','#b9a5e0','#efac80','#d9cb7e','#9dd3dd','#d7b7c8']};
const pocket:Ink={bg:'#172b31',panel:'#36504e',field:'#263c40',line:'#789787',ink:'#e6edd0',hot:'#efd083',ok:'#bddda0',warn:'#f1b79b',paper:['#d4b57a','#a5c88f','#99c5c1','#b9b5d5','#d3a77f','#c9cc98','#b0c9cd','#d0b6ad']};
const mono:Ink={bg:'#202d31',panel:'#3b5053',field:'#2e4144',line:'#7f9899',ink:'#f0f4e6',hot:'#fbf5cf',ok:'#dce7d1',warn:'#c1cdcb',paper:['#a5b6b2','#c5d2ca','#adbfbd','#d2dbd1','#aebcba','#cad4cc','#b4c5c4','#d6ded5']};
const colors=(p:RingPalette)=>p==='pocket'?pocket:p==='mono'?mono:original;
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

Object.assign(glyph,{
 'だ':['01001','11110','01001','01110','01000','10000','01111'],
 'と':['01000','01001','00110','01000','10000','10000','01111'],
 'き':['00100','11111','00100','11111','00110','10000','01110'],
 'よ':['00100','00111','00100','01110','10101','10100','01111'],
 'う':['01110','00000','11110','00001','00001','00010','01100'],
 'の':['01110','10101','10101','10101','11001','10001','01110'],
 'こ':['00000','01110','00010','00000','10000','10000','01111'],
 '<':['001','010','100','010','001'],
 '段':['1011101','1110110','1011101','1110110','1011101','0100010','1011101'],
 '連':['1001000','0101111','0001010','1011111','1001010','1011111','0111000'],
 '鎖':['1011101','1110101','1011111','1111111','1010101','1111111','0101001'],
 '次':['1001010','0101111','0001010','1000100','0101010','1001001','0010001'],
 '置':['1111111','1010101','1111111','0001000','1111111','1001001','1111111'],
 '数':['0101100','1110101','0101110','1010101','1111010','0101001','1010110'],
 '残':['1110100','0101111','0100010','1111111','0100100','0011010','1100011']
});
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){if(w<=0||h<=0)return;c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function border(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,k:string){rect(c,x,y,w,1,k);rect(c,x,y+h-1,w,1,k);rect(c,x,y,1,h,k);rect(c,x+w-1,y,1,h,k);}
function line(c:CanvasRenderingContext2D,ax:number,ay:number,bx:number,by:number,k:string,dashed=false){let x=Math.round(ax),y=Math.round(ay);const ex=Math.round(bx),ey=Math.round(by),dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;let e=dx+dy,n=0;for(let j=0;j<512;j++){if(!dashed||n++%2===0)rect(c,x,y,1,1,k);if(x===ex&&y===ey)break;const q=e*2;if(q>=dy){e+=dy;x+=sx;}if(q<=dx){e+=dx;y+=sy;}}}
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,k:string){let dx=x;for(const ch of s){if(ch===' '){dx+=3;continue;}const a=glyph[ch]??glyph['?'];for(let j=0;j<a.length;j++)for(let i=0;i<a[j].length;i++)if(a[j][i]==='1')rect(c,dx+i,y+j,1,1,k);dx+=a[0].length+1;}}
function center(c:CanvasRenderingContext2D,s:string,y:number,k:string,size=9){c.fillStyle=k;c.font=size+'px "Noto Sans CJK JP", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,64,y,124);}
function star(c:CanvasRenderingContext2D,x:number,y:number,k:string){for(const [a,b] of [[2,0],[2,1],[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[1,4],[3,4]])rect(c,x+a,y+b,1,1,k);}
function ticket(c:CanvasRenderingContext2D,cx:number,cy:number,rank:number,k:Ink,w=9,h=9,selected=false){
 const x=Math.round(cx-w/2),y=Math.round(cy-h/2),color=rank<0?k.line:k.paper[rank%k.paper.length];
 if(rank<0){border(c,x,y,w,h,k.line);line(c,x+2,y+h-3,x+w-3,y+2,k.line,true);return;}
 // Folded rectangular paper ticket; the notched corner and black printed rank
 // remain readable independent of color, not atom-like round pieces.
 rect(c,x,y+1,w,h-2,color);rect(c,x+1,y,w-3,1,color);rect(c,x+1,y+h-1,w-2,1,color);
 rect(c,x+w-2,y,1,1,k.field);rect(c,x+w-1,y+1,1,1,k.field);
 if(rank===0){line(c,x+2,y+2,x+w-3,y+h-3,k.bg);line(c,x+w-3,y+2,x+2,y+h-3,k.bg);rect(c,cx-1,cy-1,3,3,k.bg);rect(c,cx,cy,1,1,k.hot);}
 else{text(c,String(rank),Math.round(cx)-1,Math.round(cy)-2,k.bg);if(w>=11){rect(c,x+1,y+2,1,4,k.bg);rect(c,x+w-2,y+h-4,1,2,k.bg);}}
 if(selected)border(c,x-1,y-1,w+2,h+2,k.hot);
}
const txt={
 title:['輪紋の対称連鎖','SYMMETRY RING','わもようの れんさ'],
 sub:['左右の同じ紙を重ねよう','Fold matching paper patterns','おなじ もようを かさねる'],
 levels:['輪紋課題','WREATH PATTERNS','もようを えらぶ'],
 help1:['左右で隙間・Aで挿入','Left/right: gap. A: insert.','さゆう すきま・Aで おる'],
 help2:['同じ左右の紙で連鎖','Equal pairs build a chain','おなじ もようで れんさ'],
 help3:['Bで取り置き・上下で挿入元','B: park/swap. Up/down: source.','Bで とりおき・じょうげ'],
 rank:['段','RANK','だん'],chain:['連鎖','CHAIN','れんさ'],next:['次','NEXT','つぎ'],park:['置','PARK','とりおき'],left:['残','LEFT','のこり'],preview:['予想','JOIN','よそう'],
 clear:['輪紋完成！','WREATH CLEAR!','わもよう クリア！'],
 overflow:['輪から紙片が溢れた','RING OVERFLOW','わから あふれた'],
 spent:['手数がなくなった','NO MOVES LEFT','てすうが ない'],
 pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],all:['全8輪紋完成！','8 WREATHS CLEAR','ぜんぶ クリア！']
} as const;
export function drawRing(c:CanvasRenderingContext2D,scene:RingScene,s:RingState|undefined,stage:number,open:number,best:number,records:number[],lang:number,p:RingPalette,paused=false,cut=false){
 const k=colors(p),t=(n:keyof typeof txt)=>txt[n][lang];c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);rect(c,0,0,128,64,k.bg);
 if(scene==='title'||scene==='complete'){
  rect(c,0,14,128,34,k.field);for(let i=0;i<10;i++){const a=(i+0.5)*Math.PI/5;ticket(c,64+31*Math.sin(a),31-13*Math.cos(a),i%5+1,k,10,9);}ticket(c,64,31,0,k,13,11,true);
  if(scene==='title'){center(c,t('title'),7,k.ink,9);center(c,t('sub'),52,k.ink,7);text(c,'A START  B INFO',34,59,k.hot);}
  else{center(c,t('all'),7,k.ink,9);text(c,'BEST '+best,45,52,k.hot);}
  return;
 }
 if(scene==='info'){center(c,t('title'),7,k.ink,9);center(c,t('help1'),19,k.ink,8);center(c,t('help2'),31,k.ink,8);center(c,t('help3'),43,k.ink,8);text(c,'A START  B BACK',34,56,k.hot);return;}
 if(scene==='levels'){
  center(c,t('levels'),7,k.ink,9);for(let n=0;n<8;n++){const x=3+(n%4)*31,y=16+Math.floor(n/4)*20;rect(c,x,y,28,17,n===stage?k.panel:k.bg);border(c,x,y,28,17,n===stage?k.hot:k.line);text(c,String(n+1),x+3,y+5,n<open?k.ink:k.line);if(n<open){for(let j=0;j<3;j++)star(c,x+9+j*6,y+6,j<records[n]?k.hot:k.line);}else{rect(c,x+13,y+7,7,6,k.line);border(c,x+14,y+3,5,6,k.line);}}text(c,'BEST '+best,4,59,k.ink);text(c,'A',119,59,k.hot);return;
 }
 if(!s)return;
 rect(c,0,10,81,45,k.field);rect(c,81,10,47,45,k.panel);rect(c,80,10,1,45,k.line);
 // Ring layout reflows from actual ordered paper count; no circular atom UI.
 const n=s.ring.length,cx=40,cy=32,rx=29,ry=n>12?18:17;
 for(let j=0;j<36;j++){const a=j*Math.PI/18;rect(c,cx+rx*Math.sin(a),cy-ry*Math.cos(a),1,1,k.line);}
 for(let j=0;j<n;j++){
  const a=j*2*Math.PI/Math.max(1,n),x=cx+rx*Math.sin(a),y=cy-ry*Math.cos(a),rank=s.ring[j],neighbors=j===s.cursor||j===(s.cursor+n-1)%n;
  ticket(c,x,y,rank,k,n>12?7:9,n>12?7:9,s.preview>0&&neighbors);
 }
 const ga=(s.cursor-.5)*2*Math.PI/Math.max(1,n),gx=cx+(rx+4)*Math.sin(ga),gy=cy-(ry+2)*Math.cos(ga);
 rect(c,gx-1,gy-1,3,3,k.hot);line(c,gx,gy,cx+(rx-4)*Math.sin(ga),cy-(ry-3)*Math.cos(ga),k.hot);
 // The central numbers are the actual predicted chain and complete requirements.
 if(s.preview){text(c,'+'+s.preview,35,22,k.ok);}else text(c,'-',38,22,k.line);
 text(c,'N<'+String(s.finish+1),28,29,s.count<=s.finish?k.ok:k.ink);
 if(s.goalheld)text(c,'P'+s.heldplaced+'/'+s.goalheld,s.goalswaps||s.goalwraps?21:29,36,s.heldplaced>=s.goalheld?k.ok:k.ink);
 if(s.goalswaps)text(c,'S'+s.swaps+'/'+s.goalswaps,s.goalheld?43:29,36,s.swaps>=s.goalswaps?k.ok:k.ink);else if(s.goalwraps)text(c,'W'+s.wraps+'/'+s.goalwraps,s.goalheld?43:29,36,s.wraps>=s.goalwraps?k.ok:k.ink);
 // One visible spool and physically distinct pocket. Up/down selects which is inserted.
 text(c,t('next'),84,12,k.ink);ticket(c,96,25,s.next,k,13,11,s.source===0);ticket(c,116,25,s.next2,k,9,7,false);
 text(c,t('park'),84,36,k.ink);ticket(c,111,47,s.park,k,13,11,s.source===1);text(c,'B',85,47,k.hot);
 rect(c,0,0,128,10,k.bg);rect(c,0,9,128,1,k.line);text(c,t('rank'),2,1,k.ink);text(c,s.crafted+'/'+s.target,18,2,k.hot);text(c,t('chain'),37,1,k.ink);text(c,s.maxchain+'/'+s.goalchain,64,2,k.hot);text(c,String(s.score),99,2,k.ink);
 rect(c,0,55,128,9,k.bg);rect(c,0,55,128,1,k.line);text(c,'N'+s.count+'/'+s.capacity,2,57,s.count>s.capacity?k.warn:k.ink);text(c,'F'+s.folds+'/'+s.goalfolds,34,57,s.folds>=s.goalfolds?k.ok:k.ink);text(c,t('left'),65,56,k.ink);text(c,String(s.remaining),91,57,s.remaining<=2?k.warn:k.hot);text(c,'A',108,57,k.hot);text(c,'B',118,57,k.ink);
 if(s.phase||cut||paused){rect(c,8,23,112,25,k.bg);border(c,8,23,112,25,k.ink);center(c,cut?t('cut'):paused?t('pause'):s.phase===1?t('clear'):s.reason===1?t('overflow'):t('spent'),32,s.phase===2?k.warn:k.ink,9);text(c,'SCORE '+s.score,45,41,k.hot);}
}
