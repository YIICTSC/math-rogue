import type { AttackEffectKey, StatusEffectKey } from '../../types';
import type { Battle, Pulse } from './battle';
import type { Element } from './catalog';

type Sound = {kind:'attack';effect:AttackEffectKey}|{kind:'status';effect:StatusEffectKey};
export type TravelerBattleSfx = Sound & {at:number;volume:number;maxDurationMs:number;pulseId?:number;reason:'pulse'|'weak-point'|'finale'|'defeat'};
type Candidate=TravelerBattleSfx & {group:string;target:string;priority:number;ordinal:number};
const attack=(effect:AttackEffectKey):Sound=>({kind:'attack',effect});
const status=(effect:StatusEffectKey):Sound=>({kind:'status',effect});
const elemental:Record<Element,AttackEffectKey>={steel:'slash',fire:'fire',ice:'flash',storm:'lightning',wind:'wind',light:'laser',dark:'drain'};
const names = ['slash','impact','fire','lightning','flash','wind','laser','drain','shockwave','critical','finisher','explosion','projectile','soundwave','poison','plant','graduation'] as const;
const statuses = ['block','heal','buff','strength','debuff','weak','vulnerable','poison'] as const;
export const TRAVELER_BATTLE_SFX_ASSETS = [...names.map(name=>'attack-effects/'+name),...statuses.map(name=>'status-effects/'+name)];
const lengths:Partial<Record<AttackEffectKey|StatusEffectKey,number>>={slash:320,impact:400,critical:520,finisher:700,explosion:720,shockwave:620,projectile:450,soundwave:760,plant:680,graduation:950,fire:800,lightning:800,flash:740,wind:780,laser:900,drain:760,block:520,heal:620,buff:560,strength:640,debuff:620,weak:620,vulnerable:620,poison:620};

function pulseSound(p:Pulse,next:Battle):Sound|undefined {
 switch(p.art){
  case 'blade':return p.value===0?status('block'):attack(p.attackEffect==='multihit'?'slash':p.attackEffect??'slash');
  case 'cast':return p.value===0?status('block'):attack(elemental[p.element]);
  case 'critical':return p.value===0?status('block'):attack(p.element==='steel'?'critical':elemental[p.element]);
  case 'summon':return attack(p.element==='steel'?'shockwave':elemental[p.element]);
  case 'hit':return attack(p.element==='dark'?'shockwave':'impact');
  case 'block':return status('block');
  case 'heal':return status('heal');
  case 'status':return status(p.statusEffect??(p.value?'poison':'debuff'));
  case 'phase':return attack('shockwave');
  case 'transform':return p.statusEffect?status(p.statusEffect):next.cue?.kind==='link'||next.cue?.kind==='finale'?undefined:status('buff');
  case 'gesture':{
   const parts=next.cue?.parts??[];
   return status(parts.some(t=>t.skill.strength||t.skill.transform)?'strength':parts.some(t=>t.skill.heal||t.skill.cleanse)?'heal':'buff');
  }
  default:return undefined;
 }
}

/** Consume only the accepted command's new animation pulses. The draw routine
 * uses i*0.02 of the animation followed by t*1.13. Magic projectile impact
 * is visible at 1/(1.13*2.7); defeat particles begin at 13 percent. */
export function planTravelerBattleSfx(before:Battle, next:Battle, duration:number):TravelerBattleSfx[] {
 if(next===before)return [];
 const span=Number.isFinite(duration)?Math.max(0,duration):0,instant=span===0;
 const candidates:Candidate[]=[];
 const targetCounts=new Map<string,number>(),rendered=new Set<string>();
 function add(sound:Sound,when:number,reason:TravelerBattleSfx['reason'],p?:Pulse,volume=.84,priority=2){
  const target=p?.to??reason,group=[sound.kind,sound.effect,reason,p?.from??'field'].join('/');
  const targetKey=group+'/'+target,ordinal=(targetCounts.get(targetKey)??0)+1;targetCounts.set(targetKey,ordinal);
  const receipt=group+'/'+ordinal;
  // AoE traverses each target in the engine. Sound the shared impact once for
  // each real repeated hit, not once for every target receiving the same spell.
  if(rendered.has(receipt)||ordinal>3)return;rendered.add(receipt);
  candidates.push({...sound,at:instant?0:Math.round(when),volume,maxDurationMs:lengths[sound.effect]??650,pulseId:p?.id,reason,group,target,priority,ordinal});
 }
 const damaging=next.cue?.parts.some(t=>Boolean(t.skill.damage));
 if(damaging&&(next.cue?.kind==='link'||next.cue?.kind==='finale')){
  const element=next.pulses.find(p=>p.art==='blade'||p.art==='cast'||p.art==='critical'||p.art==='summon')?.element;
  add(attack(element==='steel'?'finisher':'shockwave'),0,'finale',undefined,.72,4);
 }
 next.pulses.forEach((p,i)=>{
  if(p.id<=before.serial)return;
  const when=span*i*.02, sound=pulseSound(p,next);
  if(sound)add(sound,when,'pulse',p,p.art==='hit'?.8:.83,p.art==='phase'||p.art==='critical'?4:2);
  if((p.weakPoint||p.art==='critical'&&p.element!=='steel')&&(p.value??0)>0){
   // A physical critical already has the distinct primary impact. Don't
   // double the same recording if its visual and weakness both indicate it.
   if(sound?.kind==='attack'&&sound.effect==='critical')return;
   const lag=p.art==='cast'||p.art==='summon'?span/(1.13*2.7):Math.min(span*.12,60);
   add(attack('critical'),when+lag,'weak-point',p,.76,5);
  }
 });
 const defeated=before.enemies.some(e=>e.hp>0&&next.enemies.find(x=>x.id===e.id)?.hp===0);
 if(defeated&&!instant)add(attack('explosion'),span*.13,'defeat',undefined,.62,3);
 if(!candidates.length)return [];
 const ordered=candidates.sort((a,b)=>a.at-b.at||b.priority-a.priority);
 if(instant){
  // No animation time to distribute a crowd of clips. Preserve actual
  // attack plus one distinct weakness/cut-in/support cue, not stale timers.
  const distinct=ordered.filter((c,i,all)=>all.findIndex(x=>x.kind===c.kind&&x.effect===c.effect)===i);
  const primary=distinct.find(c=>c.reason==='pulse')??distinct[0];
  const accent=distinct.filter(c=>c!==primary).sort((a,b)=>b.priority-a.priority)[0];
  return [primary,...(accent?[accent]:[])].map(({group,target,priority,ordinal,...c})=>c);
 }
 const spacing=span<240?36:48,maxAt=Math.max(0,span-24);
 const budget=Math.max(2,Math.min(8,Math.floor(maxAt/spacing)+1));
 // Keep the distinct weakness impact and primary attack even in a short,
 // multi-target or reduced-effects animation; minor duplicate accents yield.
 const firstPulse=ordered.find(c=>c.reason==='pulse');
 const chosen=ordered.length<=budget?ordered:[...(firstPulse?[firstPulse]:[]),...ordered.filter(c=>c!==firstPulse).sort((a,b)=>b.priority-a.priority||a.at-b.at).slice(0,budget-Number(Boolean(firstPulse)))].sort((a,b)=>a.at-b.at||b.priority-a.priority);
 let last=-spacing;
 return chosen.map(({group,target,priority,ordinal,...c},i)=>{
  const latest=Math.max(0,maxAt-(chosen.length-1-i)*spacing);
  const at=Math.max(0,Math.min(latest,Math.max(c.at,last+spacing)));last=at;
  return {...c,at:Math.round(at)};
 });
}
