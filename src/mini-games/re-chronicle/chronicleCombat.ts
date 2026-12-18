// RE:CHRONICLE uses a short, deterministic buffer of discrete direction taps.
export type TechniqueDirection = 'up'|'down'|'left'|'right';
type Motion = 'up'|'down'|'toward'|'away';
export type ChronicleWeapon = 'katana'|'staff'|'lance';
export type TechniqueId = 'dawnSigil'|'paperMoon'|'hushVeil'|'dawnCleave'|'meridianBloom'|'echoLance';
type Technique = {
  label: readonly [ja:string,easy:string,en:string];
  cost: number; cooldown: number; life: number;
  kind: 'line'|'arc'|'guard'|'cut'|'bloom';
  range: number; damage: number;
};
export const CHRONICLE_TECHNIQUES = {
  dawnSigil: {label:['暁の刻印','あかつきの こくいん','Dawn Sigil'],cost:3,cooldown:33,life:23,kind:'line',range:150,damage:1},
  paperMoon: {label:['紙月の灯','かみつきの あかり','Paper Moon'],cost:3,cooldown:38,life:31,kind:'arc',range:216,damage:1},
  hushVeil: {label:['静音のヴェール','しずけさの ヴェール','Hush Veil'],cost:4,cooldown:60,life:32,kind:'guard',range:0,damage:0},
  dawnCleave: {label:['朝焼け一閃','あさやけ いっせん','Dawn Cleave'],cost:5,cooldown:45,life:14,kind:'cut',range:105,damage:2},
  meridianBloom: {label:['星脈の花冠','せいみゃくの はなかんむり','Meridian Bloom'],cost:5,cooldown:52,life:18,kind:'bloom',range:82,damage:2},
  echoLance: {label:['残響穿ち','ざんきょう うがち','Echo Pierce'],cost:5,cooldown:48,life:14,kind:'line',range:200,damage:2},
} as const satisfies Record<TechniqueId,Technique>;
export const CHRONICLE_COMBAT_PROFILES = {
  katana: {weapon:'katana',label:['刀','かたな','Blade'],maxMp:12,spell:'dawnSigil',finisher:'dawnCleave',command:['down','toward']},
  staff: {weapon:'staff',label:['星杖','ほしつえ','Star Staff'],maxMp:15,spell:'paperMoon',finisher:'meridianBloom',command:['down','up']},
  lance: {weapon:'lance',label:['槍','やり','Spear'],maxMp:13,spell:'hushVeil',finisher:'echoLance',command:['away','toward']},
} as const;
const DIRECTION_WINDOW=36, INPUT_QUEUE_TICKS=9, MP_REGEN_TICKS=72;
export function combatProfile(heroId:string) {
  return CHRONICLE_COMBAT_PROFILES[heroId==='akari'?'staff':heroId==='ren'?'lance':'katana'];
}
export type ChronicleCast = {
  id: TechniqueId; x: number; y: number; fromX: number; fromY: number;
  face:-1|1; gravity:-1|1; age:number; triggered:boolean;
};
export type ChronicleCombat = {
  weapon:ChronicleWeapon; spell:TechniqueId; finisher:TechniqueId;
  mp:number; maxMp:number; cooldown:number; regen:number;
  frame:number; history:{motion:Motion; at:number}[]; lastDirection:TechniqueDirection|null;
  facing:-1|1; request:{id:TechniqueId; expires:number}|null;
  lastMove:TechniqueId|null; lastMoveTicks:number; feedback:'ready'|'cooldown'|'lowMp'|null;
  cast:ChronicleCast|null;
};
export function newChronicleCombat(heroId:string):ChronicleCombat {
  const {weapon,maxMp,spell,finisher}=combatProfile(heroId);
  return {weapon,spell,finisher,mp:maxMp,maxMp,cooldown:0,regen:0,frame:0,history:[],lastDirection:null,facing:1,request:null,
    lastMove:null,lastMoveTicks:0,feedback:null,cast:null};
}
export function selectChronicleCombat(b:ChronicleCombat,heroId:string) {
  const {weapon,maxMp,spell,finisher}=combatProfile(heroId);
  b.weapon=weapon;b.maxMp=maxMp;b.spell=spell;b.finisher=finisher;b.mp=Math.min(b.mp,maxMp);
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
  const command=CHRONICLE_COMBAT_PROFILES[b.weapon].command;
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
export function takeChronicleCast(b:ChronicleCombat,canCast:boolean,x:number,y:number,face:-1|1,gravity:-1|1):ChronicleCast|null {
  if(!b.request||!canCast||b.cast)return null;
  const {id}=b.request;
  const move=CHRONICLE_TECHNIQUES[id];
  b.request=null;b.lastMove=id;b.lastMoveTicks=72;
  if(b.cooldown||b.mp<move.cost){b.feedback=b.cooldown?'cooldown':'lowMp';return null;}
  b.mp-=move.cost;b.cooldown=move.cooldown;b.regen=0;b.feedback='ready';
  b.cast={id,x,y,fromX:x,fromY:y,face,gravity,age:0,triggered:false};
  return b.cast;
}
