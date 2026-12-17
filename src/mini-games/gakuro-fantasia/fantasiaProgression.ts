/** Award one use after a confirmed action, never on input, animation or per-frame ticks.
 * Save the returned immutable state in the active hero slot, not the shared game profile. */
export const SKILLS = ['blade','guard','arcana','trail','craft','shadow'] as const;
export type Skill = typeof SKILLS[number];
export type Attribute = 'health'|'focus'|'stamina';
export const skillNames:Record<Skill,string> = {
  blade:'剣術', guard:'守り', arcana:'星術', trail:'探索', craft:'細工', shadow:'隠密',
};
type Perk = {id:string; name:string; description:string; skill:Skill; rank:number; requires?:string};
export const PERKS:readonly Perk[] = [
  {id:'edge',skill:'blade',rank:2,name:'月弧',description:'近接の威力 +15%'},
  {id:'riposte',skill:'blade',rank:5,requires:'edge',name:'返し月',description:'防御直後の近接威力がさらに1.5倍'},
  {id:'finish',skill:'blade',rank:5,requires:'edge',name:'落星',description:'残り体力が25%以下の敵への近接威力がさらに1.6倍'},
  {id:'bark',skill:'guard',rank:2,name:'樹皮の構え',description:'防御中の被ダメージを25%軽減'},
  {id:'anchor',skill:'guard',rank:5,requires:'bark',name:'山の根',description:'防御に使う持久力を半減'},
  {id:'echo',skill:'guard',rank:5,requires:'bark',name:'鐘の反響',description:'防御成功で集中力を6回復'},
  {id:'lens',skill:'arcana',rank:2,name:'星のレンズ',description:'星術の消費を20%軽減'},
  {id:'flare',skill:'arcana',rank:5,requires:'lens',name:'彗星の尾',description:'流星弾の威力 +40%'},
  {id:'dew',skill:'arcana',rank:5,requires:'lens',name:'黎明の雫',description:'朝露の回復量 +50%'},
  {id:'stride',skill:'trail',rank:2,name:'風の靴',description:'疾走の持久力消費を25%軽減'},
  {id:'horizon',skill:'trail',rank:5,requires:'stride',name:'峰渡り',description:'持久力の上限 +25'},
  {id:'path',skill:'trail',rank:5,requires:'stride',name:'道しるべ',description:'探索の感知範囲 +50%'},
  {id:'pouch',skill:'craft',rank:2,name:'二重の袋',description:'運搬量 +15'},
  {id:'distill',skill:'craft',rank:5,requires:'pouch',name:'香草の秘法',description:'回復薬の効果 +40%'},
  {id:'trade',skill:'craft',rank:5,requires:'pouch',name:'工房の顔',description:'仕入れ代を10%軽減'},
  {id:'quiet',skill:'shadow',rank:2,name:'苔の歩み',description:'敵の感知距離を20%縮小'},
  {id:'veil',skill:'shadow',rank:5,requires:'quiet',name:'夜霧',description:'夜の敵の感知距離をさらに30%縮小'},
  {id:'ambush',skill:'shadow',rank:5,requires:'quiet',name:'夕影',description:'隠密からの近接威力がさらに1.5倍'},
];
type Track = {rank:number;xp:number};
export interface Progression {
  version:1; level:number; points:number; attributes:Record<Attribute,number>;
  skills:Record<Skill,Track>; perks:string[];
}
const CAP=20;
export const skillThreshold=(rank:number)=>rank>=CAP ? 0 : 3+rank*2;
const valid=(n:unknown,max:number):number=>typeof n==='number' && Number.isInteger(n) && n>=0 && n<=max ? n : 0;
function levelFor(skills:Progression['skills']){
  let uses=SKILLS.reduce((total,key)=>total+skills[key].rank-1,0),level=1;
  // First improvement opens a perk; later levels require several rank-ups.
  while(uses>=Math.ceil(level/3)){uses-=Math.ceil(level/3);level++;}
  return level;
}
export function initialProgression():Progression{
  return {version:1,level:1,points:0,attributes:{health:0,focus:0,stamina:0},
    skills:Object.fromEntries(SKILLS.map(k=>[k,{rank:1,xp:0}])) as Progression['skills'],perks:[]};
}
export function gainSkill(s:Progression,k:Skill):Progression{
  if(!SKILLS.includes(k)) return s;
  const {rank,xp}=s.skills[k];
  if(rank===CAP) return s;
  const next=xp+1>=skillThreshold(rank)?{rank:rank+1,xp:0}:{rank,xp:xp+1};
  const skills={...s.skills,[k]:next},level=levelFor(skills);
  return {...s,level,skills,points:s.points+level-s.level};
}
export function canLearnPerk(s:Progression,id:string){
  const p=PERKS.find(i=>i.id===id);
  return !!p && s.points>0 && s.skills[p.skill].rank>=p.rank && !s.perks.includes(id)
    && (!p.requires || s.perks.includes(p.requires));
}
export function learnPerk(s:Progression,id:string):Progression{
  return canLearnPerk(s,id)?{...s,points:s.points-1,perks:[...s.perks,id]}:s;
}
export const unspentAttributes=(s:Progression)=>s.level-1-s.attributes.health-s.attributes.focus-s.attributes.stamina;
export function raiseAttribute(s:Progression,k:Attribute):Progression{
  if(!['health','focus','stamina'].includes(k)||unspentAttributes(s)<1)return s;
  return {...s,attributes:{...s.attributes,[k]:s.attributes[k]+1}};
}
/** Reconstruct derived points and replay prerequisites rather than trusting saved totals. */
export function readProgression(raw:unknown):Progression{
  let s=initialProgression();
  if(!raw||typeof raw!=='object') return s;
  const a=raw as Partial<Progression>;
  if(a.version!==1) return s;
  for(const k of SKILLS){
    const rank=valid(a.skills?.[k]?.rank,CAP)||1;
    s.skills[k]={rank,xp:valid(a.skills?.[k]?.xp,skillThreshold(rank)-1)};
  }
  s.level=levelFor(s.skills); s.points=s.level-1;
  for(const k of ['health','focus','stamina'] as const)
    s.attributes[k]=valid(a.attributes?.[k],unspentAttributes(s));
  if(Array.isArray(a.perks))for(const id of a.perks.slice(0,PERKS.length))s=learnPerk(s,id);
  return s;
}
export function progressionStats(s:Progression){
  const has=(key:string)=>s.perks.includes(key);
  return {
    health:100+10*s.attributes.health,focus:60+10*s.attributes.focus,
    stamina:100+10*s.attributes.stamina+(has('horizon')?25:0),
    damage:1+(s.skills.blade.rank-1)*.02+(has('edge') ? .15 : 0),
    blockedDamage:has('bark') ? .75 : 1, guardCost:has('anchor') ? .5 : 1, guardFocus:has('echo')?6:0,
    sprintCost:has('stride') ? .75 : 1, discoveryRadius:has('path')?1.5:1,
    carryBonus:has('pouch')?15:0, potionPower:has('distill')?1.4:1, buyPrice:has('trade') ? .9 : 1,
    detection:has('quiet') ? .8 : 1, nightDetection:has('veil') ? .7 : 1,
  };
}
export function meleePower(s:Progression,base:number,hit:{counter?:boolean;hidden?:boolean;targetFraction:number}){
  const multiplier=progressionStats(s).damage*(hit.counter&&s.perks.includes('riposte')?1.5:1)
    *(hit.hidden&&s.perks.includes('ambush')?1.5:1)
    *(hit.targetFraction<=.25&&s.perks.includes('finish')?1.6:1);
  return Number.isFinite(base)?Math.max(0,Math.round(base*multiplier)):0;
}
export type Vitals=Record<Attribute,number>;
/** Effects return a transaction. Apply damage once to an existing hostile in range.
 * A null result leaves resources, XP and the attacker's turn untouched. */
export function castStar(s:Progression,v:Vitals,spell:'meteor'|'dew',hostileInRange=false){
  const max=progressionStats(s);
  if(![v.health,v.focus,v.stamina].every(Number.isFinite)||v.health<=0||
      v.health>max.health||v.focus>max.focus||v.stamina<0||v.stamina>max.stamina)return null;
  const hit=spell==='meteor';
  if(hit?!hostileInRange:spell!=='dew'||v.health>=max.health)return null;
  const cost=Math.ceil((hit?14:20)*(s.perks.includes('lens') ? .8 : 1));
  if(v.focus<cost)return null;
  const power=16+s.skills.arcana.rank*2;
  const damage=hit?Math.round(power*(s.perks.includes('flare')?1.4:1)):0;
  const heal=hit?0:Math.min(max.health-v.health,Math.round(power*(s.perks.includes('dew')?1.5:1)));
  return {state:gainSkill(s,'arcana'),vitals:{...v,health:v.health+heal,focus:v.focus-cost},damage,heal,cost};
}
