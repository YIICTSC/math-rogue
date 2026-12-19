import {loc,piece,original,type State,type Local,type Mechanic} from '../originals/model';
import type {PocketCampaignStage} from './campaignModel';

type Wind = -1|0|1;
type Garden = {
  map:readonly [string,string,string]; wind:readonly Wind[];
  capacity:number; turns:number; fan?:boolean;
};
type Plot = Pick<Garden,'wind'|'capacity'|'turns'|'fan'> & {
  tiles:string[]; crops:number[]; starts:number; source:number; needs:number[];
};
const COLS=4,SIZE=12;
const wet=(s:State,i:number)=>s[3+i];
const windAt=(p:Plot,turn:number)=>p.wind[turn%p.wind.length];
const windGlyph=(wind:Wind)=>wind===0?'↓':wind===1?'↘':'↙';
const plant=(v:string)=>v==='1'||v==='2';
const goal=(p:Plot,s:State)=>p.crops.every(i=>wet(s,i)===p.needs[i]);
const garden=(map:Garden['map'],wind:readonly Wind[],capacity:number,turns:number,fan=false):Garden=>({map,wind,capacity,turns,fan});
export function decodeGarden(spec:Garden):Plot {
  const tiles=spec.map.join('').split(''), starts=tiles.indexOf('@'),source=tiles.indexOf('~');
  if(spec.map.some(row=>row.length!==COLS)||starts<0||!spec.wind.length)throw new Error('Invalid rainpost garden layout');
  const needs=tiles.map(tile=>plant(tile)?Number(tile):0);
  return {...spec,tiles,starts,source,needs,crops:needs.flatMap((amount,i)=>amount?[i]:[])};
}
export const rainSeed=(p:Plot):State=>[p.starts,p.capacity,0,...Array(SIZE).fill(0)];
const neighbor=(a:number,b:number)=>Math.abs(a%COLS-b%COLS)+Math.abs(Math.floor(a/COLS)-Math.floor(b/COLS))===1;
export function rainCells(p:Plot,s:State):number[] {
  const col=s[0]%COLS+windAt(p,s[2]), row=Math.floor(s[0]/COLS);
  return (p.fan?[col,col+1]:[col]).flatMap(x=>{
    const i=row*COLS+x;
    return x>=0&&x<COLS&&p.needs[i]>wet(s,i)?[i]:[];
  });
}
export function rainInput(p:Plot,s:State,i:number):State|undefined {
  const [cell,tank,turn,...crops]=s;
  if(!Number.isInteger(i)||i<0||i>=SIZE||turn>=p.turns||p.tiles[i]==='#'||goal(p,s))return;
  if(i!==cell)return neighbor(cell,i)?[i,tank,turn+1,...crops]:undefined;
  if(cell===p.source&&tank<p.capacity)return [cell,p.capacity,turn+1,...crops];
  const drops=rainCells(p,s);
  if(!tank||!drops.length)return;
  for(const j of drops)crops[j]++;
  return [cell,tank-1,turn+1,...crops];
}
function rainOptions(p:Plot,s:State) {
  const [cell]=s;
  return Array.from({length:SIZE},(_,i)=>i).filter(i=>i===cell||neighbor(cell,i));
}
export function solveGarden(p:Plot,start:State):number[]|undefined {
  // BFS on the actual rule, not a memorized hint; earliest equivalent phase has
  // at least as many moves left as a later visit. All stages have <= 4 live crops.
  const hash=(s:State)=>[s[0],s[1],s[2]%p.wind.length,...p.crops.map(i=>wet(s,i))].join();
  const queue:{state:State;path:number[]}[]=[{state:start,path:[]}],seen=new Set([hash(start)]);
  for(let index=0;index<queue.length;index++){
    const {state,path}=queue[index];
    if(goal(p,state))return path;
    for(const i of rainOptions(p,state)){
      const state2=rainInput(p,state,i);
      if(!state2)continue;
      const key=hash(state2);
      if(seen.has(key))continue;
      seen.add(key);queue.push({state:state2,path:[...path,i]});
    }
  }
}
const glyph=(p:Plot,s:State,i:number,aim:readonly number[])=>{
  const [cell]=s, cursor=cell===i?'◆':'',tile=p.tiles[i],need=p.needs[i],target=aim.includes(i)?'▽':'';
  if(tile==='#')return loc('▩','▩');
  if(tile==='~')return loc(cursor+'◎',cursor+'◎');
  if(need){
    const count=need-wet(s,i);
    if(!count)return loc(cursor+'✓',cursor+'✓');
    return loc(cursor+target+count,cursor+target+count);
  }
  return loc(cursor||'·',cursor||'·');
};
function gardenCue(fan=false):Local {
  return fan
    ?loc('雲を運ぶ。◆を押すと風下2マスに雨。全部✓に。','Move the cloud. Tap ◆ to water two cells downwind. Ripen all ✓.','くもを はこぶ。◆で かざしも2マスに あめ。ぜんぶ✓に。')
    :loc('隣へ移動。◆を押して雨、数字を全部✓に。','Step to a neighbor. Tap ◆ for rain. Ripen every number ✓.','となりへ いどう。◆で あめ。すうじを ぜんぶ✓に。');
}
export function makeGarden(spec:Garden):Mechanic {
  const p=decodeGarden(spec);
  const evaluation=new WeakMap<State,'clear'|'mistake'|undefined>();
  return {
    layout:'grid',columns:COLS,direct:true,initial:rainSeed(p),
    display:s=>{
      const [cell,tank,turn]=s, aim=rainCells(p,s);
      return {
        props:[piece(loc('風 '+windGlyph(windAt(p,turn))+' → '+windGlyph(windAt(p,turn+1))+'　水 '+tank+'　手 '+(p.turns-turn),
          'WIND '+windGlyph(windAt(p,turn))+' → '+windGlyph(windAt(p,turn+1))+' · WATER '+tank+' · TURNS '+(p.turns-turn),
          'かぜ '+windGlyph(windAt(p,turn))+' → '+windGlyph(windAt(p,turn+1))+'　みず '+tank+'　て '+(p.turns-turn)))],
        buttons:p.tiles.map((tile,i)=>piece(glyph(p,s,i,aim),i===cell?'hot':p.needs[i]===wet(s,i)&&p.needs[i]>0?'good':aim.includes(i)?'warn':tile==='~'?'cool':tile==='#'?'muted':undefined,!rainInput(p,s,i))),
      };
    },
    tap:(s,i)=>rainInput(p,s,i),
    result:s=>{
      if(evaluation.has(s))return evaluation.get(s);
      const result=goal(p,s)?'clear':s[2]>=p.turns||!solveGarden(p,s)?'mistake':undefined;
      evaluation.set(s,result);
      return result;
    },
  };
}
const local=(ja:string,en:string,hiragana?:string)=>loc(ja,en,hiragana);
export const GARDEN_RUSH=garden(['....','.1@1','....'],[-1,1],2,6);
export const GARDEN_MAPS:readonly Garden[]=[
  garden(['....','.@1.','....'],[0],1,6),
  garden(['..1.','@...','..1.'],[1,0,-1],2,16),
  garden(['.2#.','~..1','.#@.'],[0],2,16),
  garden(['.1#.','~#@.','.2.1'],[0,-1,0,1,0],2,22),
  garden(['.12.','~#..','@.11'],[0,1,0,-1,0],2,18,true),
  garden(['11#~','..#.','.2@2'],[0,-1,1,0,-1],2,25,true),
];
const stages:readonly {title:Local; summary:Local}[]=[
  {title:local('はじめての雨便','First Delivery','はじめての あめびん'),summary:local('無風。畑の数字に雲を重ね、もう一度押すと雨。','Still air: move onto a crop, then tap the cloud again to rain.','かぜなし。はたけの すうじに くもを かさね、もういちど おすと あめ。')},
  {title:local('横風便','Crosswind','よこかぜびん'),summary:local('↙↘なら雨は風下へ。▽が着水位置。','Wind nudges the rain. ▽ marks the wet plots.','↙↘の ときは あめが よこへ。▽が あめの おちる ばしょ。')},
  {title:local('泉のある棚田','Spring Terrace','いずみの ある たなだ'),summary:local('◎まで戻り、同じマスを押すと補給。2の株には雨2回。','At ◎, tap the cloud to refill. A 2 needs rain twice.','◎に もどって おすと みずを ほきゅう。2の かぶは あめ 2かい。')},
  {title:local('石垣のすきま','Around the Walls','いしがきの すきま'),summary:local('▩は通れない。風向きを見て畦を回ろう。','Walls ▩ block movement. Follow the forecast around them.','▩は とおれない。かぜを みて、あぜみちを まわろう。')},
  {title:local('二筋の雨','Two Furrows','ふたすじの あめ'),summary:local('扇型の雨は▽二つを一度に潤す。','Fan rain can water both ▽ plots at once.','おうぎの あめは▽ふたつを いちどに ぬらす。')},
  {title:local('朝いちばんの収穫','Morning Harvest','あさいちばんの しゅうかく'),summary:local('吹き返す風と泉を使い、上下の畑すべてを実らせる。','Use the shifting wind and spring to ripen both terraces.','かわる かぜと いずみを つかって、うえも したも ぜんぶ みのらせる。')},
];
export const gardenRush=original('rainpost-garden','雨雲だより','Rainpost Garden',
  loc('◆を押して雨。風下の数字を2つとも✓に！','Tap ◆ for rain. Ripen both crops downwind!','◆で あめ。かざしもの すうじを ふたつとも✓に！'),'strategy','wind',makeGarden(GARDEN_RUSH),10);
export const GARDEN_CAMPAIGN:readonly PocketCampaignStage[]=GARDEN_MAPS.map((spec,i)=>{
  const p=decodeGarden(spec);
  return {...stages[i],seed:9031+i,configure:base=>({...base,game:{...base.game,cue:gardenCue(spec.fan),seconds:42+i*12,mechanic:makeGarden(spec)}}),
    hint:state=>{
      const route=solveGarden(p,state);
      if(!route?.length)return {text:local('この手順では届かない。このステージをやり直そう。','No route left. Retry the stage.','この てじゅんでは とどかない。この ステージを やりなおそう。')};
      return {text:route[0]===state[0]
        ?state[0]===p.source?local('今いる泉で水をくもう。','Refill at the spring.','いまいる いずみで みずを くもう。')
          :local('今の風で、雲を押して雨を降らそう。','Tap the cloud to rain with this wind.','いまの かぜで、くもを おして あめを ふらそう。')
        :local('枠がついた隣のマスへ。','Move to the outlined neighbor.','わくの ついた となりの マスへ。'),index:route[0]};
    }};
});
