import type { Entry } from '../catalog';
import { loc as L, n, piece, type Local, type Mechanic, type State } from '../originals/model.ts';
import { ARROWS, gridDirection, gridNeighbor, inkCanEnter, inkCanStep, type GridDirection } from './puzzleCore.ts';

type InkSpec={
 title:Local;summary:Local;columns:number;rows:number;route:readonly number[];stars:readonly number[];
 walls?:readonly number[]; arrows?:Readonly<Record<number,number>>;
 lifts?:Readonly<Record<number,number>>; gates?:Readonly<Record<number,number>>;
};
const specs:readonly InkSpec[]=[
 {title:L('最初の一筆','First Ink','さいしょの ひとふで'),
  summary:L('隣に移動し、星をひとつ取って門へ。','Move one square at a time. Take a star to the exit.','となりへ すすみ、ほしを ひとつ とって、もんへ。'),
  columns:3,rows:2,route:[3,4,1,2],stars:[1],walls:[5]},
 {title:L('順番をひろう','Stamp in Order','じゅんばんを ひろう'),
  summary:L('1番から順に星を回収。今のマスを押すと1歩戻せる。','Collect in order. Tap your current tile to take one move back.','1ばんから ほしを とる。いまの マスを おすと 1ぽ もどる。'),
  columns:3,rows:3,route:[6,3,0,1,4,5,2],stars:[3,4],walls:[8]},
 {title:L('風向きの門','Wind Direction','かざむきの もん'),
  summary:L('ラッシュでも出会う盤面。矢印の床からは矢印の方向に出る。','A Rush board: arrows tell you which way to leave a tile.','ラッシュでも あう ばんめん。やじるしの ほうへ でよう。'),
  columns:3,rows:3,route:[8,5,2,1,4,3,6],stars:[5,1,3],walls:[7],arrows:{1:4}},
 {title:L('屋上の風穴','The Rooftop Lift','おくじょうの かざあな'),
  summary:L('風穴に入ると離れた出口へ。入口と出口の両方に跡が残る。','A lift carries you to the matching outlet and inks both squares.','かざあなで はなれた でぐちへ。いりぐちと でぐちに あとが のこる。'),
  columns:4,rows:3,route:[8,4,0,1,10,6,7,11],stars:[4,6],walls:[2,9],lifts:{1:10},arrows:{10:6}},
 {title:L('星を数える橋','The Counting Bridge','ほしを かぞえる はし'),
  summary:L('数字つきの橋は、その数以上の星がそろうと通れる。','Enter a numbered bridge after collecting that many stars.','かずの はしは、その かずだけ ほしを とると わたれる。'),
  columns:4,rows:4,route:[12,8,9,10,6,2,3,7,11,15],stars:[8,6,11],
  walls:[1,4,13],arrows:{9:10},gates:{10:1,7:2}},
 {title:L('追い風の配達','Tailwind Delivery','おいかぜの はいたつ'),
  summary:L('屋根の風と橋をつなぎ、裏側の星を拾って門へ。','Use the lift, arrows and numbered bridge to deliver three stars.','かざあなと はしを つかい、ほしを みっつ とって もんへ。'),
  columns:5,rows:4,route:[15,10,5,6,7,17,12,13,14,19],stars:[10,6,13],
  walls:[9,11,16],lifts:{7:17},arrows:{5:6,12:13},gates:{14:3}},
 {title:L('五角のインク巡回','The Rooftop Circuit','やねうえの インクじゅんかい'),
  summary:L('曲がり角を先読みして、4番の星まで一度も踏み直さずに届ける。','Plan ahead. Deliver four ordered stars without retracing an inked square.','さきを みて、4ばんの ほしまで あとを ふまないで とどけよう。'),
  columns:5,rows:5,route:[0,1,6,11,12,7,8,13,18,17,16,21,22,23,24],stars:[6,12,18,22],
  walls:[3,4,14,15],arrows:{11:12,18:17},gates:{8:2,23:4}},
 {title:L('流星祭の最終便','Comet Festival Finale','りゅうせいさいの さいしゅうびん'),
  summary:L('4つの星、矢印、数字の橋、空を渡る風穴。全部使って最終便を届ける。','Deliver the last four stars using lifts, arrows and all numbered gates.','ほしを よっつ。やじるし、はし、かざあなで さいごの びんを とどけよう。'),
  columns:5,rows:5,route:[20,15,10,11,12,7,2,3,18,19,14,9,4],stars:[15,12,7,19],
  walls:[0,5,16,21,22,23],arrows:{11:12,2:3,19:14},lifts:{3:18},gates:{11:1,2:3,9:4}},
];

type Cursor={current:number;collected:number;visited:number};
const bit=(cell:number)=>1<<cell;
function makeInk(spec:InkSpec){
  const {columns,rows,route,stars}=spec, length=columns*rows, start=route[0], goal=route.at(-1)!;
  const stones=new Set(spec.walls??[]);
  const gates=new Map<number,number>(Object.entries(spec.gates??{}).map(([a,b])=>[Number(a),b]));
  const lifts=new Map<number,number>(Object.entries(spec.lifts??{}).map(([a,b])=>[Number(a),b]));
  const outlets=new Set(lifts.values());
  const arrows=new Map<number,GridDirection>(Object.entries(spec.arrows??{}).map(([a,b])=>{
    const cell=Number(a),d=gridDirection(columns,rows,cell,b);
    if(d<0)throw Error('Ink arrow must point to a nearby square');
    return [cell,d as GridDirection];
  }));
  if(length>25||new Set(route).size!==route.length||route.some(p=>p<0||p>=length||stones.has(p))
    ||stars.some((p,i)=>p===goal||p===start||!route.includes(p)||(i>0&&route.indexOf(stars[i-1])>=route.indexOf(p))))
    throw Error('Invalid authored Ink board');
  const initial=[start];
  const empty:Cursor={current:start,collected:0,visited:bit(start)};
  function move(here:Cursor,cell:number):Cursor|undefined{
    const {current,collected,visited}=here;
    if(cell<0||cell>=length)return;
    const board={columns,rows,current,goal,ordered:stars,collected,walls:stones,arrows,gates,contains:(p:number)=>!!(visited&bit(p))};
    if(!inkCanStep(board,cell))return;
    const trail=visited|bit(cell), advanced=collected+Number(stars[collected]===cell);
    const exit=lifts.get(cell);
    if(exit===undefined)return {current:cell,visited:trail,collected:advanced};
    if(!inkCanEnter({...board,collected:advanced,contains:p=>!!(trail&bit(p))},exit))return;
    return {current:exit,visited:trail|bit(exit),collected:advanced+Number(stars[advanced]===exit)};
  }
  function project(state:State):Cursor{
    let view=empty;
    for(const cell of state.slice(1)){
      const after=move(view,cell);
      if(!after)break;
      view=after;
    }
    return view;
  }
  const known=[start];
  let path=empty;
  for(let i=1;i<route.length;i++){
    const cell=route[i],next=move(path,cell);
    if(!next)throw Error('Authored Ink move must be legal: '+cell);
    known.push(cell);
    if(next.current!==cell&&route[++i]!==next.current)throw Error('Authored Ink lift exits on wrong square');
    path=next;
  }
  if(path.current!==goal||path.collected!==stars.length)throw Error('Ink authored path must actually finish');
  const grid:Mechanic&{columns:number}={
    layout:'grid',columns,direct:true,initial,
    display(s){
      const here=project(s);
      return {
        note:spec.summary,
        props:[piece(L('星 '+here.collected+'/'+stars.length,'Stars '+here.collected+'/'+stars.length,'ほし '+here.collected+'/'+stars.length),'cool')],
        meter:here.collected/stars.length,
        buttons:Array.from({length},(_,cell)=>{
          const isHere=cell===here.current,vector=arrows.get(cell);
          const arrow=vector===undefined?'':ARROWS[vector];
          if(stones.has(cell))return piece(n('▧'),'muted',true);
          if(isHere)return piece(L('筆'+arrow,'Ink'+arrow,'ふで'+arrow),'good',s.length===1);
          const available=!!move(here,cell);
          if(cell===goal)return piece(L('門','Exit','もん'),available?'good':'warn',!available);
          if(here.visited&bit(cell))return piece(n('·'),'muted',true);
          const rank=stars.indexOf(cell);
          if(rank>=0)return piece(n('☆'+(rank+1)+(arrow?' '+arrow:'')),available?'cool':'warn',!available);
          if(lifts.has(cell))return piece(L('風穴↝','Lift↝','かざあな↝'),available?'good':'cool',!available);
          if(outlets.has(cell))return piece(L('風出口'+arrow,'Outlet'+arrow,'でぐち'+arrow),available?'good':'warn',!available);
          const gate=gates.get(cell);
          if(gate)return piece(L('橋'+gate,'Gate'+gate,'はし'+gate),available?'good':'warn',!available);
          return piece(n(arrow||'○'),available?'cool':'muted',!available);
        }),
      };
    },
    tap(s,i){
      const p=project(s);
      if(i===p.current)return s.length>1?s.slice(0,-1):undefined;
      return move(p,i)?[...s,i]:undefined;
    },
    result:s=>project(s).current===goal?'clear':undefined,
  };
  function hint(state:State):{text:Local;index?:number}{
    const here=project(state);
    if(here.current===goal)return {text:L('配達完了。','Delivery complete.','はいたつ かんりょう。')};
    // A legal off-route choice can still be solved. Search from the actual
    // visited state (including the two squares from a lift), not a canned path.
    let queue:[Cursor,number|undefined][]=[[here,undefined]];
    const encode=(x:Cursor)=>x.visited*32+x.current,seen=new Set([encode(here)]);
    for(let i=0;i<queue.length&&i<50000;i++){
      const [now,first]=queue[i];
      for(const d of [0,1,2,3] as const){
        const input=gridNeighbor(columns,rows,now.current,d),next=move(now,input);
        if(!next)continue;
        const step=first??input;
        if(next.current===goal)return {index:step,text:L('光ったマスへ1歩進むと、まだ門に着ける。','Step to the highlighted tile to keep a route open.','ひかる マスに すすむと、もんまで いける。')};
        const key=encode(next);
        if(!seen.has(key)){seen.add(key);queue.push([next,step]);}
      }
    }
    return {index:here.current,text:L('今の足跡からは先へ進めない。筆のマスを押して1歩戻る。','No route remains from this trace. Tap the ink tile to undo one move.','いまの あとでは むずかしい。ふでの マスで 1ぽ もどる。')};
  }
  return {grid,hint,known};
}
export const INK_CAMPAIGN=specs.map((spec,i)=>{
  const {grid,hint,known}=makeInk(spec);
  return {
    title:spec.title,summary:spec.summary,seed:0,hint,known,
    configure:(base:Entry):Entry=>({...base,game:{...base.game,mechanic:grid,seconds:48+i*10,
      cue:L('星を番号順に拾い、足跡を重ねずに門へ。','Collect stars in order without crossing your ink.','ほしを じゅんに とって、あとを ふまずに もんへ。')}}),
  };
});

