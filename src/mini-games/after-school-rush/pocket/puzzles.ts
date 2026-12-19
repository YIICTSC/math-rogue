import type { Entry } from '../catalog';
import { loc as L, n, piece, type Original, type Piece, type State } from '../originals/model.ts';

type Direction=0|1|2|3;
const DELTAS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
const ARROWS=['↑','→','↓','←'] as const;
const OPPOSITE=[2,3,0,1] as const;
const CELLS=[0,1,2,3,4,5,6,7,8] as const;
const boundedLevel=(level:number)=>Number.isFinite(level)?Math.max(0,Math.min(4,Math.floor(level))):0;
const hash=(seed:number)=>{
  let n=seed>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
};
function adjacent(index:number,dir:Direction){
  const [dx,dy]=DELTAS[dir],x=index%3+dx,y=Math.floor(index/3)+dy;
  return x>=0&&x<3&&y>=0&&y<3?y*3+x:-1;
}
const directionBetween=(from:number,to:number)=>DELTAS.findIndex((_,i)=>adjacent(from,i as Direction)===to);
function transform(cell:number,form:number){
  let x=cell%3,y=Math.floor(cell/3);
  if(form>=4)x=2-x;
  for(let r=0;r<(form&3);r++)[x,y]=[2-y,x];
  return y*3+x;
}
const transformedDirection=(d:Direction,form:number)=>directionBetween(4,transform(adjacent(4,d),form)) as Direction;
const viewToBase=(view:number,form:number)=>CELLS.find(i=>transform(i,form)===view);
const dirBit=(d:Direction)=>1<<d;
const rotateMask=(mask:number,turns:number)=>((mask<<turns)|(mask>>(4-turns)))&15;
const orientationName=(bits:number)=>[0,1,2,3].filter(i=>bits&(1<<i)).map(i=>ARROWS[i]).join('');
const displayMask=(bits:number,form:number)=>[0,1,2,3].reduce((out,d)=>bits&(1<<d)?out|dirBit(transformedDirection(d as Direction,form)):out,0);

const ELBOWS:Readonly<Record<number,string>>={3:'└',6:'┌',9:'┘',12:'┐'};
const CROSSING=[[2,3,0,1],[1,0,3,2],[3,2,1,0]] as const;
const CROSS_ART=['╬','└┐','┘┌'] as const;
function elbows(state:State){
  return [rotateMask(12,state[1]),rotateMask(3,state[3])] as const;
}
function signalTarget(s:State,channel:0|1){
  let pos=channel===0?0:3,dir:Direction=1;
  const pieces=elbows(s),target=channel===0?8:5;
  // Follow one insulated wire. The other channel can cross at the relay but
  // cannot become connected to it. Bound traversal even for a future loop.
  const seen=new Set<number>();
  while(true){
    pos=adjacent(pos,dir);
    const port=OPPOSITE[dir],key=pos*4+port;
    if(pos===target)return port===3;
    if(seen.has(key))return false;
    seen.add(key);
    if(pos===4){dir=CROSSING[s[2]][port];continue;}
    const mask=pos===1?pieces[0]:pos===7?pieces[1]:0;
    if(!(mask&dirBit(port)))return false;
    const out=mask^dirBit(port);
    dir=Math.log2(out) as Direction;
  }
}
function signalInitial(seed:number,level:number):State{
  let value=hash(seed),budget=2+boundedLevel(level);
  const costs=[0,0,0],capacity=[3,2,3];
  while(budget-->0){
    value=hash(value+0x9e3779b9);
    let cursor=value%3;
    while(costs[cursor]>=capacity[cursor])cursor=(cursor+1)%3;
    costs[cursor]++;
  }
  return [hash(seed^0x29bac37)&7,(4-costs[0])%4,(3-costs[1])%3,(4-costs[2])%4];
}
const onText=(ch:string,lit:boolean)=>lit?L(ch+' 点灯',ch+' ON',ch+' ひかった'):L(ch+' 消灯',ch+' OFF',ch+' まだ');
function endPiece(role:'send'|'receive',channel:'A'|'B',dir:Direction,isOn:boolean):Piece{
  const icon=channel==='A'?'●':'◆',arrow=ARROWS[dir];
  const value=role==='send'?channel+icon+' '+arrow:arrow+' '+channel+(isOn?icon:'◇');
  return piece(n(value),role==='send'?'cool':isOn?'good':'warn',true);
}
const twinSignal:Original={
  id:'twin-signal-patch',title:L('ふた色の合図','Twin-Signal Lab','ふたいろの あいず'),
  cue:L('回路を回し、AとBのランプを両方つけろ！','Rotate the switches. Light both A and B lamps!', 'かいろを まわして、Aと Bを りょうほう ひからせよう！'),
  icon:'crystal',genre:'logic',seconds:10,
  mechanic:{
    layout:'grid',direct:true,initial:signalInitial(0,0),initialFor:signalInitial,
    display(s){
      const form=s[0], a=signalTarget(s,0),b=signalTarget(s,1), masks=elbows(s);
      return {
        props:[piece(onText('A',a),a?'good':'cool'),piece(onText('B',b),b?'good':'cool')],
        note:L('曲がり角と中央を押す。A●とB◆は混ぜない。','Tap corners and the centre. Keep A● and B◆ separate.','まがりかどと まんなかを おす。A●と B◆は まぜない。'),
        meter:(Number(a)+Number(b))/2,
        buttons:CELLS.map(i=>{
          const cell=viewToBase(i,form);
          if(cell===0||cell===3)return endPiece('send',cell===0?'A':'B',transformedDirection(1,form),false);
          if(cell===8||cell===5)return endPiece('receive',cell===8?'A':'B',transformedDirection(3,form),cell===8?a:b);
          if(cell===1||cell===7){
            const bits=displayMask(masks[cell===1?0:1],form);
            return piece(n(ELBOWS[bits]+' '+orientationName(bits)),a?'good':'cool');
          }
          if(cell===4){
            // Reflection swaps the paired bends; rotation by an odd quarter
            // turn does the same. The straight insulated crossing stays ╬.
            const flip=((form&1)+(form>=4?1:0))&1;
            const visual=s[2]===0?0:(flip?3-s[2]:s[2]) as 1|2;
            return piece(n(CROSS_ART[visual]),a&&b?'good':'warn');
          }
          return piece(n('▧'),'muted',true);
        }),
      };
    },
    tap(s,index){
      const cell=viewToBase(index,s[0]);
      if(cell===1)return [s[0],(s[1]+1)%4,s[2],s[3]];
      if(cell===4)return [s[0],s[1],(s[2]+1)%3,s[3]];
      if(cell===7)return [s[0],s[1],s[2],(s[3]+1)%4];
    },
    result:s=>signalTarget(s,0)&&signalTarget(s,1)?'clear':undefined,
  },
};

const COMET_ROUTES=[
  [6,3,0,1,4,5,2],
  [0,3,4,1,2,5,8],
  [8,5,2,1,4,3,6],
] as const;
const inkInitial=(seed:number,level:number):State=>{
  const value=hash(seed), route=(value>>>3)%COMET_ROUTES.length,form=value&7;
  return [form,route,boundedLevel(level),COMET_ROUTES[route][0]];
};
function inkBoard(state:State){
  const [form,variant,level]=state, route=COMET_ROUTES[variant], path=state.slice(3), start=route[0],goal=route[6];
  const ordered=level<2?[route[1],route[4]]:[route[1],route[3],route[5]];
  const unused=CELLS.filter(x=>!(route as readonly number[]).includes(x));
  const walls=new Set(level>=3?unused:unused.slice(0,1));
  const arrowPoints=level<3?[3]:[2,4];
  const arrows=new Map<number,Direction>(arrowPoints.map(i=>[route[i],directionBetween(route[i],route[i+1]) as Direction]));
  const current=path.at(-1)??start;
  const collected=ordered.filter(x=>path.includes(x)).length;
  return {form,ordered,walls,arrows,path,current,start,goal,collected};
}
function canStepInk(board:ReturnType<typeof inkBoard>,cell:number){
  const {goal,path,current,walls,ordered,collected,arrows}=board;
  if(cell===current)return path.length>1;
  if(path.includes(cell)||walls.has(cell))return false;
  const d=directionBetween(current,cell);
  if(d<0||arrows.has(current)&&arrows.get(current)!==d)return false;
  if(cell===goal)return collected===ordered.length;
  const stamp=ordered.indexOf(cell);
  return stamp<0||stamp===collected;
}
const cometInk:Original={
  id:'comet-ink-relay',title:L('流星インク便','Comet Ink Relay','りゅうせい インクびん'),
  cue:L('星を番号順に集めて「門」へ！','Collect the numbered stars in order, then reach EXIT!','ほしを ばんごうじゅんに あつめて「もん」へ！'),
  icon:'gem',genre:'strategy',seconds:10,
  mechanic:{
    layout:'grid',direct:true,initial:inkInitial(1,0),initialFor:inkInitial,
    display(s){
      const board=inkBoard(s),{form,ordered,arrows,walls,path,start,goal,current,collected}=board;
      return {
        note:L('隣へ1マス。矢印からはその方向へ。今のマスで1歩戻る。','Step one tile. Follow exit arrows. Tap your tile to undo.','となりへ 1マス。やじるしの ほうへ。いまの マスで 1ぽ もどる。'),
        props:[piece(L('星 '+collected+'/'+ordered.length,'Stars '+collected+'/'+ordered.length,'ほし '+collected+'/'+ordered.length),'cool')],
        meter:collected/ordered.length,
        buttons:CELLS.map(view=>{
          const cell=viewToBase(view,form)!;
          const option=canStepInk(board,cell);
          const vector=arrows.get(cell);
          const arrow=vector===undefined?'':ARROWS[transformedDirection(vector,form)];
          const stamp=ordered.indexOf(cell);
          if(walls.has(cell))return piece(n('▧'),'muted',true);
          if(cell===current)return piece(L('筆'+arrow,'Ink'+arrow,'ふで'+arrow),'good',!option);
          if(cell===goal)return piece(L('門','Exit','もん'),option?'good':'warn',!option);
          if(path.includes(cell))return piece(n('·'),'muted',true);
          if(stamp>=0)return piece(n('☆'+(stamp+1)+(arrow?' '+arrow:'')),stamp===collected?'cool':'warn',!option);
          if(cell===start)return piece(L('始','Start','はじめ'),option?'cool':'muted',!option);
          return piece(n(arrow||'○'),option?'cool':'muted',!option);
        }),
      };
    },
    tap(s,index){
      const board=inkBoard(s),cell=viewToBase(index,board.form);
      if(cell===undefined||!canStepInk(board,cell))return;
      return cell===board.current?s.slice(0,-1):[...s,cell];
    },
    result:s=>inkBoard(s).current===inkBoard(s).goal?'clear':undefined,
  },
};

export const POCKET_RUSH_PUZZLES:readonly {category:'planning';entry:Entry}[]=[
  {category:'planning',entry:{chapter:5,key:'lab/'+twinSignal.id,game:twinSignal}},
  {category:'planning',entry:{chapter:8,key:'roof/'+cometInk.id,game:cometInk}},
];


/** Optional foley lookup for accepted clear transitions in the shared Rush host. */
export function puzzleFoleyFor(key:string){
  if(key==='lab/twin-signal-patch')return {path:'sfx/rush-pocket/twin-signal-clear.mp3',duration:450,fallback:'collect'} as const;
  if(key==='roof/comet-ink-relay')return {path:'sfx/rush-pocket/comet-ink-clear.mp3',duration:530,fallback:'collect'} as const;
}
