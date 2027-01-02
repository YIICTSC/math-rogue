import {ROSTER,SPECIALS,MOVES,type Move,type Pose,type Fighter} from './engine.ts';
export const STORY_STAGES=[
 {id:'sunset',ja:'夕暮れの通学路',en:'Sunset Road',kana:'ゆうぐれの つうがくろ',boss:['烏丸 レン','Ren Karasuma','からすま レン'],intro:['文化祭の大切な招待状が奪われた。仲間と通学路を突破しよう！','The festival invitations have been taken. Cross the sunset road with your partner!','ぶんかさいの しょうたいじょうが うばわれた。なかまと すすもう！']},
 {id:'arcade',ja:'雨の商店街',en:'Rainy Arcade',kana:'あめの しょうてんがい',boss:['紅月 アヤ','Aya Akatsuki','あかつき アヤ'],intro:['招待状を追って夜の商店街へ。すばやいライバルに注意！','Follow the invitations through the rainy arcade. Watch for fast rivals!','しょうたいじょうを おって しょうてんがいへ。すばやい あいてに ちゅうい！']},
 {id:'academy',ja:'星灯りの旧校舎',en:'Starlit Academy',kana:'ほしあかりの きゅうこうしゃ',boss:['白銀 レイ','Rei Shirogane','しろがね レイ'],intro:['最後の招待状は旧校舎に。全力を合わせ、祭りを取り戻そう！','The last invitation is at the old academy. Bring the festival back!','さいごの しょうたいじょうは きゅうこうしゃに。ちからを あわせよう！']}
] as const;
export const STORY_LENGTH=1840, GATES=[240,840,1460] as const;
export type StoryInput={left?:boolean;right?:boolean;up?:boolean;down?:boolean;jump?:boolean;light?:boolean;heavy?:boolean;skill?:boolean;assist?:boolean;guard?:boolean};
export type StoryActor=Fighter&{invuln:number;cooldown:number;lastMask:number;comboIndex:number;};
export type Rival={id:number;kind:0|1|2;hp:number;maxHp:number;x:number;z:number;face:1|-1;pose:'idle'|'walk'|'wind'|'attack'|'hurt'|'down';age:number;cooldown:number;stun:number;dead:number;};
export type StorySignal={id:number;kind:'hit'|'hurt'|'block'|'special'|'assist'|'jump'|'pickup'|'wave'|'boss'|'clear'|'defeat'|'continue';x:number;z:number};
export type StoryState={stage:number;wave:number;phase:'intro'|'play'|'clear'|'win'|'lose';tick:number;player:StoryActor;foes:Rival[];drops:{x:number;z:number;kind:'heal'|'meter'}[];lock:boolean;gate:number;score:number;lives:number;combo:number;comboTime:number;event:StorySignal;seed:number;freeze:number;difficulty:number;hero:number;ally:number;continues:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function actor(hero:number,ally:number):StoryActor{return {hero,ally,hp:100,meter:50,x:80,z:0.55,y:0,vy:0,face:1,pose:'idle',move:null,age:0,hit:false,skillHitMask:0,stun:0,combo:0,comboUntil:0,guard:false,guardAge:0,queued:null,wins:0,invuln:0,cooldown:0,lastMask:0,comboIndex:0};}
export function createStory(hero:number,ally:number,difficulty=1):StoryState{return {stage:0,wave:0,phase:'intro',tick:0,player:actor(hero,ally),foes:[],drops:[],lock:false,gate:0,score:0,lives:2,combo:0,comboTime:0,event:{id:0,kind:'wave',x:0,z:0},seed:12837,freeze:0,difficulty:clamp(difficulty,0,2),hero,ally,continues:2};}
function event(s:StoryState,kind:StorySignal['kind'],x=s.player.x,z=s.player.z){s.event={id:s.event.id+1,kind,x,z};}
export function advanceStory(s:StoryState){
 if(s.phase==='intro'){s.phase='play';return;}
 if(s.phase==='clear'){s.stage++;s.wave=0;s.lock=false;s.gate=0;s.foes=[];s.drops=[];s.player={...actor(s.hero,s.ally),hp:Math.min(100,s.player.hp+30),meter:Math.max(50,s.player.meter)};s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;return;}
 if(s.phase==='lose'&&s.continues>0){s.continues--;s.wave=0;s.lock=false;s.gate=0;s.foes=[];s.drops=[];s.player=actor(s.hero,s.ally);s.lives=2;s.phase='intro';s.freeze=0;s.combo=s.comboTime=0;event(s,'continue');}
}
const random=(s:StoryState)=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;};
function spawn(s:StoryState){
 const w=s.wave,stage=s.stage,g=GATES[w];s.gate=g;s.lock=true;
 const kinds: (0|1|2)[]=w===2?[0,1,2]:w===0?[0,1,0]:[1,0,1,0];
 s.foes=kinds.map((kind,i)=>{const hp=Math.round((kind===2?110+stage*22:kind===1?38+stage*5:28+stage*6)*(1+(s.difficulty-1)*.15));return {id:stage*100+w*10+i,kind,hp,maxHp:hp,x:clamp(g+110+i*65,20,STORY_LENGTH-40),z:.24+(i%3)*.24,face:-1,pose:'idle',age:0,cooldown:35+i*17,stun:0,dead:0};});
 event(s,w===2?'boss':'wave',g);
}
const moveCommand=(i:StoryInput):Move|null=>i.skill?'skill':i.assist?'assist':i.heavy?'heavy':i.light?'light':null;
function startMove(s:StoryState,m:Move){const p=s.player,cost=MOVES[m].cost;if(p.meter<cost)return false;p.meter-=cost;p.move=m;p.pose=m;p.age=0;p.lastMask=0;p.hit=false;p.skillHitMask=0;p.guard=false;if(m==='light')p.comboIndex=(p.comboIndex+1)%3;if(m==='skill'||m==='assist')event(s,m==='skill'?'special':'assist');return true;}
function hitEnemy(s:StoryState,e:Rival,dmg:number,knock:number){if(e.hp<=0)return;const p=s.player;e.hp=Math.max(0,e.hp-dmg);e.stun=e.kind===2?12:24;e.pose=e.hp?'hurt':'down';e.age=0;e.x=clamp(e.x+p.face*knock,20,STORY_LENGTH-20);s.combo=s.comboTime>0?s.combo+1:1;s.comboTime=105;p.meter=Math.min(100,p.meter+3);s.score+=dmg*10;if(!e.hp){s.score+=e.kind===2?1500:250;e.dead=40;if(e.kind!==2&&(e.id%3===1))s.drops.push({x:e.x,z:e.z,kind:e.id%2===0?'meter':'heal'});}event(s,'hit',e.x,e.z);s.freeze=Math.max(s.freeze,e.kind===2?2:3);}
function playerAttack(s:StoryState){
 const p=s.player,m=p.move;if(!m)return;
 const md=MOVES[m];let strikes:{idx:number,damage:number,reach:number,at:number,window:number}[]=[];
 if(m==='skill')strikes=SPECIALS[p.hero].strikes.map((v,idx)=>({idx,damage:Math.round(v.damage*1.8),reach:v.reach*85,at:v.at,window:v.window}));
 else strikes=[{idx:0,damage:m==='light'?9+p.comboIndex*2:m==='heavy'?22:26,reach:m==='assist'?175:m==='heavy'?100:86,at:md.wind,window:md.active}];
 for(const st of strikes){if(p.age<st.at||p.age>=st.at+st.window||(p.lastMask&(1<<st.idx)))continue;
  const targets=s.foes.filter(e=>e.hp>0&&Math.abs(e.z-p.z)<(m==='assist'||m==='skill'?.35:.22)&&Math.abs(e.x-p.x)<=st.reach&&(m==='skill'||m==='assist'?((e.x-p.x)*p.face>=-35):((e.x-p.x)*p.face>=-20)));
  if(!targets.length)continue;p.lastMask|=1<<st.idx;p.hit=true;for(const e of targets)hitEnemy(s,e,Math.round(st.damage*ROSTER[p.hero].power),m==='heavy'?32:m==='skill'?12:18);
 }
}
function updatePlayer(s:StoryState,i:StoryInput){const p=s.player;if(p.invuln>0)p.invuln--;if(p.stun>0){p.stun--;p.pose='hurt';}
 else if(p.move){p.age++;playerAttack(s);const duration=p.move==='skill'?SPECIALS[p.hero].duration:MOVES[p.move].wind+MOVES[p.move].active+MOVES[p.move].recover;
  if(p.age>=duration){p.move=null;p.pose='idle';p.age=0;}
  else if(p.move==='light'&&p.hit&&i.heavy&&p.age>12)startMove(s,'heavy');
 }
 if(!p.move&&p.stun<=0){
  const c=moveCommand(i);if(c&&startMove(s,c)){}
  else{p.guard=!!i.guard;const dx=Number(!!i.right)-Number(!!i.left),dz=Number(!!i.down)-Number(!!i.up);if(i.jump&&p.y<=0){p.vy=8.4;p.pose='jump';event(s,'jump');}
   if(!p.guard){if(dx)p.face=dx>0?1:-1;p.x+=dx*(4.1+ROSTER[p.hero].speed*9)*(dz?.78:1);p.z+=dz*.018;}p.pose=p.y>0||p.vy>0?'jump':p.guard?'guard':dx||dz?'walk':'idle';}
 }
 p.y=Math.max(0,p.y+p.vy);if(p.y>0)p.vy-=.57;else p.vy=0;
 p.x=clamp(p.x,24,s.lock?Math.min(STORY_LENGTH-20,s.gate+340):STORY_LENGTH-20);p.z=clamp(p.z,.10,.90);
}
function updateRival(s:StoryState,e:Rival){const p=s.player;if(e.hp<=0){e.dead=Math.max(0,e.dead-1);return;}if(e.stun>0){e.stun--;e.pose='hurt';return;}e.face=e.x<p.x?1:-1;const dx=p.x-e.x,dz=p.z-e.z,boss=e.kind===2;
 if(e.pose==='wind'){e.age++;const wind=boss?(s.stage===0?28:s.stage===1?20:34):e.kind===1?13:19;if(e.age>=wind){e.pose='attack';e.age=0;const reach=boss?(s.stage===2?178:128):86;if(Math.abs(dx)<reach&&Math.abs(dz)<(boss?.29:.18)&&p.y<34&&p.invuln<=0){const dmg=Math.round((boss?16+s.stage*4:7+s.stage*2)*(1+(s.difficulty-1)*.2));p.hp=Math.max(0,p.hp-(p.guard?Math.max(1,Math.round(dmg*.2)):dmg));p.invuln=p.guard?16:38;if(!p.guard){p.stun=19;p.move=null;p.x=clamp(p.x-e.face*-20,24,STORY_LENGTH-20);p.pose='hurt';}event(s,p.guard?'block':'hurt');} }return;}
 if(e.pose==='attack'){if(++e.age<15)return;e.pose='idle';e.cooldown=boss?42:45+Math.floor(random(s)*35);return;}
 if(e.cooldown>0)e.cooldown--;const want=boss&&s.stage===2?150:72;
 if(Math.abs(dx)<want&&Math.abs(dz)<.14&&e.cooldown===0){e.pose='wind';e.age=0;return;}
 const speed=(boss?1.85:e.kind===1?3.1:2.1)*(1+s.stage*.1);if(Math.abs(dx)>want-12)e.x+=Math.sign(dx)*speed;if(Math.abs(dz)>.065)e.z+=Math.sign(dz)*(boss?.012:.018);e.x=clamp(e.x,20,STORY_LENGTH-20);e.z=clamp(e.z,.10,.90);e.pose=Math.abs(dx)>want-12||Math.abs(dz)>.065?'walk':'idle';
 // Give the surrounding rivals room rather than stacking their silhouettes.
 for(const q of s.foes)if(q!==e&&q.hp>0&&Math.abs(q.x-e.x)<35&&Math.abs(q.z-e.z)<.08){e.z=clamp(e.z+(e.id<q.id?-.014:.014),.10,.90);}
}
export function stepStory(s:StoryState,i:StoryInput={}){
 if(s.phase!=='play')return;if(s.freeze>0){s.freeze--;return;}s.tick++;if(s.comboTime>0)s.comboTime--;else s.combo=0;updatePlayer(s,i);
 if(!s.lock&&s.wave<3&&s.player.x>=GATES[s.wave])spawn(s);
 for(const e of s.foes)updateRival(s,e);
 for(let j=s.drops.length-1;j>=0;j--){const d=s.drops[j];if(Math.abs(d.x-s.player.x)<44&&Math.abs(d.z-s.player.z)<.17){if(d.kind==='heal')s.player.hp=Math.min(100,s.player.hp+25);else s.player.meter=Math.min(100,s.player.meter+35);s.drops.splice(j,1);event(s,'pickup');}}
 if(s.player.hp<=0){if(s.lives>0){s.lives--;s.player.hp=100;s.player.meter=50;s.player.invuln=100;s.player.stun=0;s.player.move=null;s.player.x=Math.max(24,s.gate-100);event(s,'continue');}else{s.phase='lose';event(s,'defeat');return;}}
 if(s.lock&&s.foes.every(e=>e.hp<=0)){s.lock=false;s.wave++;if(s.wave>=3){s.phase=s.stage===2?'win':'clear';event(s,'clear');}else{s.drops.push({x:s.gate+225,z:.55,kind:'heal'});s.player.meter=Math.min(100,s.player.meter+20);event(s,'wave');}}
 s.foes=s.foes.filter(e=>e.hp>0||e.dead>0);
}
// Player's existing sprite renderer accepts a Fighter-shaped actor, with metres for jump.
export function storyFighter(s:StoryState):Fighter{return {...s.player,y:s.player.y/68,vy:s.player.vy/68};}
