/** Session-only training encounter. No save, rewards, browser, renderer or school state. */
export const COMBAT_HZ = 60;
export const COMBAT_ARENA_RADIUS = 6;
const TICK = 1 / COMBAT_HZ;
const LIMIT = COMBAT_ARENA_RADIUS - .35;
const WINDUP = 38, IMPACT = 4, RECOVERY = 32, REST = 22;
const PLAYER_REACH = 1.65, MAGIC_REACH = 4.8, GUARDIAN_REACH = 2.05;
type Point = Readonly<{x:number; z:number}>;
type Action = 'practice' | 'spark' | 'dodge';
type EnemyPhase = 'idle' | 'tell' | 'strike' | 'recover' | 'rest';
type PlayerPhase = 'ready' | 'practice' | 'spark' | 'dodge' | 'recover';
export type TrainingInput = Readonly<{
  /** Relative to the arena, not to a camera. +Z is south. */
  move?: Point; aim?: Point; guard?: boolean;
  /** One-shot edge. Omit for held buttons. Move, aim, and guard are sampled on each simulation tick. */
  action?: Action;
}>;
export type TrainingEvent = 'guardian-tell'|'guardian-hit'|'guardian-miss'|'guarded'|'evaded'|
  'player-practice'|'player-spark'|'player-miss'|'player-hit'|'complete'|'try-again'|'left';
export type TrainingSnapshot = Readonly<{
  tick: number; outcome: 'active'|'complete'|'try-again'|'left';
  player: Readonly<{position:Point; aim:Point; phase:PlayerPhase; ticksLeft:number; resolve:number; stamina:number; guarding:boolean}>;
  guardian: Readonly<{position:Point; aim:Point; phase:EnemyPhase; ticksLeft:number; resolve:number}>;
}>;
const finite=(n:number|undefined)=>typeof n==='number'&&Number.isFinite(n)?Math.max(-1000,Math.min(1000,n)):0;
const vector=(v:Point|undefined):Point=>({x:finite(v?.x),z:finite(v?.z)});
const magnitude=(v:Point)=>Math.hypot(v.x,v.z);
const delta=(a:Point,b:Point):Point=>({x:b.x-a.x,z:b.z-a.z});
const normal=(v:Point,fallback:Point):Point=>{const d=magnitude(v);return d>.00001?{x:v.x/d,z:v.z/d}:fallback;};
const dot=(a:Point,b:Point)=>a.x*b.x+a.z*b.z;
const FORWARD:Point={x:0,z:-1};
const ZERO:Point={x:0,z:0};
const approach=(at:Point,axis:Point,distance:number,obstacle:Point):Point=>{
  let next={x:at.x+axis.x*distance,z:at.z+axis.z*distance};
  const radius=magnitude(next);
  if(radius>LIMIT)next={x:next.x*LIMIT/radius,z:next.z*LIMIT/radius};
  // No overlaps or crossing; each step is shorter than the separation radius.
  return magnitude(delta(next,obstacle))<.75?at:next;
};
const inArc=(from:Point,to:Point,aim:Point,range:number,cos:number)=>{
  const target=delta(from,to), distance=magnitude(target);
  return distance<=range&&dot(aim,normal(target,aim))>=cos;
};

export function createFantasiaTraining() {
  let tick=0, accumulator=0, paused=false, pending:Action|undefined;
  let outcome:TrainingSnapshot['outcome']='active';
  let player:TrainingSnapshot['player']={position:{x:0,z:2.65},aim:FORWARD,phase:'ready',ticksLeft:0,resolve:3,stamina:100,guarding:false};
  let guardian:TrainingSnapshot['guardian']={position:{x:0,z:.1},aim:{x:0,z:1},phase:'idle',ticksLeft:0,resolve:5};
  let dodgeAxis=ZERO;
  // A fresh session restarts the practice. Views receive copies, never live state.
  const snapshot=():TrainingSnapshot=>({
    tick,outcome,player:{...player,position:{...player.position},aim:{...player.aim}},
    guardian:{...guardian,position:{...guardian.position},aim:{...guardian.aim}},
  });
  function step(input:TrainingInput,action:Action|undefined,events:TrainingEvent[]){
    ++tick;
    const raw=vector(input.move), power=Math.min(1,magnitude(raw)), move=normal(raw,ZERO);
    if(player.phase==='ready'){
      player={...player,aim:normal(vector(input.aim),player.aim),guarding:input.guard===true&&player.stamina>=14};
      if(action==='dodge'&&player.stamina>=32){
        dodgeAxis=power>.05?move:{x:-player.aim.x,z:-player.aim.z};
        player={...player,phase:'dodge',ticksLeft:12,stamina:player.stamina-32,guarding:false};
      }else if(!player.guarding&&(action==='practice'||action==='spark')){
        const cost=action==='spark'?24:12;
        if(player.stamina>=cost)player={...player,phase:action,ticksLeft:action==='spark'?20:11,stamina:player.stamina-cost};
      }
    }
    const phase=player.phase;
    if(phase==='dodge'){
      player={...player,position:approach(player.position,dodgeAxis,.16,guardian.position)};
    }else if(phase==='ready'){
      player={...player,position:approach(player.position,move,power*(player.guarding?.04:.074),guardian.position),
        stamina:Math.min(100,player.stamina+(player.guarding?.11:.42))};
    }
    if(phase!=='ready'){
      player={...player,ticksLeft:player.ticksLeft-1};
      if(player.ticksLeft===0){
        if(phase==='practice'||phase==='spark'){
          const spark=phase==='spark';
          events.push(spark?'player-spark':'player-practice');
          if(inArc(player.position,guardian.position,player.aim,spark?MAGIC_REACH:PLAYER_REACH,spark?.82:.59)){
            guardian={...guardian,resolve:Math.max(0,guardian.resolve-(spark?1:2))};
            events.push('player-hit');
            if(!guardian.resolve){outcome='complete';events.push('complete');return;}
          }else events.push('player-miss');
        }
        player={...player,phase:phase==='recover'?'ready':'recover',
          ticksLeft:phase==='recover'?0:phase==='dodge'?11:phase==='spark'?23:19};
      }
    }
    if(guardian.phase==='idle'){
      const toward=delta(guardian.position,player.position);
      guardian={...guardian,aim:normal(toward,guardian.aim)};
      if(magnitude(toward)<=GUARDIAN_REACH-.3){
        guardian={...guardian,phase:'tell',ticksLeft:WINDUP};
        events.push('guardian-tell');
      }else guardian={...guardian,position:approach(guardian.position,guardian.aim,.039,player.position)};
      return;
    }
    guardian={...guardian,ticksLeft:guardian.ticksLeft-1};
    if(guardian.ticksLeft>0)return;
    switch(guardian.phase){
    case 'tell':{
      guardian={...guardian,phase:'strike',ticksLeft:IMPACT};
      if(!inArc(guardian.position,player.position,guardian.aim,GUARDIAN_REACH,.66)){events.push('guardian-miss');break;}
      if(phase==='dodge'){events.push('evaded');break;}
      const faces=dot(player.aim,normal(delta(player.position,guardian.position),player.aim))>=.52;
      if(player.guarding&&faces){
        player={...player,stamina:Math.max(0,player.stamina-14),guarding:false};
        events.push('guarded');break;
      }
      player={...player,resolve:player.resolve-1,phase:'recover',ticksLeft:15,guarding:false};
      events.push('guardian-hit');
      if(!player.resolve){outcome='try-again';events.push('try-again');}
      break;
    }
    case 'strike': guardian={...guardian,phase:'recover',ticksLeft:RECOVERY};break;
    case 'recover': guardian={...guardian,phase:'rest',ticksLeft:REST};break;
    case 'rest': guardian={...guardian,phase:'idle',ticksLeft:0};break;
    }
  }
  return {
    snapshot,
    // Pointer cancellation can arrive after an edge was queued but before a fixed tick.
    cancelQueuedAction(action:Action){if(pending===action)pending=undefined;},
    pause(value:boolean){if(paused===value)return; paused=value; accumulator=0; pending=undefined;},
    leave():TrainingEvent[]{
      if(outcome!=='active')return [];
      outcome='left';accumulator=0;pending=undefined;return ['left'];
    },
    advance(elapsed:number,input:TrainingInput={}):TrainingEvent[]{
      if(paused||outcome!=='active'||!Number.isFinite(elapsed)||elapsed<0)return [];
      if(input.action==='practice'||input.action==='spark'||input.action==='dodge')pending=input.action;
      accumulator+=Math.min(elapsed,.1);
      const events:TrainingEvent[]=[];
      while(outcome==='active'&&accumulator+1e-9>=TICK){
        accumulator=Math.max(0,accumulator-TICK);
        const action=pending;pending=undefined;step(input,action,events);
      }
      return events;
    },
  };
}
