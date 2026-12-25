import type {Palette,Scene,State} from './wheelCore';
const W={
 title:['弾性輪の実験','ELASTIC WHEEL','ころがし じっけん'], choose:['実験を選ぶ','CHOOSE TEST','えらぶ'],go:['A 開始','A START','A はじめる'],
 test:['試行','TRY','かい'],goal:['距離','DIST','きょり'],material:['素材','RIM','そざい'],air:['空気','AIR','くうき'],slope:['斜面','RAMP','しゃめん'],
 foam:['柔','FOAM','やわ'],firm:['硬','FIRM','かた'],spring:['ばね','SPRING','ばね'], low:['低','LOW','ひく'],mid:['中','MID','なか'],high:['高','HIGH','たか'],
 marks:['観測点','MARKERS','しるし'],set:['A 長押し','HOLD A','A おす'],release:['離す','RELEASE','はなす'],watch:['観測中　操作なし','OBSERVE  NO INPUT','みて まとう'],
 best:['記録','BEST','きろく'],peak:['高さ','HIGH','たかさ'],review:['測定結果','TEST RESULT','けっか'],short:['距離不足','TOO SHORT','たりない'],miss:['観測点不足','MISSED GATE','しるし なし'],
 perfect:['良い発進','NICE START','いい はっしん'],tries:['残','LEFT','あと'],retry:['A 再実験','A RETEST','A もういちど'],pass:['合格！','PASSED!','クリア！'],failure:['試行終了','NO ATTEMPTS','しっぱい'],
 paused:['一時停止','PAUSE','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],next:['A 次','A NEXT','A つぎ'],menu:['B 一覧','B LIST','B えらぶ'],complete:['全実験合格！','ALL PASSED!','ぜんぶ クリア！']
} as const;
const materialNames=['foam','firm','spring'] as const, grades=['low','mid','high'] as const;
export function drawWheel(c:CanvasRenderingContext2D,scene:Scene,s:State|undefined,stage:number,unlocked:number,best:number,lang:number,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#e1e9cf':'#f4edc8',ink=mono?'#28392e':'#243e51',mid=mono?'#8fa18b':'#6da18e',floor=mono?'#acbea1':'#e1c780',pale=mono?'#c5d0b2':'#cce1cf',gold=mono?'#61715c':'#bb7150';
 const t=(key:keyof typeof W)=>W[key][lang]??W[key][0];
 const rect=(x:number,y:number,w:number,h:number,color=ink)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h));};
 const text=(v:string,x:number,y:number,size=7,color=ink)=>{c.fillStyle=color;c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillText(v,Math.floor(x),Math.floor(y));};
 const center=(v:string,y:number,size=8,color=ink)=>{c.font=size+'px "Noto Sans CJK JP",sans-serif';text(v,Math.max(0,Math.floor((128-c.measureText(v).width)/2)),y,size,color);};
 const box=(x:number,y:number,w:number,h:number,color=ink)=>{rect(x,y,w,1,color);rect(x,y+h-1,w,1,color);rect(x,y,1,h,color);rect(x+w-1,y,1,h,color);};
 const bar=(x:number,y:number,w:number,h:number,n:number,m:number,color=mid)=>{box(x,y,w,h);rect(x+1,y+1,Math.max(0,Math.floor((w-2)*Math.min(n,m)/m)),h-2,color);};
 const wheel=(x:number,y:number,ang:number,r=5,col=ink)=>{
  x=Math.floor(x);y=Math.floor(y);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){let d=i*i+j*j;if(d<=r*r+1&&d>=(r-2)*(r-2))rect(x+i,y+j,1,1,col);}
  const dx=[0,2,0,-2][ang%4],dy=[-2,0,2,0][ang%4];rect(x-1,y-1,3,3,mid);rect(x+dx,y+dy,1,1,col);
 };
 const ramp=(x:number,y:number,w:number,grade:number)=>{
  const h=4+grade*4;for(let i=0;i<w;i++)rect(x+i,y-Math.floor(i*h/(w-1)),1,2,ink);
  for(let i=0;i<w;i+=4){const h1=Math.floor(i*h/(w-1));if(h1>1)rect(x+i,y-h1+2,1,h1-1,mid);}
 };
 const tickMark=(x:number,y:number,ok:boolean,seen:boolean)=>{if(!seen){box(x,y,5,5);return;}if(ok){rect(x,y+2,1,2);rect(x+1,y+3,1,1);rect(x+2,y+2,1,1);rect(x+3,y+1,1,1);rect(x+4,y,1,1);}else for(let i=0;i<5;i++){rect(x+i,y+i,1,1,gold);rect(x+i,y+4-i,1,1,gold);}};
 c.imageSmoothingEnabled=false;rect(0,0,128,64,bg);
 if(scene==='title'){
  box(2,2,124,60);center(t('title'),6,11);rect(8,22,112,1,mid);
  rect(8,42,112,4,floor);ramp(12,40,29,2);wheel(40,27,1,6);for(let i=0;i<3;i++)rect(51+i*8,22+i%2*9,2,2,mid);
  for(let j=0;j<2;j++){let x=74+j*22;rect(x,24,1,18,ink);box(x-2,25,7,9,gold);rect(x-2,41,7,1,ink);}
  center(t('go'),49,8);return;
 }
 if(scene==='levels'){center(t('choose'),2,10);for(let i=0;i<8;i++){const x=7+i%4*30,y=15+Math.floor(i/4)*16;box(x,y,24,12);if(i===stage)rect(x+1,y+1,22,10,ink);text(i<unlocked?String(i+1):'--',x+7,y+1,8,i===stage?bg:ink);}center(t('best')+' '+best+'  '+t('go'),49,8);return;}
 if(scene==='complete'){center(t('complete'),16,11);center(t('best')+' '+best,35,9);center(t('menu'),48,7);return;}
 if(!s)return;
 const d=Math.floor(s.x/256),height=Math.floor(s.y/256),peak=Math.floor(s.peak/256),passed=Number(Boolean(s.hits&1))+Number(Boolean(s.hits&2));
 text(t('test')+' '+Math.min(3,s.spent+(s.mode<=1?1:0))+'/3',2,1,7);text(t('goal')+' '+s.target,45,1,7);text(t('marks')+' '+passed+'/2',89,1,7);
 rect(0,10,128,1,mid);
 const surface=(tile:number)=>tile<=0?0:(tile+s.stage*2)%5===0?2:(tile+s.stage)%3===1?1:0;
 const yPos=(v:number)=>Math.max(13,46-Math.floor(v*1.5));
 if(s.mode<=1){
  const names=[t('material'),t('air'),t('slope')],vals=[t(materialNames[s.material]),t(grades[s.air]),t(grades[s.slope])];
  for(let i=0;i<3;i++){
   const yy=13+i*10;if(s.row===i)rect(2,yy,61,9,pale);text((s.row===i?'›':' ')+names[i],3,yy,7);text(vals[i],33,yy,7);rect(2,yy+9,61,1,mid);
  }
  rect(66,11,1,36,mid);text('1 @'+s.p1,70,12,7);text(s.lo1+'-'+s.hi1,100,12,7);text('2 @'+s.p2,70,22,7);text(s.lo2+'-'+s.hi2,100,22,7);
  ramp(71,44,32,s.slope);wheel(101,40-(4+s.slope*4),1,4);rect(109,43,13,2,mid);
  const yy=52;bar(2,yy,79,8,s.charge,24,gold);let x=3+Math.floor(77*19/24);rect(x,yy-2,Math.ceil(77*3/24),2,ink);text(s.mode===1?t('release'):t('set'),83,yy,7);
 }else if(s.mode===2){
  const cam=Math.max(0,d-30),wx=d-cam+5;
  rect(0,47,128,6,floor);rect(0,47,128,1,ink);
  for(let i=0;i<128;i++){
    const tx=cam+i-5;const tile=Math.max(0,Math.floor(tx/48));const floorType=surface(tile);
    if(floorType===1&&tx%4===0){rect(i,49,1,3,mid);}else if(floorType===2&&tx%5<2){rect(i,46,2,2,gold);rect(i,50,2,1,gold);}
    else if(tx%24===0){rect(i,50,2,1,mid);}
  }
  for(let i=0;i<6;i++){const bx=((i*31-Math.floor(cam/3))%160+160)%160;rect(bx,29+i%3*4,7,1,pale);}
  for(const [j,p,lo,hi,bit,hitY] of [[1,s.p1,s.lo1,s.hi1,1,s.lastY1],[2,s.p2,s.lo2,s.hi2,2,s.lastY2]]){
   const gx=p-cam+5;if(gx>-8&&gx<132){
    const top=yPos(hi),bottom=yPos(lo);
    rect(gx,Math.min(top+1,46),1,Math.max(1,46-top),mid);
    box(gx-3,top-2,7,Math.max(5,bottom-top+5),gold);
    text(String(j),gx+4,Math.max(13,top-3),6,ink);
   }
   tickMark(99+(j-1)*13,11,!!(s.hits&bit),hitY>=0);
  }
  const gx=s.target-cam+5;if(gx>0&&gx<127){rect(gx,13,1,34,ink);for(let i=0;i<4;i++)rect(gx+1+i%2*3,14+Math.floor(i/2)*3,3,3,i===0||i===3?ink:pale);}
  wheel(wx,yPos(height)-5,Math.floor(d/4),5);if(height>0)rect(wx-4,46,9,1,mid);
  bar(2,55,69,5,d,s.target);text(d+'/'+s.target,74,52,7);
 }else{
  center(s.phase===1?t('pass'):s.phase===2?t('failure'):t('review'),12,10);
  center(t('goal')+' '+d+'/'+s.target+'  '+t('peak')+' '+peak,24,8);
  text('1: '+(s.lastY1<0?'—':s.lastY1),14,36,8);tickMark(48,38,!!(s.hits&1),s.lastY1>=0);
  text('2: '+(s.lastY2<0?'—':s.lastY2),70,36,8);tickMark(105,38,!!(s.hits&2),s.lastY2>=0);
  center(s.phase===1?t('best')+' '+s.score+' '+(s.perfect?t('perfect'):''):t(s.reason===1?'short':s.reason===3?'cut':'miss')+'  '+t('tries')+' '+s.attemptsLeft,47,7);
  center(t(s.phase===1?'next':'retry'),56,6);
 }
 if(paused||cut){
  rect(12,15,104,33,bg);box(12,15,104,33);center(t(cut?'cut':'paused'),20,11);center(t(cut?'menu':'go')+'  '+t('menu'),34,8);
 }
}
