import type {CityView} from './cityCore';
export type Palette='original'|'pocket';
export type Scene='title'|'select'|'field';
type Ink={bg:string;land:string;water:string;wave:string;grid:string;live:string;dark:string;home:string;school:string;station:string;park:string;shop:string;danger:string;rubble:string;ink:string;select:string};
const pocket:Ink={bg:'#193140',land:'#456049',water:'#305a78',wave:'#75b7db',grid:'#203b38',live:'#ffd681',dark:'#8a9b8a',home:'#e0cfa3',school:'#b8d7f2',station:'#f4a2a2',park:'#81c79d',shop:'#caafeb',danger:'#ff9b67',rubble:'#778389',ink:'#f2ead3',select:'#fff5ca'};
const mono:Ink={bg:'#18291f',land:'#405840',water:'#294335',wave:'#92ac83',grid:'#24372a',live:'#eff3d7',dark:'#83917b',home:'#d0dfba',school:'#e3ead3',station:'#f6f3df',park:'#90ad85',shop:'#ceccaf',danger:'#f7e5bd',rubble:'#899184',ink:'#edf3db',select:'#fff8da'};
const costs=[2,4,5,3,4,6,1,0];
const w=[
 {title:'学びの街区',start:'Aで開始',select:'街区を選ぶ',free:'自由',saved:'続きあり',best:'記録',cash:'予算',pop:'人口',year:'年度',power:'給電住宅',school:'学校',safe:'安全',risk:'危険',net:'収支',act:'A 実行',tool:'B 道具',win:'街区達成！',ruin:'学校崩壊',bank:'予算不足',miss:'年度未達',time:'時間切れ',retry:'A 再挑戦',tools:['電線','住宅','消防','公園','商店','発電','撤去','年度'],messages:['','建設','資金不足','置けない','年度更新','失敗']},
 {title:'CAMPUS GRID',start:'A START',select:'CHOOSE DISTRICT',free:'FREE',saved:'RESUME',best:'BEST',cash:'FUNDS',pop:'POP',year:'YEAR',power:'HOMES ON',school:'SCHOOL',safe:'SAFE',risk:'RISK',net:'NET',act:'A USE',tool:'B TOOL',win:'CAMPUS OK!',ruin:'SCHOOL LOST',bank:'BANKRUPT',miss:'GOAL MISSED',time:'TIME OVER',retry:'A RETRY',tools:['WIRE','HOME','FIRE','PARK','SHOP','POWER','CLEAR','YEAR'],messages:['','BUILT','NO FUNDS','BLOCKED','YEAR END','FAILED']},
 {title:'まなびの がいく',start:'Aで はじめる',select:'がいくを えらぶ',free:'じゆう',saved:'つづき',best:'きろく',cash:'おかね',pop:'じんこう',year:'ねんど',power:'でんきの いえ',school:'がっこう',safe:'あんぜん',risk:'きけん',net:'しゅうし',act:'A けってい',tool:'B どうぐ',win:'できた！',ruin:'がっこう こわれた',bank:'おかね なし',miss:'もくひょう みたず',time:'じかんぎれ',retry:'A もういちど',tools:['でんせん','いえ','しょうぼう','こうえん','みせ','はつでん','かたづけ','ねんど'],messages:['','たてた','おかね なし','おけない','としが すすむ','しっぱい']},
] as const;
function rect(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,a:number,b:number){ctx.fillStyle=c;ctx.fillRect(x,y,a,b);}
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,size=7,align:CanvasTextAlign='left'){ctx.fillStyle=c;ctx.font=`bold ${size}px "Noto Sans CJK JP",sans-serif`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y);}
function tile(ctx:CanvasRenderingContext2D,c:Ink,k:number,x:number,y:number,p:boolean,covered:boolean,burning:boolean,arms:number){
 rect(ctx,k===1?c.water:c.land,x,y,7,7);
 if(k===1){rect(ctx,c.wave,x+1,y+2,4,1);rect(ctx,c.wave,x+3,y+4,3,1);}
 if(covered&&k===0)rect(ctx,c.park,x+5,y+5,1,1);
 if(k===2){rect(ctx,c.live,x+1,y+1,5,5);rect(ctx,c.bg,x+3,y+1,1,2);rect(ctx,c.bg,x+2,y+3,3,1);rect(ctx,c.bg,x+3,y+4,1,2);}
 if(k===3){const ink=p?c.live:c.dark;rect(ctx,ink,x+2,y+2,3,3);if(arms&1)rect(ctx,ink,x,y+3,3,1);if(arms&2)rect(ctx,ink,x+4,y+3,3,1);if(arms&4)rect(ctx,ink,x+3,y,1,3);if(arms&8)rect(ctx,ink,x+3,y+4,1,3);}
 if(k===4){rect(ctx,p?c.live:c.dark,x+3,y+1,1,1);rect(ctx,p?c.live:c.dark,x+2,y+2,3,1);rect(ctx,c.home,x+1,y+3,5,3);rect(ctx,c.bg,x+3,y+4,1,2);}
 if(k===5){rect(ctx,c.school,x+1,y+1,5,5);rect(ctx,c.bg,x+2,y+2,1,1);rect(ctx,c.bg,x+4,y+2,1,1);rect(ctx,c.bg,x+3,y+4,1,2);if(p)rect(ctx,c.live,x+5,y,1,1);if(covered)rect(ctx,c.park,x,y+5,1,1);}
 if(k===6){rect(ctx,c.station,x+1,y+1,5,5);rect(ctx,c.bg,x+3,y+1,1,5);rect(ctx,c.bg,x+1,y+3,5,1);if(p)rect(ctx,c.live,x+5,y,1,1);}
 if(k===7){rect(ctx,c.park,x+2,y+1,3,4);rect(ctx,c.bg,x+3,y+4,1,2);}
 if(k===8){rect(ctx,c.shop,x+1,y+1,5,5);rect(ctx,c.bg,x+2,y+3,3,1);rect(ctx,c.bg,x+2,y+5,1,1);if(p)rect(ctx,c.live,x+5,y,1,1);}
 if(k===9){rect(ctx,c.rubble,x+1,y+4,5,2);rect(ctx,c.rubble,x+2,y+3,2,1);}
 if(burning){rect(ctx,c.danger,x+4,y,2,3);rect(ctx,c.danger,x+3,y+2,4,2);rect(ctx,c.select,x+5,y+2,1,1);}
}
function board(ctx:CanvasRenderingContext2D,c:Ink,v:CityView){
 const X=3,Y=11,S=7;for(let i=0;i<48;i++){let arms=0;for(const bit of [1,2,4,8]){const a=bit===1?(i%8?i-1:-1):bit===2?(i%8<7?i+1:-1):bit===4?(i>=8?i-8:-1):(i<40?i+8:-1);if(a>=0&&v.kind[a]>=2&&v.kind[a]<=8)arms|=bit;}
  const x=X+i%8*S,y=Y+Math.floor(i/8)*S;tile(ctx,c,v.kind[i],x,y,!!v.powered[i],!!v.coverage[i],!!v.burn[i],arms);
  rect(ctx,c.grid,x,y,1,S);rect(ctx,c.grid,x,y,S,1);
 }
 const x=X+v.cursor%8*S,y=Y+Math.floor(v.cursor/8)*S;for(const [dx,dy] of [[0,0],[S-2,0],[0,S-2],[S-2,S-2]]){rect(ctx,c.select,x+dx,y+dy,2,1);rect(ctx,c.select,x+dx,y+dy,1,2);}
}
export function drawCity(ctx:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;selected:number;open:number;scores:number[];resume:number;best:number;view?:CityView}){
 const c=o.palette==='pocket'?pocket:mono,s=w[o.locale]??w[0];ctx.imageSmoothingEnabled=false;rect(ctx,c.bg,0,0,128,64);
 if(o.scene==='title'){
  text(ctx,s.title,64,2,c.ink,9,'center');for(let j=0;j<3;j++)for(let i=0;i<10;i++)tile(ctx,c,i===0||i===9?1:((i+j*3)%5===0?2:(i+j)%3===0?5:4),29+i*7,15+j*7,true,false,false,15);
  text(ctx,s.start,64,50,c.select,8,'center');return;
 }
 if(o.scene==='select'){
  text(ctx,s.select,64,2,c.ink,8,'center');
  for(let i=0;i<9;i++){
   const x=4+(i%3)*41,y=13+Math.floor(i/3)*12,accessible=i===8||i<o.open;if(i===o.selected)rect(ctx,c.grid,x-1,y-1,39,12);
   const label=i===8?s.free:String(i+1)+(o.scores[i]?' +':'');text(ctx,label,x+18,y+1,accessible?c.ink:c.dark,8,'center');
   if(!accessible)rect(ctx,c.dark,x+31,y+4,3,4);
  }
  text(ctx,o.resume===o.selected?s.saved:s.best+' '+o.best,64,55,c.ink,7,'center');return;
 }
 const v=o.view;if(!v)return;board(ctx,c,v);
 text(ctx,s.year+' '+v.year+(v.maxYears?'/'+v.maxYears:''),4,2,c.ink,7);text(ctx,s.net+' '+(v.balance>=0?'+':'')+v.balance,4,55,v.balance>=0?c.ink:c.danger,7);
 text(ctx,s.cash+' '+v.funds,64,2,v.funds<0?c.danger:c.select,8);
 text(ctx,s.pop+' '+v.population+(v.target?'/'+v.target:''),64,13,c.ink,7);
 text(ctx,s.power+' '+v.poweredHomes,64,23,c.live,7);
 text(ctx,s.school+' '+v.schoolHealth,64,33,v.schoolSafe?c.park:c.danger,7);
 text(ctx,v.schoolSafe?s.safe:s.risk,125,33,v.schoolSafe?c.park:c.danger,6,'right');
 if(v.status){const t=v.status===1?s.win:v.status===3?s.time:v.reason===1?s.ruin:v.reason===2?s.bank:s.miss;text(ctx,t,95,46,v.status===1?c.select:c.danger,7,'center');text(ctx,String(v.score),95,56,c.ink,7,'center');}
 else{
  text(ctx,s.tools[v.tool]+(costs[v.tool]?' '+costs[v.tool]+'G':''),95,43,c.select,8,'center');
  const msg=v.message===2||v.message===3?s.messages[v.message]:s.act+' '+s.tool;text(ctx,msg,95,55,v.message===2||v.message===3?c.danger:c.ink,6,'center');
 }
}
