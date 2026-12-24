import records from './enemyGrowthVoiceBank.generated.json';
import {warEnemy} from './enemyRoster';
import {HUMANOID_ENEMY_VOICE_PROFILES,getVacationHumanoidEnemyVoiceProfile} from '../../data/humanoidEnemyVoiceLines';
import type {BattleVoiceKind} from './battleVoiceLines';

export type WarEnemyVoiceAction='spawn'|'attack'|'defense'|'skill'|'damage'|'defeat';
export interface WarRecordedVoice {
 actor:string; action:WarEnemyVoiceAction|'growth-1'|'growth-2'; id:string; path:string; duration:number; sha256:string;
 source:'approved-enemy'|'irodori-growth'; text?:string;
}
export type LanternPlaybackClip=Pick<WarRecordedVoice,'id'|'path'|'duration'>;
const rows=records as WarRecordedVoice[];
const byActor=new Map(rows.map(r=>[r.actor+'\n'+r.action,r]));
const byId=new Map(rows.map(r=>[r.id,r]));
/** These are exact whitelisted existing recordings and the approved growth bank. */
export const lanternWarAddedVoice=(id:string)=>byId.get(id);
export function lanternWarGrowthVoice(actor:string,random:()=>number=Math.random):WarRecordedVoice|undefined{
 if(actor.startsWith('elementary-')||actor.startsWith('enemy-'))return undefined;
 const variants=[byActor.get(actor+'\ngrowth-1'),byActor.get(actor+'\ngrowth-2')].filter((v):v is WarRecordedVoice=>!!v);
 if(!variants.length)return undefined;
 return variants[Math.min(variants.length-1,Math.max(0,Math.floor(random()*variants.length)))];
}
export const warEnemyVoiceAction=(kind:BattleVoiceKind):WarEnemyVoiceAction|undefined=>{
 if(kind==='attack'||kind==='damage'||kind==='defeat')return kind;
 if(kind==='ultimate'||kind==='technique')return 'skill';
 if(kind==='support'||kind==='heal')return 'defense';
 return undefined;
};
/** Resolve the exact portrait-owning ID; vacation and standard never fall
 * back to each other, even when their names and image indexes are identical. */
export function lanternWarEnemyVoice(actor:string,action:WarEnemyVoiceAction):WarRecordedVoice|undefined{
 const enemy=warEnemy(actor);if(!enemy||enemy.kind!=='humanoid')return undefined;
 const profileId=(enemy.theme==='high-school'?'hs':'mg')+'_'+String(enemy.index).padStart(2,'0');
 const profile=enemy.vacation?getVacationHumanoidEnemyVoiceProfile(enemy.theme,enemy.index):HUMANOID_ENEMY_VOICE_PROFILES.find(p=>p.theme===enemy.theme&&p.id===profileId&&p.name===enemy.name);
 if(!profile||profile.id!==profileId||profile.name!==enemy.name)return undefined;
 const expected='sfx/enemy-voices'+(enemy.vacation?'-vacation':'')+'/'+enemy.theme+'/'+profileId+'/'+action+'.ogg';
 const clip=byActor.get(enemy.id+'\n'+action);
 if(!clip||clip.path!==expected||clip.source!=='approved-enemy')return undefined;
 return {...clip,text:clip.text||profile.lines[action]};
}
