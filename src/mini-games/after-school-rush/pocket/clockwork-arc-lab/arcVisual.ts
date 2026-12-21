import type {ArcFrame,ArcPalette} from './arcCore';
export type ArcScene='cover'|'select'|'course'|'end';
const words={"title":["ふりこの りかしつ","CLOCKWORK ARC"],"start":["はじめる","START"],"select":["じっけんをえらぶ","CHOOSE A LAB"],"life":["げんき","LIFE"],"time":["じかん","TIME"],"sample":["かけら","SAMPLES"],"next":["つぎへ","NEXT"],"again":["もういちど","TRY AGAIN"],"done":["クリア","CLEAR"],"out":["おしまい","LAB CLOSED"],"pause":["やすみ","PAUSED"],"finish":["ぜんぶクリア","ALL LABS CLEAR"]} as const;
const font:Readonly<Record<string,readonly number[]>>={"ふ":[14,4,18,5,18],"り":[18,18,2,4,24],"こ":[30,2,0,16,15],"の":[14,21,21,25,2]," ":[0,0,0,0,0],"か":[9,29,10,18,4],"し":[16,16,16,17,14],"つ":[0,30,1,2,12],"は":[19,23,19,23,11],"じ":[19,17,16,17,14],"め":[2,23,26,18,13],"る":[14,4,14,21,14],"っ":[0,0,14,1,6],"け":[18,31,18,18,20],"ん":[16,16,28,21,18],"を":[8,31,10,20,7],"え":[14,0,30,8,27],"ら":[14,0,30,1,14],"ぶ":[13,2,21,4,17],"げ":[19,31,18,18,20],"き":[14,31,4,16,14],"ぎ":[10,31,4,30,15],"へ":[0,4,10,17,0],"も":[4,31,4,31,14],"う":[14,0,14,17,14],"い":[17,17,17,20,8],"ち":[8,31,8,14,2],"ど":[10,9,6,8,7],"ク":[4,15,9,2,12],"リ":[18,18,2,4,24],"ア":[31,1,6,4,8],"お":[9,28,10,29,10],"ま":[4,31,4,31,21],"や":[10,31,9,8,4],"す":[4,31,12,4,12],"み":[14,2,31,21,18],"ぜ":[13,31,5,4,15]};
type Ink=readonly [string,string,string,string,string,string,string];
const mono:Ink=['#152922','#293f34','#739483','#eef5db','#a8d4ba','#f3f7be','#ccdba3'];
const colors:readonly Ink[]=[
 ['#16273e','#233d55','#5a7992','#fbf3d5','#9eefe5','#ffd47c','#edaa91'],
 ['#25233d','#3a365d','#727ba5','#fff4dc','#acdcee','#ffce95','#dda6e0'],
 ['#1b302e','#315147','#758c7c','#fff7da','#a8f0e5','#ffe28b','#e5b193'],
 ['#30243e','#513957','#967793','#fff3e0','#a9eadc','#ffd299','#eabdce'],
 ['#1a2b4b','#2d486a','#6c91a9','#fff3d4','#a7e4ff','#ffd27d','#f1b690'],
 ['#2a2434','#514257','#92728a','#fff4dd','#bee7d8','#ffe19b','#f6bbaa'],
 ['#123041','#265267','#648b9a','#fff4df','#a7eadf','#ffd482','#e4b7b9'],
 ['#263441','#445867','#8092a3','#fff7e1','#c6f4ec','#ffd693','#efc2a4'],
];
export const arcKanaComplete=()=>Object.values(words).every(w=>[...w[0]].every(c=>Object.hasOwn(font,c)));
export function drawArc(ctx:CanvasRenderingContext2D,s:ArcScene,state:ArcFrame|undefined,stage:number,unlocked:number,best:number,paused:boolean,palette:ArcPalette,ja:boolean){
 const [ink,panel,steel,light,mint,brass,peach]=palette==='original'?mono:colors[stage%colors.length];
 const rect=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h);};
 const row=(c:string,x:number,y:number,w:number)=>rect(c,x,y,w,1);
 const box=(c:string,x:number,y:number,w:number,h:number)=>{row(c,x,y,w);row(c,x,y+h-1,w);rect(c,x,y,1,h);rect(c,x+w-1,y,1,h);};
 const line=(c:string,x:number,y:number,a:number,b:number)=>{
  let x0=Math.round(x),y0=Math.round(y);const x1=Math.round(a),y1=Math.round(b);
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let err=dx+dy;
  for(;;){rect(c,x0,y0);if(x0===x1&&y0===y1)break;const e=err+err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}
 };
 const text=(s:string,x:number,y:number,c:string=light,size=7)=>{ctx.fillStyle=c;ctx.textBaseline='top';ctx.font='bold '+size+'px monospace';ctx.fillText(s,x,y);};
 const kana=(s:string,x:number,y:number,c:string)=>[...s].forEach((ch,col)=>font[ch]?.forEach((mask,j)=>{for(let i=0;i<5;i++)if(mask&(16>>i))rect(c,x+col*6+i,y+j);}));
 const word=(k:keyof typeof words,x:number,y:number,c:string=light)=>{if(ja)kana(words[k][0],x,y,c);else text(words[k][1],x,y,c);};
 const diamond=(c:string,x:number,y:number,r=4,full=false)=>{
  if(full){for(let i=-r;i<=r;i++){const w=r-Math.abs(i);row(c,x-w,y+i,w*2+1);}}
  else{line(c,x,y-r,x+r,y);line(c,x+r,y,x,y+r);line(c,x,y+r,x-r,y);line(c,x-r,y,x,y-r);}
 };
 const bob=(x:number,y:number)=>{
  rect(ink,x-3,y-2,7,5);row(brass,x-2,y-3,5);row(brass,x-2,y+3,5);
  rect(brass,x-3,y-2,1,5);rect(brass,x+3,y-2,1,5);rect(light,x,y);rect(light,x-1,y-1);
 };
 const track=()=>{
  for(let i=0;i<6;i++){const x=9+i*21;box(panel,x,13,15,35);row(panel,x+2,36,11);}
  for(let i=0;i<12;i++)rect(steel,5+i*10,10,3);
  row(steel,4,54,120);rect(panel,4,55,120,9);
  for(let i=0;i<12;i++)rect(steel,5+i*10,57,5);
 };
 rect(ink,0,0,128,64);
 if(s==='cover'||s==='end'){
  track();rect(ink,5,15,77,34);box(steel,5,15,77,34);
  word(s==='end'?'finish':'title',9,20,brass);text('A',9,32,mint);word('start',19,32);
  text('BEST '+String(best).padStart(2,'0'),9,41,light);
  box(steel,88,13,32,36);row(brass,94,17,21);rect(mint,102,17,3,3);
  line(brass,103,19,97,29);line(brass,97,29,110,38);diamond(brass,97,29,2,true);bob(110,38);
  diamond(mint,92,44,3,true);rect(steel,112,24,2);
  return;
 }
 if(s==='select'){
  word('select',7,6,brass);text('A',115,6,mint);
  for(let i=0;i<8;i++){
   const x=6+(i%4)*30,y=17+Math.floor(i/4)*21;
   rect(panel,x,y,27,17);box(i===stage?brass:steel,x,y,27,17);
   if(i<unlocked){diamond(mint,x+8,y+8,3,i<unlocked-1);text('0'+(i+1),x+14,y+5,light);}
   else{box(steel,x+5,y+8,6,4);box(steel,x+6,y+4,4,5);text('0'+(i+1),x+14,y+5,steel);}
  }
  return;
 }
 if(!state)return;
 const {v,samples}=state;
 track();
 word('life',4,2,light);
 for(let i=0;i<v.life;i++){
  const x=24+i*5;box(i<v.hearts?brass:steel,x,2,4,5);if(i<v.hearts)rect(brass,x+1,3,2,3);
 }
 rect(panel,56,2,16,7);text('0'+(stage+1),58,2,mint);
 if(v.limit){word('time',89,2,light);text(String(Math.ceil((v.limit-v.tick)/30)).padStart(2,'0'),117,2,brass);}
 const px=Math.round(v.x/256),py=Math.round(v.y/256),anchor=v.pivot/256,kx=v['knee-x']/256,ky=v['knee-y']/256,bx=v['tip-x']/256,by=v['tip-y']/256;
 line(brass,anchor,10,kx,ky);line(brass,kx,ky,bx,by);diamond(light,anchor,10,2,true);diamond(brass,kx,ky,2,true);bob(Math.round(bx),Math.round(by));
 for(const [i,[x,y]] of samples.entries()){
  if(i<v.got)continue;
  const active=i===v.got;
  diamond(active?mint:steel,x,y,active?4:2,active);
  if(active){rect(light,x,y-1,1,2);rect(ink,x,y+1);rect(mint,x-1,52,3);}
 }
 if(v.shield>0)box(light,px-4,py-10,9,10);
 // Independently drawn goggles and jacket. Facing is conveyed by the step silhouette.
 row(light,px-2,py-8,5);rect(light,px-3,py-7,7,3);row(ink,px-2,py-6,2);row(ink,px+1,py-6,2);
 rect(mint,px-2,py-4,5,3);row(light,px-2,py-2,1);row(light,px+2,py-2,1);
 if(v.air){rect(mint,px+3,py-3);rect(mint,px-3,py-3);}
 word('sample',7,57,mint);text(String(v.got)+'/'+v.goal,40,57,light);
 for(let i=0;i<v.goal;i++){box(i<v.got?brass:steel,60+i*6,57,5,5);if(i<v.got)rect(brass,61+i*6,58,3,3);}
 text(String(v.score).padStart(2,'0'),111,57,brass);
 if(paused||v.phase){
  rect(ink,21,22,86,27);box(brass,21,22,86,27);
  word(paused?'pause':v.phase===1?'done':'out',29,28,light);
  if(!paused){text(v.phase===1?'A':'B',29,40,mint);word(v.phase===1?'next':'again',39,40,mint);text(String(v.score),90,40,brass);}
 }
}
