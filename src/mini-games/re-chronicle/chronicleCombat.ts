import {DUNGEONS2_HERO_IDS,dungeons2Profile,isDungeons2Hero,type Dungeons2TechniqueId,type MotionKey} from './dungeons2Guests.ts';
// RE:CHRONICLE uses a short, deterministic buffer of discrete direction taps.
export type TechniqueDirection = 'up'|'down'|'left'|'right';
type Motion = MotionKey;
export type ChronicleWeapon = 'katana'|'staff'|'lance';
type OriginalTechniqueId = 'dawnSigil'|'paperMoon'|'hushVeil'|'dawnCleave'|'meridianBloom'|'echoLance';
export type TechniqueId=OriginalTechniqueId|Dungeons2TechniqueId;
type Technique = {
  label: readonly [ja:string,easy:string,en:string];
  cost: number; cooldown: number; life: number;
  kind: 'line'|'arc'|'guard'|'cut'|'bloom';
  range: number; damage: number; color?: number;
};
const originalTechniques = {
  dawnSigil: {label:['暁の刻印','あかつきの こくいん','Dawn Sigil'],cost:3,cooldown:33,life:23,kind:'line',range:150,damage:1},
  paperMoon: {label:['紙月の灯','かみつきの あかり','Paper Moon'],cost:3,cooldown:38,life:31,kind:'arc',range:216,damage:1},
  hushVeil: {label:['静音のヴェール','しずけさの ヴェール','Hush Veil'],cost:4,cooldown:60,life:32,kind:'guard',range:0,damage:0},
  dawnCleave: {label:['朝焼け一閃','あさやけ いっせん','Dawn Cleave'],cost:5,cooldown:45,life:14,kind:'cut',range:105,damage:2},
  meridianBloom: {label:['星脈の花冠','せいみゃくの はなかんむり','Meridian Bloom'],cost:5,cooldown:52,life:18,kind:'bloom',range:82,damage:2},
  echoLance: {label:['残響穿ち','ざんきょう うがち','Echo Pierce'],cost:5,cooldown:48,life:14,kind:'line',range:200,damage:2},
} as const satisfies Record<OriginalTechniqueId,Technique>;
const guests={} as Record<Dungeons2TechniqueId,Technique>;
for(const id of DUNGEONS2_HERO_IDS){
  const {canon,design,color}=dungeons2Profile(id);
  for(const key of ['spell','finisher'] as const){
    const plain=key==='spell', source=canon.skills[plain?0:2];
    const [kind,range,damage,cost,life,cooldown]=plain?design.spell:design.finish;
    guests[`${id}-${key}`]={label:[source.name,plain?design.spellKana:design.finishKana,source.en],kind,range,damage,cost,life,cooldown,color};
  }
}
export const CHRONICLE_TECHNIQUES:Record<TechniqueId,Technique>={...originalTechniques,...guests};
export const CHRONICLE_COMBAT_PROFILES = {
  katana: {weapon:'katana',label:['刀','かたな','Blade'],maxMp:12,spell:'dawnSigil',finisher:'dawnCleave',command:['down','toward']},
  staff: {weapon:'staff',label:['星杖','ほしつえ','Star Staff'],maxMp:15,spell:'paperMoon',finisher:'meridianBloom',command:['down','up']},
  lance: {weapon:'lance',label:['槍','やり','Spear'],maxMp:13,spell:'hushVeil',finisher:'echoLance',command:['away','toward']},
} as const;
const DIRECTION_WINDOW=36, INPUT_QUEUE_TICKS=9, MP_REGEN_TICKS=72;
type CombatProfile={weapon:ChronicleWeapon;label:Technique['label'];maxMp:number;spell:TechniqueId;finisher:TechniqueId;command:readonly Motion[]};
export function combatProfile(heroId:string):CombatProfile {
  if(isDungeons2Hero(heroId)){const {design}=dungeons2Profile(heroId);return {weapon:design.ranged?'staff':design.style==='spear'?'lance':'katana',
    label:design.weapon,maxMp:design.mp,spell:`${heroId}-spell`,finisher:`${heroId}-finisher`,command:design.command};}
  return CHRONICLE_COMBAT_PROFILES[heroId==='akari'?'staff':heroId==='ren'?'lance':'katana'];
}
export type ChronicleCast = {
  id: TechniqueId; caster:string; weapon:ChronicleWeapon; x: number; y: number; fromX: number; fromY: number;
  face:-1|1; gravity:-1|1; age:number; triggered:boolean;
};
export type ChronicleCombat = {
  caster:string; weapon:ChronicleWeapon; spell:TechniqueId; finisher:TechniqueId; command:readonly Motion[];
  mp:number; maxMp:number; cooldown:number; regen:number;
  frame:number; history:{motion:Motion; at:number}[]; lastDirection:TechniqueDirection|null;
  facing:-1|1; request:{id:TechniqueId; expires:number}|null;
  lastMove:TechniqueId|null; lastMoveTicks:number; feedback:'ready'|'cooldown'|'lowMp'|'locked'|null;
  cast:ChronicleCast|null;
  lastCast:ChronicleCast|null;
};
export function newChronicleCombat(heroId:string):ChronicleCombat {
  const {weapon,maxMp,spell,finisher,command}=combatProfile(heroId);
  return {caster:heroId,weapon,spell,finisher,command,mp:maxMp,maxMp,cooldown:0,regen:0,frame:0,history:[],lastDirection:null,facing:1,request:null,
    lastMove:null,lastMoveTicks:0,feedback:null,cast:null,lastCast:null};
}
export function selectChronicleCombat(b:ChronicleCombat,heroId:string) {
  const {weapon,maxMp,spell,finisher,command}=combatProfile(heroId);
  b.caster=heroId;b.weapon=weapon;b.maxMp=maxMp;b.spell=spell;b.finisher=finisher;b.command=command;b.mp=Math.min(b.mp,maxMp);
  clearChronicleInput(b);
}
export function clearChronicleInput(b:ChronicleCombat) {b.history=[];b.lastDirection=null;b.request=null;}
export function queueChronicleCombat(b:ChronicleCombat, direction:TechniqueDirection|null, use:boolean, face:-1|1) {
  b.history=b.history.filter(({at})=>b.frame-at<=DIRECTION_WINDOW);
  if(direction && direction!==b.lastDirection) {
    if(!b.history.length)b.facing=face;
    const motion:Motion=direction==='up'||direction==='down'?direction:
      (direction==='right'?1:-1)===b.facing?'toward':'away';
    b.history.push({motion,at:b.frame});
    if(b.history.length>3)b.history.shift();
  }
  b.lastDirection=direction;
  if(!use)return;
  const command=b.command;
  const recent=b.history.slice(-command.length);
  const matches=recent.length===command.length&&recent.every(({motion},i)=>motion===command[i]);
  b.request={id:matches?b.finisher:b.spell,expires:b.frame+INPUT_QUEUE_TICKS};
  b.history=[];
}
export function tickChronicleCombat(b:ChronicleCombat) {
  b.frame++;
  if(b.cooldown>0)b.cooldown--;
  if(b.lastMoveTicks>0&&--b.lastMoveTicks===0)b.feedback=null;
  if(b.mp<b.maxMp && !b.cooldown && ++b.regen>=MP_REGEN_TICKS){b.mp++;b.regen=0;}
  if(b.request&&b.request.expires<b.frame)b.request=null;
}
export function takeChronicleCast(b:ChronicleCombat,canCast:boolean,x:number,y:number,face:-1|1,gravity:-1|1,finisherLearned=true):ChronicleCast|null {
  if(!b.request||!canCast||b.cast)return null;
  const {id}=b.request;
  const move=CHRONICLE_TECHNIQUES[id];
  b.request=null;b.lastMove=id;b.lastMoveTicks=72;
  if(id===b.finisher&&!finisherLearned){b.feedback='locked';return null;}
  if(b.cooldown||b.mp<move.cost){b.feedback=b.cooldown?'cooldown':'lowMp';return null;}
  b.mp-=move.cost;b.cooldown=move.cooldown;b.regen=0;b.feedback='ready';
  b.cast={id,caster:b.caster,weapon:b.weapon,x,y,fromX:x,fromY:y,face,gravity,age:0,triggered:false};
  b.lastCast=b.cast; // point-blank strikes can resolve before the renderer reads the active cast
  return b.cast;
}

export function meleeReach(hero:string){
  if(isDungeons2Hero(hero)){
    const {design}=dungeons2Profile(hero);
    return design.ranged?0:design.normalRange+30;
  }
  return hero==='ren'?96:hero==='ronin'?76:0;
}
