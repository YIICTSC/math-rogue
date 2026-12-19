import type { Entry } from '../catalog';
import {loc as L,n,piece,type Local,type Mechanic,type Original,type State} from '../originals/model.ts';

const COLS=5, ROWS=4, SIZE=COLS*ROWS, HOOK=0, HELD=1, LOAD=2, POLARITY=3;
const HOME=5,GRIP=3;
const LEFT=0,UP=1,RIGHT=2,DOWN=4;
const directions:Readonly<Record<number,readonly [number,number]>>={[LEFT]:[-1,0],[UP]:[0,-1],[RIGHT]:[1,0],[DOWN]:[0,1]};
type Item={at:number;dock:number;color:0|1;heavy?:true};
type Bay={title:Local;summary:Local;seconds:number;rail:number;items:readonly Item[];
 walls?:readonly number[];narrow?:readonly number[];polar?:true;};
const bays:readonly Bay[]=[
 {title:L('ひとつの忘れ物','One Lost Item','ひとつの わすれもの'),summary:L('下に降りて磁石で拾い、隣の返却台で置く。','Lower the hook, grab the item and release it at its matching bay.','おろす、じしゃくで とる、となりの だいで おく。'),
  seconds:25,rail:2,items:[{at:7,dock:8,color:0}]},
 {title:L('棚ごしの返却','Over the Shelf','たなごしの へんきゃく'),summary:L('目の前に棚。いったん巻き上げて向こう側へ。ラッシュにも登場。','A shelf blocks the way. Raise first, cross the rail, then lower. The Rush scene uses this bay.','たなを よけて、うえへ。むこうがわへ いき、おろす。ラッシュにも でるよ。'),
  seconds:38,rail:2,walls:[8],items:[{at:7,dock:9,color:0}]},
 {title:L('1番と2番の落とし物','Two Lost Parcels','1ばんと 2ばんの おとしもの'),summary:L('同じ番号の返却台に置く。順番は自由。','Use the bay with the same number. You choose the order.','おなじ ばんごうの だいに おく。じゅんばんは じゆう。'),
  seconds:60,rail:2,walls:[8,11,14],items:[{at:12,dock:16,color:0},{at:9,dock:19,color:1}]},
 {title:L('大きな預かり箱','The Oversized Crate','おおきな あずかりばこ'),summary:L('「大」の箱は狭い斜線に入れない。広い通路から回り込む。','Bulky crates cannot pass hatched slots. Use the wide aisle.','「おおきい」 はこは しまの すきまに はいれない。ひろい みちへ。'),
  seconds:64,rail:2,walls:[8,11],narrow:[13,17],items:[{at:12,dock:18,color:0,heavy:true}]},
 {title:L('磁石の色あわせ','Switch the Magnet','じしゃくの いろあわせ'),summary:L('磁石を荷物の印に合わせる。空のときに整備で◆と●を切り替え。','Match the magnet to the parcel. Service an empty hook to swap ◆ and ●.','じしゃくの しるしを あわせる。からの ときに せいびで きりかえる。'),
  seconds:82,rail:1,walls:[7,11],polar:true,items:[{at:8,dock:15,color:0},{at:18,dock:6,color:1}]},
 {title:L('終業ベルの三箱','Last Bell Delivery','しゅうぎょうベルの さんばこ'),summary:L('磁石の印、箱の大きさ、返却台の番号を見分けて3つすべて届ける。','Deliver all three. Check magnet, clearance and the numbered return bay.','じしゃく、はこの おおきさ、だいの ばんごう。3つを とどける。'),
  seconds:110,rail:0,walls:[7,11],narrow:[12,18],polar:true,
  items:[{at:6,dock:19,color:0},{at:13,dock:16,color:1,heavy:true},{at:9,dock:17,color:0}]},
];
function createBay(bay:Bay){
 const {items,narrow,rail,polar}=bay, walls=new Set(bay.walls??[]), slots=new Set(narrow??[]);
 const complete=(1<<items.length)-1, initial:State=[rail,-1,0,0];
 if(!items.length||items.length>3||rail<0||rail>=COLS||new Set(items.flatMap(x=>[x.at,x.dock])).size!==items.length*2||
  items.some(x=>[x.at,x.dock].some(c=>c<COLS||c>=SIZE||walls.has(c))||x.heavy&&(slots.has(x.at)||slots.has(x.dock))))
    throw Error('Invalid warehouse bay');
 const mark=(color:number)=>color?'●':'◆';
 const result=(s:State)=>s[LOAD]===complete?'clear' as const:undefined;
 const cargoAt=(s:State,cell:number)=>items.findIndex((cargo,id)=>cargo.at===cell&&s[HELD]!==id&&!(s[LOAD]&(1<<id)));
 const dockAt=(cell:number)=>items.findIndex(cargo=>cargo.dock===cell);
 function change(s:State,cmd:number):State|undefined{
  if(result(s) || !Number.isInteger(cmd) || cmd<0 || cmd>5)return;
  const [cell,held,delivered,sign]=s, carrying=held>=0;
  if(cmd===GRIP){
   if(carrying){
    const piece=items[held];
    if(cell===piece.dock)return [cell,-1,delivered|(1<<held),sign];
    if(cell===piece.at)return [cell,-1,delivered,sign];
    return;
   }
   const id=cargoAt(s,cell);
   if(id>=0&&(!polar||items[id].color===sign))return [cell,id,delivered,sign];
   return;
  }
  if(cmd===HOME){
   if(carrying)return;
   // Retract only through an unbroken shaft, then travel along the top rail.
   for(let at=cell-COLS;at>=0;at-=COLS)if(walls.has(at))return;
   if(cell===rail&&!polar)return;
   return [rail,-1,delivered,polar?1-sign:sign];
  }
  const direction=directions[cmd];
  if(!direction)return;
  const x=cell%COLS+direction[0],y=Math.floor(cell/COLS)+direction[1],to=y*COLS+x;
  if(x<0||x>=COLS||y<0||y>=ROWS||walls.has(to)||
    carrying&&(cargoAt(s,to)>=0||items[held].heavy&&slots.has(to)))return;
  return [to,held,delivered,sign];
 }
 const commands=[L('左','Left','ひだり'),L('上','Raise','うえ'),L('右','Right','みぎ'),
  L('磁石','Magnet','じしゃく'),L('下','Lower','した'),polar?L('整備・切替','Service / swap','せいび・きりかえ'):L('空フックを戻す','Return empty','からなら もどす')];
 const mechanic:Mechanic&{columns:number}={
  layout:'grid',columns:3,direct:true,initial,
  display(s){
   const [cell,held,loaded,sign]=s,done=items.filter((_,id)=>loaded&(1<<id)).length;
   const top=polar?L('磁石 '+mark(sign)+' ／ 返却 '+done+'/'+items.length,'Magnet '+mark(sign)+' / Returned '+done+'/'+items.length,'じしゃく '+mark(sign)+' ／ へんきゃく '+done+'/'+items.length):
    L('返却 '+done+'/'+items.length,'Returned '+done+'/'+items.length,'へんきゃく '+done+'/'+items.length);
   return {
    note:bay.summary,meter:done/items.length,
    props:[piece(top,'cool'),...Array.from({length:SIZE},(_,p)=>{
     const bin=dockAt(p),id=cargoAt(s,p);
     if(p===cell)return piece(n(held>=0?'⤓'+(held+1)+mark(items[held].color):'⤓'),'good');
     if(walls.has(p))return piece(n('▦'),'muted');
     if(id>=0)return piece(n((id+1)+mark(items[id].color)+(items[id].heavy?'▣':'')),'warn');
     if(bin>=0)return piece(n('↧'+(bin+1)+(loaded&(1<<bin)?' ✓':'')),loaded&(1<<bin)?'good':'cool');
     return piece(n(slots.has(p)?'▨':p<COLS?'─':'·'),'muted');
    })],
    buttons:commands.map((label,index)=>piece(label,index===GRIP?'good':'cool',!change(s,index))),
   };
  },
  tap:(s,index)=>change(s,index),
  result,
 };
 function hint(state:State){
  const best=[GRIP,UP,LEFT,RIGHT,DOWN,HOME];
  const queue:[State,number|undefined][]=[[state,undefined]],seen=new Set([state.join(',')]);
  for(let i=0;i<queue.length;i++){
   const [s,first]=queue[i];
   for(const cmd of best){
    const next=change(s,cmd);
    if(!next)continue;
    const input=first??cmd;
    if(result(next))return {index:input,text:L('「'+commands[input][0]+'」が次の一手。',commands[input][1]+' is the next move.','「'+commands[input][2]+'」が つぎの いって。')};
    const key=next.join(',');
    if(!seen.has(key)){seen.add(key);queue.push([next,input]);}
   }
  }
  return {text:result(state)?L('返却完了。','All parcels returned.','へんきゃく かんりょう。'):
   L('やり直しで、止まったフックを安全に元に戻せる。','Retry to return the hook safely to the starting rail.','やりなおすと、フックが はじめに もどる。')};
 }
 if(hint(initial).index===undefined)throw Error('Warehouse stage has no safe route');
 return {mechanic,hint};
}
const makeQuick=createBay({...bays[1],seconds:11,summary:L('拾ったら棚をよけ、1番の返却台で磁石を切る。','Pick it up, cross above the shelf, and release at #1.','ひろう、たなを よける、1ばんの だいで はなす。')});

export const craneRush:Original={
 id:'magnet-lost-found',title:L('磁石の忘れ物係','Magnet Lost & Found','じしゃくの わすれものがかり'),
 cue:L('クレーンで忘れ物を拾い、番号の返却台に届けよう！','Pick up a parcel and carry it to the matching numbered bay!','クレーンで わすれものを おなじ ばんごうの だいへ！'),
 genre:'strategy',icon:'gem',seconds:11,mechanic:makeQuick.mechanic,
};
export const CRANE_CAMPAIGN=bays.map(bay=>{
 const {mechanic,hint}=createBay(bay);
 return {title:bay.title,summary:bay.summary,seed:0,hint,
  configure:(base:Entry):Entry=>({...base,game:{...base.game,seconds:bay.seconds,mechanic}})};
});

