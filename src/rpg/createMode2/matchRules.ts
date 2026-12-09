/** Deterministic host-only match reducer. No timers, network packets, or RPG state. */
export type MatchPosition = Readonly<{x:number;y:number;z:number}>;
export type MatchMarker = Readonly<{position:MatchPosition;radius:number}>;
export type MatchEntrant = Readonly<{id:string;teamId?:string}>;
export type MatchObservation = Readonly<{
  id:string;
  position?:MatchPosition;
  /** Optional continuous motion segment, supplied by the host's collision engine. Never supply this for warps. */
  from?:MatchPosition;
  /** A confirmed elimination or explicit forfeit, not a temporary disconnection. */
  eliminated?:boolean;
  /** Host-confirmed defeat/fall this tick. Does not award progress or score this tick. */
  defeated?:boolean;
  /** Absolute score from the authoritative scoring ledger, never an increment from a packet. */
  score?:number;
}>;
export type MatchRespawn = Readonly<{
  mode:'start'|'checkpoint';
  start:MatchPosition;
  /** Optional team-specific start markers. */
  teamStarts?:Readonly<Record<string,MatchPosition>>;
  /** Number of available revivals per entrant. Omit for unrestricted recovery. */
  count?:number;
}>;
export type MatchConfig = Readonly<{
  end:'first'|'all'|'last-standing'|'score';
  checkPoints?:readonly MatchMarker[];
  goal?:MatchMarker;
  timeLimitMs?:number;
  timeoutResult?:'first-placement'|'highest-score'|'no-winner';
  laps?:number;
  scoreTarget?:number;
  respawn?:MatchRespawn;
  teams?:'solo'|'any-member'|'all-members';
}>;
export type MatchFrame = Readonly<{tick:number;now:number;players:readonly MatchObservation[]}>;
export type MatchParticipantStatus = 'active'|'finished'|'eliminated'|'spectator';
type Competitor = Readonly<MatchEntrant&{status:Exclude<MatchParticipantStatus,'spectator'>;checkpoints:number;lap:number;score:number;respawnCount:number}>;
export type MatchPlacement = Readonly<{tick:number;elapsedMs:number;ids:readonly string[];teamIds:readonly string[]}>;
export type MatchResult = Readonly<{
  reason:'goal'|'all-finished'|'survival'|'score'|'timeout'|'no-contest';
  tick:number; endedAt:number; winnerIds:readonly string[]; winnerTeamIds:readonly string[];
}>;
export type MatchState = Readonly<{
  config:MatchConfig;
  competitors:readonly Competitor[];
  startedAt:number;deadlineAt:number|null;
  lastTick:number;lastNow:number;
  placements:readonly MatchPlacement[];
  /** Transient directives from lastTick only. Apply once when its frame was accepted. */
  respawns:readonly Readonly<{id:string;position:MatchPosition}>[];
  result:MatchResult|null;
}>;
export const MATCH_MAX_PLAYERS=40;
export const MATCH_MAX_CHECKPOINTS=32;
export const MATCH_MAX_DURATION_MS=3*60*60*1000;

const validPosition=(position:unknown):position is MatchPosition=>{
  const p=position as MatchPosition|undefined;
  return !!p&&[p.x,p.y,p.z].every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1_000_000);
};
const validId=(id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=128&&id.trim()===id&&!/[\u0000-\u001f]/.test(id);
const validTime=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const copyPosition=({x,y,z}:MatchPosition):MatchPosition=>({x,y,z});
function copyMarker(marker:MatchMarker):MatchMarker|null {
  if(!marker||!validPosition(marker.position)||!Number.isFinite(marker.radius)||marker.radius<=0||marker.radius>32)return null;
  return {position:copyPosition(marker.position),radius:marker.radius};
}
export function createMatch(config:MatchConfig,roster:readonly MatchEntrant[],startedAt:number):MatchState|null {
  if(!config||!validTime(startedAt)||!['first','all','last-standing','score'].includes(config.end)||
    !Array.isArray(roster)||roster.length<1||roster.length>MATCH_MAX_PLAYERS)return null;
  const teams=config.teams??'solo';
  if(!['solo','any-member','all-members'].includes(teams))return null;
  const duration=config.timeLimitMs??0;
  if(!validTime(duration)||duration>MATCH_MAX_DURATION_MS||!validTime(startedAt+duration))return null;
  if(config.checkPoints!==undefined&&(!Array.isArray(config.checkPoints)||config.checkPoints.length>MATCH_MAX_CHECKPOINTS))return null;
  const checkPoints:MatchMarker[]=[];
  for(const marker of config.checkPoints??[]){
    const cp=copyMarker(marker);
    if(!cp)return null;
    checkPoints.push(cp);
  }
  const goal=config.goal===undefined?undefined:copyMarker(config.goal);
  const race=config.end==='first'||config.end==='all';
  if(race?!goal:goal!==undefined||checkPoints.length>0)return null;
  const laps=config.laps??1;
  if(!race&&config.laps!==undefined||!Number.isSafeInteger(laps)||laps<1||laps>20||
    // Distinct checkpoint and goal targets are required to prove an actual closed loop.
    race&&laps>1&&(checkPoints.length===0||checkPoints.some(cp=>markerOverlap(cp,goal!))))return null;
  const scoreTarget=config.scoreTarget;
  if(config.end==='score'?(scoreTarget===undefined||!validScore(scoreTarget)||scoreTarget<1):scoreTarget!==undefined)return null;
  const timeoutResult=config.timeoutResult??(config.end==='score'?'highest-score':'first-placement');
  if(!['first-placement','highest-score','no-winner'].includes(timeoutResult))return null;
  const {respawn}=config;
  if(respawn&&(!['start','checkpoint'].includes(respawn.mode)||!validPosition(respawn.start)||
    respawn.count!==undefined&&(!Number.isSafeInteger(respawn.count)||respawn.count<0||respawn.count>100)||
    respawn.mode==='checkpoint'&&!race||config.end==='last-standing'&&respawn.count===undefined))return null;
  const competitors:Competitor[]=[];
  const ids=new Set<string>();
  const sides=new Set<string>();
  for(const person of roster){
    if(!person||!validId(person.id)||ids.has(person.id)||(teams!=='solo'&&!validId(person.teamId)))return null;
    ids.add(person.id);
    if(teams!=='solo')sides.add(person.teamId!);
    competitors.push({id:person.id,...(teams!=='solo'?{teamId:person.teamId}:{}),status:'active',checkpoints:0,lap:0,score:0,respawnCount:0});
  }
  if(config.end==='last-standing'&&(teams==='solo'?competitors.length:sides.size)<2)return null;
  const teamStarts:Record<string,MatchPosition>=Object.create(null);
  if(respawn?.teamStarts!==undefined){
    if(!respawn.teamStarts||typeof respawn.teamStarts!=='object'||Array.isArray(respawn.teamStarts))return null;
    for(const [team,at] of Object.entries(respawn.teamStarts)){
      if(!sides.has(team)||!validPosition(at))return null;
      teamStarts[team]=copyPosition(at);
    }
  }
  competitors.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {
    config:{end:config.end,teams,checkPoints,...(goal?{goal,laps}:{}),timeLimitMs:duration,timeoutResult,
      ...(scoreTarget!==undefined?{scoreTarget}:{}),
      ...(respawn?{respawn:{mode:respawn.mode,start:copyPosition(respawn.start),teamStarts,
        ...(respawn.count!==undefined?{count:respawn.count}:{})}}:{})},
    competitors, startedAt,lastNow:startedAt,lastTick:-1,
    deadlineAt:duration>0?startedAt+duration:null,placements:[],respawns:[],result:null,
  };
}

function markerOverlap(a:MatchMarker,b:MatchMarker) {
  return Math.hypot(a.position.x-b.position.x,a.position.y-b.position.y,a.position.z-b.position.z)<=a.radius+b.radius;
}
const validScore=(n:number)=>Number.isSafeInteger(n)&&Math.abs(n)<=1_000_000;
function markerTouched(marker:MatchMarker,at:MatchPosition,from?:MatchPosition) {
  const {x,y,z}=marker.position;
  if(!from)return Math.hypot(at.x-x,at.y-y,at.z-z)<=marker.radius;
  const dx=at.x-from.x,dy=at.y-from.y,dz=at.z-from.z;
  const length=dx*dx+dy*dy+dz*dz;
  if(length===0)return Math.hypot(at.x-x,at.y-y,at.z-z)<=marker.radius;
  const dot=(x-from.x)*dx+(y-from.y)*dy+(z-from.z)*dz;
  const t=Math.max(0,Math.min(1,dot/length));
  return Math.hypot(from.x+t*dx-x,from.y+t*dy-y,from.z+t*dz-z)<=marker.radius;
}
const sorted=(values:Iterable<string>)=>[...new Set(values)].sort();
export function matchParticipantStatus(match:MatchState,id:string):MatchParticipantStatus {
  const status=match.competitors.find(entrant=>entrant.id===id)?.status;
  if(!status||match.result&&status==='active')return 'spectator';
  return status;
}
type Winners=Readonly<{ids:readonly string[];teamIds:readonly string[]}>;
const noWinners:Winners={ids:[],teamIds:[]};
function winningCohort(placements:readonly MatchPlacement[]):Winners{
  return placements[0]??noWinners;
}
function leadingScores(players:readonly Competitor[],teams:MatchConfig['teams'],threshold?:number):Winners{
  // Eliminated players keep the points they earned, but only live competitors
  // may win individually (or count as eligible teams).
  const totals=new Map<string,number>();
  const active=players.filter(p=>p.status!=='eliminated');
  const eligible=new Set(active.map(p=>teams==='solo'?p.id:p.teamId!));
  for(const p of players){
    const key=teams==='solo'?p.id:p.teamId!;
    if(eligible.has(key))totals.set(key,(totals.get(key)??0)+p.score);
  }
  const high=Math.max(...totals.values());
  if(!Number.isFinite(high)||threshold!==undefined&&high<threshold)return noWinners;
  const top=sorted([...totals].filter(([,score])=>score===high).map(([key])=>key));
  return teams==='solo'?{ids:top,teamIds:[]}:
    {ids:active.filter(p=>top.includes(p.teamId!)).map(p=>p.id),teamIds:top};
}
function timeoutWinners(match:MatchState):Winners{
  return match.config.timeoutResult==='no-winner'?noWinners:
    match.config.timeoutResult==='highest-score'?leadingScores(match.competitors,match.config.teams):
    winningCohort(match.placements);
}
function respawnPosition(config:MatchConfig,p:Competitor):MatchPosition|undefined{
  const res=config.respawn;
  if(!res||res.count!==undefined&&p.respawnCount>=res.count)return undefined;
  if(res.mode==='checkpoint'&&p.checkpoints>0)return config.checkPoints?.[p.checkpoints-1].position;
  // After completing a lap, the goal is the most recently cleared checkpoint.
  if(res.mode==='checkpoint'&&p.lap>0)return config.goal?.position;
  return p.teamId&&res.teamStarts?.[p.teamId]||res.start;
}

/** All observations passed together are simultaneous. Replayed/bad frames are no-ops.
 * An exact-deadline frame is eligible; one received later cannot award new results. */
export function advanceMatch(match:MatchState,frame:MatchFrame):MatchState {
  if(match.result||!frame||!validTime(frame.tick)||frame.tick<=match.lastTick||
    !validTime(frame.now)||frame.now<match.lastNow||!Array.isArray(frame.players)||frame.players.length>MATCH_MAX_PLAYERS)return match;
  const byId=new Map<string,MatchObservation>();
  for(const player of frame.players){
    if(!player||!validId(player.id)||byId.has(player.id)||
      player.position!==undefined&&!validPosition(player.position)||
      player.from!==undefined&&(!player.position||!validPosition(player.from))||
      player.eliminated!==undefined&&typeof player.eliminated!=='boolean'||
      player.defeated!==undefined&&typeof player.defeated!=='boolean'||
      player.score!==undefined&&!validScore(player.score))return match;
    byId.set(player.id,player);
  }
  const {tick,now}=frame;
  const {deadlineAt,config}=match;
  const respawns:{id:string;position:MatchPosition}[]=[];
  const base={...match,lastTick:tick,lastNow:now,respawns};
  const lastStanding=config.end==='last-standing';
  const timed=deadlineAt!==null&&now>=deadlineAt;
  if(deadlineAt!==null&&now>deadlineAt){
    const old=timeoutWinners(match);
    return {...base,result:{reason:'timeout',tick,endedAt:deadlineAt,winnerIds:old.ids,winnerTeamIds:old.teamIds}};
  }
  const elapsedMs=now-match.startedAt;
  const previous=match.competitors;
  const checkpoints=config.checkPoints??[];
  const competitors=previous.map((entrant):Competitor=>{
    const sample=byId.get(entrant.id);
    if(entrant.status!=='active'||!sample)return entrant;
    if(sample.eliminated)return {...entrant,status:'eliminated'};
    if(sample.defeated){
      const position=respawnPosition(config,entrant);
      if(!position)return {...entrant,status:'eliminated'};
      respawns.push({id:entrant.id,position:copyPosition(position)});
      return {...entrant,respawnCount:entrant.respawnCount+1};
    }
    const progressed=sample.score!==undefined&&sample.score!==entrant.score?{...entrant,score:sample.score}:entrant;
    if(!sample.position||lastStanding)return progressed;
    // One ordered target per continuous host frame. A jump spanning two markers
    // cannot skip a required checkpoint or claim the finish in the same frame.
    if(entrant.checkpoints<checkpoints.length){
      return markerTouched(checkpoints[entrant.checkpoints],sample.position,sample.from)
        ?{...progressed,checkpoints:entrant.checkpoints+1}:progressed;
    }
    if(!config.goal||!markerTouched(config.goal,sample.position,sample.from))return progressed;
    const lap=entrant.lap+1;
    return lap<(config.laps??1)?{...progressed,lap,checkpoints:0}:{...progressed,lap,status:'finished'};
  });
  const active=competitors.filter(player=>player.status==='active');
  let placements=match.placements;
  const finishers=competitors.filter((entrant,i)=>entrant.status==='finished'&&previous[i].status==='active');
  if(finishers.length){
    if(config.teams==='solo')placements=[...placements,{tick,elapsedMs,ids:finishers.map(p=>p.id),teamIds:[]}];
    else {
      const placed=new Set(placements.flatMap(cohort=>cohort.teamIds));
      const sides=sorted(finishers.map(p=>p.teamId!)).filter(id=>!placed.has(id)&&
        (config.teams==='any-member'||competitors.filter(p=>p.teamId===id).every(p=>p.status==='finished')));
      if(sides.length)placements=[...placements,{tick,elapsedMs,ids:competitors.filter(p=>sides.includes(p.teamId!)&&p.status!=='eliminated').map(p=>p.id),teamIds:sides}];
    }
  }
  const next={...base,competitors,placements};
  const outcome=(reason:MatchResult['reason'],winner:Winners=winningCohort(placements),endedAt=now):MatchState=>({
    ...next,result:{reason,tick,endedAt,winnerIds:winner.ids,winnerTeamIds:winner.teamIds},
  });
  if(lastStanding){
    const sides=sorted(active.flatMap(p=>p.teamId?[p.teamId]:[]));
    const live=config.teams==='solo'?active.length:sides.length;
    if(live===1)return outcome('survival',{ids:active.map(p=>p.id),teamIds:sides});
    if(live===0)return outcome('no-contest');
  } else if(config.end==='score'){
    if(!active.length)return outcome('no-contest');
    const leaders=leadingScores(competitors,config.teams,config.scoreTarget);
    if(leaders.ids.length)return outcome('score',leaders);
  } else {
    if(config.end==='first'&&placements.length)return outcome('goal');
    if(!active.length)return outcome(placements.length?'all-finished':'no-contest');
  }
  return timed?outcome('timeout',timeoutWinners(next),deadlineAt):next;
}
