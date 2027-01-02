import {pairProfile,pairAvailable,tickPair,pairReach,PAIR_COOLDOWN} from './pairAssist.ts';
/** Deterministic, fixed-step, nonviolent school tournament simulation. 60 ticks/s. */
import {ROSTER} from './roster.ts';
export {ROSTER,type Hero} from './roster.ts';
export type Move='light'|'heavy'|'skill'|'throw'|'assist'|'dodge';
export type Pose=Move|'idle'|'walk'|'jump'|'guard'|'hurt'|'down';
export type Input={left?:boolean;right?:boolean;up?:boolean;guard?:boolean;light?:boolean;heavy?:boolean;skill?:boolean;throw?:boolean;assist?:boolean;dodge?:boolean};
export const MOVES:Record<Move,{wind:number;active:number;recover:number;damage:number;reach:number;stun:number;cost:number}> = {
 light:{wind:7,active:4,recover:13,damage:7,reach:1,stun:16,cost:0},
 heavy:{wind:15,active:5,recover:26,damage:16,reach:1.18,stun:28,cost:0},
 skill:{wind:17,active:8,recover:31,damage:24,reach:1.58,stun:36,cost:40},
 throw:{wind:14,active:4,recover:28,damage:14,reach:.63,stun:24,cost:0},
 assist:{wind:20,active:8,recover:28,damage:18,reach:1.85,stun:32,cost:35},
 dodge:{wind:0,active:16,recover:10,damage:0,reach:0,stun:0,cost:0},
};
export type SpecialStyle='rush'|'meteor'|'prism'|'skyline'|'gale'|'resonance'|'star-crown'|'bloom'|'azure-wind'|'frost-order'|'astral-cross'|'dawn-hymn';
export interface SpecialStrike {at:number;window:number;damage:number;reach:number;travel?:number;}
export interface SpecialProfile {style:SpecialStyle;wind:number;duration:number;advance:number;strikes:readonly SpecialStrike[];heal?:number;bonusStun?:number;launch?:boolean;}
export const SPECIALS:readonly SpecialProfile[]=[
 {style:'rush',wind:13,duration:84,advance:48,strikes:[{at:13,window:3,damage:4,reach:1.3},{at:23,window:3,damage:5,reach:1.48},{at:34,window:3,damage:5,reach:1.48},{at:46,window:3,damage:6,reach:1.6},{at:59,window:4,damage:10,reach:1.7}]},
 {style:'meteor',wind:10,duration:70,advance:43,strikes:[{at:10,window:3,damage:4,reach:1.24},{at:18,window:3,damage:4,reach:1.30},{at:26,window:3,damage:4,reach:1.38},{at:34,window:3,damage:5,reach:1.46},{at:44,window:3,damage:6,reach:1.56},{at:53,window:4,damage:8,reach:1.64}]},
 {style:'prism',wind:30,duration:85,advance:0,strikes:[{at:30,window:23,damage:30,reach:5.8,travel:.25}]},
 {style:'skyline',wind:20,duration:86,advance:35,strikes:[{at:20,window:4,damage:8,reach:1.55},{at:39,window:5,damage:10,reach:1.75},{at:57,window:5,damage:13,reach:1.85}]},
 {style:'gale',wind:15,duration:83,advance:26,strikes:[{at:15,window:4,damage:6,reach:1.7},{at:28,window:5,damage:6,reach:2.0},{at:41,window:5,damage:7,reach:2.3},{at:54,window:6,damage:10,reach:2.7}]},
 {style:'resonance',wind:17,duration:84,advance:0,strikes:[{at:17,window:12,damage:6,reach:3.0,travel:.28},{at:31,window:12,damage:7,reach:3.4,travel:.30},{at:46,window:16,damage:15,reach:4.6,travel:.30}]},
 {style:'star-crown',wind:14,duration:91,advance:23,strikes:[{at:14,window:4,damage:5,reach:1.6},{at:25,window:4,damage:5,reach:1.8},{at:36,window:8,damage:5,reach:2.4,travel:.24},{at:49,window:10,damage:6,reach:3.3,travel:.28},{at:64,window:18,damage:10,reach:4.7,travel:.30}]},
 {style:'bloom',wind:19,duration:92,advance:0,heal:6,strikes:[{at:19,window:8,damage:5,reach:2.4,travel:.26},{at:34,window:8,damage:6,reach:2.8,travel:.25},{at:49,window:8,damage:7,reach:3.0,travel:.24},{at:63,window:11,damage:12,reach:3.8,travel:.28}]},
 {style:'azure-wind',wind:8,duration:75,advance:47,strikes:[{at:8,window:3,damage:4,reach:1.35},{at:17,window:3,damage:4,reach:1.5},{at:26,window:3,damage:4,reach:1.55},{at:35,window:3,damage:5,reach:1.65},{at:44,window:3,damage:5,reach:1.75},{at:55,window:6,damage:9,reach:2.1}]},
 {style:'frost-order',wind:23,duration:96,advance:0,bonusStun:8,strikes:[{at:23,window:8,damage:7,reach:2.2,travel:.25},{at:43,window:11,damage:9,reach:3.3,travel:.26},{at:65,window:14,damage:12,reach:4.8,travel:.30}]},
 {style:'astral-cross',wind:16,duration:90,advance:31,launch:true,strikes:[{at:16,window:5,damage:7,reach:1.8},{at:34,window:5,damage:8,reach:2.0},{at:50,window:5,damage:7,reach:2.2},{at:65,window:12,damage:10,reach:4.1,travel:.30}]},
 {style:'dawn-hymn',wind:24,duration:98,advance:0,heal:8,strikes:[{at:24,window:12,damage:7,reach:3.5,travel:.29},{at:45,window:13,damage:9,reach:4.8,travel:.32},{at:66,window:18,damage:13,reach:5.7,travel:.31}]},

];
// Normal attack follow-ups have finite, distinct hit windows and recoveries.
export const CHAIN_MOVES={
 light:[MOVES.light,{wind:5,active:4,recover:12,damage:8,reach:1.12,stun:19,cost:0},{wind:7,active:4,recover:19,damage:12,reach:1.26,stun:28,cost:0}],
 heavy:[MOVES.heavy,{wind:10,active:5,recover:32,damage:22,reach:1.48,stun:34,cost:0}]
} as const;
export const isNormal=(m:Move|null):m is 'light'|'heavy'=>m==='light'||m==='heavy';
export function chainStep(f:Pick<Fighter,'move'|'attackChain'>){return isNormal(f.move)?Math.max(0,Math.min(CHAIN_MOVES[f.move].length-1,f.attackChain||0)):0;}
const NEW_NORMALS=[
 {light:[0,0,1,1.10],heavy:[1,0,1,1.12]}, // Akari: balanced staff
 {light:[1,0,-1,1.15],heavy:[2,2,-2,1.20]}, // Hiyori: longer, gentler reach
 {light:[-2,-2,0,1.02],heavy:[-2,-3,-1,1.04]}, // Ren: swift chaining
 {light:[1,1,0,1.05],heavy:[2,2,1,1.11]}, // Soma: deliberate ice reach
 {light:[0,0,1,1.08],heavy:[1,1,2,1.12]}, // Lyria: powerful sword
 {light:[2,0,-1,1.18],heavy:[3,2,-1,1.26]}, // Aurene: holy staff zoning
] as const;
export function attackData(f:Pick<Fighter,'move'|'attackChain'>&Partial<Pick<Fighter,'hero'>>){
 const base=isNormal(f.move)?CHAIN_MOVES[f.move][chainStep(f)]:MOVES[f.move||'light'];
 const tweak=isNormal(f.move)&&f.hero!==undefined&&f.hero>=6?NEW_NORMALS[f.hero-6]?.[f.move]:undefined;
 return tweak?{...base,wind:Math.max(4,base.wind+tweak[0]),recover:Math.max(8,base.recover+tweak[1]),damage:Math.max(1,base.damage+tweak[2]),reach:base.reach*tweak[3]}:base;
}
export function moveDuration(f:Fighter){const m=attackData(f);return f.move==='skill'?SPECIALS[f.hero].duration:f.move==='assist'?(pairProfile(f.hero,f.ally)?.duration??0):f.move?m.wind+m.active+m.recover:0;}
export function resetChain(f:Fighter){f.attackChain=0;f.confirmed=false;f.chainBuffered=false;}
export function beginChain(f:Fighter,stage=0){f.attackChain=stage;f.confirmed=false;f.chainBuffered=false;}
export function observeNormalInput(f:Fighter,i:Pick<Input,'light'|'heavy'>,explicitPress=0){
 const mask=Number(!!i.light)|Number(!!i.heavy)*2,pressed=(mask&~(f.normalHeld||0))|explicitPress;f.normalHeld=mask;
 if(isNormal(f.move)&&chainStep(f)<CHAIN_MOVES[f.move].length-1&&(!f.hit||f.confirmed)&&(pressed&(f.move==='light'?1:2))&&f.age>=Math.max(1,attackData(f).wind-4)&&f.age<attackData(f).wind+attackData(f).active+8)f.chainBuffered=true;
}
export function chainWindow(f:Fighter){const d=attackData(f);return isNormal(f.move)&&chainStep(f)<CHAIN_MOVES[f.move].length-1&&!!f.confirmed&&f.age<d.wind+d.active+8;}
export function canChain(f:Fighter){const d=attackData(f);return chainWindow(f)&&!!f.chainBuffered&&f.age>=d.wind+d.active;}
// Two short directional taps (within 17 simulation frames); hold the second
// input to sprint. Reversals, attacks, defensive moves and hitstun cancel it.
// Real keyboard/touch event clock complements fixed-step detection. A quick
// physical release between rendered frames must still count, even on a phone
// rendering more slowly than 60 Hz; no single press generates a sprint.
export type DirectionTapTracker={dir:number;first:number;firstAt:number;released:boolean;pending:number};
export const directionTapTracker=():DirectionTapTracker=>({dir:4,first:4,firstAt:-1000,released:false,pending:0});
export function noteDirectionTap(t:DirectionTapTracker,dx:number,dz:number,now:number,allow=true){
 if(!allow){Object.assign(t,directionTapTracker());return;}
 const dir=dx+1+(dz+1)*3;if(dir===t.dir)return;
 if(dir===4){t.released=t.dir===t.first&&now>=t.firstAt&&now-t.firstAt<=200;}
 else{t.pending=t.dir===4&&t.released&&t.first===dir&&now>=t.firstAt&&now-t.firstAt<=350?dir:0;t.first=dir;t.firstAt=now;t.released=false;}
 t.dir=dir;
}
export function takeDirectionTap(t:DirectionTapTracker){const pending=t.pending;t.pending=0;return pending;}
export function cancelDash(f:Fighter){f.dashInput=4;f.dashLast=4;f.dashTapTick=-1000;f.dashReleased=false;f.dashActive=false;f.dashAge=0;f.dashBrake=0;}
export function updateDash(f:Fighter,dx:number,dz:number,tick:number,allowed=true,realTap?:number){
 if(!allowed){cancelDash(f);return false;}
 const dir=dx+1+(dz+1)*3,prev=f.dashInput??4,age=tick-(f.dashTapTick??-1000);
 if(dir!==prev){
  if(dir===4){f.dashReleased=prev===(f.dashLast??4)&&age<=10;f.dashBrake=f.dashActive?5:0;f.dashActive=false;f.dashAge=0;}
  else{f.dashActive=realTap===undefined&&prev===4&&f.dashLast===dir&&!!f.dashReleased&&age<=17;f.dashAge=0;f.dashBrake=0;f.dashLast=dir;f.dashTapTick=tick;f.dashReleased=false;}
  f.dashInput=dir;
 }
 if(realTap===dir&&dir!==4){f.dashActive=true;f.dashAge=0;f.dashBrake=0;f.dashReleased=false;}
 if(f.dashActive&&dir!==4){f.dashAge=(f.dashAge||0)+1;return true;}
 if((f.dashBrake||0)>0)f.dashBrake!--;
 return false;
}


export const walkFrame=(age:number)=>68+Math.floor(Math.max(0,age)/5)%8;
export interface Fighter {pairCooldown?:number;pairFace?:1|-1;pairHeld?:boolean;walkAge?:number;walkFace?:1|-1;hero:number;ally:number;hp:number;meter:number;x:number;z:number;y:number;vy:number;face:1|-1;pose:Pose;move:Move|null;age:number;hit:boolean;skillHitMask:number;stun:number;combo:number;comboUntil:number;guard:boolean;guardAge:number;queued:Move|null;wins:number;attackChain?:number;confirmed?:boolean;chainBuffered?:boolean;normalHeld?:number;dashInput?:number;dashLast?:number;dashTapTick?:number;dashReleased?:boolean;dashActive?:boolean;dashAge?:number;dashBrake?:number;grabbed?:boolean;throwing?:boolean;throwVelocity?:number;}
export interface Match {solo?:boolean;fighters:[Fighter,Fighter];ticks:number;remaining:number;freeze:number;phase:'ready'|'fight'|'round'|'result';phaseTicks:number;winner:-1|0|1|2;round:number;training:boolean;difficulty:number;cpuWait:number;cpuGuard:number;seed:number;event:{id:number;kind:'pair-start'|'super'|'hit'|'block'|'parry'|'throw'|'assist'|'skill'|'launch'|'ko'|'round'|'jump';side:0|1;x:number;y:number};}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
function fighter(hero:number,ally:number,x:number,face:1|-1):Fighter{return {hero,ally,hp:100,meter:50,x,z:0,y:0,vy:0,face,pose:'idle',move:null,age:0,hit:false,skillHitMask:0,stun:0,combo:0,comboUntil:0,guard:false,guardAge:0,queued:null,wins:0};}
export function createMatch(team:[number,number],enemy:[number,number],difficulty=1,training=false):Match{return {fighters:[fighter(team[0],team[1],-1.55,1),fighter(enemy[0],enemy[1],1.55,-1)],ticks:0,remaining:90*60,freeze:0,phase:'ready',phaseTicks:90,winner:-1,round:1,training,difficulty,cpuWait:0,cpuGuard:0,seed:1234567,event:{id:0,kind:'round',side:0,x:0,y:0}}}
/** A festival rival match uses the same real combat engine, but never a support fighter. */
export function createSoloMatch(hero:number,rival:number,difficulty:number,chapter:number,seed=1234567):Match{
 const s=createMatch([hero,hero],[rival,rival],Math.min(2,difficulty+(chapter===2&&difficulty>0?1:0)));
 s.solo=true;s.seed=(seed>>>0)||1234567;s.fighters[1].meter=chapter===2?65:50;
 return s;
}
const signal=(s:Match,kind:Match['event']['kind'],side:0|1,x:number,y=1)=>{s.event={id:s.event.id+1,kind,side,x,y};};
const random=(s:Match)=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;};
const command=(i:Input):Move|null=>i.dodge?'dodge':i.assist?'assist':i.skill?'skill':i.throw?'throw':i.heavy?'heavy':i.light?'light':null;
function begin(f:Fighter,m:Move,chain=0){const pairing=m==='assist'?pairProfile(f.hero,f.ally):null,cost=pairing?.cost??MOVES[m].cost;if(f.meter<cost||f.y>.15&&(m==='throw'||m==='assist')||m==='assist'&&(!pairing||!pairAvailable(f,cost)))return false;if(pairing){f.pairFace=f.face;f.pairCooldown=pairing.duration+PAIR_COOLDOWN;}beginChain(f,chain);cancelDash(f);f.throwing=false;f.move=m;f.pose=m;f.age=0;f.hit=false;f.skillHitMask=0;f.guard=false;f.meter-=cost;if(m==='dodge')f.z=f.z>0?-.96:.96;return true;}
function canFollow(f:Fighter,m:Move){return !!f.confirmed&&((f.move==='light'&&f.age<attackData(f).wind+attackData(f).active+9&&(m==='heavy'||m==='skill'||m==='assist'))||(f.move==='heavy'&&f.age<attackData(f).wind+attackData(f).active+13&&(m==='skill'||m==='assist')));}
function canCancel(f:Fighter,m:Move){return !!f.move&&canFollow(f,m)&&f.age>=attackData(f).wind+attackData(f).active;}
function cpu(s:Match):Input{if(s.training)return{};const [p,c]=s.fighters;const dist=Math.abs(p.x-c.x);if(c.stun||c.grabbed||c.throwVelocity)return{};if(c.move){if(s.difficulty>0&&isNormal(c.move)&&c.confirmed&&chainStep(c)<CHAIN_MOVES[c.move].length-1&&c.age===attackData(c).wind+attackData(c).active&&random(s)<(.48+s.difficulty*.18))return {[c.move]:true};return{};}const forward=c.x<p.x?{right:true}:{left:true};const back=c.x<p.x?{left:true}:{right:true};if(s.cpuGuard>0){s.cpuGuard--;return{guard:true};}if(s.cpuWait>0){s.cpuWait--;return dist>ROSTER[c.hero].reach*.93?forward:{};}s.cpuWait=[22,13,7][s.difficulty]??13;const r=random(s);if(p.move&&dist<2&&r<.35+s.difficulty*.12){if(p.move==='throw')return{dodge:true};s.cpuGuard=8+s.difficulty*3;return{guard:true};}if(Math.abs(p.z-c.z)>.42)return {dodge:true};if(dist>ROSTER[c.hero].reach*.93)return forward;if(dist<.7&&r<.14)return {throw:true};if(r<.12&&c.meter>=40)return{skill:true};if(!s.solo&&r<.22&&pairAvailable(c))return{assist:true};if(r<.46)return{heavy:true};if(r>.93)return back;return{light:true};}
function tickF(s:Match,f:Fighter,o:Fighter,input:Input,side:0|1,directionTap?:number){
 const oldX=f.x,oldWalkFace=f.walkFace||f.face;
 if(f.comboUntil>0)--f.comboUntil;else f.combo=0;f.face=f.move==='assist'?(f.pairFace??f.face):f.x<=o.x?1:-1;input={...input,assist:tickPair(f,!!input.assist)};observeNormalInput(f,input);
 if(f.grabbed){cancelDash(f);f.guard=false;f.pose='hurt';if(o.move==='throw'&&o.throwing)return;f.grabbed=false;f.stun=12;f.vy=0;}
 if(f.throwVelocity){cancelDash(f);f.x=clamp(f.x+f.throwVelocity,-5,5);f.y=Math.max(0,f.y+f.vy);f.vy-=.012;f.pose='hurt';f.guard=false;if(f.y<=0){f.throwVelocity=0;f.vy=0;f.stun=Math.max(f.stun,20);}return;}
 if(f.stun>0){--f.stun;resetChain(f);cancelDash(f);f.pose='hurt';f.guard=false;}
 else if(f.move){cancelDash(f);
  const m=f.move,d=attackData(f),c=command(input)??f.queued;
  if(canChain(f)){f.queued=null;begin(f,m,chainStep(f)+1);}
  else if(c&&canCancel(f,c)){f.queued=null;begin(f,c);}
  else if(c&&c!==m&&(canFollow(f,c)||f.age>d.wind+d.active))f.queued=c;
  f.age++;if(f.age>=moveDuration(f)){f.move=null;f.throwing=false;resetChain(f);const next=f.queued;f.queued=null;if(next)begin(f,next);}
  if(f.move==='dodge'){f.x+=f.face*-.04;if(f.age>12)f.z*=.83;}
  if(isNormal(f.move)&&f.age<=attackData(f).wind){const n=chainStep(f);if(f.move==='heavy'||n>0)f.x+=f.face*(n>0?.042:.024);}
  if(f.move==='assist'&&f.age<=(pairProfile(f.hero,f.ally)?.advance??0)&&Math.abs(f.x-o.x)>.80)f.x+=f.face*.037;
  if(f.move==='skill'&&f.age<=SPECIALS[f.hero].advance&&Math.abs(f.x-o.x)>.70)f.x+=f.face*.041;
 }else{
  const c=command(input);if(c&&begin(f,c)){}else if(input.up&&f.y===0){cancelDash(f);f.vy=.12;f.pose='jump';signal(s,'jump',side,f.x,f.y);}
  else{f.guard=!!input.guard;f.guardAge=f.guard?f.guardAge+1:0;if(f.guard){cancelDash(f);f.pose='guard';}else{const dx=(input.right?1:0)-(input.left?1:0),dash=updateDash(f,dx,0,s.ticks,f.y===0&&!(input.left&&input.right),directionTap);f.x+=dx*ROSTER[f.hero].speed*(dash?1.75:1);f.pose=f.y>0?'jump':dx?'walk':'idle';}}
 }
 if(!f.guard)f.guardAge=0;if(f.vy!==0||f.y>0){f.y=Math.max(0,f.y+f.vy);f.vy-=.009;if(f.y===0)f.vy=0;}if(f.move!=='dodge')f.z*=.91;f.x=clamp(f.x,-5,5);if(f.pose==='walk'){const dist=Math.abs(f.x-oldX);if(dist<.0001){f.pose='idle';f.walkAge=0;}else{f.walkFace=f.x>oldX?1:-1;f.walkAge=f.dashActive?0:(oldWalkFace===f.walkFace?f.walkAge||0:0)+dist/.084;}}else f.walkAge=0;
}
function duelThrow(s:Match,a:Fighter,b:Fighter,side:0|1){
 if(a.hit)return;
 if(a.age>=4&&a.age<MOVES.throw.wind){
  if(!a.throwing&&a.age===4&&b.hp>0&&!b.grabbed&&!b.throwVelocity&&Math.abs(a.x-b.x)<=.75&&Math.abs(a.z-b.z)<.50&&Math.abs(a.y-b.y)<.28&&a.y<.15&&!(b.move==='dodge'&&b.age<16)){
   a.throwing=true;b.grabbed=true;b.move=null;b.queued=null;b.stun=0;b.guard=false;resetChain(b);cancelDash(b);
  }
  if(a.throwing&&b.grabbed){b.x=clamp(a.x+a.face*.43,-5,5);b.z=a.z;b.y=.18+Math.min(.42,(a.age-4)*.065);b.vy=0;b.pose='hurt';}
  return;
 }
 if(a.age===MOVES.throw.wind&&a.throwing&&b.grabbed){
  a.hit=true;a.confirmed=true;a.throwing=false;b.grabbed=false;
  const damage=Math.round(MOVES.throw.damage*ROSTER[a.hero].power);b.hp=clamp(b.hp-damage,0,100);
  a.combo=a.comboUntil>0?a.combo+1:1;a.comboUntil=90;a.meter=clamp(a.meter+8,0,100);b.meter=clamp(b.meter+9,0,100);
  b.y=Math.max(.5,b.y);b.vy=.095;b.throwVelocity=a.face*.16;b.stun=MOVES.throw.stun;b.pose='hurt';s.freeze=7;signal(s,'throw',side,b.x,b.y+.7);
 }
}
function attack(s:Match,a:Fighter,b:Fighter,side:0|1){const id=a.move;if(id==='throw'){duelThrow(s,a,b,side);return;}if(!id||id==='dodge'||(id!=='skill'&&id!=='assist'&&a.hit)||a.grabbed||a.throwVelocity||b.hp<=0)return;const d=attackData(a);let strike=-1,damageBase=d.damage,reach=ROSTER[a.hero].reach*d.reach,finishing=false;
 if(id==='skill'){const profile=SPECIALS[a.hero];strike=profile.strikes.findIndex((v,i)=>a.age>=v.at&&a.age<v.at+v.window&&!(a.skillHitMask&(1<<i)));if(strike<0)return;const v=profile.strikes[strike];damageBase=v.damage;reach=v.travel?Math.min(v.reach,.8+(a.age-v.at)*v.travel):v.reach;finishing=strike===profile.strikes.length-1;}else if(id==='assist'){const profile=pairProfile(a.hero,a.ally);if(!profile)return;strike=profile.strikes.findIndex((v,i)=>a.age>=v.at&&a.age<v.at+v.window&&!(a.skillHitMask&(1<<i)));if(strike<0)return;const v=profile.strikes[strike];damageBase=v.damage;reach=pairReach(v,a.age);finishing=strike===profile.strikes.length-1;if((b.x-a.x)*a.face<-.12)return;}else if(a.age<d.wind||a.age>=d.wind+d.active)return;
 if(Math.abs(a.x-b.x)>reach||Math.abs(a.z-b.z)>(id==='assist'?(pairProfile(a.hero,a.ally)?.strikes[strike].lane??.24)*2.2:.57)||Math.abs(a.y-b.y)>.88||b.move==='dodge'&&b.age<16)return;a.hit=true;if(strike>=0)a.skillHitMask|=1<<strike;const counter=!!b.move&&b.age<(b.move==='skill'?SPECIALS[b.hero].wind:MOVES[b.move].wind);const block=b.guard;const parry=block&&b.guardAge<=5;const damage=parry?0:Math.round(damageBase*(id==='assist'?(ROSTER[a.hero].power+ROSTER[a.ally].power)/2:ROSTER[a.hero].power)*(block?.2:counter?1.25:1));b.hp=clamp(b.hp-damage,0,100);b.meter=clamp(b.meter+(block?5:9),0,100);a.meter=clamp(a.meter+(id==='skill'||id==='assist'?(finishing?5:0):(block?3:8)),0,100);if(parry){a.move=null;a.throwing=false;resetChain(a);cancelDash(a);a.stun=18;a.pose='hurt';s.freeze=5;signal(s,'parry',(1-side) as 0|1,b.x,b.y+1);return;}if(!block){a.confirmed=true;a.combo=a.comboUntil>0?a.combo+1:1;a.comboUntil=90;b.move=null;b.throwing=false;b.queued=null;resetChain(b);cancelDash(b);b.stun=id==='skill'||id==='assist'?(finishing?36+(id==='skill'?(SPECIALS[a.hero].bonusStun??0):0):20):d.stun;if(id==='skill'&&finishing&&SPECIALS[a.hero].heal)a.hp=Math.min(100,a.hp+SPECIALS[a.hero].heal!);b.pose='hurt';b.x=clamp(b.x+a.face*(id==='heavy'?(chainStep(a)===1?.44:.23):id==='skill'?(finishing?.35:.06):id==='assist'?(pairProfile(a.hero,a.ally)?.strikes[strike]?.knock??.10):.16),-5,5);if(id==='heavy'||id==='skill'&&finishing&&(a.hero===3||SPECIALS[a.hero].launch)||id==='assist'&&finishing&&pairProfile(a.hero,a.ally)?.style==='launcher'){b.vy=(id==='heavy'&&chainStep(a)===1?.135:.095)+(a.hero===3?.025:0);}s.freeze=id==='skill'||id==='assist'?(finishing?12:5):id==='light'?4:8;}else{a.confirmed=false;a.chainBuffered=false;b.stun=7;s.freeze=3;}signal(s,block?'block':id==='assist'?'assist':id==='skill'?'skill':id==='heavy'?'launch':'hit',side,b.x,b.y+1.15);}
function end(s:Match){const [a,b]=s.fighters;const w=a.hp===b.hp?2:a.hp>b.hp?0:1;s.winner=w;if(w!==2)s.fighters[w].wins++;s.phase='round';s.phaseTicks=105;signal(s,'ko',w===1?1:0,0);}
export function step(s:Match,input:Input={},directionTap?:number){if(s.phase==='result')return;if(s.phase==='ready'){if(--s.phaseTicks<=0)s.phase='fight';return;}if(s.phase==='round'){if(--s.phaseTicks<=0){if(s.solo||s.fighters.some(f=>f.wins>=2)||s.round>=3){s.phase='result';s.winner=s.fighters[0].wins===s.fighters[1].wins?2:s.fighters[0].wins>s.fighters[1].wins?0:1;return;}s.round++;s.fighters=s.fighters.map((f,i)=>({...fighter(f.hero,f.ally,i?1.55:-1.55,i?-1:1),wins:f.wins})) as Match['fighters'];s.remaining=90*60;s.cpuGuard=0;s.cpuWait=0;s.phase='ready';s.phaseTicks=72;signal(s,'round',0,0); }return;}if(s.freeze>0){observeNormalInput(s.fighters[0],input);--s.freeze;return;}s.ticks++;if(!s.training)s.remaining--;const [a,b]=s.fighters;if(s.solo)input={...input,assist:false};const response=cpu(s),oldA=a.move,oldB=b.move;tickF(s,a,b,input,0,directionTap);tickF(s,b,a,response,1);if(a.move==='skill'&&oldA!=='skill'){s.freeze=Math.max(s.freeze,10);signal(s,'super',0,a.x,a.y+1);}else if(b.move==='skill'&&oldB!=='skill'){s.freeze=Math.max(s.freeze,10);signal(s,'super',1,b.x,b.y+1);}if(a.move==='assist'&&oldA!=='assist'){s.freeze=Math.max(s.freeze,22);signal(s,'pair-start',0,a.x,a.y+1);}else if(b.move==='assist'&&oldB!=='assist'){s.freeze=Math.max(s.freeze,22);signal(s,'pair-start',1,b.x,b.y+1);}if(Math.abs(a.z-b.z)<.55&&a.y<.15&&b.y<.15&&Math.abs(a.x-b.x)<.62){let mid=(a.x+b.x)/2;mid=clamp(mid,-4.69,4.69);const face=a.face;a.x=mid-face*.31;b.x=mid+face*.31;}
attack(s,a,b,0);attack(s,b,a,1);if(s.training){if(a.hp<=0)a.hp=100;if(b.hp<=0){b.hp=100;b.x=clamp(a.x+2*a.face,-4.5,4.5)}a.meter=Math.max(a.meter,50);}else if((a.hp<=0||b.hp<=0||s.remaining<=0)&&!(a.hp<=0&&a.throwVelocity)&&!(b.hp<=0&&b.throwVelocity))end(s);}
