import type {Vec} from './core';
import type {Soccer} from './soccer';

type Pose = Vec & {face:number;firstStep?:boolean};
type Sample = {players:Map<number,Pose>; ball:Vec};
const SOLO_STEP = 1000/60;
const START_RESPONSE = 60; // New motion should be visible promptly, even online.
const ONLINE_STEP = 125; // The existing host broadcasts eight times a second.
const PLAYER_WARP = 5;
const BALL_WARP = 14;
const mix = (a:number,b:number,t:number)=>a+(b-a)*t;
function point(out:Vec,a:Vec,b:Vec,t:number){out.x=mix(a.x,b.x,t);out.y=mix(a.y,b.y,t);out.z=mix(a.z,b.z,t);}
function take(s:Soccer,into:Sample){
 for(const p of s.players){
  let v=into.players.get(p.id);
  if(!v)into.players.set(p.id,v={x:0,y:0,z:0,face:0});
  point(v,p.p,p.p,1);v.face=p.face;
 }
 point(into.ball,s.ball,s.ball,1);
}
const empty=():Sample=>({players:new Map(),ball:{x:0,y:0,z:0}});
const distance=(a:Vec,b:Vec)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);

/** Read-only display timeline. Never extrapolate or write to an authoritative Match. */
export function createSoccerDisplay(){
 const from=empty(),to=empty(),out=empty();
 let key='',clock=-1,started=0,span=0,active=false,online=false,firstBallStep=false;
 function draw(at:number){
  const alphaAt=(spanMs:number)=>spanMs?Math.min(1,Math.max(0,(at-started)/spanMs)):1;
  const t=alphaAt(span),first=online?alphaAt(Math.min(span,START_RESPONSE)):t;
  for(const [id,b] of to.players){
   let v=out.players.get(id);
   if(!v)out.players.set(id,v={...b});
   const a=from.players.get(id)??b;
   const alpha=distance(a,b)>PLAYER_WARP?1:a.firstStep?first:t;
   point(v,a,b,alpha);
   const turn=b.face-a.face;
   v.face=alpha===1?b.face:a.face+Math.atan2(Math.sin(turn),Math.cos(turn))*alpha;
  }
  point(out.ball,from.ball,to.ball,distance(from.ball,to.ball)>BALL_WARP?1:firstBallStep?first:t);
 }
 return (s:Soccer,at:number,paused:boolean)=>{
  const nextKey=s.id+'|'+s.half+'|'+s.phase+'|'+s.stage+'|'+Number(s.cinema>0)+'|'+Number(!!s.online);
  const limit=s.online?ONLINE_STEP:SOLO_STEP;
  const gap=(s.clock-clock)*1000;
  const live=!paused&&s.phase==='play'&&s.stage==='open'&&s.cinema<=0;
  if(nextKey!==key||!live||!active||gap<0||gap>limit*2.5){
   if(nextKey!==key){from.players.clear();to.players.clear();out.players.clear();}
   key=nextKey;clock=s.clock;span=0;active=live;online=!!s.online;take(s,to);draw(at);
  }else if(s.clock!==clock){
   draw(at);
   for(const [id,v] of out.players){
    const previous=from.players.get(id),last=to.players.get(id);
    const firstStep=!span||!previous||!last||distance(previous,last)<.0001;
    if(previous)Object.assign(previous,v,{firstStep});else from.players.set(id,{...v,firstStep});
   }
   firstBallStep=!span||distance(from.ball,to.ball)<.0001;
   point(from.ball,out.ball,out.ball,1);
   take(s,to);clock=s.clock;started=at;span=Math.min(limit,gap);
   draw(at);
  }else draw(at);
  return out;
 };
}
