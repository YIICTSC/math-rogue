import {ROSTER,SPECIALS,MOVES,attackData,chainStep,beginChain,resetChain,canChain,isNormal,observeNormalInput,type Move,type Pose,type Fighter} from './engine.ts';
import {newRogue,routeOptions,offerPerks,rank,perm,maxHp,routeDef,ROUTES,PERKS,type RouteId,type PerkId,type Career,type RogueState} from './rogueEngine.ts';
export const STORY_STAGES=[
 {id:'sunset',ja:'夕暮れの通学路',en:'Sunset Road',kana:'ゆうぐれの つうがくろ',boss:['烏丸 レン','Ren Karasuma','からすま レン'],intro:['文化祭の大切な招待状が奪われた。仲間と通学路を突破しよう！','The festival invitations have been taken. Cross the sunset road with your partner!','ぶんかさいの しょうたいじょうが うばわれた。なかまと すすもう！']},
 {id:'arcade',ja:'雨の商店街',en:'Rainy Arcade',kana:'あめの しょうてんがい',boss:['紅月 アヤ','Aya Akatsuki','あかつき アヤ'],intro:['招待状を追って夜の商店街へ。すばやいライバルに注意！','Follow the invitations through the rainy arcade. Watch for fast rivals!','しょうたいじょうを おって しょうてんがいへ。すばやい あいてに ちゅうい！']},
 {id:'academy',ja:'星灯りの旧校舎',en:'Starlit Academy',kana:'ほしあかりの きゅうこうしゃ',boss:['白銀 レイ','Rei Shirogane','しろがね レイ'],intro:['最後の招待状は旧校舎に。全力を合わせ、祭りを取り戻そう！','The last invitation is at the old academy. Bring the festival back!','さいごの しょうたいじょうは きゅうこうしゃに。ちからを あわせよう！']}
] as const;
export const STORY_LENGTH=1840, GATES=[240,840,1460] as const;
export type StoryInput={left?:boolean;right?:boolean;up?:boolean;down?:boolean;jump?:boolean;light?:boolean;heavy?:boolean;skill?:boolean;assist?:boolean;guard?:boolean};
export type StoryActor=Fighter&{invuln:number;cooldown:number;lastMask:number;comboIndex:number;};
export type Rival={id:number;kind:0|1|2;hp:number;maxHp:number;x:number;z:number;face:1|-1;pose:'idle'|'walk'|'wind'|'attack'|'hurt'|'down';age:number;cooldown:number;stun:number;dead:number;};
export type StorySignal={id:number;kind:'hit'|'hurt'|'block'|'special'|'assist'|'jump'|'pickup'|'wave'|'boss'|'clear'|'defeat'|'continue'|'parry';x:number;z:number};
export type StoryState={stage:number;wave:number;phase:'intro'|'play'|'clear'|'win'|'lose'|'route'|'reward';tick:number;player:StoryActor;foes:Rival[];drops:{x:number;z:number;kind:'heal'|'meter'}[];lock:boolean;gate:number;score:number;lives:number;combo:number;comboTime:number;event:StorySignal;seed:number;freeze:number;difficulty:number;hero:number;ally:number;continues:number;rogue?:RogueState};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function actor(hero:number,ally:number):StoryActor{return {hero,ally,hp:100,meter:50,x:80,z:0.55,y:0,vy:0,face:1,pose:'idle',move:null,age:0,hit:false,skillHitMask:0,stun:0,combo:0,comboUntil:0,guard:false,guardAge:0,queued:null,wins:0,invuln:0,cooldown:0,lastMask:0,comboIndex:0};}
export function createStory(hero:number,ally:number,difficulty=1):StoryState{return {stage:0,wave:0,phase:'intro',tick:0,player:actor(hero,ally),foes:[],drops:[],lock:false,gate:0,score:0,lives:2,combo:0,comboTime:0,event:{id:0,kind:'wave',x:0,z:0},seed:12837,freeze:0,difficulty:clamp(difficulty,0,2),hero,ally,continues:2};}
export function createRogueStory(hero:number,ally:number,difficulty:number,seed:number,nonce:string,career:Career):StoryState{
 const s=createStory(hero,ally,difficulty);s.rogue=newRogue(seed,nonce,career);s.seed=seed>>>0;s.player.hp=maxHp(s.rogue);s.player.meter=Math.min(100,50+perm(s.rogue,'start')*10);s.lives=perm(s.rogue,'stock');s.continues=0;return s;
}
export function chooseRogueRoute(s:StoryState,id:RouteId){const r=s.rogue;if(!r||s.phase!=='route'||(r.cadence==='chapter'&&(s.wave!==0||r.route!==null))||!routeOptions(r,s.stage,s.wave).includes(id))return false;const route=ROUTES.find(x=>x.id===id)!;if(route.cost>r.coins)return false;r.route=id;r.coins-=route.cost;s.player.hp=clamp(s.player.hp+route.heal,1,maxHp(r));s.player.meter=clamp(s.player.meter+route.meter,0,100);r.path.push({stage:s.stage,wave:s.wave,route:id});r.guardHeld=false;r.perfectWindow=0;s.phase='play';return true;}
export function chooseRogueReward(s:StoryState,id:PerkId){const r=s.rogue;if(!r||s.phase!=='reward'||!r.offers.includes(id)||!PERKS.some(p=>p.id===id))return false;
 if(id==='snack')s.player.hp=Math.min(maxHp(r),s.player.hp+35);else if(id==='battery')s.player.meter=100;else if(id==='cash')r.coins+=8;else{r.ranks[id]=Math.min(3,rank(r,id)+1);if(id==='heart')s.player.hp=Math.min(maxHp(r),s.player.hp+15);}
 r.offers=[];if(r.cadence!=='chapter'||s.wave>=3)r.route=null;r.guardHeld=false;r.perfectWindow=0;s.combo=s.comboTime=0;s.player.move=null;resetChain(s.player);s.player.stun=0;s.player.guard=false;
 s.phase=s.wave>=3?(s.stage===2?'win':'clear'):r.cadence==='chapter'?'play':'route';if(s.wave>=3)event(s,'clear');return true;
}
function event(s:StoryState,kind:StorySignal['kind'],x=s.player.x,z=s.player.z){s.event={id:s.event.id+1,kind,x,z};}
export function advanceStory(s:StoryState){
 if(s.phase==='intro'){s.phase=s.rogue?'route':'play';return;}
 if(s.phase==='clear'){s.stage++;s.wave=0;s.lock=false;s.gate=0;s.foes=[];s.drops=[];s.player={...actor(s.hero,s.ally),hp:Math.min(maxHp(s.rogue),s.player.hp+(s.rogue?15:30)),meter:Math.max(s.rogue?25:50,s.player.meter)};s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;return;}
 if(s.phase==='lose'&&s.continues>0){s.continues--;s.wave=0;s.lock=false;s.gate=0;s.foes=[];s.drops=[];s.player=actor(s.hero,s.ally);s.lives=2;s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;event(s,'continue');}
}
const random=(s:StoryState)=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;};
function spawn(s:StoryState){
 const w=s.wave,stage=s.stage,g=GATES[w];s.gate=g;s.lock=true;
 let kinds:(0|1|2)[]=w===2?[0,1,2]:w===0?[0,1,0]:[1,0,1,0];const route=routeDef(s.rogue);if(s.rogue){const boss=w===2,regular=kinds.filter(x=>x!==2);const count=Math.max(1,regular.length+route.count);kinds=Array.from({length:count},()=>route.id==='rally'?1:(random(s)>.48?1:0));if(boss)kinds.push(2);}

 s.foes=kinds.map((kind,i)=>{const hp=Math.round((kind===2?110+stage*22:kind===1?38+stage*5:28+stage*6)*(1+(s.difficulty-1)*.15)*(s.rogue?route.difficulty:1));return {id:stage*100+w*10+i,kind,hp,maxHp:hp,x:clamp(g+110+i*(s.rogue?53:65),20,STORY_LENGTH-40),z:s.rogue?.route?clamp(.17+(i%4)*.22+(random(s)-.5)*.10,.12,.88):.24+(i%3)*.24,face:-1,pose:'idle',age:0,cooldown:35+i*17,stun:0,dead:0};});
 event(s,w===2?'boss':'wave',g);
}
const moveCommand=(i:StoryInput):Move|null=>i.skill?'skill':i.assist?'assist':i.heavy?'heavy':i.light?'light':null;
function startMove(s:StoryState,m:Move,chain=0){const p=s.player,cost=Math.max(0,MOVES[m].cost-(m==='skill'?rank(s.rogue,'special')*6:m==='assist'?rank(s.rogue,'partner')*5:0));if(p.meter<cost)return false;p.meter-=cost;beginChain(p,chain);p.move=m;p.pose=m;p.age=0;p.lastMask=0;p.hit=false;p.skillHitMask=0;p.guard=false;p.comboIndex=chain;if(m==='skill'||m==='assist')event(s,m==='skill'?'special':'assist');return true;}
function hitEnemy(s:StoryState,e:Rival,dmg:number,knock:number){if(e.hp<=0)return;const p=s.player;e.hp=Math.max(0,e.hp-dmg);e.stun=e.kind===2?12:24;e.pose=e.hp?'hurt':'down';e.age=0;e.x=clamp(e.x+p.face*knock,20,STORY_LENGTH-20);s.combo=s.comboTime>0?s.combo+1:1;s.comboTime=105+rank(s.rogue,'combo')*25;p.meter=Math.min(100,p.meter+3+rank(s.rogue,'focus')*2);s.score+=dmg*10;if(!e.hp){s.score+=e.kind===2?1500:250;if(s.rogue){s.rogue.coins+=(e.kind===2?6:1)+rank(s.rogue,'fortune');p.hp=Math.min(maxHp(s.rogue),p.hp+rank(s.rogue,'recovery')*3);}e.dead=40;if(e.kind!==2&&(e.id%3===1))s.drops.push({x:e.x,z:e.z,kind:e.id%2===0?'meter':'heal'});}event(s,'hit',e.x,e.z);s.freeze=Math.max(s.freeze,e.kind===2?2:3);}
function playerAttack(s:StoryState){
 const p=s.player,m=p.move;if(!m)return;
 const md=attackData(p);let strikes:{idx:number,damage:number,reach:number,at:number,window:number}[]=[];
 if(m==='skill')strikes=SPECIALS[p.hero].strikes.map((v,idx)=>({idx,damage:Math.round(v.damage*1.8),reach:v.reach*85,at:v.at,window:v.window}));
 else strikes=[{idx:0,damage:m==='light'?[9,11,16][chainStep(p)]:m==='heavy'?[22,30][chainStep(p)]:26,reach:m==='assist'?175:m==='heavy'?100*md.reach/MOVES.heavy.reach:86*md.reach,at:md.wind,window:md.active}];
 for(const st of strikes){if(p.age<st.at||p.age>=st.at+st.window||(p.lastMask&(1<<st.idx)))continue;
  const targets=s.foes.filter(e=>e.hp>0&&Math.abs(e.z-p.z)<(m==='assist'||m==='skill'?.35:.22)&&Math.abs(e.x-p.x)<=st.reach*(1+rank(s.rogue,'reach')*.18)&&(m==='skill'||m==='assist'?((e.x-p.x)*p.face>=-35):((e.x-p.x)*p.face>=-20)));
  if(!targets.length)continue;p.lastMask|=1<<st.idx;p.hit=true;p.confirmed=true;for(const e of targets)hitEnemy(s,e,Math.round(st.damage*ROSTER[p.hero].power*(1+rank(s.rogue,'drive')*.15+perm(s.rogue,'power')*.05+(m==='skill'?rank(s.rogue,'special')*.12:m==='assist'?rank(s.rogue,'partner')*.20:0)+(p.y>0?rank(s.rogue,'air')*.30:0)+(s.combo>=2?rank(s.rogue,'combo')*.09:0))),m==='heavy'?(chainStep(p)?48:25):m==='skill'?12:chainStep(p)===2?29:12);
 }
}
function updatePlayer(s:StoryState,i:StoryInput,pressed=0){
 const p=s.player,r=s.rogue;observeNormalInput(p,i,pressed);
 if(r){if(r.perfectWindow>0)r.perfectWindow--;if(i.guard&&!r.guardHeld&&!p.move&&p.stun===0)r.perfectWindow=7+rank(r,'parry')*3;r.guardHeld=!!i.guard;}
 if(p.invuln>0)p.invuln--;
 if(p.stun>0){p.stun--;resetChain(p);p.pose='hurt';}
 else if(p.move){
  if(canChain(p))startMove(s,p.move,chainStep(p)+1);
  else if(p.move==='light'&&p.confirmed&&i.heavy&&p.age>=attackData(p).wind+attackData(p).active&&p.age<attackData(p).wind+attackData(p).active+9)startMove(s,'heavy');
  p.age++;
  const m=attackData(p);
  if(isNormal(p.move)&&p.age<=m.wind&&chainStep(p)>0)p.x+=p.face*(p.move==='heavy'?3:2.4);
  playerAttack(s);
  const duration=p.move==='skill'?SPECIALS[p.hero].duration:m.wind+m.active+Math.round(m.recover*(1-rank(r,'tempo')*.12));
  if(p.age>=duration){p.move=null;resetChain(p);p.pose='idle';p.age=0;}
 }
 if(!p.move&&p.stun<=0){
  const c=moveCommand(i);if(c&&startMove(s,c)){}
  else{p.guard=!!i.guard;const dx=Number(!!i.right)-Number(!!i.left),dz=Number(!!i.down)-Number(!!i.up);if(i.jump&&p.y<=0){p.vy=8.4*(1+rank(r,'air')*.08);p.pose='jump';event(s,'jump');}
   if(!p.guard){if(dx)p.face=dx>0?1:-1;p.x+=dx*(4.1+ROSTER[p.hero].speed*9)*(dz?.78:1)*(1+rank(r,'boots')*.15);p.z+=dz*.018*(1+rank(r,'boots')*.15);}p.pose=p.y>0||p.vy>0?'jump':p.guard?'guard':dx||dz?'walk':'idle';}
 }
 p.y=Math.max(0,p.y+p.vy);if(p.y>0)p.vy-=.57;else p.vy=0;
 p.x=clamp(p.x,24,s.lock?Math.min(STORY_LENGTH-20,s.gate+340):STORY_LENGTH-20);p.z=clamp(p.z,.10,.90);
}
function updateRival(s:StoryState,e:Rival){const p=s.player;if(e.hp<=0){e.dead=Math.max(0,e.dead-1);return;}if(e.stun>0){e.stun--;e.pose='hurt';return;}e.face=e.x<p.x?1:-1;const dx=p.x-e.x,dz=p.z-e.z,boss=e.kind===2;
 if(e.pose==='wind'){e.age++;const wind=boss?(s.stage===0?28:s.stage===1?20:34):e.kind===1?13:19;if(e.age>=wind){e.pose='attack';e.age=0;const reach=boss?(s.stage===2?178:128):86;if(Math.abs(dx)<reach&&Math.abs(dz)<(boss?.29:.18)&&p.y<34&&p.invuln<=0){if(s.rogue&&p.guard&&s.rogue.perfectWindow>0){const r=s.rogue;r.perfectWindow=0;r.parries++;p.invuln=28;p.meter=Math.min(100,p.meter+12);e.stun=34;e.cooldown=65;hitEnemy(s,e,12+6*rank(r,'parry'),16);for(const q of s.foes)if(q!==e&&q.hp>0&&Math.abs(p.x-q.x)<115&&Math.abs(p.z-q.z)<.24&&rank(r,'burst')>0)hitEnemy(s,q,rank(r,'burst')*9,10);event(s,'parry',p.x,p.z);return;}
 const dmg=Math.max(1,Math.round((boss?16+s.stage*4:7+s.stage*2)*(1+(s.difficulty-1)*.2)*(1-rank(s.rogue,'armor')*.12-perm(s.rogue,'guard')*.05)));p.hp=Math.max(0,p.hp-(p.guard?Math.max(1,Math.round(dmg*.2)):dmg));p.invuln=p.guard?16:38;if(!p.guard){p.stun=19;p.move=null;resetChain(p);p.x=clamp(p.x-e.face*-20,24,STORY_LENGTH-20);p.pose='hurt';}event(s,p.guard?'block':'hurt');} }return;}
 if(e.pose==='attack'){if(++e.age<15)return;e.pose='idle';e.cooldown=boss?42:45+Math.floor(random(s)*35);return;}
 if(e.cooldown>0)e.cooldown--;const want=boss&&s.stage===2?150:72;
 if(Math.abs(dx)<want&&Math.abs(dz)<.14&&e.cooldown===0){e.pose='wind';e.age=0;return;}
 const speed=(boss?1.85:e.kind===1?3.1:2.1)*(1+s.stage*.1);if(Math.abs(dx)>want-12)e.x+=Math.sign(dx)*speed;if(Math.abs(dz)>.065)e.z+=Math.sign(dz)*(boss?.012:.018);e.x=clamp(e.x,20,STORY_LENGTH-20);e.z=clamp(e.z,.10,.90);e.pose=Math.abs(dx)>want-12||Math.abs(dz)>.065?'walk':'idle';
 // Give the surrounding rivals room rather than stacking their silhouettes.
 for(const q of s.foes)if(q!==e&&q.hp>0&&Math.abs(q.x-e.x)<35&&Math.abs(q.z-e.z)<.08){e.z=clamp(e.z+(e.id<q.id?-.014:.014),.10,.90);}
}
export function stepStory(s:StoryState,i:StoryInput={},pressed=0){
 if(s.phase!=='play')return;if(s.freeze>0){observeNormalInput(s.player,i,pressed);s.freeze--;return;}s.tick++;if(s.comboTime>0)s.comboTime--;else s.combo=0;updatePlayer(s,i,pressed);
 if(!s.lock&&s.wave<3&&s.player.x>=GATES[s.wave])spawn(s);
 for(const e of s.foes)updateRival(s,e);
 for(let j=s.drops.length-1;j>=0;j--){const d=s.drops[j];if(Math.abs(d.x-s.player.x)<44&&Math.abs(d.z-s.player.z)<.17){if(d.kind==='heal')s.player.hp=Math.min(maxHp(s.rogue),s.player.hp+25);else s.player.meter=Math.min(100,s.player.meter+35);s.drops.splice(j,1);event(s,'pickup');}}
 if(s.player.hp<=0){if(s.lives>0){s.lives--;s.player.hp=maxHp(s.rogue);s.player.meter=50;s.player.invuln=100;s.player.stun=0;s.player.move=null;resetChain(s.player);s.player.x=Math.max(24,s.gate-100);event(s,'continue');}else{s.phase='lose';event(s,'defeat');return;}}
 if(s.lock&&s.foes.every(e=>e.hp<=0)){s.lock=false;s.wave++;if(s.rogue){const r=s.rogue,route=routeDef(r);const chapter=r.cadence==='chapter',boss=s.wave===3;
 r.coins+=Math.max(0,4+(!chapter||boss?route.bonus:0));r.earned+=1+(route.id==='ambush'&&(!chapter||boss)?2:0)+(boss?2:0);
 if(s.wave<3)s.drops.push({x:s.gate+225,z:.55,kind:'heal'});s.player.meter=Math.min(100,s.player.meter+15);
 if(!chapter||s.wave>=2){r.offers=offerPerks(r,s.stage,s.wave-1);s.phase='reward';}else{r.offers=[];s.phase='play';}
 event(s,'wave');}else if(s.wave>=3){s.phase=s.stage===2?'win':'clear';event(s,'clear');}else{s.drops.push({x:s.gate+225,z:.55,kind:'heal'});s.player.meter=Math.min(100,s.player.meter+20);event(s,'wave');}}
 s.foes=s.foes.filter(e=>e.hp>0||e.dead>0);
}
// Player's existing sprite renderer accepts a Fighter-shaped actor, with metres for jump.
export function storyFighter(s:StoryState):Fighter{return {...s.player,y:s.player.y/68,vy:s.player.vy/68};}
