import {battleCueDelay,type BattleArt,type BattleCue,type BattlePoint} from './battleFeedback';
import {quarterHitDelay} from './quarterMotion';
import {quarterHeroFacing,quarterHeroScreenFacing,type QuarterHeroFacing} from './quarterHeroFacing';

export const HERO_ACTIONS=['strike','cast','guard','evade','hurt','down','move'] as const;
export type HeroAction=typeof HERO_ACTIONS[number];
type Anchor=readonly [number,number];
/** Four rows follow the existing standing hero order N,E,S,W.  Each
 * column is the same animation moment in all rows. Feet are normalized
 * coordinates of the projected ground contact (not bottom of a weapon). */
export type HeroActionAtlas={
 file:string;sha256:string;cell:number;frames:readonly number[];
 feet:readonly (readonly Anchor[])[];standingFeet:readonly Anchor[];
};
export type HeroActionCatalog=Readonly<Record<string,Partial<Record<HeroAction,HeroActionAtlas>>>>;
export const HERO_ACTION_ATLASES:HeroActionCatalog={}; // Work artwork not delivered yet; no fake entries.
const anchor=(v:unknown):v is Anchor=>Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1);
const validPortrait=(id:string)=>/^[fm](?:[1-9]|1\d|20)$/.test(id);
export function validHeroActionAtlas(portrait:string,action:HeroAction,a:unknown):a is HeroActionAtlas{
 if(!validPortrait(portrait)||!HERO_ACTIONS.includes(action)||!a||typeof a!=='object')return false;
 const r=a as Partial<HeroActionAtlas>,n=r.frames?.length??0;
 return r.file===`sprites/frontier-quarter/hero-actions/${portrait}/${action}.webp`&&
  typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&
  [256,384,512].includes(r.cell??0)&&Array.isArray(r.frames)&&n>=2&&n<=8&&
  r.frames.every(w=>Number.isInteger(w)&&w>=20&&w<=1000)&&
  Array.isArray(r.standingFeet)&&r.standingFeet.length===4&&r.standingFeet.every(anchor)&&
  Array.isArray(r.feet)&&r.feet.length===4&&r.feet.every(row=>Array.isArray(row)&&row.length===n&&row.every(anchor));
}
export function registeredHeroAction(portrait:string,action:HeroAction,catalog:HeroActionCatalog=HERO_ACTION_ATLASES){
 const a=catalog[portrait]?.[action];return validHeroActionAtlas(portrait,action,a)?a:undefined;
}

type XY={x:number;y:number};
export type HeroActionClip={action:HeroAction;facing:QuarterHeroFacing;start:number;end:number;event:number};
const physical=new Set<BattleArt>(['slash','thrust','crush','arrow','riposte','breach','whirlwind','shadowStrike','faultLine','galePike','splitArrow']);
const priority:Record<HeroAction,number>={move:0,strike:1,cast:1,guard:2,evade:3,hurt:4,down:5};
/** Pure presentation: actual cue outcomes only. Never creates events,
 * changes durations, resolves hits or modifies sound/save state. */
export function heroActionPlan(cue:BattleCue,facing:number,point:(p:BattlePoint)=>XY,hp:number):HeroActionClip[]{
 const clips:HeroActionClip[]=[];
 const heroDelta=cue.events.reduce((n,e)=>n+(e.to.side==='hero'?(e.hp??0):0),0);
 let runningHp=cue.ending?.hp??(hp-heroDelta),fallen=false;
 const fallback=quarterHeroFacing(facing);
 for(const [i,e] of cue.events.entries()){
  const fromHero=e.from.side==='hero',toHero=e.to.side==='hero';
  if(!fromHero&&!toHero)continue;
  const a=point(e.from),b=point(e.to),delay=battleCueDelay(cue,i);
  let action:HeroAction|undefined,start=delay,span=180,dir=fallback;
  if(fallen)continue;
  if(toHero&&e.hp)runningHp+=e.hp;
  const toward=(x:XY,y:XY)=>quarterHeroScreenFacing(y.x-x.x,y.y-x.y)??fallback;
  if(toHero&&(e.hp??0)<0){
   action=runningHp<=0?'down':e.outcome==='block'?'guard':'hurt';
   start+=quarterHitDelay(e.art,a,b);span=action==='down'?cue.duration-start:176;dir=toward(b,a);fallen=action==='down';
  }else if(e.outcome==='move'||e.outcome==='push'){
   if(toHero){action='move';dir=toward(a,b);}
  }else if(toHero&&!fromHero&&e.outcome==='miss'){
   action='evade';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(toHero&&!fromHero&&e.outcome==='block'){
   action='guard';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(fromHero){
   action=e.art==='guard'||e.art==='tideWard'||e.art==='riposte'&&toHero?'guard':physical.has(e.art)?'strike':'cast';
   span=action==='strike'?210:170;dir=toward(a,b);
   if(e.sharedStep||clips.some(c=>c.action===action&&c.start<=start&&start<c.end&&cue.events[c.event].art===e.art))continue;
  }
  const end=Math.min(cue.duration,start+span);
  if(action&&Number.isFinite(start)&&end>start)clips.push({action,facing:dir,start,end,event:i});
 }
 return clips;
}
export function activeHeroAction(clips:readonly HeroActionClip[],elapsed:number){
 return clips.filter(c=>c.start<=elapsed&&elapsed<c.end)
  .sort((a,b)=>priority[b.action]-priority[a.action]||b.start-a.start||b.event-a.event)[0];
}
/** Frames follow supplied duration weights, scaled to the existing cue clip
 * window. Outer 256-unit hero carrier stays identical to the standing sprite. */
export function heroActionFrame(atlas:HeroActionAtlas,clip:HeroActionClip,elapsed:number){
 const progress=Math.min(1,Math.max(0,(elapsed-clip.start)/(clip.end-clip.start)));
 const total=atlas.frames.reduce((a,b)=>a+b,0);
 let col=atlas.frames.length-1,step=0;
 for(let i=0;i<atlas.frames.length;i++){step+=atlas.frames[i];if(progress*total<step){col=i;break;}}
 const row=clip.facing,foot=atlas.feet[row][col],base=atlas.standingFeet[row];
 return {col,row,x:(base[0]-foot[0])*256,y:(base[1]-foot[1])*256,
  cell:atlas.cell,width:atlas.cell*atlas.frames.length,height:atlas.cell*4};
}
