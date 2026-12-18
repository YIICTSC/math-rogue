/** Optional, original ambient partners. A partner never owns the reward or completes an objective. */
import type {Game} from './simulation.ts';
import {ROOMS} from './world.ts';
import {COMPANION_PERCHES, emptyCompanions, type CompanionId} from './companionRoster.ts';
export type {CompanionId} from './companionRoster.ts';
const close=(g:Game,p:{x:number;y:number},dx:number,dy:number)=>Math.abs(g.player.x-p.x)<=dx&&Math.abs(g.player.y-p.y)<=dy;
export const companionPerch=(g:Game)=>COMPANION_PERCHES.find(p=>g.progress.room===p.room&&g.progress[p.gate]&&!g.progress.companions?.owned.includes(p.id));
export function greetCompanion(g:Game):CompanionId|null{
 const p=companionPerch(g);if(!p||g.player.hearts<=0||!g.player.grounded||!close(g,p,35,14))return null;
 const state=g.progress.companions??emptyCompanions();
 g.progress.companions={owned:[...state.owned,p.id],active:state.active??p.id};
 g.saveNeeded=true;return p.id;
}
export const nearCompanionRest=(g:Game)=>g.player.grounded&&g.player.hearts>0&&close(g,ROOMS[g.progress.room].save,39,18);
export const nearCompanionPerch=(g:Game)=>{const p=companionPerch(g);return !!p&&g.player.grounded&&close(g,p,35,14)};
export function chooseCompanion(g:Game,id:CompanionId|null):boolean{
 const kit=g.progress.companions;if(!kit||!nearCompanionRest(g)||(id!==null&&!kit.owned.includes(id))||id===kit.active)return false;
 kit.active=id;g.saveNeeded=true;return true;
}
type Trace={room:string;tick:number;x:number;y:number;kind:'collect'|'hush'};
type Link={nextGuard:number;last:number;trail?:Trace};
// Cooldown belongs to the run, not to each target/room; menu toggles and transitions cannot refresh it.
const memory=new WeakMap<Game,Link>();
export function companionTrace(g:Game){const t=memory.get(g)?.trail;return t&&t.room===g.progress.room&&g.tick>=t.tick&&g.tick-t.tick<22?t:null}
function continuousLedge(g:Game,x:number,y:number){
 const p=g.player,r=ROOMS[g.progress.room];if(!p.grounded||p.gravity!==1)return false;
 const spans:ReadonlyArray<readonly number[]>=[...r.platforms,...(r.oneWayPlatforms??[]),...(r.floorSegments??[[0,r.width]]).map(([start,w])=>[start,r.floor,w])];
 return spans.some(([start,top,width])=>Math.abs(top-y)<2&&Math.abs(p.y-top)<3&&Math.min(x,p.x)>=start&&Math.max(x,p.x)<=start+width);
}
type Blocked=(x:number,y:number,tx:number,ty:number)=>boolean;
export function stepCompanion(g:Game,blocked:Blocked){
 const active=g.progress.companions?.active;if(!active||g.player.hearts<=0)return;
 const p=g.player;let link=memory.get(g);if(!link||link.last>g.tick){link={nextGuard:g.tick+50,last:g.tick};memory.set(g,link)}link.last=g.tick;
 if(active==='leaflight'){
  // Pull one existing, line-of-sight drop horizontally on its own ledge. The ordinary field pickup handles all rewards.
  let candidate:typeof g.field.drops[number]|undefined,min=111;
  for(const d of g.field.drops){const dist=Math.abs(p.x-d.x);if(d.age<14||dist<26||dist>=min||Math.abs(d.y-p.y)>27||!continuousLedge(g,d.x,d.y)||blocked(d.x,d.y-7,p.x,p.y-7))continue;candidate=d;min=dist}
  if(candidate){candidate.x+=Math.sign(p.x-candidate.x)*Math.min(3.5,min-24);link.trail={kind:'collect',x:candidate.x,y:candidate.y-8,room:g.progress.room,tick:g.tick};}
 }else if(active==='cinderwing'&&g.tick>=link.nextGuard){
  // Only mobile grunts. Boss actors, HP, shot arrays, and scripted switches are not accepted here.
  const target=g.field.mobs.filter(m=>m.hp>0&&m.phase==='tell'&&m.time<=12&&m.time>0&&Math.abs(m.x-p.x)<96&&Math.abs(m.y-p.y)<54&&!blocked(m.x,m.y-10,p.x,p.y-13))
   .sort((a,b)=>a.time-b.time||Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  if(!target)return;target.phase='tired';target.time=35;target.stagger=4;link.nextGuard=g.tick+420;
  link.trail={kind:'hush',x:target.x,y:target.y-17,room:g.progress.room,tick:g.tick};
 }
}
