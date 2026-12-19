import type { Entry } from '../catalog';
import { loc as L, n, piece, type Local, type Mechanic, type State } from '../originals/model.ts';
import { ARROWS, followSignal, gridDirection, type GridDirection } from './puzzleCore.ts';

type Pair = readonly [GridDirection, GridDirection];
type Tile = { options:readonly (readonly Pair[])[]; goal:number; start:number; fixed:boolean; restrict?:number; extra?:true };
type SignalSpec = {
  title:Local; summary:Local; columns:number; rows:number; routes:readonly (readonly number[])[];
  turns:Readonly<Record<number,number>>; fixed?:readonly number[]; channels?:Readonly<Record<number,0|1>>;
  extras?:readonly number[];
};
const specs:readonly SignalSpec[]=[
 {title:L('最初の一灯','The First Lamp','さいしょの ひとあかり'),
  summary:L('曲がり角を回して、Aを点灯。','Turn the corner to light A.','まがりかどを まわして Aを つけよう。'),
  columns:3,rows:2,routes:[[0,1,4]],turns:{1:1}},
 {title:L('角をふたつ','Around Two Corners','かどを ふたつ'),
  summary:L('直線と曲がり角をつなぎ、遠いランプに光を届ける。','Fit straight and bent tiles into one route.','まっすぐと まがった かいろを つなごう。'),
  columns:3,rows:3,routes:[[0,1,4,5,8]],turns:{1:2,4:3,5:1},extras:[7]},
 {title:L('二つのランプ','Two Lamps','ふたつの ランプ'),
  summary:L('AとBをそれぞれ点灯。ねじ印の部品は固定。','Light A and B. Screwed tiles cannot turn.','Aと Bを ひからせる。ねじの ぶひんは うごかない。'),
  columns:4,rows:3,routes:[[0,1,2,3],[8,9,10,11]],turns:{1:1,9:1,10:1},fixed:[2],extras:[5,6]},
 {title:L('交差の約束','The Insulated Cross','こうさの やくそく'),
  summary:L('ラッシュでも出会う盤面。交差する信号は混ぜずに届ける。','A Rush scene: cross the signals without mixing them.','ラッシュでも あう ばんめん。ふたつの あいずは まぜない。'),
  columns:3,rows:3,routes:[[0,1,4,7,8],[3,4,5]],turns:{1:2,4:1,7:2}},
 {title:L('色の検問所','Channel Checkpoint','いろの けんもんじょ'),
  summary:L('A弁にはA、B弁にはBだけが通る。','A and B valves pass only their matching signal.','Aの べんは Aだけ。Bの べんは Bだけ。'),
  columns:4,rows:4,routes:[[0,1,5,6,7,11,15],[12,13,9,10,6,2,3]],
  turns:{1:1,2:1,5:2,6:1,7:1,9:3,10:2,13:1},fixed:[11],channels:{5:0,9:1}},
 {title:L('曲がる交差点','The Turning Cross','まがる こうさてん'),
  summary:L('交差盤には、二つの曲がり角を組み合わせる向きもある。','The crossing can pair two bends instead of going straight.','こうさてんは、ふたつの まがりかどにも できる。'),
  columns:5,rows:4,routes:[[0,1,6,7,8,13,14,19],[15,16,11,6,5]],
  turns:{1:2,6:1,7:1,8:2,11:1,13:1,14:3,16:2},extras:[3,9]},
 {title:L('交差の連鎖','The Double Exchange','こうさの れんさ'),
  summary:L('交差盤を二つ調整し、Aの部品にBが流れないようにする。','Solve two crossings and keep B out of the A valve.','こうさてん ふたつ。Aの べんに Bを いれない。'),
  columns:5,rows:5,routes:[[0,1,6,7,8,13,18,19],[22,17,12,7,2,3,8,9]],
  turns:{1:2,2:3,3:1,6:2,7:2,8:1,13:1,17:1,18:3},fixed:[12],channels:{13:0},extras:[15,16]},
 {title:L('夜の校舎点灯式','Festival Lights','よるの こうしゃ てんとうしき'),
  summary:L('三つの交差と二つの弁を合わせ、校舎を同時に照らす。','Set three crossings and two valves to light the whole school.','こうさてん みっつと べん ふたつ。こうしゃを てらそう。'),
  columns:5,rows:5,routes:[[0,1,6,7,8,13,18,19,24],[9,8,3,2,7,12,11,6,5,10,15,20,21]],
  turns:{1:3,2:2,3:1,5:2,6:1,7:2,8:2,10:1,11:1,12:2,13:1,15:1,18:1,19:2,20:3},
  fixed:[10,18],channels:{13:0,11:1},extras:[14,23]},
];

const PAIRINGS:readonly (readonly Pair[])[]=[
 [[0,2],[1,3]], [[0,1],[2,3]], [[0,3],[1,2]],
];
const CORNERS:readonly Pair[]=[[0,1],[1,2],[2,3],[3,0]];
const STRAIGHTS:readonly Pair[]=[[0,2],[1,3]];
const SEGMENT:Readonly<Record<number,string>>={3:'└',6:'┌',9:'┘',12:'┐',5:'│',10:'─'};
const CROSSINGS=['╬','└┐','┘┌'];
const samePair=(a:Pair,b:Pair)=>a.includes(b[0])&&a.includes(b[1]);
type Terminal = { channel:number; towards:GridDirection;source:boolean };
function compile(spec:SignalSpec){
  const {rows,columns,routes}=spec, count=rows*columns;
  const terminals=new Map<number,Terminal>(), pairs=new Map<number,Pair[]>();
  const known=(from:number,to:number):GridDirection=>{
    const d=gridDirection(columns,rows,from,to);
    if(d<0)throw Error('Invalid signal edge: '+from+' / '+to);
    return d as GridDirection;
  };
  for(const [channel,path] of routes.entries()){
    const from=path[0], to=path.at(-1)!;
    if(path.length<3||path.some(x=>x<0||x>=count)||new Set(path).size!==path.length)
      throw Error('Invalid signal path');
    if(terminals.has(from)||terminals.has(to))throw Error('Signal endpoints overlap');
    terminals.set(from,{channel,towards:known(from,path[1]),source:true});
    terminals.set(to,{channel,towards:known(to,path.at(-2)!),source:false});
    path.slice(1,-1).forEach((cell,i)=>{
      const set=pairs.get(cell)??[];
      set.push([known(cell,path[i]),known(cell,path[i+2])]);pairs.set(cell,set);
    });
  }
  const tiles=new Map<number,Tile>();
  for(const [cell,goals] of pairs){
    if(terminals.has(cell)||goals.length>2||new Set(goals.flat()).size!==goals.length*2)
      throw Error('Overlapping signal port: '+cell);
    const options=goals.length===2?PAIRINGS:((goals[0][0]+2)%4===goals[0][1]?STRAIGHTS:CORNERS).map(pair=>[pair]);
    const goal=options.findIndex(mode=>goals.every(goal=>mode.some(pair=>samePair(pair,goal))));
    if(goal<0)throw Error('No rotating tile for '+cell);
    const fixed=!!spec.fixed?.includes(cell), shift=(spec.turns[cell]??0)%options.length;
    tiles.set(cell,{options,goal,start:fixed?goal:(goal+options.length-shift)%options.length,fixed,restrict:spec.channels?.[cell]});
  }
  for(const cell of spec.extras??[]){
    if(tiles.has(cell)||terminals.has(cell)||cell<0||cell>=count)throw Error('Invalid side tile');
    tiles.set(cell,{options:CORNERS.map(pair=>[pair]),goal:0,start:cell%4,fixed:false,extra:true});
  }
  const initial=Array.from({length:count},(_,i)=>tiles.get(i)?.start??0);
  const solved=Array.from({length:count},(_,i)=>tiles.get(i)?.goal??0);
  const lights=(s:State)=>routes.map((path,channel)=>{
    const from=path[0],to=path.at(-1)!;
    return followSignal({columns,rows,from,dir:terminals.get(from)!.towards,to,goalPort:terminals.get(to)!.towards,
      resolve(cell,entered){
        const tile=tiles.get(cell);
        if(!tile||tile.restrict!==undefined&&tile.restrict!==channel)return;
        const pair=tile.options[s[cell]]?.find(x=>x.includes(entered));
        return pair?.[0]===entered?pair[1]:pair?.[0];
      },
    });
  });
  if(!lights(solved).every(Boolean)||lights(initial).every(Boolean))throw Error('Signal stage needs a real solution and a puzzle');
  const lit=(channel:number)=>channel===0?'A●':'B◆';
  const grid:(Mechanic&{columns:number})={
   columns,layout:'grid',direct:true,initial,
   display(s){
    const channelStatus=lights(s);
    return {
     note:spec.summary,meter:channelStatus.filter(Boolean).length/routes.length,
     props:channelStatus.map((on,i)=>piece(on?L(lit(i)+' 点灯',lit(i)+' ON',lit(i)+' ひかった'):L(lit(i)+' 消灯',lit(i)+' OFF',lit(i)+' まだ'),on?'good':'cool')),
     buttons:Array.from({length:count},(_,cell)=>{
      const t=terminals.get(cell);
      if(t)return piece(n(t.source?lit(t.channel)+' '+ARROWS[t.towards]:ARROWS[t.towards]+' '+lit(t.channel)),t.source?'cool':channelStatus[t.channel]?'good':'warn',true);
      const tile=tiles.get(cell);
      if(!tile)return piece(n('▧'),'muted',true);
      const glyph=tile.options.length===3?CROSSINGS[s[cell]]:SEGMENT[tile.options[s[cell]]?.[0].reduce((mask,d)=>mask|(1<<d),0)];
      const badge=tile.restrict===undefined?'':lit(tile.restrict)+' ';
      return piece(n((tile.fixed?'⚙ ':'')+badge+glyph),tile.fixed?'muted':tile.restrict!==undefined?'warn':'cool',tile.fixed||undefined);
     }),
    };
   },
   tap(s,i){
    const tile=tiles.get(i);
    if(!tile||tile.fixed)return;
    return s.map((v,k)=>k===i?(v+1)%tile.options.length:v);
   },
   result:s=>lights(s).every(Boolean)?'clear':undefined,
  };
  const hint=(state:State)=>{
    const next=[...tiles].find(([index,t])=>!t.fixed&&!t.extra&&state[index]!==t.goal);
    if(!next)return {text:L('準備完了。','All signal tiles are ready.','じゅんび かんりょう。')};
    const [index,tile]=next, steps=(tile.goal-state[index]+tile.options.length)%tile.options.length;
    return {index,text:L('光った枠の部品をあと'+steps+'回回す。','Turn the highlighted switch '+steps+' more '+(steps===1?'time.':'times.'),'ひかる わくを あと'+steps+'かい まわす。')};
  };
  return {grid,hint};
}
export const SIGNAL_CAMPAIGN=specs.map((spec,i)=>{
  const {grid,hint}=compile(spec);
  return {
    title:spec.title,summary:spec.summary,seed:0,hint,
    configure:(base:Entry):Entry=>({...base,game:{...base.game,mechanic:grid,seconds:50+i*10,
      cue:L('すべてのランプに、合う信号を届けよう。','Bring the matching signal to every lamp.','ぴったりの あいずを ランプに とどけよう。')}}),
  };
});

