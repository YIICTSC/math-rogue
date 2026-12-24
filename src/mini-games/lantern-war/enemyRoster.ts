import {HIGH_SCHOOL_ENEMY_VARIANTS,HIGH_SCHOOL_HUMANOID_ENEMY_VARIANTS,MAGIC_ENEMY_VARIANTS,MAGIC_HUMANOID_ENEMY_VARIANTS} from '../../data/visualThemes';
import {ENDLESS_BOSSES} from '../../data/endlessMode';
import type {Battle,Fighter,Weapon} from './types';

export type EnemyArtAction='idle'|'attack'|'skill';
export interface WarEnemy {
 id:string;name:string;theme:'high-school'|'magic';kind:'monster'|'humanoid'|'special'|'milestone';
 index:number;vacation:boolean;weapon:Weapon;art:Record<EnemyArtAction,string>;
}
const weapons:Weapon[]=['sword','lance','axe','bow','magic','staff'];
function variant(theme:WarEnemy['theme'],kind:'monster'|'humanoid',entry:{name:string;imageIndex:number},vacation=false):WarEnemy{
 const prefix=vacation?'vacation-':'',folder=kind==='monster'?'enemies':'humanoid-enemies',base=`sprites/${theme}/${prefix}${folder}`;
 const major=kind==='humanoid'?(theme==='high-school'?({13:'kocho',14:'true-kocho'} as Record<number,string>):({20:'grand-witch',21:'star-calamity'} as Record<number,string>))[entry.imageIndex]:undefined;
 const idle=`${base}/${entry.imageIndex}.webp`,boss=vacation&&major?`sprites/${theme}/vacation-bosses/${major}.webp`:undefined;
 return {id:`enemy-${theme}-${kind}-${entry.imageIndex}${vacation?'-vacation':''}`,name:entry.name,theme,kind,index:entry.imageIndex,vacation,weapon:weapons[entry.imageIndex%6],art:{idle:boss||idle,attack:boss||(kind==='humanoid'?`${base}-attack/${entry.imageIndex}.webp`:idle),skill:boss||(kind==='humanoid'?`${base}-skill/${entry.imageIndex}.webp`:idle)}};
}
const groups=[
 HIGH_SCHOOL_ENEMY_VARIANTS.map(e=>variant('high-school','monster',e)),
 HIGH_SCHOOL_HUMANOID_ENEMY_VARIANTS.map(e=>variant('high-school','humanoid',e)),
 MAGIC_ENEMY_VARIANTS.map(e=>variant('magic','monster',e)),
 MAGIC_HUMANOID_ENEMY_VARIANTS.map(e=>variant('magic','humanoid',e)),
];
// Interleave the four source catalogs so every chapter can show both worlds.
const standard=Array.from({length:Math.max(...groups.map(g=>g.length))},(_,i)=>groups.flatMap(g=>g[i]?[g[i]]:[])).flat();
const milestones:WarEnemy[]=ENDLESS_BOSSES.filter(b=>b.arc!=='elementary').map(b=>{
 const root=`sprites/endless-bosses/${b.arc}/${String(b.floor).padStart(2,'0')}`;
 return {id:`enemy-${b.arc}-milestone-${b.floor}`,name:b.name,theme:b.arc as WarEnemy['theme'],kind:'milestone',index:b.floor,vacation:false,weapon:weapons[Math.floor(b.floor/5)%6],art:{idle:root+'-idle.webp',attack:root+'-attack.webp',skill:root+'-skill.webp'}};
});
export const CAMPAIGN_ENEMIES:WarEnemy[]=[...standard,...milestones];
export const VACATION_ENEMIES:WarEnemy[]=standard.map(e=>variant(e.theme,e.kind as 'monster'|'humanoid',{name:e.name,imageIndex:e.index},true));
export const ENDLESS_ENEMIES:WarEnemy[]=[...CAMPAIGN_ENEMIES,...VACATION_ENEMIES];
const registry=new Map(ENDLESS_ENEMIES.map(e=>[e.id,e]));
// Only the three explicitly retired story cameos are redirected. The six
// legacy IDs remain exactly the magic portraits they have always represented.
const retiredSpecial=/^enemy-high-school-special-(azuki|dodomedesu|genzo)(-vacation)?$/;
const replacementBySpecial={azuki:'monster-18',dodomedesu:'monster-13',genzo:'humanoid-2'} as const;
const retiredNames:Record<string,string>={azuki:'あずき',dodomedesu:'ドドメデス',genzo:'ゲンゾー'};
export function replacementForRetiredWarEnemy(id:string):WarEnemy|undefined{
 const found=retiredSpecial.exec(id);if(!found)return undefined;
 return registry.get('enemy-high-school-'+replacementBySpecial[found[1] as keyof typeof replacementBySpecial]+(found[2]||''));
}
export function warEnemy(id:string):WarEnemy|undefined{
 const old=/^enemy-([0-5])$/.exec(id);
 return old?registry.get(`enemy-magic-humanoid-${old[1]}`):replacementForRetiredWarEnemy(id)||registry.get(id);
}
/** Keep saved squads, HP, XP, AP/PP, positions, stats and the opaque UID
 * bindings intact. Only obsolete enemy presentation IDs/names and their
 * committed encounter actor references change. Other games are untouched. */
export function migrateRetiredWarEnemies(battle:Battle|null|undefined){
 if(!battle)return;
 const renamed=new Map<string,string>();
 function migrate(f:Fighter){
  if(f.team!=='enemy')return;
  const match=retiredSpecial.exec(f.hero),replacement=replacementForRetiredWarEnemy(f.hero);
  if(!match||!replacement)return;
  renamed.set(retiredNames[match[1]],replacement.name);
  f.hero=replacement.id;f.name=replacement.name;
 }
 for(const squad of battle.squads||[]){
  if(squad.team!=='enemy')continue;
  for(const f of squad.members||[])migrate(f);
  if(renamed.has(squad.name))squad.name=renamed.get(squad.name)!;
 }
 if(battle.encounter){
  for(const f of battle.encounter.final||[])migrate(f);
  for(const e of battle.encounter.events||[]){
   const am=retiredSpecial.exec(e.actorHero),a=replacementForRetiredWarEnemy(e.actorHero),tm=retiredSpecial.exec(e.targetHero),t=replacementForRetiredWarEnemy(e.targetHero);
   if(am&&a){e.name=e.name.replaceAll(retiredNames[am[1]],a.name);renamed.set(retiredNames[am[1]],a.name);e.actorHero=a.id;}
   if(tm&&t){renamed.set(retiredNames[tm[1]],t.name);e.targetHero=t.id;}
  }
 }
 for(const [from,to]of renamed){if(Array.isArray(battle.log))battle.log=battle.log.map(line=>typeof line==='string'?line.replaceAll(from,to):line);if(typeof battle.reason==='string')battle.reason=battle.reason.replaceAll(from,to);}
}
export function enemyArtSource(id:string,action:'ready'|'windup'|'attack'|'guard'|'hurt'|'ultimate'='ready'){
 return warEnemy(id)?.art[action==='ultimate'?'skill':action==='attack'||action==='windup'?'attack':'idle'];
}
const squadCount=(chapter:number)=>chapter<2?3:4+Math.floor(chapter/7);
const memberCount=(chapter:number)=>chapter<2?1:2+Math.floor(chapter/6);
export function campaignEnemy(chapter:number,squad:number,member:number){
 let offset=0;for(let c=0;c<chapter;c++)offset+=squadCount(c)*memberCount(c);
 return CAMPAIGN_ENEMIES[(offset+squad*memberCount(chapter)+member)%CAMPAIGN_ENEMIES.length];
}
