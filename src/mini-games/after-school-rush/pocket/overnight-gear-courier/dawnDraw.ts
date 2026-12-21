import type {DawnFrame,DawnPalette} from './dawnCore';
export type DawnScene='cover'|'select'|'road'|'complete';
const places=['あさの さか','うみぎわ','つきの たに','きりの とうげ','あきの もり','ゆきの みち','あかつき ばし','ひかりの おか'];
const placesEn=['Daybreak Rise','Tidal Lane','Moonvale','Mist Crossing','Amber Orchard','Snow Road','Morning Bridge','Beacon Hill'];
// Exterior is unique to this game: local three-lane service road, mountains and lantern depot signs.
const skies=['#393a58','#254f68','#281f40','#384b58','#4f3b41','#294662','#572d4b','#296158'];
const lights=['#f7ce89','#94ffe7','#ead2ff','#e3f2f3','#ffd29b','#c7e7ff','#ffdbb8','#d7ffc7'];
export function drawDawn(
 ctx:CanvasRenderingContext2D,scene:DawnScene,m:DawnFrame|undefined,stage:number,unlocked:number,best:number,auto:boolean,
 halted:boolean,hostCut:boolean,palette:DawnPalette,kana:boolean,untimed=false){
 const amber=palette==='pocket'?'#fdebb6':lights[stage%8],leaf=palette==='pocket'?'#969259':'#88cb9e',
  sky=palette==='pocket'?'#656148':skies[stage%8],base=palette==='pocket'?'#262c28':'#141e29',
  asphalt=palette==='pocket'?'#4c5441':'#354450',rim=palette==='pocket'?'#99966e':'#bba578';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const tri=(p:number[][],c:string)=>{ctx.fillStyle=c;ctx.beginPath();for(const [i,[x,y]] of p.entries()){if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();};
 const text=(s:string,x:number,y:number,n:number,c:string,center=false)=>{
  ctx.font='bold '+n+'px "Noto Sans CJK JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';ctx.textBaseline='top';
  ctx.fillStyle=c;ctx.fillText(s,center?Math.round(x-ctx.measureText(s).width/2):x,y);
 };
 function van(x:number,y:number,w:number){
  box(x-w/2,y,w,8,base);box(x-w/2+1,y+1,w-2,5,amber);
  box(x-w/2+3,y+2,w-6,2,sky);box(x-w/2,y+6,3,3,leaf);box(x+w/2-3,y+6,3,3,leaf);
  box(x-w/2+2,y-3,w-4,4,leaf);box(x-2,y+5,4,2,base);
 }
 ctx.imageSmoothingEnabled=false;box(0,0,128,64,sky);
 const far=(m?.distance??stage*370)/450;
 const sunrise=scene==='cover'?18:stage%3===0?17:30, sunX=stage%2?96:25;
 box(sunX-3,sunrise,15,8,amber);box(sunX,sunrise-4,9,16,amber);
 tri([[0,31],[19,18],[41,31],[62,21],[81,34],[113,18],[128,29],[128,51],[0,53]],base);
 tri([[0,32],[16,25],[26,37],[49,28],[66,39],[95,24],[128,37],[128,57],[0,57]],leaf);
 const bend=Math.round(6*Math.sin(far/5+stage));
 tri([[55+bend,29],[71+bend,29],[123,64],[5,64]],rim);
 tri([[57+bend,30],[69+bend,30],[118,64],[10,64]],asphalt);
 for(let i=0;i<8;i++){
  const t=((i/8+far/7)%1+1)%1, y=31+32*t*t, span=7+44*t*t;
  for(const dir of [-1,1])box(Math.round(64+bend*(1-t)+dir*span/3),Math.round(y),1+Math.floor(t*2),1+Math.floor(t*t*4),amber);
  if(i%2===0){box(64-span-4,Math.round(y),2,1+2*t,base);box(64+span+2,Math.round(y),2,1+2*t,base);}
 }
 if(scene==='cover'){
  box(5,3,118,28,base);box(5,3,118,1,amber);
  text(kana?'よあけの':'DAWN',64,5,11,amber,true);text(kana?'ギアびん':'GEAR COURIER',64,18,11,leaf,true);
  van(65,45,23);box(29,55,70,9,base);text(kana?'Aで はじめる':'A · START',64,55,8,amber,true);return;
 }
 if(scene==='select'||scene==='complete'){
  box(7,4,114,56,base);box(7,4,114,1,amber);box(7,59,114,1,amber);
  text(scene==='select'?(kana?'はいそうさきを えらぶ':'CHOOSE DELIVERY'):(kana?'ぜんぶ とどいた！':'ALL DELIVERED!'),64,8,10,amber,true);
  text(scene==='select'?String(stage+1)+' / '+unlocked:String(best),64,21,11,leaf,true);
  if(scene==='select'){
   text(kana?places[stage]:placesEn[stage],64,34,10,amber,true);
   text(auto?(kana?'↑↓ おまかせ':'↑↓ ASSIST'):(kana?'↑↓ じぶん':'↑↓ MANUAL'),64,48,8,leaf,true);
  }else text(kana?'Aで えらぶ':'A · ROUTES',64,47,9,leaf,true);
  return;
 }
 if(!m)return;
 const gateFade=Math.max(0,Math.min(1,1-(m.gate-m.distance)/4800)),gateY=Math.round(33+gateFade*20),
  gateX=64+bend*(1-gateFade)+(m['gate-lane']-1)*(8+gateFade*23);
 if(m.phase===0&&!hostCut){
  const gateW=Math.round(9+gateFade*17),high=Math.round(5+6*gateFade);
  box(gateX-gateW/2,gateY-high,2,high,amber);box(gateX+gateW/2-2,gateY-high,2,high,amber);
  box(gateX-gateW/2,gateY-high,gateW,2,amber);box(gateX-4,gateY-high-6,8,7,base);
  text(String(m['gate-gear']),gateX,gateY-high-8,7,leaf,true);
 }
 van(64+(m.lane-1)*31,53,22);
 box(0,0,128,15,base);box(0,14,128,1,leaf);
 text('G'+m.gear,3,2,10,amber);text(String(m.speed).padStart(2,'0'),25,2,9,leaf);
 text(m.good+'/'+m.goal,106,3,8,amber);
 for(let i=0;i<10;i++)box(46+3*i,4,2,4,i*10<m.power/m.capacity*100?leaf:asphalt);
 for(let i=0;i<8;i++)box(48+4*i,10,3,1,i*12.5<m.rpm?amber:asphalt);
 const time=hostCut?0:Math.ceil((m.limit-m.tick)/30);if(!untimed)text(String(time).padStart(2,'0'),84,3,8,amber);
 box(1,17,31,10,base);
 const laneSign=['←','↑','→'][m['gate-lane']]??'';
 text(laneSign+' G'+m['gate-gear'],16,17,8,amber,true);
 if(m.slope&&!m.phase&&!hostCut){box(101,17,25,10,base);text(kana?'のぼり':'HILL',113,17,7,leaf,true);}
 const phase=hostCut?3:m.phase;
 if(phase||halted){
  box(12,23,104,32,base);box(12,23,104,1,amber);box(12,54,104,1,amber);
  const line=halted?(kana?'いちじていし':'PAUSED'):phase===1?(kana?'とどいた！':'DELIVERED!'):phase===2?(kana?'せきしょ ミス':'GATE MISSED'):phase===4?(kana?'でんち ぎれ':'NO CHARGE'):(kana?'じかんぎれ':'TIME UP');
  text(line,64,27,11,amber,true);
  if(halted)text(kana?'Bで さいかい':'B · RESUME',64,43,8,leaf,true);
  else text(String(m.good)+' / '+String(m.goal),64,43,9,leaf,true);
 }
}
