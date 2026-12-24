import {battleVoiceClip} from './battleVoiceClips';
import {eventReaction} from './battleEffects';
import {heroById} from './roster';
import {SUPPORTS} from './story';
import {lanternWarEnemyVoice,lanternWarGrowthVoice,type LanternPlaybackClip,type WarEnemyVoiceAction} from './enemyGrowthVoices';
import type {CombatEvent,Fighter} from './types';
function isEnemy(id:string){return id.startsWith('enemy-');}
function distinct(cues:(LanternPlaybackClip|undefined)[]):LanternPlaybackClip[]{
 const ids=new Set<string>();return cues.flatMap(c=>{if(!c||ids.has(c.id))return [];ids.add(c.id);return[c];});
}
/** The acting character speaks first. Only occasional nonfatal reactions and
 * every actual defeat are secondary, so a target voice cannot impersonate an
 * attacker. A non-speaking enemy has no guessed voice or cross-character fallback. */
export function selectCombatVoiceCues(event:CombatEvent,index:number,allies:readonly Fighter[]):LanternPlaybackClip[]{
 const actor=event.actorHero,target=event.targetHero,reaction=eventReaction(event);
 const actorEnemy=isEnemy(actor),targetEnemy=isEnemy(target);
 let primary:LanternPlaybackClip|undefined,secondary:LanternPlaybackClip|undefined;
 if(actor===target&&event.damage>0){return distinct([actorEnemy?lanternWarEnemyVoice(actor,event.hp<=0?'defeat':'damage'):battleVoiceClip(actor,event.hp<=0?'defeat':'damage')]);}
 if(event.passive&&event.name==='波及する光'){return event.hp<=0?distinct([targetEnemy?lanternWarEnemyVoice(target,'defeat'):battleVoiceClip(target,'defeat')]):[];}
 if(actorEnemy){
  if(reaction!=='neutral'){
   const action:WarEnemyVoiceAction=event.skill||reaction==='heal'?'skill':reaction==='buff'?'defense':'attack';
   primary=lanternWarEnemyVoice(actor,action);
  }
 }else{
  const lead=allies.find(f=>f.hp>0&&SUPPORTS.some(p=>p.a===actor&&p.b===f.hero||p.b===actor&&p.a===f.hero))?.hero||allies.find(f=>f.hero!==actor)?.hero;
  if(event.passive&&event.name.startsWith('援護'))primary=battleVoiceClip(actor,'support',lead);
  else if(reaction==='heal')primary=targetEnemy?undefined:battleVoiceClip(target,'heal');
  else if(reaction==='buff'&&!event.skill)primary=battleVoiceClip(actor,'support',lead);
  else if(reaction!=='neutral')primary=battleVoiceClip(actor,event.skill?(event.name===heroById(actor).skill?'ultimate':'technique'):'attack',undefined,event.name);
 }
 if(event.damage>0&&actor!==target){
  // A real KO always receives its own actor-specific defeat line, while
  // ordinary damage reactions appear intermittently. Keep the old ally
  // reaction for an attack by a non-speaking monster.
  const needReaction=event.hp<=0||!primary||index%3===0;
  if(needReaction)secondary=targetEnemy?lanternWarEnemyVoice(target,event.hp<=0?'defeat':'damage'):battleVoiceClip(target,event.hp<=0?'defeat':'damage');
 }
 return distinct([primary,secondary]);
}
export interface GrowthReward{hero:string;old:number;next:number;}
export function selectResultVoiceCues(lead:string,winner:'ally'|'enemy',rewards:readonly GrowthReward[],random:()=>number=Math.random){
 const cues:(LanternPlaybackClip|undefined)[]=[battleVoiceClip(lead,winner==='ally'?'win':'defeat')];
 const grown=new Set<string>();
 for(const r of winner==='ally'?rewards:[]){if(!(r.next>r.old)||grown.has(r.hero)||r.hero.startsWith('elementary-'))continue;grown.add(r.hero);cues.push(lanternWarGrowthVoice(r.hero,random));}
 return distinct(cues);
}
